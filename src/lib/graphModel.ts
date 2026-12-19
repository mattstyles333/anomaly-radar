import type {
  AnomalyDataset,
  BuilderProfile,
  ProductCategory,
  ProductItem,
  StackLayer,
} from "../data/types";

export type GraphLayoutMode = "constellation" | "orbit";

export interface GraphNode {
  id: string;
  kind: "builder" | "product";
  label: string;
  sublabel: string;
  x: number;
  y: number;
  orbitX: number;
  orbitY: number;
  radius: number;
  degree: number;
  // Builder fields
  builder?: BuilderProfile;
  // Product fields
  product?: ProductItem;
  category?: ProductCategory;
  stackLayerId?: string;
}

export interface GraphEdge {
  id: string;
  source: string; // builder node id
  target: string; // product node id
  weight: number;
  commits?: number;
}

export interface ConstellationGraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
  nodeById: Map<string, GraphNode>;
  neighbors: Map<string, Set<string>>;
  stackRings: Array<{
    id: string;
    index: string;
    name: string;
    startAngle: number;
    endAngle: number;
    midAngle: number;
    count: number;
  }>;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

function resolveProductStackLayer(
  product: ProductItem,
  stackLayers: StackLayer[],
): string {
  if (product.stackLayer) {
    const matched = stackLayers.find((l) => l.id === product.stackLayer);
    if (matched) return matched.id;
  }
  const bySlug = stackLayers.find((l) => l.productSlugs.includes(product.slug));
  if (bySlug) return bySlug.id;
  let preferred = "infra";
  if (product.category === "Flagship") preferred = "flagship";
  else if (product.category === "Core Stack") preferred = "ui";
  else if (product.category === "Systems & Blood") preferred = "foundation";
  else if (product.category === "Agent Tools") preferred = "runtime";
  else if (
    product.category === "Native Apps" ||
    product.category === "Creative & Media"
  ) {
    preferred = "apps";
  }
  const matchedPreferred = stackLayers.find((l) => l.id === preferred);
  if (matchedPreferred) return matchedPreferred.id;
  if (stackLayers.length > 0) return stackLayers[stackLayers.length - 1].id;
  return preferred;
}

