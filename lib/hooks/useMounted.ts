"use client";

import { useSyncExternalStore, useCallback } from "react";

/**
 * Returns true if the component is mounted on the client.
 * Uses useSyncExternalStore to avoid hydration mismatches.
 * 
 * This is the recommended pattern for client-side only effects
 * that need to detect when hydration is complete.
 */
export function useMounted(): boolean {
  return useSyncExternalStore(
    // subscribe: no-op since we only care about the initial mount
    useCallback(() => () => {}, []),
    // getSnapshot: return true on client
    () => true,
    // getServerSnapshot: return false on server
    () => false
  );
}