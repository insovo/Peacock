import { makeSecretProviderDefinitionRegistry } from "@peacock/secret-provider-core/shared/definition";
import * as OnePassword from "@peacock/secret-provider-onepassword/shared/definition";

export const builtInSecretProviderDefinitions = makeSecretProviderDefinitionRegistry([
  OnePassword.definition,
]);