export function buildConstellationGraph(
  dataset: AnomalyDataset,
): ConstellationGraphData {
  const humanBuilders = dataset.builders.filter((b) => !b.isOrg);
  const builderByHandle = new Map<string, BuilderProfile>();
  for (const b of humanBuilders) {
    builderByHandle.set(b.handle.toLowerCase(), b);
  }

  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];
  const nodeById = new Map<string, GraphNode>();
  const neighbors = new Map<string, Set<string>>();

  const addNeighbor = (a: string, b: string) => {
    if (!neighbors.has(a)) neighbors.set(a, new Set());
    if (!neighbors.has(b)) neighbors.set(b, new Set());
    neighbors.get(a)!.add(b);
    neighbors.get(b)!.add(a);
  };

  // Create builder nodes
  const sortedBuilders = [...humanBuilders].sort(
    (a, b) => b.productSlugs.length - a.productSlugs.length || a.name.localeCompare(b.name),
  );

  sortedBuilders.forEach((b, idx) => {
    const angle = (idx / Math.max(1, sortedBuilders.length)) * Math.PI * 2 - Math.PI / 2;
    const ringRadius = idx < 6 ? 145 : 235;
    const id = `b:${b.handle.toLowerCase()}`;
    const node: GraphNode = {
      id,
      kind: "builder",
      label: `@${b.handle}`,
      sublabel: b.name,
      x: Math.cos(angle) * ringRadius,
      y: Math.sin(angle) * ringRadius,
      orbitX: Math.cos(angle) * 185,
      orbitY: Math.sin(angle) * 185,
      radius: 13 + Math.min(9, Math.sqrt(Math.max(1, b.productSlugs.length)) * 2.1),
      degree: 0,
      builder: b,
    };
    nodes.push(node);
    nodeById.set(id, node);
    neighbors.set(id, new Set());
  });

  // Group products by stack layer for Orbit layout
  const effectiveLayers: StackLayer[] = [...dataset.stackLayers];
  const knownLayerIds = new Set(effectiveLayers.map((l) => l.id));
  const productsByLayer = new Map<string, ProductItem[]>();
  for (const l of effectiveLayers) productsByLayer.set(l.id, []);

  for (const p of dataset.products) {
    const layerId = resolveProductStackLayer(p, effectiveLayers);
    if (!knownLayerIds.has(layerId)) {
      knownLayerIds.add(layerId);
      effectiveLayers.push({
        id: layerId,
        index: String(effectiveLayers.length + 1).padStart(2, "0"),
        name: layerId.charAt(0).toUpperCase() + layerId.slice(1),
        subtitle: "",
        description: "",
        productSlugs: [],
      });
      productsByLayer.set(layerId, []);
    }
    productsByLayer.get(layerId)!.push(p);
  }

  // Compute radial sectors for Orbit layout (guaranteed total sweep <= 2π)
  const totalProducts = Math.max(1, dataset.products.length);
  const stackRings: ConstellationGraphData["stackRings"] = [];
  let cursorAngle = -Math.PI / 2;
  const layerCount = effectiveLayers.length;
  const sectorGap =
    layerCount > 1 ? Math.min(0.14, (Math.PI * 2 * 0.25) / layerCount) : 0;
  const availableAngle = Math.max(0.1, Math.PI * 2 - sectorGap * layerCount);
  const minSpan =
    layerCount > 0 ? Math.min(0.28, availableAngle / layerCount) : 0;
  const remainingAngle = Math.max(0, availableAngle - minSpan * layerCount);

  for (const layer of effectiveLayers) {
    const list = productsByLayer.get(layer.id) || [];
    const span = minSpan + (list.length / totalProducts) * remainingAngle;
    const startAngle = cursorAngle;
    const endAngle = startAngle + span;
    const midAngle = (startAngle + endAngle) / 2;
    stackRings.push({
      id: layer.id,
      index: layer.index,
      name: layer.name,
      startAngle,
      endAngle,
      midAngle,
      count: list.length,
    });

    list.forEach((p, i) => {
      const t = list.length === 1 ? 0.5 : i / (list.length - 1);
      const pad = Math.min(0.06, span * 0.2);
      const a = startAngle + pad + t * Math.max(0, span - pad * 2);
      const stagger = i % 2 === 0 ? 355 : 418;
      const orbitX = Math.cos(a) * stagger;
      const orbitY = Math.sin(a) * stagger;

      // Initial constellation coordinates near primary builder (or radial sector)
      const primaryHandle = p.builders.find((b) =>
        builderByHandle.has(b.handle.toLowerCase()),
      )?.handle;
      const anchor = primaryHandle
        ? nodeById.get(`b:${primaryHandle.toLowerCase()}`)
        : null;
      const seedA = hashSeed(p.slug) * Math.PI * 2;
      const seedR = 78 + hashSeed(`${p.slug}-r`) * 110;
      const initX = anchor ? anchor.x + Math.cos(seedA) * seedR : orbitX * 0.85;
      const initY = anchor ? anchor.y + Math.sin(seedA) * seedR : orbitY * 0.85;

      const starWeight = p.stars > 0 ? Math.log10(p.stars + 10) : 1;
      const radius =
        p.status === "flagship"
          ? 7.5 + starWeight * 1.35
          : 4.8 + starWeight * 0.95;

      const id = `p:${p.slug}`;
      const node: GraphNode = {
        id,
        kind: "product",
        label: p.name,
        sublabel: p.category,
        x: initX,
        y: initY,
        orbitX,
        orbitY,
        radius,
        degree: 0,
        product: p,
        category: p.category,
        stackLayerId: layer.id,
      };
      nodes.push(node);
      nodeById.set(id, node);
      neighbors.set(id, new Set());
    });

    cursorAngle = endAngle + sectorGap;
  }

  // Create builder <-> product edges
  const seenEdge = new Set<string>();
  for (const p of dataset.products) {
    const pId = `p:${p.slug}`;
    const pNode = nodeById.get(pId);
    if (!pNode) continue;

    for (const credit of p.builders) {
      const bId = `b:${credit.handle.toLowerCase()}`;
      const bNode = nodeById.get(bId);
      if (!bNode) continue;
      const edgeKey = `${bId}->${pId}`;
      if (seenEdge.has(edgeKey)) continue;
      seenEdge.add(edgeKey);

      const weight = credit.commits
        ? Math.min(3, 1 + Math.log10(credit.commits + 1) * 0.45)
        : 1;
      edges.push({
        id: edgeKey,
        source: bId,
        target: pId,
        weight,
        commits: credit.commits,
      });
      bNode.degree++;
      pNode.degree++;
      addNeighbor(bId, pId);
    }
  }

  // Deterministic force-directed relaxation for Constellation coordinates
  const vx = new Float64Array(nodes.length);
  const vy = new Float64Array(nodes.length);
  const idxById = new Map<string, number>();
  nodes.forEach((n, i) => idxById.set(n.id, i));

  const edgePairs = edges
    .map((e) => [idxById.get(e.source)!, idxById.get(e.target)!, e.weight] as const)
    .filter(([a, b]) => a !== undefined && b !== undefined);

  const ITERATIONS = 200;
  for (let iter = 0; iter < ITERATIONS; iter++) {
    const cooling = 1 - iter / (ITERATIONS * 1.15);

    // Pairwise repulsion
    for (let i = 0; i < nodes.length; i++) {
      const ni = nodes[i];
      for (let j = i + 1; j < nodes.length; j++) {
        const nj = nodes[j];
        let dx = nj.x - ni.x;
        let dy = nj.y - ni.y;
        let distSq = dx * dx + dy * dy;
        if (distSq < 1) {
          dx = (hashSeed(`${ni.id}${nj.id}`) - 0.5) * 4;
          dy = (hashSeed(`${nj.id}${ni.id}`) - 0.5) * 4;
          distSq = dx * dx + dy * dy + 1;
        }
        const dist = Math.sqrt(distSq);
        const minGap =
          ni.kind === "builder" && nj.kind === "builder"
            ? 145
            : ni.radius + nj.radius + 32;
        const charge =
          ni.kind === "builder" && nj.kind === "builder"
            ? 6800
            : ni.kind === "builder" || nj.kind === "builder"
              ? 3600
              : 2300;

        let force = charge / distSq;
        if (dist < minGap) {
          force += (minGap - dist) * 0.24;
        }
        const fx = (dx / dist) * force;
        const fy = (dy / dist) * force;
        vx[i] -= fx;
        vy[i] -= fy;
        vx[j] += fx;
        vy[j] += fy;
      }
    }

    // Spring attraction along edges
    for (const [a, b, w] of edgePairs) {
      const na = nodes[a];
      const nb = nodes[b];
      const dx = nb.x - na.x;
      const dy = nb.y - na.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      const targetLen = 88 + Math.min(48, na.degree * 1.8);
      const spring = (dist - targetLen) * 0.022 * Math.min(1.6, w);
      const fx = (dx / dist) * spring;
      const fy = (dy / dist) * spring;
      vx[a] += fx * 0.35; // Builders resist pull slightly more to anchor clusters
      vy[a] += fy * 0.35;
      vx[b] -= fx * 0.65;
      vy[b] -= fy * 0.65;
    }

    // Gentle centering gravity (builders slightly closer to center, zero-degree nodes tidy)
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      const pull = n.kind === "builder" ? 0.011 : 0.0065;
      vx[i] -= n.x * pull;
      vy[i] -= n.y * pull;

      // Damping & integrate
      vx[i] *= 0.82;
      vy[i] *= 0.82;
      const step = Math.min(28, Math.hypot(vx[i], vy[i]));
      if (step > 0.001) {
        const scale = (step / Math.hypot(vx[i], vy[i])) * cooling;
        n.x += vx[i] * scale;
        n.y += vy[i] * scale;
      }
    }
  }

  // Re-center bounding box around (0, 0)
  if (nodes.length > 0) {
    let cx = 0;
    let cy = 0;
    for (const n of nodes) {
      cx += n.x;
      cy += n.y;
    }
    cx /= nodes.length;
    cy /= nodes.length;
    for (const n of nodes) {
      n.x -= cx;
      n.y -= cy;
    }
  }

  return {
    nodes,
    edges,
    nodeById,
    neighbors,
    stackRings,
  };
}
