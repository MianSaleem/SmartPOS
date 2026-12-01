use std::fs::File;
use std::io::prelude::*;
use std::path::PathBuf;
use dotenv_parser::parse_dotenv;
use tauri::{ Emitter, Manager, Runtime, WebviewUrl, WebviewWindowBuilder };

/// `<app data dir>/co.smartpos.app/app.config`, creating the parent directory if needed.
pub fn app_config_path<R: Runtime>(app: &tauri::AppHandle<R>) -> PathBuf {
  let mut path = app.path().app_data_dir().unwrap_or_default();
  path.push("co.smartpos.app");
  if let Err(e) = std::fs::create_dir_all(&path) {
    println!("Failed to create data directory {:?}", e);
  }
  path.push("app.config");
  path
}

#[tauri::command]
pub async fn save_config(data: String, app: tauri::AppHandle) {
  std::fs::write(app_config_path(&app), data).expect("Unable to write file");
}

#[tauri::command]
pub async fn get_config(app: tauri::AppHandle) -> String {
  let path = app_config_path(&app);

  let lic = std::path::Path::new(&path).exists();
  if lic {
    let mut contents = String::new();
    let mut f = File::open(path).expect("file not found");
    f.read_to_string(&mut contents).expect("something went wrong reading the file");
    // println!("Config: {:?}", &contents);
    return contents;
  }
  "".into()
}

#[tauri::command]
pub async fn order_updated(window: tauri::Window, data: String) {
  // let _w = window.get_window("customer_view").unwrap();
  // let _ = _w.emit("order_updated", data);

  let w = window.get_webview_window("customer_view");
  match w {
    None => {}
    _ => {
      let _w = w.unwrap();
      let _ = _w.emit("order_updated", data);
    }
  }
}

#[tauri::command]
pub async fn close_app(window: tauri::Window) {
  // destroy() rather than close(): in Tauri v2 close() re-emits close-requested to the frontend,
  // whose handler calls this command again. exit() closes the main window and lets plugins
  // (e.g. window-state) save on shutdown.
  if let Some(customer_view) = window.get_webview_window("customer_view") {
    let _ = customer_view.destroy();
  }
  window.app_handle().exit(0);
}

const DEFAULT_ENV: &str = "APP_DATABASE_MODE=\"local\"\nAPP_DATABASE_SYNC=\"0\"\nAPP_DATABASE_URL=\"\"\n";

/// Reads the database settings from `<config dir>/smartpos.env` (plain dotenv file).
/// Set APP_DATABASE_SYNC="1" and APP_DATABASE_URL to a CouchDB URL to enable remote sync.
#[tauri::command]
pub async fn get_env_vars() -> String {
  let mut config_path = std::path::PathBuf::new();
  config_path.push(dirs::config_dir().unwrap());
  config_path.push("smartpos.env");

  let contents = std::fs::read_to_string(&config_path).unwrap_or_default();
  match parse_dotenv(&contents) {
    Ok(env) if env.contains_key("APP_DATABASE_MODE") => serde_json::to_string(&env).unwrap_or_default(),
    _ => {
      if let Err(e) = std::fs::write(&config_path, DEFAULT_ENV) {
        println!("Unable to write {:?}: {:?}", config_path, e);
      }
      let env = parse_dotenv(DEFAULT_ENV).unwrap();
      serde_json::to_string(&env).unwrap_or_default()
    }
  }
}

#[tauri::command]
pub async fn hide_cw_menu(window: tauri::Window) {
  // The customer view is created without a menu in Tauri v2, so only showing it is needed.
  let _bill_window = window.get_webview_window("customer_view").unwrap();
  let _ = _bill_window.show().unwrap();
}

#[tauri::command]
pub async fn open_bill(title: String, window: tauri::Window) {
  if let Some(customer_view) = window.get_webview_window("customer_view") {
    customer_view.show().unwrap();
    customer_view.unminimize().unwrap();
  } else {
    let builder = WebviewWindowBuilder
      ::new(&window, "customer_view", WebviewUrl::App("/#/?view=customer_view".into()))
      // .decorations(false)
      .title(title.to_string())
      .inner_size(400.0, 650.0)
      .min_inner_size(400.0, 650.0)
      .skip_taskbar(true)
      .always_on_top(true)
      .center();
    #[cfg(windows)]
    let builder = builder.scroll_bar_style(SCROLL_BAR_STYLE);
    builder.build().unwrap();
  }
}

/// WebView2 scrollbar style for every window. Fluent overlay scrollbars float over the content and
/// auto-hide (WebView2 Runtime 125+; older runtimes keep the classic ones). WebView2 requires all
/// windows sharing a data directory to use the same value, so main.rs and open_bill both use this.
#[cfg(windows)]
pub const SCROLL_BAR_STYLE: tauri::webview::ScrollBarStyle = tauri::webview::ScrollBarStyle::FluentOverlay;

#[tauri::command]
pub async fn close_splashscreen(window: tauri::Window) {
  if let Some(splashscreen) = window.get_webview_window("splashscreen") {
    splashscreen.close().unwrap();
  }
  // Tauri v2 draws native window shadows itself (including undecorated windows on Windows).
  let w = window.get_webview_window("main").unwrap();
  w.show().unwrap();
}

#[tauri::command]
pub async fn minimize_window(window: tauri::Window) {
  window.minimize().unwrap();
}

#[tauri::command]
pub async fn hide_window(window: tauri::Window) {
  window.hide().unwrap();
}

#[tauri::command]
pub async fn quit_window(window: tauri::Window) {
  window.close().unwrap();
  window.app_handle().exit(0);
}

#[tauri::command]
pub async fn maximize_window(window: tauri::Window) {
  let is_max = window.is_maximized().unwrap();
  if is_max {
    window.unmaximize().unwrap();
  } else {
    window.maximize().unwrap();
  }
}
