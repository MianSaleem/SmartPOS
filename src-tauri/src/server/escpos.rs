// Vendored ESC/POS library: keeps its full command set and API surface even
// though the app only uses part of it.
#![allow(dead_code)]

extern crate byteorder;
extern crate encoding;
extern crate image;

#[cfg(feature = "qrcode")]
extern crate qrcode;

pub mod consts;
pub mod device;
pub mod formatter;
pub mod img;
pub mod printer;

use crate::server::escpos::img::Image;
use chrono::Local;
use device::File as DeviceFile;
use device::Network;
// use printer::Printer;
use serde_json::Value as JsonValue;
use std::fs::File;
use std::io;

/// Returns the path of the saved file for File printers.
pub async fn print(json: &JsonValue) -> io::Result<Option<String>> {
  // if json["data"]["order"] == true {}
  // println!("json {:?}", json);

  // receipt printing
  let mut file = None;
  let mut saved_to: Option<String> = None;
  let mut network_printer = None;
  if json["printer"]["type"] == "Network" {
    let np = Network::new(
      json["printer"]["ip_address"].as_str().unwrap(),
      json["printer"]["port"].to_string().parse::<u16>().unwrap(),
    );
    match np {
      Err(e) => {
        return Err(io::Error::new(io::ErrorKind::NotConnected, e));
      }
      _ => {}
    }
    network_printer = Some(np);
  } else if json["printer"]["type"] == "Shared" {
    let mut printer_path: String = "".to_owned();
    if !json["printer"]["shared_path"]
      .as_str()
      .unwrap()
      .contains("\\")
    {
      let output = std::process::Command::new("hostname")
        .output()
        .expect("failed to execute process");
      let hostname = String::from_utf8_lossy(&output.stdout)
        .into_owned()
        .replace("\r", "")
        .replace("\n", "")
        .replace("\r\n", "");
      // println!("{}", hostname);
      printer_path.push_str("\\\\");
      printer_path.push_str(hostname.as_str());
      printer_path.push_str("\\");
    }
    printer_path.push_str(json["printer"]["shared_path"].as_str().unwrap());
    // println!("{}", printer_path);
    let pp_p = std::path::Path::new(&printer_path);
    let temp_file = std::fs::OpenOptions::new()
      .write(true)
      .create(true)
      .open(&pp_p);
    let _ = match &temp_file {
      Err(e) => {
        let mut error_msg: String = "Couldn't open shared printer path. ".to_owned();
        error_msg.push_str(pp_p.to_str().unwrap());
        error_msg.push_str(": ");
        error_msg.push_str(e.to_string().as_str());
        error!("Printing failed. {:?}", error_msg);
        return Err(io::Error::new(
          io::ErrorKind::NotFound,
          "Couldn't open shared printer path.",
        ));
      }
      file => file,
    };
    file = Some(DeviceFile::from(temp_file.unwrap()));
  } else if json["printer"]["type"] == "File" {
    // File printer: saves each print as a plain-text file (printer commands and images are dropped).
    if json["type"] == "open-cashdrawer" {
      return Ok(None);
    }
    let mut dir = match json["printer"]["file_path"]
      .as_str()
      .map(str::trim)
      .filter(|p| !p.is_empty())
    {
      Some(p) => std::path::PathBuf::from(p),
      None => {
        let mut d = dirs::data_dir().unwrap_or_else(std::env::temp_dir);
        d.push("SmartPOS");
        d.push("Prints");
        d
      }
    };
    if let Err(e) = std::fs::create_dir_all(&dir) {
      error!(
        "Printing failed. Couldn't create print folder {}: {}",
        dir.display(),
        e
      );
      return Err(io::Error::new(
        e.kind(),
        format!("Couldn't create print folder {}.", dir.display()),
      ));
    }
    let kind = match json["type"]
      .as_str()
      .map(|t| t.trim_start_matches("print-"))
    {
      Some(t) if !t.is_empty() => t.to_string(),
      _ => "print".to_string(),
    };
    dir.push(format!(
      "{}_{}.txt",
      kind,
      Local::now().format("%Y-%m-%d_%H-%M-%S_%6f")
    ));
    match std::fs::OpenOptions::new()
      .write(true)
      .create_new(true)
      .open(&dir)
    {
      Ok(f) => {
        file = Some(DeviceFile::from(f));
        saved_to = Some(dir.display().to_string());
      }
      Err(e) => {
        error!(
          "Printing failed. Couldn't create print file {}: {}",
          dir.display(),
          e
        );
        return Err(io::Error::new(
          e.kind(),
          format!("Couldn't create print file {}.", dir.display()),
        ));
      }
    }
  } else {
    // Save to file
    let mut file_path = std::path::PathBuf::new();
    file_path.push(dirs::data_dir().unwrap());
    file_path.push("SmartPOS");
    file_path.push("Prints");
    let res = std::fs::create_dir_all(&file_path);
    match res {
      Err(e) => println!("Failed to create prints directory {:?}", e),
      Ok(_) => {}
    }

    let local_time = Local::now();
    let mut name: String = "printed_at_".to_owned();
    name.push_str(&local_time.format("%Y_%m_%d_%H_%I_%S_%6f").to_string());
    name.push_str(".txt");
    file_path.push(name);
    File::create(&file_path).expect("Error encountered while creating file!");
    // println!("file_path {:?}", &file_path);
    std::fs::write(
      &file_path,
      serde_json::to_string_pretty(&json["data"]).unwrap(),
    )
    .unwrap();
    return Ok(Some(file_path.display().to_string()));
  }

  if let Some(f) = file {
    let mut printer = printer::Printer::new(f, None, None, None);
    if json["printer"]["type"] == "File" {
      // Same default as the receipt formatter in Receipt.svelte.
      let cpl = &json["printer"]["chars_per_line"];
      let width = cpl
        .as_u64()
        .or_else(|| cpl.as_str().and_then(|s| s.trim().parse().ok()))
        .filter(|w| *w > 0)
        .unwrap_or(42);
      printer.set_text_only(width as usize);
    }
    return render(&mut printer, json).map(|_| saved_to);
  }

  if let Some(n) = network_printer {
    let mut printer = printer::Printer::new(n.unwrap(), None, None, None);
    return render(&mut printer, json).map(|_| None);
  }

  Ok(None)
}

