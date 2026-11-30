import { PEACOCK_MARK_PATHS, PEACOCK_MARK_VIEW_BOX } from "@peacock/shared/peacockBrand";
import type { SVGProps } from "react";

export function PeacockMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} viewBox={PEACOCK_MARK_VIEW_BOX} fill="currentColor" aria-hidden>
      {PEACOCK_MARK_PATHS.map((data) => (
        <path key={data} d={data} />
      ))}
    </svg>
  );
}
