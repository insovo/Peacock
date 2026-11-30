import { updatePreferences } from "../../persistence/imperative";

export async function optOutOfConnectOnboarding(accountId: string): Promise<void> {
  await updatePreferences((current) => {
    const optedOut = current.connectOnboardingOptOutAccounts ?? [];
    return optedOut.includes(accountId)
      ? {}
      : { connectOnboardingOptOutAccounts: [...optedOut, accountId] };
  });
}
