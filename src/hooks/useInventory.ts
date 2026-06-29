import { useState, useCallback } from 'react';
import { fetchInventory } from '../api/steam';
import type { SteamInventoryItem } from '../types/steam';

export function useInventory(steamId: string, appId: number) {
  const [items, setItems] = useState<SteamInventoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!steamId) { setError('No Steam ID set'); return; }
    setLoading(true);
    setError(null);
    try {
      const data = await fetchInventory(steamId, appId);
      setItems(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load inventory');
    } finally {
      setLoading(false);
    }
  }, [steamId, appId]);

  return { items, loading, error, load };
}
