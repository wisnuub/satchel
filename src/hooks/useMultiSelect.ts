import { useState, useCallback } from 'react';
import type { SteamInventoryItem } from '../types/steam';

export function useMultiSelect() {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [active, setActive] = useState(false);

  const toggle = useCallback((assetId: string) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(assetId)) { next.delete(assetId); }
      else { next.add(assetId); }
      if (next.size === 0) setActive(false);
      return next;
    });
  }, []);

  const enter = useCallback((assetId: string) => {
    setActive(true);
    setSelected(new Set([assetId]));
  }, []);

  const clear = useCallback(() => {
    setSelected(new Set());
    setActive(false);
  }, []);

  const isSelected = useCallback((assetId: string) => selected.has(assetId), [selected]);

  return { selected, active, toggle, enter, clear, isSelected, count: selected.size };
}
