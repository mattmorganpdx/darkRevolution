// localStorage that may be blocked, full or hold nonsense. Then the game goes on, and forgets.

export interface Store {
  /** What was kept under this name, and by which version of it. Null if there is nothing. */
  read(name: string): { version: number; data: unknown } | null;
  write(name: string, version: number, data: unknown): void;
}

const PREFIX = 'dark-revolution:';

export function openStore(storage: () => Pick<Storage, 'getItem' | 'setItem'> = () => localStorage): Store {
  return {
    read(name) {
      try {
        const kept = JSON.parse(storage().getItem(PREFIX + name) ?? 'null');
        return isRecord(kept) && typeof kept.version === 'number' ? { version: kept.version, data: kept.data } : null;
      } catch {
        return null;
      }
    },
    write(name, version, data) {
      try {
        storage().setItem(PREFIX + name, JSON.stringify({ version, data }));
      } catch {
        // Blocked or full.
      }
    },
  };
}

export const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
