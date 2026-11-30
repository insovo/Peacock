# AUR packaging

This directory contains the `peacock-bin` and `peacock-nightly-bin` package
templates. Both repackage Peacock's x86_64 and ARM64 AppImages from GitHub Releases.

## Publishing

Set the GitHub repository variables `PEACOCK_RELEASE_REPOSITORY` and
`PEACOCK_PUBLISH_AUR=true`, and set `AUR_SSH_PRIVATE_KEY` to a key authorized for
the Peacock AUR packages. The release workflow can then publish either package
after a GitHub release. You can also run the workflow manually for a specific tag.
The release script fills in the selected template from GitHub release metadata,
builds it for the host architecture, and regenerates `.SRCINFO`.

To validate a release on Arch Linux:

```bash
sudo pacman -Syu --needed base-devel github-cli jq namcap
PEACOCK_RELEASE_REPOSITORY=OWNER/REPOSITORY RELEASE_TAG=v0.1.11 \
  packaging/aur/scripts/release.sh
```

Authenticate `gh` first. The script publishes only when `AUR_SSH_PRIVATE_KEY` is set.
