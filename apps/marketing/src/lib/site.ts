import { peacockReleaseRepository } from "@peacock/shared/cliRelease";

const repository = peacockReleaseRepository(process.env.PEACOCK_RELEASE_REPOSITORY);
export const GITHUB_REPOSITORY_URL = repository ? `https://github.com/${repository}` : null;
