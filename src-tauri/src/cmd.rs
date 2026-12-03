use dotenv_parser::parse_dotenv;
use std::fs::File;
use std::io::prelude::*;
use std::path::PathBuf;
use tauri::{webview::Color, Emitter, Manager, Runtime, Theme, WebviewUrl, WebviewWindowBuilder};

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
    f.read_to_string(&mut contents)
      .expect("something went wrong reading the file");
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

const DEFAULT_ENV: &str =
  "APP_DATABASE_MODE=\"local\"\nAPP_DATABASE_SYNC=\"0\"\nAPP_DATABASE_URL=\"\"\n";

/// Reads the database settings from `<config dir>/smartpos.env` (plain dotenv file).
/// Set APP_DATABASE_SYNC="1" and APP_DATABASE_URL to a CouchDB URL to enable remote sync.
#[tauri::command]
pub async fn get_env_vars() -> String {
  let mut config_path = std::path::PathBuf::new();
  config_path.push(dirs::config_dir().unwrap());
  config_path.push("smartpos.env");

  let contents = std::fs::read_to_string(&config_path).unwrap_or_default();
  match parse_dotenv(&contents) {
    Ok(env) if env.contains_key("APP_DATABASE_MODE") => {
      serde_json::to_string(&env).unwrap_or_default()
    }
    _ => {
      if let Err(e) = std::fs::write(&config_path, DEFAULT_ENV) {
        println!("Unable to write {:?}: {:?}", config_path, e);
      }
      let env = parse_dotenv(DEFAULT_ENV).unwrap();
      serde_json::to_string(&env).unwrap_or_default()
    }
  }
}

/// Admin password recovery (Reset screen) for accounts without security questions. The person must
/// save a one-time code shown in the app into this file, next to `smartpos.env`. That proves access
/// to this computer's files, not just to the POS screen.
const RECOVERY_FILE: &str = "smartpos-recovery.txt";

fn recovery_paths() -> Result<[PathBuf; 2], String> {
  let dir = dirs::config_dir().ok_or("No config directory")?;
  // Windows hides known extensions, so Notepad users often end up with "….txt.txt".
  Ok([
    dir.join(RECOVERY_FILE),
    dir.join(format!("{RECOVERY_FILE}.txt")),
  ])
}

/// Keeps only ASCII letters and digits, so dashes, spaces, newlines, a BOM or UTF-16 zero bytes
/// added by an editor don't matter.
fn normalize_recovery_code(s: &str) -> String {
  s.chars()
    .filter(|c| c.is_ascii_alphanumeric())
    .map(|c| c.to_ascii_uppercase())
    .collect()
}

#[tauri::command]
pub fn recovery_file_path() -> Result<String, String> {
  let [path, _] = recovery_paths()?;
  Ok(path.to_string_lossy().into_owned())
}

/// True when the recovery file holds `code`. The file is then deleted so it works only once.
#[tauri::command]
pub fn check_recovery_code(code: String) -> Result<bool, String> {
  let expected = normalize_recovery_code(&code);
  if expected.len() < 8 {
    return Ok(false);
  }
  for path in recovery_paths()? {
    let Ok(meta) = std::fs::metadata(&path) else {
      continue;
    };
    // The file should hold only the code.
    if !meta.is_file() || meta.len() > 1024 {
      continue;
    }
    let Ok(bytes) = std::fs::read(&path) else {
      continue;
    };
    if normalize_recovery_code(&String::from_utf8_lossy(&bytes)) == expected {
      let _ = std::fs::remove_file(&path);
      return Ok(true);
    }
  }
  Ok(false)
}

#[tauri::command]
pub async fn hide_cw_menu(window: tauri::Window) {
  // The customer view is created without a menu in Tauri v2, so only showing it is needed.
  let _bill_window = window.get_webview_window("customer_view").unwrap();
  let _ = _bill_window.show().unwrap();
}

#[tauri::command]
pub async fn open_bill(title: String, dark: Option<bool>, window: tauri::Window) {
  if let Some(customer_view) = window.get_webview_window("customer_view") {
    customer_view.show().unwrap();
    customer_view.unminimize().unwrap();
  } else {
    // Paint the native window/webview in the app's theme colour (matches the loading screen in
    // index.html) so it doesn't flash white before the page renders.
    let dark = dark.unwrap_or(false);
    let (background, theme) = if dark {
      (Color(38, 38, 38, 255), Theme::Dark)
    } else {
      (Color(245, 245, 245, 255), Theme::Light)
    };
    let builder = WebviewWindowBuilder::new(
      &window,
      "customer_view",
      WebviewUrl::App("/#/?view=customer_view".into()),
    )
    // .decorations(false)
    .title(title.to_string())
    .background_color(background)
    .theme(Some(theme))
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
pub const SCROLL_BAR_STYLE: tauri::webview::ScrollBarStyle =
  tauri::webview::ScrollBarStyle::FluentOverlay;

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

#[cfg(test)]
mod tests {
  use super::normalize_recovery_code as norm;

  #[test]
  fn recovery_code_ignores_editor_noise() {
    assert_eq!(norm("ABCD-EFGH"), "ABCDEFGH");
    assert_eq!(norm("\u{feff}abcd-efgh\r\n"), "ABCDEFGH");
    // UTF-16LE with BOM, as some Windows editors save it
    let utf16: Vec<u8> = [0xFF, 0xFE]
      .into_iter()
      .chain("ABCD-EFGH".encode_utf16().flat_map(|u| u.to_le_bytes()))
      .collect();
    assert_eq!(norm(&String::from_utf8_lossy(&utf16)), "ABCDEFGH");
    assert_ne!(norm("ABCD-EFGX"), "ABCDEFGH");
  }
}
