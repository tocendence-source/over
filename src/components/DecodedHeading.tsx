import { useEffect, useRef } from "react";

const symbols = "X7F0#A35ZK2H8R9+E4";
const slim = "/1!:|";

export function DecodedHeading({ children }: { children: string }) {
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const node = heading.current!;
    const letters = Array.from(node.querySelectorAll<HTMLSpanElement>("span > span"));
    let timer = 0;
    let armed = true;

    function clear() {
      window.clearTimeout(timer);
      for (const letter of letters) {
        delete letter.dataset.glyph;
        delete letter.dataset.lock;
      }
      node.classList.remove("decoding");
    }

    function decode() {
      const start = performance.now();
      const step = Math.min(54, 520 / letters.length);
      node.classList.add("decoding");
      function tick() {
        const elapsed = performance.now() - start;
        if (document.documentElement.dataset.motion !== "full" || elapsed > 250 + letters.length * step) {
          clear();
          return;
        }
        letters.forEach((letter, i) => {
          const age = elapsed - 150 - i * step;
          if (age < 0) {
            const pool = /[iljrtf]/.test(letter.textContent!) ? slim : symbols;
            letter.dataset.glyph = pool[Math.floor(Math.random() * pool.length)];
          } else {
            delete letter.dataset.glyph;
            if (age < 95) letter.dataset.lock = "";
            else delete letter.dataset.lock;
          }
        });
        timer = window.setTimeout(tick, 48);
      }
      tick();
    }

    // Only replay after scrolling back above the entire heading.
    const observer = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1];
      if (!entry.isIntersecting) {
        armed = entry.boundingClientRect.top > 0;
        clear();
      } else if (armed) {
        armed = false;
        if (document.documentElement.dataset.motion === "full") decode();
      }
    });
    observer.observe(node);
    return () => {
      observer.disconnect();
      clear();
    };
  }, [children]);

  return (
    <h2 className="decode" ref={heading} aria-label={children}>
      <span aria-hidden="true">
        {Array.from(children, (char, index) => (char === " " ? " " : <span key={index}>{char}</span>))}
      </span>
    </h2>
  );
}
