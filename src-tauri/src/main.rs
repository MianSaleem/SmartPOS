#![cfg_attr(
    all(not(debug_assertions), target_os = "windows"),
    windows_subsystem = "windows"
)]

mod cmd;
mod drive;
mod server;

#[macro_use]
extern crate log;

use chrono::Local;
use log::LevelFilter;
use tauri::menu::{
    AboutMetadataBuilder, Menu, MenuBuilder, MenuEvent, MenuItem, MenuItemBuilder, SubmenuBuilder,
};
use tauri::path::BaseDirectory;
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{App, AppHandle, Emitter, Manager, Runtime, WebviewUrl, WebviewWindowBuilder};
use tauri_plugin_log::{Target, TargetKind};

/// Project home page, used by the About dialog and Help menu.
/// Keep in sync with APP_WEBSITE in src/config.ts.
pub const APP_WEBSITE: &str = "https://smartpos.co";

#[derive(Clone, serde::Serialize)]
struct SingleInstance {
    args: Vec<String>,
    cwd: String,
}

fn show_main_window<R: Runtime>(app: &AppHandle<R>) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    }
}

fn toggle_main_window<R: Runtime>(app: &AppHandle<R>) {
    if let Some(window) = app.get_webview_window("main") {
        if window.is_visible().unwrap_or(false) {
            let _ = window.hide();
        } else {
            let _ = window.show();
            let _ = window.set_focus();
        }
    }
}

/// Loads the menu translations for the locale saved in the app config (defaults to `en`).
fn load_locale<R: Runtime>(app: &App<R>) -> serde_json::Value {
    let locale = std::fs::read_to_string(cmd::app_config_path(app.handle()))
        .ok()
        .and_then(|contents| serde_json::from_str::<serde_json::Value>(&contents).ok())
        .and_then(|settings| settings["locale"].as_str().map(String::from))
        .unwrap_or_else(|| "en".to_string());

    let resolve = |name: &str| {
        app.path().resolve(
            format!("resources/Locale/{name}.json"),
            BaseDirectory::Resource,
        )
    };
    let read = |path: std::path::PathBuf| {
        std::fs::read_to_string(path)
            .ok()
            .and_then(|contents| serde_json::from_str(&contents).ok())
    };

    resolve(&locale)
        .ok()
        .and_then(read)
        .or_else(|| resolve("en").ok().and_then(read))
        .unwrap_or(serde_json::Value::Null)
}

fn build_menu<R: Runtime>(app: &App<R>) -> tauri::Result<Menu<R>> {
    let lang = load_locale(app);
    let t = |key: &str| {
        lang.get(key)
            .and_then(|v| v.as_str())
            .unwrap_or(key)
            .to_string()
    };
    let item = |id: &str, key: &str, accelerator: Option<&str>| -> tauri::Result<MenuItem<R>> {
        let mut builder = MenuItemBuilder::with_id(id, t(key));
        if let Some(accelerator) = accelerator {
            builder = builder.accelerator(accelerator);
        }
        builder.build(app)
    };

    let backup = item("backup", "Backup", None)?;
    let restore = item("restore", "Restore", None)?;
    let relaunch = item("relaunch", "Relaunch", Some("Alt+R"))?;
    let minimize = item("minimize", "Minimize", Some("CmdOrControl+M"))?;
    let maximize = item("maximize", "Toggle Maximize", Some("CmdOrControl+F"))?;
    let fullscreen = item(
        "fullscreen",
        "Toggle Full Screen",
        Some("Ctrl+CmdOrControl+F"),
    )?;
    let close = item("close", "Hide", Some("Alt+W"))?;
    let home = item("home", "Dashboard", Some("Ctrl+Shift+D"))?;
    #[cfg(target_os = "macos")]
    let quit = item("quit", "Quit", Some("CmdOrControl+Q"))?;
    #[cfg(not(target_os = "macos"))]
    let quit = item("quit", "Quit", Some("Alt+F4"))?;
    let settings = item("settings", "Settings", Some("Ctrl+Shift+,"))?;
    let pos = item("pos", "POS Sale", Some("Ctrl+Shift+P"))?;
    let logs = item("logs", "Open Logs", Some("Ctrl+Shift+L"))?;
    let aboutapp = item("aboutapp", "About SmartPOS", None)?;
    let updateapp = item("updateapp", "Check for Updates", None)?;
    let website = item("website", "Visit Website", None)?;

    let file_menu = SubmenuBuilder::new(app, t("File"))
        .item(&home)
        .item(&pos)
        .item(&settings)
        .separator()
        .item(&logs)
        .separator()
        .item(&backup)
        .item(&restore)
        .item(&relaunch)
        .separator()
        .item(&quit)
        .build()?;
    let edit_menu = SubmenuBuilder::new(app, t("Edit"))
        .select_all()
        .separator()
        .cut()
        .copy()
        .paste()
        .build()?;
    let window_menu = SubmenuBuilder::new(app, t("Window"))
        .item(&close)
        .item(&minimize)
        .item(&maximize)
        .item(&fullscreen)
        .build()?;
    let help_menu = SubmenuBuilder::new(app, t("Help"))
        .item(&aboutapp)
        .item(&updateapp)
        .separator()
        .item(&website)
        .build()?;

    let mut menu = MenuBuilder::new(app);

    #[cfg(target_os = "macos")]
    {
        let about_meta = AboutMetadataBuilder::new()
            .name(Some("SmartPOS"))
            .version(Some(app.package_info().version.to_string()))
            .copyright(Some("Copyright © 2026 SmartPOS.co and SmartPOS contributors"))
            .license(Some("GPL-3.0"))
            .website(Some(APP_WEBSITE))
            .website_label(Some("smartpos.co"))
            .build();
        let preferences = MenuItemBuilder::with_id("settings", "Preferences...")
            .accelerator("CmdOrCtrl+,")
            .build(app)?;
        let app_menu = SubmenuBuilder::new(app, "SmartPOS")
            .about(Some(about_meta))
            .separator()
            .item(&preferences)
            .separator()
            .hide()
            .hide_others()
            .show_all()
            .separator()
            .quit()
            .build()?;
        menu = menu.item(&app_menu);
    }

    menu.item(&file_menu)
        .item(&edit_menu)
        .item(&window_menu)
        .item(&help_menu)
        .build()
}

