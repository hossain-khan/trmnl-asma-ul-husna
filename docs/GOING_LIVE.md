# Prepare Asma ul Husna for the marketplace

## Release requirements

- Record editorial sign-off on the [bundled names and rendered Arabic](../resources/names-data/README.md), including the source and terms for the snapshot wording.
- The production Worker serves [asma-ul-husna.trmnl.us](https://asma-ul-husna.trmnl.us) and uses the `TRMNL_ASMA_UL_HUSNA` namespace configured in [wrangler.toml](../wrangler.toml). For a separate deployment, use a dedicated KV namespace. Keep `ALLOW_DEV_PREVIEW` and `SHOW_DEBUG_INSPECTOR` disabled in production.
- In the [TRMNL developer portal](https://trmnl.com/plugins/my/new), create a development instance. Use **Asma ul-Husna** as the name, **The 99 Beautiful Names of Allah** as the description, [the marketplace PNG](../assets/icon.png) as the icon, and leave screen padding enabled. Use a supported refresh interval of 15 minutes so viewers can refresh near local midnight. Run `npm run register:print` to print the six endpoint URLs for the production domain.
- Store the TRMNL Client ID as `TRMNL_CLIENT_ID` and a random `SESSION_SECRET` in the Worker's runtime secrets. Generate a new session secret with `openssl rand -hex 32` for initial setup. Verify the public health, setup, and support URLs.

## Development instance and hardware checklist

1. Install from My Plugins and save a fresh instance. Confirm that its first display uses a shuffled name, rotating artwork, transliteration, and a short gloss.
2. Add the four layouts to a playlist. Check Arabic joins and diacritics, contrast, and pattern lines on a one-bit device. Check supported portrait and color hardware where available. Use the [automated screenshots](../tests/LAYOUT_TESTS.md) to cover the remainder of the device matrix.
3. Open **Configure**, pin each pattern, and try Arabic-only and all text enabled. Check the live settings preview, then click **Save & Refresh on TRMNL**. Verify that a fresh Full preview shows the saved artwork and text. Confirm that order changes preserve today's name and take effect the next local day.
4. Confirm that `/markup` completes under 2 seconds against the deployed Worker and that TRMNL loads both artwork sizes. Check a refresh after a skipped day. Uninstall and confirm its installation, lookup, and diagnostic keys are gone from KV.

## Review package

Record a short install-to-display walkthrough from the development instance. Show the four views, open Configure, switch patterns, hide or show supporting text, save, and show the refreshed device. The development instance does not need an additional plugin account.

From My Plugins, submit the tested plugin for review and use the account owner's email to send the following after filling in the deployment details. Follow [TRMNL’s release guide](https://docs.trmnl.com/go/plugin-marketplace/going-live).

**Subject** Public plugin submission - Asma ul Husna

> Hi TRMNL team,
>
> Please review Asma ul Husna for the public marketplace.
>
> Plugin ID: [TRMNL plugin ID]
> Owner email: [TRMNL owner account email]
> Demo: [install-to-display recording]
>
> Asma ul Husna gives viewers a quiet way to reflect on one of the 99 Names of Allah each day. The Arabic name is framed in original geometric artwork, and viewers can choose how much supporting text to show.
>
> You can install the development instance in TRMNL, add it to a playlist, and open Configure to change the artwork or displayed text. No separate plugin login is required.
>
> Promotion: [owner’s release-sharing plans]
>
> Thank you,
> [owner name]
