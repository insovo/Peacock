import { DpopProof } from "@peacock/client-runtime/relay";

import { loadOrCreateProofKey } from "./dpop";

export const layerDpopSigner = DpopProof.layerSigner({
  keyStore: "indexed-db",
  loadOrCreateKey: loadOrCreateProofKey(),
});
