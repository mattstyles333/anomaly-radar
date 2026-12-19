import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import rawDataset from "./generated.json";
import type { AnomalyDataset, LiveSnapshot } from "./types";
import { formatRelativeAge } from "../lib/format";
import { mergeLiveSnapshot } from "../lib/liveMerge";

const staticDataset = rawDataset as AnomalyDataset;

async function fetchLiveSnapshot(): Promise<LiveSnapshot> {
  const res = await fetch("/api/live", {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) {
    throw new Error(`/api/live ${res.status}`);
  }
  const contentType = res.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    throw new Error("Non-JSON /api/live response");
  }
  const data = (await res.json()) as LiveSnapshot;
  if (!data || data.version !== 1 || !data.repos) {
    throw new Error("Invalid live snapshot payload");
  }
  return data;
}

export function useAnomalyDataset() {
  const liveQuery = useQuery({
    queryKey: ["anomaly-radar-live-v1"],
    queryFn: fetchLiveSnapshot,
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 30,
    retry: 0,
    refetchOnWindowFocus: false,
  });

  const liveSnapshot = liveQuery.data || null;

  const merged = useMemo(
    () => mergeLiveSnapshot(staticDataset, liveSnapshot),
    [liveSnapshot],
  );

  const syncedAt = liveSnapshot?.syncedAt || null;
  const syncedAgo = syncedAt ? formatRelativeAge(syncedAt) : null;

  return {
    dataset: merged.dataset,
    liveSnapshot,
    liveChangeCount: merged.liveChangeCount,
    isLiveSynced: Boolean(liveSnapshot),
    isSyncing: liveQuery.isFetching,
    syncedAt,
    syncedAgo,
  };
}
