import { useQuery } from "@tanstack/react-query";
import type { PlaybookSet, SignalIndex, SignalMonth, TeamStats } from "./types";

export async function fetchAcademyJson<T>(path: string): Promise<T> {
  const response = await fetch(path);
  if (response.status !== 200) throw new Error(`${path}: HTTP ${response.status}`);
  return response.json();
}

function useAcademy<T>(path: string | null) {
  return useQuery({
    queryKey: ["academy", path],
    queryFn: () => fetchAcademyJson<T>(path!),
    enabled: path !== null,
    staleTime: Infinity,
    retry: 1,
  });
}

export function useSignalIndex() {
  return useAcademy<SignalIndex>("/academy/signal/index.json");
}

export function useSignalMonth(month: string | null) {
  return useAcademy<SignalMonth>(month === null ? null : `/academy/signal/${month}.json`);
}

export function useTeamStats() {
  return useAcademy<TeamStats>("/academy/team.json");
}

export function usePlaybooks(enabled = true) {
  return useAcademy<PlaybookSet>(enabled ? "/academy/playbooks.json" : null);
}
