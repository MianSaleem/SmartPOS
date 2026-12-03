# Contributing to SmartPOS

Thanks for helping improve SmartPOS. Bug reports, fixes, translations, documentation and new features are all welcome.

## Before you start

- **Bugs:** search the [existing issues](https://github.com/MianSaleem/SmartPOS/issues) first, then open a bug report with steps to reproduce.
- **New features or large changes:** open a feature request and wait for feedback before writing code. This saves you from building something that can't be merged.
- **Small fixes** (typos, obvious bugs, docs) can go straight to a pull request.
- **Security issues:** do not open a public issue. Follow [SECURITY.md](SECURITY.md).

Issues labelled [`good first issue`](https://github.com/MianSaleem/SmartPOS/labels/good%20first%20issue) are a good place to start.

## Contributor License Agreement

Before your first pull request can be merged, you need to sign the [Contributor License Agreement](CLA.md). You only do this once, and it covers all your future contributions.

When you open a pull request, a bot comments with a link to the agreement. To sign it, reply on the pull request with exactly:

```
I have read the CLA Document and I hereby sign the CLA
```

If the check doesn't update, comment `recheck`.

The CLA lets the maintainer distribute your contribution under the project's GPL-3.0 license and under other license terms in the future. You keep the copyright to your work.

## Development setup

You need Node.js 22.12+ (or 20.19+), pnpm 11+ and Rust 1.77.2+ (stable), plus the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) for your operating system.

```sh
pnpm install        # install dependencies
pnpm tauri dev      # run the app in development mode
```

To try the app with sample records, sign in as the admin and click **Load Demo Data** at the bottom of **Settings**.

### Project layout

| Path                 | What's there                                                                         |
| -------------------- | ------------------------------------------------------------------------------------ |
| `src/`               | Svelte frontend: `Views/` (screens), `Components/`, `Stores/`, `Models/`, `Helpers/` |
| `src-tauri/`         | Rust backend: printing, backups, file access and other native features               |
| `website/`           | Project website and docs                                                             |
| `.github/workflows/` | CI checks and the release build                                                      |

## Making changes

1. Fork the repository and create a branch from `main` (for example `fix/receipt-total`).
2. Keep each pull request focused on one change. Separate refactors from features and fixes.
3. Follow the existing code style. Frontend code is formatted with Prettier:

   ```sh
   pnpm format         # format src/
   ```

4. Check your change before you push:

   ```sh
   pnpm format:check
   pnpm build
   cd src-tauri && cargo check && cargo test
   ```

5. Test your change in the running app (`pnpm tauri dev`). For UI changes, check light and dark mode and a small window size.
6. Don't commit secrets, `.env` files, local databases or build output.

### Commit messages

Write a short summary in the imperative mood, such as `Fix change due on split payments` or `Add supplier statement export`. Add a body if the reason for the change isn't obvious.

## Pull requests

- Fill in the pull request template, link the issue it closes (`Closes #123`), and add screenshots for UI changes.
- The **Checks** workflow must pass, and the **CLA** check must be signed.
- A maintainer reviews every pull request. Expect questions or change requests; push new commits to the same branch to address them.
- Pull requests are squash-merged, so your branch's commit history doesn't need to be tidy.

## Code of conduct

Everyone taking part in this project is expected to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

SmartPOS is licensed under the [GNU General Public License v3.0](LICENSE). By contributing, you agree to the terms of the [CLA](CLA.md).