fn render<W: io::Write>(printer: &mut printer::Printer<W>, json: &JsonValue) -> io::Result<()> {
  if json["type"] == "open-cashdrawer" {
    printer.chain_cashdraw(2)?.chain_cashdraw(5)?;
    return printer.flush();
  }

  // The frontend sends `cash_drawer: false` on reprints, so only an explicit true opens the drawer.
  if json["data"]["cash_drawer"].as_bool() == Some(true) {
    printer.chain_cashdraw(2)?.chain_cashdraw(5)?;
  }

  if let Some(logo) = json["logo"].as_str() {
    match image::open(logo) {
      Ok(limg) => {
        let image = Image::from(limg);
        printer
          .chain_align("CT")?
          .chain_raster(&image, Some("dwdh"))?
          .chain_align("LT")?
          .chain_feed(1)?;
      }
      Err(e) => error!("Couldn't load receipt logo {}: {}", logo, e),
    }
  }

  // Receipt fields are sent directly in `data`; also accept the older nested `data.text` shape.
  let data = if json["data"]["text"].is_object() {
    &json["data"]["text"]
  } else {
    &json["data"]
  };
  let field = |key: &str| data[key].as_str().filter(|s| !s.trim().is_empty());

  if let Some(t) = field("store_name") {
    printer
      .chain_align("CT")?
      .chain_style("B")?
      .chain_size(2, 2)?
      .chain_text(t)?
      .chain_style("NORMAL")?
      .chain_size(0, 0)?
      .chain_align("LT")?;
  }
  if let Some(t) = field("heading") {
    printer
      .chain_align("CT")?
      .chain_text(t)?
      .chain_align("LT")?;
  }
  if let Some(t) = field("header") {
    printer
      .chain_align("CT")?
      .chain_style("B")?
      .chain_text(t)?
      .chain_align("LT")?
      .chain_style("NORMAL")?;
  }
  for key in ["info", "items", "totals"] {
    if let Some(t) = field(key) {
      printer.chain_text(t)?;
    }
  }
  if let Some(t) = field("footer") {
    printer
      .chain_align("CT")?
      .chain_text(t)?
      .chain_align("LT")?;
  }
  printer.chain_feed(1)?.chain_cut(false)?.flush()
}

#[cfg(test)]
mod tests {
  use super::{printer::Printer, render};

  #[test]
  fn renders_receipt_payload_sent_by_frontend() {
    // Same shape Receipt.svelte sends when reprinting from the sales list.
    let json = serde_json::json!({
      "logo": null,
      "type": "",
      "printer": { "type": "File" },
      "data": {
        "store_name": "Acme",
        "heading": "Tax No.: 42\n",
        "header": "Receipt",
        "cash_drawer": false,
        "info": "Order Ref: S-1",
        "items": "#1   Tea\n     1 x 2.00      2.00\n",
        "totals": "Grand Total : 2.00\n",
        "footer": "Thanks"
      }
    });
    let mut out: Vec<u8> = Vec::new();
    {
      let mut p = Printer::new(&mut out, None, None, None);
      p.set_text_only(20);
      render(&mut p, &json).unwrap();
    }
    let text = String::from_utf8(out).unwrap();
    print!("{}", text);
    for part in [
      "        Acme",
      "    Tax No.: 42",
      "Receipt",
      "Order Ref: S-1",
      "#1   Tea",
      "Grand Total : 2.00",
      "       Thanks",
    ] {
      assert!(text.contains(part), "missing {:?} in:\n{}", part, text);
    }
  }
}
