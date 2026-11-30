import { T, useGT } from "gt-react";
import { PEACOCK_MOBILE_APP_URL } from "../../branding";
import { Button } from "../ui/button";
import { SettingsRow } from "./settingsLayout";
import { useSearchableSetting } from "./settingsSearch";

export function MobileAppSettingsRow() {
  const setting = useSearchableSetting();
  const gt = useGT();
  return (
    <SettingsRow
      {...setting("mobile-app")}
      description={
        PEACOCK_MOBILE_APP_URL
          ? gt("Connect to your server from your phone or tablet.")
          : gt("Build the Peacock mobile app from source to connect from your phone or tablet.")
      }
      control={
        PEACOCK_MOBILE_APP_URL ? (
          <Button
            size="sm"
            variant="outline"
            render={<a href={PEACOCK_MOBILE_APP_URL} target="_blank" rel="noreferrer noopener" />}
          >
            <T>Download Peacock</T>
          </Button>
        ) : null
      }
    />
  );
}
