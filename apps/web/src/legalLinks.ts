import { PEACOCK_SITE_URL } from "./branding";

export const PRIVACY_POLICY_URL = PEACOCK_SITE_URL
  ? new URL("/privacy-policy", PEACOCK_SITE_URL).href
  : undefined;
