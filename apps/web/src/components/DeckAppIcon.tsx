// The production icon, as GitHub shows the Deck Code app, whatever this build's channel.
import appIconUrl from "../../../../assets/prod/deck-black-web-apple-touch-180.png";

export function DeckAppIcon(props: { readonly className?: string }) {
  return <img src={appIconUrl} alt="" className={props.className} />;
}

/** Transparent-background Deck Code ship mark for inline headings. */
export function DeckLogoMark(props: { readonly className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="84 116 344 308"
      fill="none"
      aria-hidden="true"
      className={props.className}
    >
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
        d="M128 262L256 226L384 262L332 396C328 406 318 412 307 412H205C194 412 184 406 180 396L128 262Z"
        fill="currentColor"
      />
      <path d="M256 226V412" stroke="var(--background)" strokeWidth="8" strokeLinecap="round" />
      <path
        d="M96 364H146"
        stroke="currentColor"
        strokeWidth="12"
        strokeLinecap="round"
        strokeOpacity="0.45"
      />
      <path
        d="M366 364H416"
        stroke="currentColor"
        strokeWidth="12"
        strokeLinecap="round"
        strokeOpacity="0.45"
      />
    </svg>
  );
}
