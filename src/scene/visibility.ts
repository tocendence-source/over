// The fixed header hides the last strip of the cover at the Projects anchor.
export function observeCover(cover: HTMLElement, onChange: (visible: boolean) => void) {
  const header = document.querySelector("header")!;
  let observer: IntersectionObserver | undefined;
  let stopped = false;
  const resize = new ResizeObserver(() => {
    if (stopped) return;
    observer?.disconnect();
    observer = new IntersectionObserver(
      (entries, source) => {
        // A disconnected observer may still deliver an already queued entry.
        if (source !== observer) return;
        const current = entries[entries.length - 1];
        if (!current) return;
        const { width, height } = current.intersectionRect;
        onChange(current.isIntersecting && width > 0 && height > 0);
      },
      // isIntersecting is already true at edge contact. A small positive
      // threshold notifies us again when the cover gains visible area.
      { rootMargin: "-" + (header.offsetHeight + 1) + "px 0px 0px", threshold: Number.EPSILON },
    );
    observer.observe(cover);
  });
  resize.observe(header);
  return () => {
    stopped = true;
    resize.disconnect();
    const current = observer;
    observer = undefined;
    current?.disconnect();
  };
}
