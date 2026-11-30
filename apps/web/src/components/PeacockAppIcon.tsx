// The production icon, as GitHub shows the Peacock app, whatever this build's channel.
import appIconUrl from "../../../../assets/prod/peacock-web-apple-touch-180.png";

export function PeacockAppIcon(props: { readonly className?: string }) {
  return <img src={appIconUrl} alt="" className={props.className} />;
}
