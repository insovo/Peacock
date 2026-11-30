import { PEACOCK_MARK_PATHS, PEACOCK_MARK_VIEW_BOX } from "@peacock/shared/peacockBrand";
import type { ColorValue } from "react-native";
import Svg, { Path } from "react-native-svg";
import { withUniwind } from "uniwind";

const ThemedPath = withUniwind(Path);

export function PeacockMark(props: {
  readonly height: number;
  readonly color?: ColorValue;
  readonly colorClassName?: string;
}) {
  return (
    <Svg height={props.height} width={props.height * (1269 / 923)} viewBox={PEACOCK_MARK_VIEW_BOX}>
      {PEACOCK_MARK_PATHS.map((data) => (
        <ThemedPath
          key={data}
          d={data}
          color={props.color}
          colorClassName={props.colorClassName}
          fill="currentColor"
        />
      ))}
    </Svg>
  );
}
