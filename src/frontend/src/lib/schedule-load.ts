export function scheduleLoad(load: () => Promise<void>) {
  let cancelled = false;
  queueMicrotask(() => {
    if (!cancelled) void load();
  });
  return () => {
    cancelled = true;
  };
}
