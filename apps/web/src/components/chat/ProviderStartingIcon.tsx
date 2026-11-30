import { useAtomValue } from "@effect/atom-react";
import {
  type EnvironmentId,
  PROVIDER_DISPLAY_NAMES,
  type ProviderDriverKind,
  type ProviderInstanceId,
} from "@peacock/contracts";
import * as Option from "effect/Option";
import { Atom } from "effect/reactivity";
import type { ReactNode } from "react";

import { brandProviderInstanceEntries, deriveProviderInstanceEntries } from "~/providerInstances";
import { serverEnvironment } from "~/state/server";
import { ProviderInstanceIcon } from "./ProviderInstanceIcon";
import { resolveProviderServiceIcon } from "./providerServiceIcons";
import type { TimelineActivityProvider } from "./timelineActivityProviders";

interface ProviderStartingPresentation {
  readonly driver: ProviderDriverKind;
  readonly displayName: string;
  readonly acpRegistryAgentId: string | undefined;
  readonly acpRegistryIconUrl: string | undefined;
}

// Keyed per instance so provider status pushes don't rerender the live row.
const providerStartingPresentationAtom = Atom.family((key: string) =>
  Atom.make((get): ProviderStartingPresentation | null => {
    const [environmentId, instanceId] = key.split("\u0000") as [string, string];
    const config = get(serverEnvironment.configValueAtom(environmentId as EnvironmentId));
    const provider = config?.providers.find((candidate) => candidate.instanceId === instanceId);
    if (!config || !provider) return null;
    const [entry] = brandProviderInstanceEntries(
      deriveProviderInstanceEntries([provider]),
      config.settings,
    );
    if (!entry) return null;
    const next = {
      driver: entry.driverKind,
      displayName: entry.displayName,
      acpRegistryAgentId: entry.acpRegistryAgentId,
      acpRegistryIconUrl: entry.acpRegistryIconUrl,
    };
    const previous = Option.getOrNull(get.self<ProviderStartingPresentation | null>());
    return previous &&
      previous.driver === next.driver &&
      previous.displayName === next.displayName &&
      previous.acpRegistryAgentId === next.acpRegistryAgentId &&
      previous.acpRegistryIconUrl === next.acpRegistryIconUrl
      ? previous
      : next;
  }).pipe(Atom.withLabel("provider-starting-presentation")),
);

/** The logo of the provider a run is waiting on, shown in place of the thinking icon. */
export function ProviderStartingIcon(props: {
  readonly environmentId: EnvironmentId | null;
  readonly instanceId: ProviderInstanceId | null;
  readonly driver: ProviderDriverKind;
}) {
  const configured = useAtomValue(
    providerStartingPresentationAtom(`${props.environmentId ?? ""}\u0000${props.instanceId ?? ""}`),
  );
  const presentation = configured?.driver === props.driver ? configured : null;
  return (
    <ProviderInstanceIcon
      driverKind={props.driver}
      displayName={
        presentation?.displayName ?? PROVIDER_DISPLAY_NAMES[props.driver] ?? props.driver
      }
      acpRegistryAgentId={presentation?.acpRegistryAgentId}
      acpRegistryIconUrl={presentation?.acpRegistryIconUrl}
      className="z-auto"
      iconClassName="size-4"
    />
  );
}

export function ActivityProviderIcon({
  provider,
  environmentId,
  children,
}: {
  readonly provider: TimelineActivityProvider | undefined;
  readonly environmentId: EnvironmentId;
  readonly children?: ReactNode;
}) {
  if (!provider) return children;
  const service = resolveProviderServiceIcon(provider.driver, provider.model);
  return (
    <span
      data-activity-provider={provider.driver}
      data-activity-provider-service={service?.name}
      className={children === undefined ? "contents" : "inline-flex"}
      aria-hidden
    >
      {children === undefined ? null : <span data-slot="activity-default-icon">{children}</span>}
      <span data-slot="activity-provider-icon" className="hidden">
        {service?.src ? (
          <span
            className="size-4 bg-current mask-contain mask-center mask-no-repeat"
            style={{ maskImage: `url("${service.src}")` }}
          />
        ) : service?.driver ? (
          <ProviderInstanceIcon
            driverKind={service.driver}
            displayName={service.name}
            className="z-auto"
            iconClassName="size-4"
          />
        ) : (
          <ProviderStartingIcon environmentId={environmentId} {...provider} />
        )}
      </span>
    </span>
  );
}
