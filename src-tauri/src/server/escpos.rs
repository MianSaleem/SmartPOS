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

pub async fn print(json: &JsonValue) -> io::Result<()> {
  // if json["data"]["order"] == true {}
  // println!("json {:?}", json);

  // receipt printing
  let mut file = None;
  let mut network_printer = None;
  if json["printer"]["type"] == "Network" {
    let np = Network::new(json["printer"]["ip_address"].as_str().unwrap(), json["printer"]["port"].to_string().parse::<u16>().unwrap());
    match np {
      Err(e) => {
        return Err(io::Error::new(io::ErrorKind::NotConnected, e));
      }
      _ => {}
    }
    network_printer = Some(np);
  } else if json["printer"]["type"] == "Shared" {
    let mut printer_path: String = "".to_owned();
    if !json["printer"]["shared_path"].as_str().unwrap().contains("\\") {
      let output = std::process::Command::new("hostname").output().expect("failed to execute process");
      let hostname = String::from_utf8_lossy(&output.stdout).into_owned().replace("\r", "").replace("\n", "").replace("\r\n", "");
      // println!("{}", hostname);
      printer_path.push_str("\\\\");
      printer_path.push_str(hostname.as_str());
      printer_path.push_str("\\");
    }
    printer_path.push_str(json["printer"]["shared_path"].as_str().unwrap());
    // println!("{}", printer_path);
    let pp_p = std::path::Path::new(&printer_path);
    let temp_file = std::fs::OpenOptions::new().write(true).create(true).open(&pp_p);
    let _ = match &temp_file {
      Err(e) => {
        let mut error_msg: String = "Couldn't open shared printer path. ".to_owned();
        error_msg.push_str(pp_p.to_str().unwrap());
        error_msg.push_str(": ");
        error_msg.push_str(e.to_string().as_str());
        error!("Printing failed. {:?}", error_msg);
        return Err(io::Error::new(io::ErrorKind::NotFound, "Couldn't open shared printer path."));
      }
      file => file,
    };
    file = Some(DeviceFile::from(temp_file.unwrap()));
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
    std::fs::write(file_path, serde_json::to_string_pretty(&json["data"]).unwrap()).unwrap();
    return Ok(());
  }

  if !file.is_none() {
    // println!("file = {:?} ", file);
    let mut printer = printer::Printer::new(file.unwrap(), None, None, None);

    let null_value = serde_json::json!(null);

    if json["type"] == "open-cashdrawer" {
      printer.chain_cashdraw(2)?.chain_cashdraw(5)?;
      return printer.flush();
    } else {
      if json["data"]["cash_drawer"] != null_value {
        printer.chain_cashdraw(2)?.chain_cashdraw(5)?;
      }

      // print logo image
      if json["logo"] != null_value {
        let limg = image::open(json["logo"].as_str().unwrap()).unwrap();
        let image = Image::from(limg);
        // println!("image {:?}", image);
        printer.chain_align("CT")?.chain_raster(&image, Some("dwdh"))?.chain_align("LT")?.chain_feed(1)?;
      }
      // if json["data"]["logo"] != null_value {
      //   // let url = reqwest::Url::parse(json["data"]["logo"].as_str().unwrap());
      //   // println!("url = {:?}", url);
      //   // let img_bytes = reqwest::get(json["data"]["logo"].as_str().unwrap()).await;
      //   match img_bytes {
      //     Err(err) => {
      //       error!("Logo fetch failed, {:?}", err.to_string());
      //     }
      //     Ok(_) => {
      //       let img = img_bytes.unwrap().bytes().await.unwrap();
      //       let limg = image::load_from_memory(&img).unwrap();
      //       // println!("limg = {:?}", limg);
      //       let image = Image::from(limg);
      //       printer
      //         .chain_align("CT")?
      //         .chain_raster(&image, Some("dwdh"))?
      //         .chain_align("LT")?
      //         .chain_feed(1)?;
      //     }
      //   }
      // }

      if json["type"] == "print-receipt" {
        if json["data"]["text"]["store_name"] != null_value {
          printer
            .chain_align("CT")?
            .chain_style("B")?
            .chain_size(2, 2)?
            .chain_text(json["data"]["text"]["store_name"].as_str().unwrap())?
            .chain_style("NORMAL")?
            .chain_size(0, 0)?
            .chain_align("LT")?;
        }
        if json["data"]["text"]["heading"] != null_value {
          printer.chain_align("CT")?.chain_text(json["data"]["text"]["info"].as_str().unwrap())?.chain_align("LT")?;
        }
        if json["data"]["text"]["header"] != null_value {
          printer
            .chain_align("CT")?
            .chain_style("B")?
            .chain_text(json["data"]["text"]["header"].as_str().unwrap())?
            .chain_align("LT")?
            .chain_style("NORMAL")?;
        }
        if json["data"]["text"]["info"] != null_value {
          printer.chain_text(json["data"]["text"]["info"].as_str().unwrap())?;
        }
        if json["data"]["text"]["items"] != null_value {
          printer.chain_text(json["data"]["text"]["items"].as_str().unwrap())?;
        }
        if json["data"]["text"]["totals"] != null_value {
          printer.chain_text(json["data"]["text"]["totals"].as_str().unwrap())?;
        }
        if json["data"]["text"]["footer"] != null_value {
          printer.chain_align("CT")?.chain_text(json["data"]["text"]["footer"].as_str().unwrap())?.chain_align("LT")?;
        }
      }
      return printer.chain_feed(1)?.chain_cut(false)?.flush();
    }
  }

  if !network_printer.is_none() {
    let n = network_printer.unwrap();
    // println!("network_printer = {:?} ", &n.as_ref().unwrap());
    let mut printer = printer::Printer::new(n.unwrap(), None, None, None);

    let null_value = serde_json::json!(null);

    if json["type"] == "open-cashdrawer" {
      printer.chain_cashdraw(2)?.chain_cashdraw(5)?;
      return printer.flush();
    } else {
      if json["data"]["cash_drawer"] != null_value {
        printer.chain_cashdraw(2)?.chain_cashdraw(5)?;
      }

      // print logo image
      if json["logo"] != null_value {
        let limg = image::open(json["logo"].as_str().unwrap()).unwrap();
        let image = Image::from(limg);
        // println!("image {:?}", image);
        printer.chain_align("CT")?.chain_raster(&image, Some("dwdh"))?.chain_align("LT")?.chain_feed(1)?;
      }

      // println!("TYPE {} {}", json["type"], json["data"]["type"]);
      if json["type"] == "print-receipt" {
        if json["data"]["text"]["store_name"] != null_value {
          printer
            .chain_align("CT")?
            .chain_style("B")?
            .chain_size(2, 2)?
            .chain_text(json["data"]["text"]["store_name"].as_str().unwrap())?
            .chain_style("NORMAL")?
            .chain_size(0, 0)?
            .chain_align("LT")?;
        }
        if json["data"]["text"]["heading"] != null_value {
          printer.chain_align("CT")?.chain_text(json["data"]["text"]["info"].as_str().unwrap())?.chain_align("LT")?;
        }
        if json["data"]["text"]["header"] != null_value {
          printer
            .chain_align("CT")?
            .chain_style("B")?
            .chain_text(json["data"]["text"]["header"].as_str().unwrap())?
            .chain_align("LT")?
            .chain_style("NORMAL")?;
        }
        if json["data"]["text"]["info"] != null_value {
          printer.chain_text(json["data"]["text"]["info"].as_str().unwrap())?;
        }
        if json["data"]["text"]["items"] != null_value {
          printer.chain_text(json["data"]["text"]["items"].as_str().unwrap())?;
        }
        if json["data"]["text"]["totals"] != null_value {
          printer.chain_text(json["data"]["text"]["totals"].as_str().unwrap())?;
        }
        if json["data"]["text"]["footer"] != null_value {
          printer.chain_align("CT")?.chain_text(json["data"]["text"]["footer"].as_str().unwrap())?.chain_align("LT")?;
        }
      }
      return printer.chain_feed(1)?.chain_cut(false)?.flush();
    }
  }

  Ok(())
}
