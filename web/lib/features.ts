"use client";
import { useQuery } from "@tanstack/react-query";
import type { Features } from "@shared/types";
import { api } from "./api";

// Server feature flags. Unknown (loading, old server, offline) = everything off.
export function useFeatures(): Partial<Features> {
  return useQuery({ queryKey: ["features"], queryFn: api.features, staleTime: 60_000, retry: 1 }).data ?? {};
}
