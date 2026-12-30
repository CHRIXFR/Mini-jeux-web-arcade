export function createLifecycle() {
  const cleanups = new Set();
  const add = (cleanup) => {
    if (typeof cleanup !== 'function') return cleanup;
    cleanups.add(cleanup);
    return () => cleanups.delete(cleanup);
  };
  return {
    add,
    listen(target, type, listener, options) {
      target.addEventListener(type, listener, options);
      return add(() => target.removeEventListener(type, listener, options));
    },
    interval(callback, delay) {
      const id = window.setInterval(callback, delay);
      return add(() => window.clearInterval(id));
    },
    timeout(callback, delay) {
      const id = window.setTimeout(callback, delay);
      return add(() => window.clearTimeout(id));
    },
    animationFrame(callback) {
      const id = window.requestAnimationFrame(callback);
      return add(() => window.cancelAnimationFrame(id));
    },
    cleanup() {
      [...cleanups].reverse().forEach((cleanup) => {
        try {
          cleanup();
        } catch (_error) {}
      });
      cleanups.clear();
    },
    destroy() {
      this.cleanup();
    },
  };
}
