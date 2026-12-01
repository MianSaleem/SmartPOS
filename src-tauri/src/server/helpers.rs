use std::fs::File;
use std::io::Read;
extern crate serde;
use serde::{ Deserialize, Serialize };
// extern crate json_serde;
// #[macro_use] extern crate json_derive;

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Totals {
  total: u32,
  orders: u32,
  receipts: u32,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Printer {
  pub vid: String,
  pub pid: String,
  pub name: String,
  pub font: String,
  pub width: u32,
  pub channel: u32,
  pub _id: String,
  pub density: String,
  pub print_as: String,
  pub font_size: u32,
  pub font_family: String,
  pub image_width: u32,
  pub network_ip: String,
  pub mac_address: String,
  pub printer_path: String,
  pub printer_type: String,
  pub serial_port: String,
  pub encoding: String,
  pub codepage: String,
  pub command: String,
  pub network_port: u32,
  pub receipt: bool,
  pub order: bool,
}

// impl Printer {
//   pub fn new(fields: Printer) -> Self {
//     Printer { ..fields }
//   }
// }

// pub type Printers = Vec<Printer>;
#[derive(Debug, Serialize, Deserialize)]
pub struct Printers {
  pub data: Vec<Printer>,
}

#[tauri::command]
pub fn write_data(data: String) {
  // println!("data: {:?}", data);
  let mut path = std::path::PathBuf::new();
  path.push(tauri::api::path::config_dir().as_deref().unwrap());
  path.push("com.posapp.rpps");
  let res = std::fs::create_dir_all(&path);
  match res {
    Err(e) => error!("Failed to create log directory {:?}", e),
    Ok(_) => {}
  }
  path.push("data.json");
  // println!("path: {:?}", path);
  std::fs::write(path, data).expect("Unable to write file");
}

#[tauri::command]
pub fn save_printers(data: String) -> Result<Printers, String> {
  // println!("data: {:?}", data);
  let mut path = std::path::PathBuf::new();
  path.push(tauri::api::path::config_dir().as_deref().unwrap());
  path.push("com.posapp.rpps");
  let res = std::fs::create_dir_all(&path);
  match res {
    Err(e) => error!("Failed to create log directory {:?}", e),
    Ok(_) => {}
  }
  path.push("printers.json");
  // println!("path: {:?}", path);
  std::fs::write(path, data).expect("Unable to write file");
  read_printers()
}

#[tauri::command]
pub fn read_printers() -> Result<Printers, String> {
  let mut path = std::path::PathBuf::new();
  path.push(tauri::api::path::config_dir().as_deref().unwrap());
  path.push("com.posapp.rpps");
  path.push("printers.json");
  // println!("Printers:\n{:?}", path);
  let data = std::path::Path::new(&path).exists();
  // println!("{}", data);
  if data {
    let mut contents = String::new();
    let mut f = File::open(path).expect("file not found");
    f.read_to_string(&mut contents).expect("something went wrong reading the file");
    // println!("contents text:\n{:?}", contents);
    let data: Printers = serde_json::from_str(&contents).unwrap();
    // println!("data text:\n{:?}", data);
    return Ok(data);
  }
  Err("No Printers".to_string())
}

#[tauri::command]
pub fn read_data() -> Totals {
  let mut path = std::path::PathBuf::new();
  path.push(tauri::api::path::config_dir().as_deref().unwrap());
  path.push("com.posapp.rpps");
  path.push("data.json");
  let data = std::path::Path::new(&path).exists();
  // println!("{}", data);
  if data {
    let mut contents = String::new();
    let mut f = File::open(path).expect("file not found");
    f.read_to_string(&mut contents).expect("something went wrong reading the file");
    let data: Totals = serde_json::from_str(&contents).unwrap();
    // println!("With text:\n{}", data);
    return data;
  }
  Totals {
    total: 0,
    orders: 0,
    receipts: 0,
  }
}

#[tauri::command]
pub fn increase_orders(n: u32) -> Totals {
  let mut totals: Totals = read_data();
  totals.orders = totals.orders + n;
  totals.total = totals.total + n;
  // println!("{:?}", totals);
  write_data(serde_json::to_string(&totals).unwrap());
  totals
}

#[tauri::command]
pub fn increase_receipts(n: u32) -> Totals {
  let mut totals: Totals = read_data();
  totals.receipts = totals.receipts + n;
  totals.total = totals.total + n;
  // println!("{:?}", totals);
  write_data(serde_json::to_string(&totals).unwrap());
  totals
}

pub struct NotificationMessage {
  pub body: String,
  pub title: String,
}

use tauri::api::notification::Notification;
pub fn sent_notification(message: NotificationMessage) {
  let res = Notification::new("Message")
    // .icon("favicon.png")
    .title(message.title)
    .body(message.body)
    .show();

  match res {
    Err(e) => error!("Failed to send notification {:?}", e),
    Ok(_) => {}
  }
}
