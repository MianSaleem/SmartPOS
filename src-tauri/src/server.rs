mod escpos;

use serde_json::Value as JsonValue;
use snailquote::unescape;
use tauri::{Emitter, Window};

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
    // Toast payload for the UI; drawer kicks aren't prints, so they stay silent unless they fail.
    let notify = json["type"] != "open-cashdrawer";
    let printer_name = json["printer"]["name"]
      .as_str()
      .unwrap_or_default()
      .to_string();
    if notify {
      let _ = window.emit("print-sent", serde_json::json!({ "printer": printer_name }));
    }
    let print = escpos::print(&json);
    // println!("print {:?}", print);
    match print.await {
      Ok(saved_to) => {
        if notify {
          let _ = window.emit(
            "received-print",
            serde_json::json!({ "printer": printer_name, "file": saved_to }),
          );
        }
        info!("Done :)");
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
