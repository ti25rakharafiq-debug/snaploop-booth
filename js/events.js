const registry = new Map();

export function on(event, handler) {
  if (typeof handler !== "function") return () => {};
  if (!registry.has(event)) registry.set(event, new Set());
  registry.get(event).add(handler);
  return () => off(event, handler);
}

export function off(event, handler) {
  const set = registry.get(event);
  if (!set) return;
  set.delete(handler);
  if (!set.size) registry.delete(event);
}

export function emit(event, payload) {
  const set = registry.get(event);
  if (!set) return;
  [...set].forEach((handler) => {
    const report = (err) => console.error(`[events] listener "${event}" gagal:`, err);
    try {
      const result = handler(payload);
      if (result && typeof result.then === "function") result.then(undefined, report);
    } catch (err) {
      report(err);
    }
  });
}
