# SmartPOS - Point of Sale

SmartPOS is a free, open-source desktop Point of Sale application for small and medium businesses, built with [Tauri](https://v2.tauri.app), [Svelte](https://svelte.dev) and [PouchDB](https://pouchdb.com).

Features include POS sales, purchases, products with units and variants, customers and suppliers, gift cards, expenses, stock keeping, cash registers, reports, ESC/POS receipt printing, barcode and QR codes, CSV import, local and Google Drive backups, and optional CouchDB sync. All features are available — there is no license key or activation.

To explore the app with sample records, sign in as the admin and click **Load Demo Data** at the bottom of **Settings**. It adds a small café & mini-mart: categories, products (a few low on stock), customers, suppliers, and about a month of purchases, sales, payments and expenses.

## Screenshots

![SmartPOS dashboard with monthly and yearly totals and a sales activity heatmap](docs/screenshots/dashboard.webp)

![POS screen with a cart, next to the Customer View window showing the same order](docs/screenshots/pos-n-customer-view.webp)

## Requirements

Node.js 22.12+ (or 20.19+), pnpm 11+ and Rust 1.77.2+ (stable). See the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) for platform-specific dependencies.

## Development

```sh
pnpm install        # install dependencies
pnpm tauri dev      # run the app in development mode
pnpm tauri build    # build installers for the current platform
```

The Tauri config lives in `src-tauri/tauri.conf.json`.

## Configuration

### Google Drive backups

Each installation uses its own Google OAuth client, so no credentials ship with the app.

1. In [Google Cloud Console](https://console.cloud.google.com/apis/credentials), create a project and enable the **Google Drive API**.
2. Create an **OAuth client ID** of type **Desktop app**.
3. In SmartPOS open **Settings → Enable Google Drive Backups**, paste the client ID and secret, and complete the sign-in in your browser.

### Remote database sync (CouchDB)

The app reads database settings from `smartpos.env` in the OS config directory (for example `~/Library/Application Support/smartpos.env` on macOS, `%APPDATA%\smartpos.env` on Windows, `~/.config/smartpos.env` on Linux). It is created with defaults on first launch:

```sh
APP_DATABASE_MODE="local"
APP_DATABASE_SYNC="0"          # set to "1" to enable live sync
APP_DATABASE_URL=""            # e.g. https://user:password@couchdb.example.com/smartpos
```

Restart the app after editing the file.

### Forgotten admin password

If the admin has security questions set, click **Forgot password? Reset Now** on the login screen and answer them.

If the admin never set security questions, or forgot the answers, enter their username on the same screen (for forgotten answers, click **Forgot the answers? Recover with a file**). The app shows a one-time code and asks you to save it in `smartpos-recovery.txt` in the same folder as `smartpos.env`. Once the file is there, you can set a new password. The file is deleted after use, and the code changes on every attempt. Staff accounts without security questions are reset by an admin from **Users**.

## Releases and auto-update

Pushing a tag such as `v1.2.3` runs `.github/workflows/build.yml`, which builds macOS, Windows and Linux installers and creates a draft GitHub Release with a `latest.json` updater manifest. The app checks `releases/latest/download/latest.json` for updates.

One-time setup for signed updates:

1. Run `pnpm tauri signer generate -w ~/.tauri/smartpos.key` and keep the private key safe.
2. Put the **public** key in `plugins.updater.pubkey` in `src-tauri/tauri.conf.json`.
3. Add repository secrets `TAURI_SIGNING_PRIVATE_KEY` (contents of the private key) and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`.

Updater artifacts are only generated for release builds (`src-tauri/tauri.release.conf.json`), so local builds need no keys. Code-signing for macOS and Windows is optional; see the comments in the workflow and the [Tauri distribution guides](https://v2.tauri.app/distribute/).

## Contributing

Contributions are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request; first-time contributors are asked to sign the [Contributor License Agreement](CLA.md). Please report security problems privately as described in [SECURITY.md](SECURITY.md).

## License

SmartPOS is licensed under the [GNU General Public License v3.0](LICENSE).
