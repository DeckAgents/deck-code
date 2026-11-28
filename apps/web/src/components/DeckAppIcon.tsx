// The production icon, as GitHub shows the Deck Code app, whatever this build's channel.
import appIconUrl from "../../../../assets/prod/deck-black-web-apple-touch-180.png";

export function DeckAppIcon(props: { readonly className?: string }) {
  return <img src={appIconUrl} alt="" className={props.className} />;
}
