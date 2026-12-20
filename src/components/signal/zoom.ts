import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useQueryClient } from "@tanstack/react-query";
import { fetchAcademyJson } from "../../data/academyQuery";
import { useProductNav } from "../../lib/productNavContext";

function capture() {
  const active = document.activeElement?.closest<HTMLElement>("[data-signal]");
  const rect = active?.getBoundingClientRect();
  const focused = rect && rect.bottom > 200 && rect.top < innerHeight ? active : undefined;
  let row = focused;
  if (!row) {
    let best = Infinity;
    for (const day of document.querySelectorAll("[data-day]")) {
      const bounds = day.getBoundingClientRect();
      if (bounds.bottom < 200 || bounds.top > innerHeight) continue;
      for (const link of day.querySelectorAll<HTMLElement>("[data-signal]")) {
        const { top, bottom } = link.getBoundingClientRect();
        const distance = Math.max(top - innerHeight / 2, innerHeight / 2 - bottom, 0);
        if (distance < best) {
          best = distance;
          row = link;
        }
      }
    }
  }
  if (!row) return;
  return { row, focused, date: row.closest<HTMLElement>("[data-day]")!.dataset.day!,
    y: row.getBoundingClientRect().top, id: row.dataset.signal!, parent: row.dataset.parent };
}

function restore(anchor: NonNullable<ReturnType<typeof capture>>) {
  const find = (id: string) => document.querySelector<HTMLElement>(`[data-signal="${CSS.escape(id)}"]`);
  let row = find(anchor.id) ?? (anchor.parent && find(anchor.parent));
  if (!row) {
    let best = Infinity;
    for (const day of document.querySelectorAll<HTMLElement>("[data-day]")) {
      const distance = Math.abs(Date.parse(day.dataset.day!) - Date.parse(anchor.date));
      if (distance < best) {
        best = distance;
        row = day.querySelector<HTMLElement>("[data-signal]");
      }
    }
  }
  if (!row) return;
  if (anchor.focused) row.focus({ preventScroll: true });
  window.scrollBy({ top: row.getBoundingClientRect().top - anchor.y, behavior: "instant" });
  return row;
}

export function useAnchorScroll(depth: number, update: (value: { depth: number }) => void) {
  const client = useQueryClient();
  const [pinned, pin] = useState<string>();
  const pending = useRef<ReturnType<typeof capture>>(undefined);
  const sequence = useRef(0);
  const { isOverlayOpen } = useProductNav();
  useEffect(() => () => { sequence.current++; }, []);
  useLayoutEffect(() => {
    const anchor = pending.current;
    if (!anchor) return;
    pending.current = undefined;
    restore(anchor);
    // Skipped days acquire their actual sizes as they enter the viewport.
    let frames = 0;
    let frame = requestAnimationFrame(settle);
    function settle() {
      if (!anchor) return;
      restore(anchor);
      if (++frames < 6) frame = requestAnimationFrame(settle);
      else pin(undefined);
    }
    return () => cancelAnimationFrame(frame);
  }, [depth]);

  const change = useCallback(async (next: number) => {
    if (next < 0 || next > 3) return;
    const token = ++sequence.current;
    if (next === depth) return;
    const anchor = capture();
    const month = anchor?.date.slice(0, 7);
    if (month && next >= 2) {
      const path = `/academy/signal/${month}.json`;
      await client.prefetchQuery({ queryKey: ["academy", path], queryFn: () => fetchAcademyJson(path), staleTime: Infinity });
    }
    if (sequence.current !== token) return;
    const apply = () => {
      if (sequence.current !== token) return;
      pending.current = anchor;
      flushSync(() => {
        pin(month);
        update({ depth: next });
      });
    };
    if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) return apply();
    const mark = (node?: HTMLElement) => {
      if (node) node.style.viewTransitionName = "signal-anchor";
    };
    mark(anchor?.row);
    const transition = document.startViewTransition(() => {
      apply();
      if (anchor && token === sequence.current) mark(restore(anchor));
    });
    void transition.ready.catch(() => {});
    await transition.finished;
    if (token === sequence.current) {
      document.querySelectorAll<HTMLElement>("[data-signal][style]").forEach(row => row.style.viewTransitionName = "");
    }
  }, [client, depth, update]);

  const gesture = useRef({ last: -Infinity, delta: 0, stepped: false, changing: false });
  useEffect(() => {
    if (isOverlayOpen) return;
    const root = document.querySelector<HTMLElement>("[data-zoom]")!;
    function wheel(e: WheelEvent) {
      if (!(e.metaKey || e.ctrlKey) || document.querySelector("dialog[open]")) return;
      e.preventDefault();
      const g = gesture.current;
      if (!g.changing && e.timeStamp - g.last > 320) {
        g.delta = 0;
        g.stepped = false;
      }
      g.last = e.timeStamp;
      g.delta += e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
      if (!g.stepped && Math.abs(g.delta) >= 32) {
        g.stepped = true;
        g.changing = true;
        void change(depth - Math.sign(g.delta)).finally(() => {
          g.changing = false;
          g.last = performance.now();
        });
      }
    }
    const points = new Map<number, PointerEvent>();
    let start = 0;
    function touch(e: PointerEvent) {
      if (e.pointerType !== "touch") return;
      if (e.type !== "pointerdown" && !points.has(e.pointerId)) return;
      if (e.type === "pointerup" || e.type === "pointercancel") points.delete(e.pointerId);
      else points.set(e.pointerId, e);
      if (points.size !== 2) return;
      const [a, b] = points.values();
      const distance = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      if (e.type === "pointerdown") start = distance;
      else if (Math.abs(distance - start) >= 32) {
        points.clear();
        void change(depth + Math.sign(distance - start));
      }
    }
    const events = ["pointerdown", "pointermove", "pointerup", "pointercancel"] as const;
    events.forEach(type => root.addEventListener(type, touch));
    window.addEventListener("wheel", wheel, { passive: false });
    return () => {
      events.forEach(type => root.removeEventListener(type, touch));
      window.removeEventListener("wheel", wheel);
    };
  }, [change, depth, isOverlayOpen]);
  return { change, pinned };
}
