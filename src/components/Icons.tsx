export function Arrow({
  direction = "up-right",
}: {
  direction?: "up-right" | "down" | "up" | "right" | "left";
}) {
  return (
    <svg
      className={"arrow " + direction}
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <path d="M2 12h19m-8-8 8 8-8 8" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <h1 className="wordmark">
      <span className="sr-only">Over</span>
      <svg viewBox="0 0 570 153" fill="currentColor" aria-hidden="true">
        <path
          fillRule="evenodd"
          d="M76 0C31 0 0 31 0 76.5S31 153 76 153s76-31 76-76.5S121 0 76 0Zm0 34c22 0 35 16 35 42.5S98 119 76 119 41 103 41 76.5 54 34 76 34Z"
        />
        <path d="M143 3h44l32 104L251 3h43l-51 147h-49Z" />
        <path d="M302 3h114v33h-74v23h69v32h-69v26h75v33H302Z" />
        <path
          fillRule="evenodd"
          d="M429 3h73c38 0 60 18 60 50 0 21-10 36-29 44l37 53h-47l-31-47h-23v47h-40Zm40 33v36h31c14 0 21-7 21-18s-7-18-21-18Z"
        />
      </svg>
    </h1>
  );
}