fn handle_menu_event<R: Runtime>(app: &AppHandle<R>, event: MenuEvent) {
    let Some(window) = app.get_webview_window("main") else {
        return;
    };
    match event.id().as_ref() {
        "quit" => app.exit(0),
        "close" => {
            let _ = window.hide();
        }
        "minimize" => {
            let _ = window.minimize();
        }
        "maximize" => {
            let _ = if window.is_maximized().unwrap_or(false) {
                window.unmaximize()
            } else {
                window.maximize()
            };
        }
        "fullscreen" => {
            let is_fullscreen = window.is_fullscreen().unwrap_or(false);
            let _ = window.set_fullscreen(!is_fullscreen);
        }
        id => {
            let _ = app.emit_to("main", "change-page", id);
        }
    }
}

fn main() {
    tauri::Builder::default()
        // Must be registered first so a second launch is caught before anything else runs.
        .plugin(tauri_plugin_single_instance::init(|app, argv, cwd| {
            println!("{}, {argv:?}, {cwd}", app.package_info().name);
            let _ = app.emit("single-instance", SingleInstance { args: argv, cwd });
            show_main_window(app);
        }))
        .plugin(tauri_plugin_window_state::Builder::default().build())
        .plugin(
            tauri_plugin_log::Builder::new()
                .level(LevelFilter::Error)
                .format(|out, message, record| {
                    out.finish(format_args!(
                        "[{}][{}] {}",
                        Local::now().format("%Y-%m-%dT%H:%M:%S"),
                        record.level(),
                        message
                    ))
                })
                .targets([
                    Target::new(TargetKind::Stdout),
                    Target::new(TargetKind::Webview),
                    Target::new(TargetKind::LogDir { file_name: None }),
                ])
                .build(),
        )
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_os::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .on_menu_event(handle_menu_event)
        .setup(|app| {
            let menu = build_menu(app)?;

            TrayIconBuilder::with_id("main")
                .icon(tauri::include_image!("./icons/icon.png"))
                .tooltip("SmartPOS")
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        toggle_main_window(tray.app_handle());
                    }
                })
                .build(app)?;

            let builder =
                WebviewWindowBuilder::new(app, "main", WebviewUrl::App("index.html".into()))
                    .title("SmartPOS")
                    .visible(false)
                    .inner_size(1024.0, 650.0)
                    .min_inner_size(400.0, 650.0);

            // Floating (auto-hiding) scrollbars on Windows; must match the customer view window (cmd::open_bill).
            #[cfg(windows)]
            let builder = builder.scroll_bar_style(cmd::SCROLL_BAR_STYLE);

            // macOS menus are app-wide; elsewhere the menu belongs to the main window only.
            #[cfg(target_os = "macos")]
            let builder = {
                app.set_menu(menu)?;
                builder
                    .title_bar_style(tauri::TitleBarStyle::Overlay)
                    .hidden_title(true)
            };
            #[cfg(not(target_os = "macos"))]
            let builder = builder.menu(menu);

            // Windows uses the app's own title bar (see Topbar.svelte).
            #[cfg(target_os = "windows")]
            let builder = builder.decorations(false);

            builder.build()?;

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            cmd::minimize_window,
            cmd::maximize_window,
            cmd::hide_window,
            cmd::quit_window,
            cmd::get_env_vars,
            cmd::open_bill,
            cmd::hide_cw_menu,
            cmd::order_updated,
            cmd::close_app,
            cmd::close_splashscreen,
            server::print_json,
            drive::get_token_url,
            drive::expose_server,
            drive::validate_token,
            drive::upload_file_to_drive,
            cmd::get_config,
            cmd::save_config,
            cmd::recovery_file_path,
            cmd::check_recovery_code
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
