// Typed events. The game sends every sim event and every menu event through one of these; the audio listens.

export interface Bus<E extends { type: string }> {
  /** Gives back a function that stops listening. */
  on<K extends E['type']>(type: K, listener: (event: Extract<E, { type: K }>) => void): () => void;
  onAny(listener: (event: E) => void): () => void;
  emit(event: E): void;
}

export function createBus<E extends { type: string }>(): Bus<E> {
  const listeners = new Set<(event: E) => void>();
  const onAny = (listener: (event: E) => void) => {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  };
  return {
    onAny,
    on: (type, listener) => onAny((event) => event.type === type && listener(event as Parameters<typeof listener>[0])),
    emit: (event) => [...listeners].forEach((listener) => listener(event)),
  };
}
