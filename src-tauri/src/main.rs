#![cfg_attr(all(not(debug_assertions), target_os = "windows"), windows_subsystem = "windows")]

mod cmd;
// mod smtp;
mod drive;
mod server;
mod window;

// use simplelog::*;
// extern crate simplelog;
// use smtp::start_smtp_server;
// use server::start_smtp_server;
#[macro_use]
extern crate log;
use chrono::Local;
// use log::LevelFilter;
use crate::window::WindowExt;
use window_shadows::set_shadow;
use tauri_plugin_log::LogTarget;
use tauri::{ Manager, SystemTray, SystemTrayEvent, WindowBuilder };
use tauri::{ AboutMetadata, CustomMenuItem, Menu, MenuItem, Submenu };

// #[cfg(debug_assertions)]
// #[cfg(target_os = "macos")]
// embed_plist::embed_info_plist!("../Info.plist");

/// Project home page, used by the About dialog and Help menu.
pub const APP_WEBSITE: &str = "https://github.com/MianSaleem/SmartPOSApp";

#[derive(serde::Serialize)]
struct Payload {
  page: String,
}

#[derive(Clone, serde::Serialize)]
struct SingleInstance {
  args: Vec<String>,
  cwd: String,
}

use log::{ Record, Level, Metadata };
struct SimpleLogger;
impl log::Log for SimpleLogger {
  fn enabled(&self, metadata: &Metadata) -> bool {
    metadata.level() <= Level::Error
  }

  fn log(&self, record: &Record) {
    if self.enabled(record.metadata()) {
      println!("{} - {}", record.level(), record.args());
    }
  }

  fn flush(&self) {}
}
use log::{ SetLoggerError, LevelFilter };
static LOGGER: SimpleLogger = SimpleLogger;
pub fn init() -> Result<(), SetLoggerError> {
  log::set_logger(&LOGGER).map(|()| log::set_max_level(LevelFilter::Error))
}

// fn log_init(app: tauri::AppHandle) {
//   let mut path = std::path::PathBuf::new();
//   path.push(app.path_resolver().app_log_dir().as_deref().unwrap());
//   path.push("Logs");
//   let res = std::fs::create_dir_all(&path);
//   match res {
//     Err(e) => println!("Failed to crate log directory {:?}", e),
//     Ok(_) => {}
//   }

//   let local_time = Local::now();
//   let mut name: String = "sale_station_".to_owned();
//   name.push_str(&local_time.format("%Y_%m_%d").to_string());
//   name.push_str(".log");
//   path.push(name);
//   let file = std::fs::OpenOptions::new()
//     .create(true)
//     .read(true)
//     .write(true)
//     .append(true)
//     .open(&path);
//   CombinedLogger::init(vec![WriteLogger::new(
//     LevelFilter::Info,
//     Config::default(),
//     file.unwrap(),
//   )])
//   .unwrap();
// }

