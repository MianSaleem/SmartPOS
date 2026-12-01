use std::fs::File;
use tauri::Manager;
use std::io::prelude::*;
use window_shadows::set_shadow;
use dotenv_parser::parse_dotenv;

#[tauri::command]
pub async fn save_config(data: String, app: tauri::AppHandle) {
  let mut path = std::path::PathBuf::new();
  path.push(app.path_resolver().app_data_dir().as_deref().unwrap());
  path.push("com.posapp.posapp");
  let res = std::fs::create_dir_all(&path);
  match res {
    Err(e) => println!("Failed to create config directory {:?}", e),
    Ok(_) => {}
  }
  path.push("app.config");
  // println!("path: {:?}", path);
  std::fs::write(path, data).expect("Unable to write file");
}

#[tauri::command]
pub async fn get_config(app: tauri::AppHandle) -> String {
  let mut path = std::path::PathBuf::new();
  path.push(app.path_resolver().app_data_dir().as_deref().unwrap());
  path.push("com.posapp.posapp");
  let res = std::fs::create_dir_all(&path);
  match res {
    Err(e) => println!("Failed to create data directory {:?}", e),
    Ok(_) => {}
  }
  path.push("app.config");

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

  let w = window.get_window("customer_view");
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
  let c = window.get_window("customer_view");
  match c {
    None => {}
    _ => {
      let _c = c.unwrap();
      _c.close().unwrap();
    }
  }
  let _m = window.get_window("main").unwrap();
  let _ = _m.close().unwrap();
  std::process::exit(0);
}

const DEFAULT_ENV: &str = "APP_DATABASE_MODE=\"local\"\nAPP_DATABASE_SYNC=\"0\"\nAPP_DATABASE_URL=\"\"\n";

/// Reads the database settings from `<config dir>/posapp.env` (plain dotenv file).
/// Set APP_DATABASE_SYNC="1" and APP_DATABASE_URL to a CouchDB URL to enable remote sync.
#[tauri::command]
pub async fn get_env_vars() -> String {
  let mut config_path = std::path::PathBuf::new();
  config_path.push(tauri::api::path::config_dir().unwrap());
  config_path.push("posapp.env");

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
  let _bill_window = window.get_window("customer_view").unwrap();

  #[cfg(target_os = "windows")]
  _bill_window.menu_handle().hide().unwrap();

  let _ = _bill_window.show().unwrap();
}

#[tauri::command]
pub async fn open_bill(title: String, window: tauri::Window) {
  if let Some(customer_view) = window.get_window("customer_view") {
    #[cfg(target_os = "windows")]
    customer_view.menu_handle().hide().unwrap();

    customer_view.show().unwrap();
    customer_view.unminimize().unwrap();
  } else {
    let bill_window = tauri::WindowBuilder
      ::new(&window, "customer_view", tauri::WindowUrl::App("/#/?view=customer_view".into()))
      // .decorations(false)
      .title(title.to_string())
      .inner_size(400.0, 650.0)
      .min_inner_size(400.0, 650.0)
      .skip_taskbar(true)
      .always_on_top(true)
      .center()
      .build()
      .unwrap();

    #[cfg(target_os = "windows")]
    bill_window.menu_handle().hide().unwrap();
  }
}

#[tauri::command]
pub async fn close_splashscreen(window: tauri::Window) {
  if let Some(splashscreen) = window.get_window("splashscreen") {
    splashscreen.close().unwrap();
  }
  let w = window.get_window("main").unwrap();
  w.show().unwrap();

  #[cfg(any(windows, target_os = "macos"))]
  set_shadow(&w, true).unwrap();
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
  std::process::exit(0);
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
