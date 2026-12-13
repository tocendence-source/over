// The fixed header hides the last strip of the cover at the Projects anchor.
export function observeCover(cover: HTMLElement, onChange: (visible: boolean) => void) {
  const header = document.querySelector("header")!;
  let observer: IntersectionObserver | undefined;
  const resize = new ResizeObserver(() => {
    observer?.disconnect();
    observer = new IntersectionObserver(
      ([entry]) => onChange(entry.isIntersecting),
      { rootMargin: "-" + (header.offsetHeight + 1) + "px 0px 0px" },
    );
    observer.observe(cover);
  });
  resize.observe(header);
  return () => {
    resize.disconnect();
    observer?.disconnect();
  };
}
