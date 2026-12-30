# FreeLens extensions

In FreeLens 2.x, set **Extension Marketplace Index** to

    https://raw.githubusercontent.com/sphr2k/freelens-extensions/main/marketplace/extensions.json

Leave **Extension Registry** unchanged. In Marketplace, install **Restart Window**.
Clear the custom index to return to the official catalog.

## Restart Window

Set **Preferences → Extensions → freelens-restart-window → Restart lookback**. Choose a preset, Always, Never, or Custom (1–525600 minutes, then Apply). FreeLens saves this setting across clusters.

Hides the orange restart outline for ready containers with the selected uptime (24 hours by default). The counter and tooltips stay intact. This temporary workaround reads React internals and may stop working after a FreeLens update. See [source](restart-window/) and run `node test.mjs` for the simulated row tests.

## Catalog

The daily workflow merges [FreeLens Marketplace v1](https://github.com/freelensapp/freelens-marketplace/tree/v1) with local.json. Upstream icons are omitted. The combined index retains per-package hashes but is unsigned. FreeLens cannot authenticate the original list or its provenance claims through this custom feed. Use the official index for signed catalog updates.

To rebuild, run `python3 sync.py /path/to/upstream/extensions.json`. Bump the version in restart-window/package.json when changing the package. On push to main, GitHub Actions publishes new versions as [release assets](https://github.com/sphr2k/freelens-extensions/releases), downloads the public archive, checks every packaged file against source, then updates the catalog and SHA-256.
