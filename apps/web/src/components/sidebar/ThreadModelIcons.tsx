import {
  compactThreadModelHistory,
  resolveThreadModelBrand,
  usesThreadModelIcons,
} from "@peacock/client-runtime/state/models";
import { ProviderDriverKind, type ThreadModelIdentity } from "@peacock/contracts";
import { BrainIcon } from "lucide-react";

import { cn } from "~/lib/utils";
import { ProjectFavicon, type ProjectFaviconProject } from "../ProjectFavicon";
import { ProviderInstanceIcon } from "../chat/ProviderInstanceIcon";
import { providerServiceIcon } from "../chat/providerServiceIcons";

function ThreadModelGlyph({ model }: { readonly model: string }) {
  const brand = resolveThreadModelBrand(model);
  const service = brand === undefined ? undefined : providerServiceIcon(brand);
  if (service?.src) {
    return (
      <span
        className="size-3 bg-current mask-contain mask-center mask-no-repeat"
        style={{ maskImage: `url("${service.src}")` }}
      />
    );
  }
  const driver =
    brand === "anthropic"
      ? ProviderDriverKind.make("claudeAgent")
      : brand === "cursor"
        ? ProviderDriverKind.make("cursor")
        : service?.driver;
  return driver ? (
    <ProviderInstanceIcon
      driverKind={driver}
      displayName={service?.name ?? "Cursor"}
      className="z-auto"
      iconClassName="size-3"
    />
  ) : (
    <BrainIcon className="size-3 text-icon-muted" aria-hidden />
  );
}

export function ThreadModelIcons({
  models,
  expanded = false,
  className,
}: {
  readonly models: ReadonlyArray<ThreadModelIdentity>;
  readonly expanded?: boolean;
  readonly className?: string | undefined;
}) {
  const visible = expanded ? models : compactThreadModelHistory(models);
  const hidden = models.length - visible.length;
  const names = models.map(({ model }) => model).join(", ");
  return (
    <span
      className={cn(
        "isolate inline-flex shrink-0 items-center",
        expanded ? "flex-wrap gap-1" : "-space-x-1",
        className,
      )}
      role={names ? "img" : undefined}
      aria-label={names || undefined}
      aria-hidden={!names || undefined}
      data-slot="thread-model-icons"
    >
      {visible.length === 0 ? (
        <BrainIcon aria-hidden className="size-4 text-icon-muted" />
      ) : (
        visible.map(({ instanceId, model }) => (
          <span
            key={JSON.stringify([instanceId, model])}
            className="relative inline-flex size-[1.125rem] shrink-0 items-center justify-center rounded-full border border-sidebar bg-muted text-foreground"
            data-model={model}
          >
            <ThreadModelGlyph model={model} />
          </span>
        ))
      )}
      {hidden > 0 ? (
        <span className="relative inline-flex h-[1.125rem] min-w-5 items-center justify-center rounded-full border border-sidebar bg-muted px-0.5 text-4xs tabular-nums text-muted-foreground">
          +{hidden}
        </span>
      ) : null}
    </span>
  );
}

export function ThreadProjectIcon({
  project,
  models,
  className,
}: {
  readonly project: ProjectFaviconProject | null;
  readonly models: ReadonlyArray<ThreadModelIdentity>;
  readonly className?: string;
}) {
  if (project && !usesThreadModelIcons(project)) {
    return <ProjectFavicon project={project} className={cn("size-4 shrink-0", className)} />;
  }
  return <ThreadModelIcons models={models} className={className} />;
}