// use std::env;
fn main() {
  // env::set_var("RUST_BACKTRACE", "1");
  // log_init();
  let tray = SystemTray::new();

  tauri::Builder
    ::default()
    .plugin(
      tauri_plugin_single_instance::init(|app, argv, cwd| {
        println!("{}, {argv:?}, {cwd}", app.package_info().name);
        app.emit_all("single-instance", SingleInstance { args: argv, cwd }).unwrap();
        let window = app.get_window("main").unwrap();
        window.unminimize().unwrap();
        window.show().unwrap();
        window.set_focus().unwrap();
      })
    )
    .plugin(tauri_plugin_window_state::Builder::default().build())
    .plugin(
      tauri_plugin_log::Builder
        ::default()
        .level(LevelFilter::Error)
        .format(|out, message, record| {
          out.finish(format_args!("[{}][{}] {}", Local::now().format("%Y-%m-%dT%H:%M:%S"), record.level(), message))
        })
        .targets([LogTarget::Stdout, LogTarget::Webview, LogTarget::LogDir])
        .build()
    )
    // .menu(menu.clone())
    // .on_menu_event(|event| {
    //   // println!("Menu Id: {:?}", event.menu_item_id());
    //   // let _ = event.window().emit("change-page", event.menu_item_id());
    //   match event.menu_item_id() {
    //     "quit" => {
    //       std::process::exit(0);
    //     }
    //     "close" => {
    //       event.window().hide().unwrap();
    //       // event.window().close().unwrap();
    //     }
    //     "minimize" => {
    //       event.window().minimize().unwrap();
    //     }
    //     "maximize" => {
    //       if event.window().is_maximized().unwrap() {
    //         event.window().unmaximize().unwrap()
    //       } else {
    //         event.window().maximize().unwrap();
    //       }
    //     }
    //     "fullscreen" => {
    //       if event.window().is_fullscreen().unwrap() {
    //         event.window().set_fullscreen(false).unwrap();
    //       } else {
    //         event.window().set_fullscreen(true).unwrap();
    //       }
    //     }
    //     _ => {
    //       let _ = event.window().emit("change-page", event.menu_item_id());
    //     }
    //   }
    // })
    .system_tray(tray)
    .on_system_tray_event(|app, event| {
      match event {
        SystemTrayEvent::LeftClick { position: _, size: _, .. } => {
          let window = app.get_window("main").unwrap();
          let visible = window.is_visible().unwrap();
          if visible {
            window.hide().unwrap();
          } else {
            window.show().unwrap();
            window.set_focus().unwrap();
          }
        }
        _ => {}
      }
    })
    .setup(|app| {
      // log_init(app.handle());

      let resource_path;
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
        let contents = std::fs::read_to_string(path).expect("something went wrong reading the file");
        // println!("Config: {:?}", &contents);
        let v = serde_json::from_str(&contents);
        let settings: serde_json::Value = v.unwrap();
        // let locale = settings["locale"].as_str().unwrap();
        let locale_file = format!("resources/Locale/{}.json", settings["locale"].as_str().unwrap());
        // println!("locale_file: {:?}", locale_file);
        resource_path = app.path_resolver().resolve_resource(locale_file).expect("failed to resolve resource");
      } else {
        resource_path = app.path_resolver().resolve_resource("resources/Locale/en.json").expect("failed to resolve resource");
      }

      // let resource_path = app.path_resolver()
      //   .resolve_resource("resources/Locale/en.json")
      //   .expect("failed to resolve resource");

      let file = std::fs::File::open(&resource_path).unwrap();
      let selected_lang: serde_json::Value = serde_json::from_reader(file).unwrap();
      let backup_text = selected_lang.get("Backup").unwrap();
      // println!("backup_text: {:?}", backup_text);
      let backup = CustomMenuItem::new("backup".to_string(), selected_lang.get("Backup").unwrap().as_str().unwrap().to_string());
      let restore = CustomMenuItem::new("restore".to_string(), selected_lang.get("Restore").unwrap().as_str().unwrap().to_string());
      let relaunch = CustomMenuItem::new(
        "relaunch".to_string(),
        selected_lang.get("Relaunch").unwrap().as_str().unwrap().to_string()
      ).accelerator("Alt+R");
      let minimize = CustomMenuItem::new(
        "minimize".to_string(),
        selected_lang.get("Minimize").unwrap().as_str().unwrap().to_string()
      ).accelerator("CmdOrControl+M");
      let maximize = CustomMenuItem::new(
        "maximize".to_string(),
        selected_lang.get("Toggle Maximize").unwrap().as_str().unwrap().to_string()
      ).accelerator("CmdOrControl+F");
      let fullscreen = CustomMenuItem::new(
        "fullscreen".to_string(),
        selected_lang.get("Toggle Full Screen").unwrap().as_str().unwrap().to_string()
      ).accelerator("Ctrl+CmdOrControl+F");
      let close = CustomMenuItem::new("close".to_string(), selected_lang.get("Hide").unwrap().as_str().unwrap().to_string()).accelerator(
        "Alt+W"
      );
      let home = CustomMenuItem::new("home".to_string(), selected_lang.get("Dashboard").unwrap().as_str().unwrap().to_string()).accelerator(
        "Ctrl+Shift+D"
      );
      #[cfg(target_os = "macos")]
      let quit = CustomMenuItem::new("quit".to_string(), selected_lang.get("Quit").unwrap().as_str().unwrap().to_string()).accelerator(
        "CmdOrControl+Q"
      );
      #[cfg(target_os = "windows")]
      let quit = CustomMenuItem::new("quit".to_string(), selected_lang.get("Quit").unwrap().as_str().unwrap().to_string()).accelerator(
        "Alt+F4"
      );
      let settings = CustomMenuItem::new(
        "settings".to_string(),
        selected_lang.get("Settings").unwrap().as_str().unwrap().to_string()
      ).accelerator("Ctrl+Shift+,");
      let pos = CustomMenuItem::new("pos".to_string(), selected_lang.get("POS Sale").unwrap().as_str().unwrap().to_string()).accelerator(
        "Ctrl+Shift+P"
      );
      let logs = CustomMenuItem::new("logs".to_string(), selected_lang.get("Open Logs").unwrap().as_str().unwrap().to_string()).accelerator(
        "Ctrl+Shift+L"
      );
      let docs = CustomMenuItem::new("docs".to_string(), selected_lang.get("Open Documentation").unwrap().as_str().unwrap().to_string());
      let aboutapp = CustomMenuItem::new("aboutapp".to_string(), selected_lang.get("About PosApp").unwrap().as_str().unwrap().to_string());
      let updateapp = CustomMenuItem::new(
        "updateapp".to_string(),
        selected_lang.get("Check for Updates").unwrap().as_str().unwrap().to_string()
      );
      let website = CustomMenuItem::new(
        "website".to_string(),
        selected_lang.get("Visit Website").unwrap().as_str().unwrap().to_string()
      );
      // let about = CustomMenuItem::new("about".to_string(), "About PosApp");
      // let appquit = CustomMenuItem::new("quit".to_string(), "Quit PosApp");
      let help_menu = Submenu::new(
        "Help",
        Menu::new()
          // .add_item(docs)
          .add_native_item(MenuItem::Separator)
          .add_item(aboutapp)
          .add_item(updateapp)
          .add_native_item(MenuItem::Separator)
          .add_item(website)
      );
      // let app_menu = Submenu::new("App", Menu::new().add_item(about).add_native_item(MenuItem::Separator).add_item(appquit));

      let about_meta = AboutMetadata::default()
        .version(app.package_info().version.to_string())
        .copyright(String::from("PosApp contributors"))
        .license(String::from("GPL-3.0"))
        .website(String::from(APP_WEBSITE))
        .website_label(String::from("PosApp on GitHub"));

      let app_menu = Submenu::new(
        "PosApp",
        Menu::new()
          .add_native_item(MenuItem::About(String::from("PosApp"), about_meta))
          .add_native_item(MenuItem::Separator)
          // .add_native_item(MenuItem::Services)
          .add_item(CustomMenuItem::new("settings".to_string(), "Preferences...").accelerator("CmdOrCtrl+,"))
          .add_native_item(MenuItem::Separator)
          .add_native_item(MenuItem::Hide)
          .add_native_item(MenuItem::HideOthers)
          .add_native_item(MenuItem::ShowAll)
          .add_native_item(MenuItem::Separator)
          .add_native_item(MenuItem::Quit)
      );
      let file_menu = Submenu::new(
        "File",
        Menu::new()
          .add_item(home)
          .add_item(pos)
          .add_item(settings)
          .add_native_item(MenuItem::Separator)
          .add_item(logs)
          .add_native_item(MenuItem::Separator)
          .add_item(backup)
          .add_item(restore)
          .add_item(relaunch)
          .add_native_item(MenuItem::Separator)
          .add_item(quit)
      );
      let edit_menu = Submenu::new(
        "Edit",
        Menu::new()
          // .add_native_item(MenuItem::Undo)
          // .add_native_item(MenuItem::Redo)
          // .add_native_item(MenuItem::Separator)
          .add_native_item(MenuItem::SelectAll)
          .add_native_item(MenuItem::Separator)
          .add_native_item(MenuItem::Cut)
          .add_native_item(MenuItem::Copy)
          .add_native_item(MenuItem::Paste)
      );
      let window_menu = Submenu::new("Window", Menu::new().add_item(close).add_item(minimize).add_item(maximize).add_item(fullscreen));
      // let menu = Menu::new().add_submenu(app_menu).add_submenu(file_menu).add_submenu(edit_menu).add_submenu(help_menu);
      // let menu = Menu::new().add_submenu(file_menu);
      let menu;
      if cfg!(target_os = "macos") {
        menu = Menu::new()
          .add_submenu(app_menu)
          .add_submenu(file_menu)
          .add_submenu(edit_menu)
          .add_submenu(window_menu)
          .add_submenu(help_menu);
      } else {
        menu = Menu::new().add_submenu(file_menu).add_submenu(edit_menu).add_submenu(window_menu).add_submenu(help_menu);
      }

      let window = WindowBuilder::new(app, "main".to_string(), tauri::WindowUrl::App("index.html".into()))
        // .center()
        .title("PosApp")
        .menu(menu)
        .visible(false)
        // .menu(Menu::os_default("PosApp"))
        .inner_size(1024.0, 650.0)
        .min_inner_size(400.0, 650.0)
        .build()
        .unwrap();

      #[cfg(target_os = "windows")]
      window.set_decorations(false).unwrap();

      let window_ = window.clone();
      window.on_menu_event(move |event| {
        // println!("Menu Id: {:?}", event.menu_item_id());
        // let _ = event.window().emit("change-page", event.menu_item_id());
        match event.menu_item_id() {
          "quit" => {
            std::process::exit(0);
          }
          "close" => {
            window_.hide().unwrap();
            // window_.close().unwrap();
          }
          "minimize" => {
            window_.minimize().unwrap();
          }
          "maximize" => {
            if window_.is_maximized().unwrap() {
              window_.unmaximize().unwrap()
            } else {
              window_.maximize().unwrap();
            }
          }
          "fullscreen" => {
            if window_.is_fullscreen().unwrap() {
              window_.set_fullscreen(false).unwrap();
            } else {
              window_.set_fullscreen(true).unwrap();
            }
          }
          _ => {
            let _ = window_.emit("change-page", event.menu_item_id());
          }
        }
      });

      // let window = window::main_window(Some(app.get_window("main").unwrap()));

      #[cfg(target_os = "macos")]
      window.set_transparent_titlebar(true, false, window::ToolbarThickness::Thin);

      #[cfg(any(windows, target_os = "macos"))]
      set_shadow(&window, true).unwrap();

      Ok(())
    })
    .invoke_handler(
      tauri::generate_handler![
        // start_smtp_server,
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
        cmd::save_config
      ]
    )
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
