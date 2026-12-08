import type { SVGProps } from "react";

export function DeckWordmark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} viewBox="96 128 320 284" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect
        x="206"
        y="128"
        width="100"
        height="48"
        rx="12"
        fill="currentColor"
        fillOpacity="0.85"
      />
      <rect x="180" y="188" width="152" height="56" rx="14" fill="currentColor" />
      <path
        d="M128 262L252 227V412H205C194 412 184 406 180 396L128 262ZM260 227L384 262L332 396C328 406 318 412 307 412H260V227Z"
        fill="currentColor"
      />
      <path
        d="M96 364H146M366 364H416"
        stroke="currentColor"
        strokeWidth="12"
        strokeLinecap="round"
        strokeOpacity="0.45"
      />
    </svg>
  );
}
