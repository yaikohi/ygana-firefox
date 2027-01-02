# Install, update, or uninstall Ygana from a release

Ygana's Firefox releases are published on [GitHub Releases](https://github.com/yaikohi/ygana/releases). Each release provides a signed Firefox build, an unsigned build, a source archive, and checksums; the [artifact reference](../reference/build-artifacts-and-commands.md#artifacts) is the canonical list of release files and their meanings. Chrome is currently installed from a local build; see [Install Ygana in Chrome](install-in-chrome.md).

## Install

1. Open the [latest release](https://github.com/yaikohi/ygana/releases/latest).
2. Download `ygana-<version>-firefox.xpi`, `ygana-<version>-firefox.zip`, `ygana-<version>-sources.zip`, and `SHA256SUMS` into the same directory.

   Note: the `v0.1.0` release was tagged before the artifact rename, so its assets still use the former `ygana-firefox-0.1.0-*` names (for example `ygana-firefox-0.1.0-firefox.xpi`). Download the exact filenames shown on that release; releases from the next tag onward use the `ygana-<version>-*` names above.
3. Verify the downloads:
   ```sh
   sha256sum -c SHA256SUMS
   ```
4. In Firefox, open `about:addons`, click the gear menu, choose **Install Add-on From File…**, and select `ygana-<version>-firefox.xpi`. Confirm the installation.
5. Pin or show the Ygana toolbar button if it is not visible in the toolbar.

The `.xpi` is signed through AMO's unlisted channel; it is installed permanently by Firefox without disabling extension verification. The `-firefox.zip` is the unsigned build for development and CI. The `-sources.zip` is the source archive uploaded alongside AMO signing.

For a temporary development install, use `about:debugging#/runtime/this-firefox` and load `.output/firefox-mv3/manifest.json` from a checkout instead. For Chrome, build with `task build:chrome` or `task package:chrome` and follow [Install Ygana in Chrome](install-in-chrome.md).

## Update

Manual updates use the same steps as installation: download the newer signed `.xpi` and install it from `about:addons`. Firefox replaces the existing Ygana installation while keeping its stored per-site and appearance settings. There is no automatic update channel yet.

## Uninstall

Open `about:addons`, find **Ygana**, open its menu, and choose **Remove**.

## Related

- [Install Ygana in Chrome](install-in-chrome.md)
- [Cut a release](cut-a-release.md)
- [Build artifacts and commands](../reference/build-artifacts-and-commands.md)
