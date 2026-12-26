// localStorage that may be blocked, full or hold nonsense. Then the game goes on, and forgets.

export interface Store {
  /** What was kept under this name by this version, or undefined. */
  read(name: string, version: number): unknown;
  write(name: string, version: number, data: unknown): void;
}

const PREFIX = 'dark-revolution:';

export function openStore(storage: () => Pick<Storage, 'getItem' | 'setItem'> = () => localStorage): Store {
  return {
    read(name, version) {
      try {
        const kept = JSON.parse(storage().getItem(PREFIX + name) ?? 'null');
        return kept?.version === version ? kept.data : undefined;
      } catch {
        return undefined;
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
