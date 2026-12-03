# Install SmartPOS

> Download and install SmartPOS on macOS, Windows or Linux, get past the first-launch warnings, and keep the app up to date.

Web page: https://smartpos.co/docs/installation/

SmartPOS is a desktop app. Download the installer for your computer, install it like any other app, and you're ready to set up your shop.

## System requirements

| System | Supported | Download |
| --- | --- | --- |
| macOS | macOS 11 Big Sur or later, Apple silicon and Intel | `.dmg` |
| Windows | Windows 10 or 11, 64-bit | `-setup.exe` or `.msi` |
| Linux | 64-bit distributions with a desktop environment | `.AppImage`, `.deb` or `.rpm` |

Get the latest version from the [download section](https://smartpos.co/#download) or from [GitHub Releases](https://github.com/MianSaleem/SmartPOS/releases/latest). Every feature is included in the download. There's nothing to buy or activate.

## macOS

1. Open the downloaded `.dmg` file.
2. Drag **SmartPOS** into the **Applications** folder.
3. Open SmartPOS from Applications or Launchpad.

> **“SmartPOS” can't be opened?** The app isn't notarised by Apple yet, so macOS may block it the first time. Open **System Settings → Privacy & Security**, scroll down and click **Open Anyway** next to the SmartPOS message, then confirm. You only need to do this once.

## Windows

1. Run the downloaded `SmartPOS_…_x64-setup.exe` and follow the installer.
2. Start SmartPOS from the Start menu or the desktop shortcut.

The `.msi` package installs the same app and is meant for IT teams that deploy software with Group Policy or another management tool.

> **Windows protected your PC?** Microsoft SmartScreen warns about apps it hasn't seen often. Click **More info**, check that the app is SmartPOS, then click **Run anyway**.

## Linux

Pick the package that matches your distribution:

```
# AppImage (any distribution)
chmod +x SmartPOS_*.AppImage
./SmartPOS_*.AppImage

# Debian, Ubuntu, Linux Mint
sudo apt install ./SmartPOS_*_amd64.deb

# Fedora, RHEL, openSUSE
sudo dnf install ./SmartPOS-*.x86_64.rpm
```

## Updates

SmartPOS checks GitHub for a new version and asks before installing it. You can also check at any time from the app menu with **Check for Updates**. Your data is not touched by an update.

## Where your data lives

Everything is stored in a local database in SmartPOS's data folder on your computer. Automatic backups go to a `Backups` folder inside it; open it from the app menu with **Open Backups**. A small settings file, `smartpos.env`, lives in your system's configuration folder:

| System | `smartpos.env` location |
| --- | --- |
| macOS | `~/Library/Application Support/smartpos.env` |
| Windows | `%APPDATA%\smartpos.env` |
| Linux | `~/.config/smartpos.env` |

You only need this file to turn on [multi-till sync](https://smartpos.co/docs/backups/#multi-till-sync).

## Build from source

SmartPOS is built with Tauri, Svelte and PouchDB. With Node.js, pnpm and Rust installed, clone the [repository](https://github.com/MianSaleem/SmartPOS) and run:

```
pnpm install
pnpm tauri dev     # run in development mode
pnpm tauri build   # build installers for this computer
```
