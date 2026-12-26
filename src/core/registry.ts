// A list of things looked up by id. Adding one is a file and a line in the list.

export interface Registry<T> {
  /** Throws if there is none, and says which there are. */
  get(id: string): T;
  has(id: string): boolean;
  readonly all: readonly T[];
}

export function registry<T extends { id: string }>(what: string, all: readonly T[]): Registry<T> {
  const byId = new Map<string, T>();
  for (const item of all) {
    if (byId.has(item.id)) throw new Error(`Two of ${what} are called "${item.id}"`);
    byId.set(item.id, item);
  }
  return {
    all,
    has: (id) => byId.has(id),
    get(id) {
      const found = byId.get(id);
      if (!found) throw new Error(`No ${what} "${id}". There are: ${[...byId.keys()].join(', ')}`);
      return found;
    },
  };
}
