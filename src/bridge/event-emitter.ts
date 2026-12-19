type EventCallback = (...args: unknown[]) => void;

export function createEventEmitter() {
  const listeners = new Map<string, Set<EventCallback>>();

  function addListener(event: string, cb: EventCallback): () => void {
    if (!listeners.has(event)) listeners.set(event, new Set());
    listeners.get(event)!.add(cb);
    return () => {
      listeners.get(event)?.delete(cb);
    };
  }

  function emit(event: string, ...args: unknown[]) {
    listeners.get(event)?.forEach((cb) => cb(...args));
  }

  return { addListener, emit };
}
