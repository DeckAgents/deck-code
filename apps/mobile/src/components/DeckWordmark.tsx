import type { ColorValue } from "react-native";
import Svg, { Path, Rect } from "react-native-svg";
import { withUniwind } from "uniwind";

const ThemedPath = withUniwind(Path);
const ThemedRect = withUniwind(Rect);

export function DeckWordmark(props: {
  readonly height: number;
  readonly color?: ColorValue;
  readonly colorClassName?: string;
}) {
  const aspectRatio = 320 / 284;
  return (
    <Svg
      accessibilityLabel="Deck"
      height={props.height}
      width={props.height * aspectRatio}
      viewBox="96 128 320 284"
    >
      <ThemedRect
        x="206"
        y="128"
        width="100"
        height="48"
        rx="12"
        color={props.color}
        colorClassName={props.colorClassName}
        fill="currentColor"
        fillOpacity={0.85}
      />
      <ThemedRect
        x="180"
        y="188"
        width="152"
        height="56"
        rx="14"
        color={props.color}
        colorClassName={props.colorClassName}
        fill="currentColor"
      />
      <ThemedPath
        d="M128 262L252 227V412H205C194 412 184 406 180 396L128 262ZM260 227L384 262L332 396C328 406 318 412 307 412H260V227Z"
        color={props.color}
        colorClassName={props.colorClassName}
        fill="currentColor"
      />
      <ThemedPath
        d="M96 364H146M366 364H416"
        color={props.color}
        colorClassName={props.colorClassName}
        stroke="currentColor"
        strokeWidth={12}
        strokeLinecap="round"
        strokeOpacity={0.45}
      />
    </Svg>
  );
}
