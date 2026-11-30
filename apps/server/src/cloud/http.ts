import { EnvironmentHttpApi, EnvironmentHttpForbiddenError } from "@peacock/contracts";
import * as Effect from "effect/Effect";
import * as HttpApiBuilder from "effect/http-api/HttpApiBuilder";

export const layer = HttpApiBuilder.group(EnvironmentHttpApi, "connect", (handlers) => {
  const unavailable = () =>
    Effect.fail(
      new EnvironmentHttpForbiddenError({ message: "Peacock Connect has been removed." }),
    );
  return handlers
    .handleRaw("linkProof", unavailable)
    .handleRaw("relayConfig", unavailable)
    .handleRaw("linkState", unavailable)
    .handleRaw("checkReachability", unavailable)
    .handleRaw("unlink", unavailable)
    .handleRaw("preferences", unavailable)
    .handleRaw("liveActivityPreference", unavailable)
    .handleRaw("health", unavailable)
    .handleRaw("t3MintCredential", unavailable);
});
