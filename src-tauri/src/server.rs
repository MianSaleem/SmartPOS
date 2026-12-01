mod escpos;
pub mod helpers;

use serde_json::Value as JsonValue;
use snailquote::unescape;
use tauri::{ Emitter, Window };

// the payload type must implement `Serialize`.
#[derive(serde::Serialize)]
struct Payload {
  message: String,
}

// For test print
#[tauri::command]
pub async fn print_json(message: String, window: Window) {
  // println!("Received print_json command with {:?}", message);
  let window = window.clone();
  let msg = unescape(&format!("{:?}", &message).to_string())
    .unwrap()
    .to_string();
  // .replace("Text({", "{")
  // .replace("}})", "}}");
  let v = serde_json::from_str(&msg);
  if v.is_ok() {
    let json: JsonValue = v.unwrap();
    // println!("Json {:?}", json);

    info!(
      "Received print request: {}",
      serde_json::to_string_pretty(&json).unwrap()
    );
    // let message = OwnedMessage::Text("Print request received.".to_string());
    // sender.send_message(&message).unwrap();
    let print = escpos::print(&json);
    // println!("print {:?}", print);
    match print.await {
      Ok(()) => {
        let null_value = serde_json::json!(null);
        if json["data"]["order"] == true {
          window.emit("received-print", 1).unwrap();
          info!("Done :)");
        } else {
          window.emit("received-print", 1).unwrap();
          info!("Done :)");
        }
      }
      Err(err) => {
        error!("Printing failed. {:?}", err.to_string());
        window.emit("print-failed", err.to_string()).unwrap();
        // helpers::sent_notification(helpers::NotificationMessage {
        //   title: String::from("Print Failed!"),
        //   body: String::from("Print command has been failed."),
        // });
      }
    }
  } else {
    error!("Failed to parse json.");
    window
      .emit("print-failed", "Failed to parse json.")
      .unwrap();
    // helpers::sent_notification(helpers::NotificationMessage {
    //   title: String::from("Print Failed!"),
    //   body: String::from("Could not parse json."),
    // });
  }
}
