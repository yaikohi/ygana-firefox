interface PageObserver {
  start(): void;
  stop(): void;
}

interface PageObserverOptions {
  isOwnedNode?: (node: Node) => boolean;
}

export function createPageObserver(
  processRoots: (roots: Node[]) => Promise<void>,
  options: PageObserverOptions = {},
): PageObserver {
  const isOwnedNode = options.isOwnedNode ?? (() => false);
  const isOwned = (node: Node): boolean => {
    let current: Node | null = node;
    while (current) {
      if (isOwnedNode(current)) return true;
      current = current.parentNode;
    }
    return false;
  };
  const pending = new Set<Node>();
  let observer: MutationObserver | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let flushing = false;

  function schedule(): void {
    if (timer !== undefined) return;
    timer = setTimeout(() => {
      timer = undefined;
      void flush();
    }, 250);
  }

  async function flush(): Promise<void> {
    if (flushing) {
      schedule();
      return;
    }
    flushing = true;
    const roots = [...pending];
    pending.clear();
    try {
      if (roots.length > 0) await processRoots(roots);
    } catch (err) {
      console.warn("[ygana]", err);
    } finally {
      flushing = false;
      if (pending.size > 0) schedule();
    }
  }

  return {
    start() {
      if (observer) return;
      observer = new MutationObserver((mutations) => {
        let changed = false;
        for (const mutation of mutations) {
          if (isOwned(mutation.target)) continue;
          if (mutation.type === "characterData") {
            pending.add(mutation.target);
            changed = true;
          } else {
            for (const node of mutation.addedNodes) {
              if (isOwned(node)) continue;
              pending.add(node);
              changed = true;
            }
          }
        }
        if (changed) schedule();
      });
      observer.observe(document.documentElement, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    },
    stop() {
      observer?.disconnect();
      observer = null;
      clearTimeout(timer);
      timer = undefined;
      pending.clear();
    },
  };
}
