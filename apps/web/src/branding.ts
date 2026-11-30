import type { DesktopAppBranding } from "@peacock/contracts";
import { peacockReleaseRepository } from "@peacock/shared/cliRelease";
import { configuredPeacockUrl } from "@peacock/shared/connectAuth";
import { PEACOCK_NAME } from "@peacock/shared/peacockBrand";
import {
  formatAppDisplayName,
  resolveHostedAppChannelLabel,
  resolveWebAppStageLabel,
} from "./branding.logic";

function readInjectedDesktopAppBranding(): DesktopAppBranding | null {
  if (typeof window === "undefined") {
    return null;
  }

  return window.desktopBridge?.getAppBranding() ?? null;
}

const injectedDesktopAppBranding = readInjectedDesktopAppBranding();
const hostedAppChannel = import.meta.env.VITE_HOSTED_APP_CHANNEL?.trim().toLowerCase();

export const HOSTED_APP_CHANNEL =
  hostedAppChannel === "latest" || hostedAppChannel === "nightly" ? hostedAppChannel : null;
export const HOSTED_APP_CHANNEL_LABEL = resolveHostedAppChannelLabel(HOSTED_APP_CHANNEL);
export const APP_BASE_NAME = injectedDesktopAppBranding?.baseName ?? PEACOCK_NAME;
export const APP_STAGE_LABEL =
  injectedDesktopAppBranding?.stageLabel ??
  resolveWebAppStageLabel({
    hostedAppChannel: HOSTED_APP_CHANNEL,
    development: import.meta.env.DEV,
  });
export const APP_DISPLAY_NAME =
  injectedDesktopAppBranding?.displayName ??
  formatAppDisplayName({ baseName: APP_BASE_NAME, stageLabel: APP_STAGE_LABEL });
export const APP_VERSION = import.meta.env.APP_VERSION || "0.0.0";
export const PEACOCK_SITE_URL = configuredPeacockUrl(import.meta.env.VITE_PEACOCK_SITE_URL);
export const PEACOCK_RELEASE_REPOSITORY = peacockReleaseRepository(
  import.meta.env.VITE_PEACOCK_RELEASE_REPOSITORY,
);
export const PEACOCK_MOBILE_APP_URL = configuredPeacockUrl(
  import.meta.env.VITE_PEACOCK_MOBILE_APP_URL,
);
