use google_drive::{types::File, AccessToken, Client};
use std::io::{prelude::*, BufReader, ErrorKind};
use std::net::TcpListener;
use tauri::Emitter;

// Google OAuth credentials are supplied by the user (Settings > Google Drive Backups).
// Create an OAuth client of type "Desktop app" in Google Cloud Console and enable the Drive API.
const REDIRECT_URI: &str = "http://127.0.0.1:7878";

fn drive_client(client_id: &str, client_secret: &str, token: &str, refresh_token: &str) -> Client {
  Client::new(
    String::from(client_id),
    String::from(client_secret),
    String::from(REDIRECT_URI),
    String::from(token),
    String::from(refresh_token),
  )
}

#[tauri::command]
pub async fn get_token_url(client_id: String, client_secret: String) -> String {
  let drive = drive_client(&client_id, &client_secret, "", "");
  drive.user_consent_url(&["https://www.googleapis.com/auth/drive.file".to_string()])
}

#[tauri::command]
pub async fn validate_token(
  code: String,
  client_id: String,
  client_secret: String,
) -> Result<AccessToken, String> {
  let mut drive = drive_client(&client_id, &client_secret, "", "");
  drive
    .get_access_token(code.as_str(), REDIRECT_URI)
    .await
    .map_err(|e| e.to_string())
}

type MyResult<T> = Result<T, String>;

#[tauri::command]
pub async fn upload_file_to_drive(
  access_token: &str,
  client_id: &str,
  client_secret: &str,
  file_path: &str,
  contents: &str,
) -> MyResult<()> {
  let token: AccessToken = serde_json::from_str(&access_token).map_err(|e| e.to_string())?;
  let drive = drive_client(
    client_id,
    client_secret,
    &token.access_token,
    &token.refresh_token,
  );

  let query = "name = 'SmartPOS-Backups' and mimeType = 'application/vnd.google-apps.folder'";
  // println!("query: {:?}", query);

  let folders = drive
    .files()
    .list_all("", "", true, "", false, "", &query, "", true, false, "")
    .await;
  // println!("{:?}", folders);
  match folders {
    Err(e) => {
      error!("Drive error: {:?}", e);
      return Err(e.to_string());
    }
    _ => {}
  }
  let found = folders.unwrap();
  // println!("_folder: {:?}", found);

  let path = std::path::Path::new(&file_path);
  let filename = path.file_name().unwrap();
  // let mut drive_file = File::default();
  let files = &drive.files();

  if found.body.is_empty() {
    let mut drive_folder = File::default();
    drive_folder.description = String::from("SmartPOS Database Backup");
    drive_folder.name = "SmartPOS-Backups".to_string();
    drive_folder.mime_type = "application/vnd.google-apps.folder".to_string();
    let folder = drive
      .files()
      .create(false, "", true, "", true, true, false, &drive_folder)
      .await;
    let created = folder.unwrap();
    let drive_file = google_drive::traits::FileOps::create_or_update(
      files,
      "",
      created.body.id.as_str(),
      &filename.to_str().unwrap(),
      "",
      contents.as_bytes(),
    )
    .await;
    match drive_file {
      Err(e) => {
        error!("File Error: {:?}", e);
        return Err(e.to_string());
      }
      _ => {
        // println!("Dont know: {:?}", _.unwrap());
        return Ok(());
      }
    }
  } else {
    let f = found.body.get(0).unwrap();
    let p = f.id.as_str();
    let drive_file = google_drive::traits::FileOps::create_or_update(
      files,
      "",
      p,
      &filename.to_str().unwrap(),
      "",
      contents.as_bytes(),
    )
    .await;
    match drive_file {
      Err(e) => {
        error!("Files name: {:?}", e);
        return Err(e.to_string());
      }
      _ => {
        // println!("Dont know: {:?}", file.unwrap());
        return Ok(());
      }
    }
  }
}

#[tauri::command]
pub async fn expose_server(window: tauri::Window) {
  let window = window.clone();
  let listener = TcpListener::bind("127.0.0.1:7878").unwrap();
  match listener {
    _ => {
      for stream in listener.incoming() {
        match stream {
          Ok(s) => {
            let mut stream = s;
            let buf_reader = BufReader::new(&mut stream);
            let http_request: Vec<_> = buf_reader
              .lines()
              .map(|result| result.unwrap())
              .take_while(|line| !line.is_empty())
              .collect();
            window.emit("get_token", &http_request).unwrap();

            // if http_request[0].starts_with("GET /?") {
            //     let res = querystring::querify(http_request[0].as_str());
            //     // println!("Code: {:?}", res[1].1);
            // }

            let status_line = "HTTP/1.1 200 OK\r\n\r\n";
            let contents = "<!DOCTYPE html>\n
<html lang=\"en\">\n
    <head>\n
    <meta charset=\"utf-8\" />\n
    <title>SmartPOS - Google drive connected!</title>\n
    <style>\n
        html {\n
        width: 100%;\n
        height: 100vh;\n
        }\n
        body {\n
        width: 100%;\n
        display: flex;\n
        height: 100vh;\n
        font-weight: bold;\n
        align-items: center;\n
        flex-direction: column;\n
        justify-content: center;\n
        -webkit-font-smoothing: antialiased;\n
        -moz-osx-font-smoothing: grayscale;\n
        font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont,\n
            \"Segoe UI\", Roboto, \"Helvetica Neue\", Arial, \"Noto Sans\", sans-serif,\n
            \"Apple Color Emoji\", \"Segoe UI Emoji\", \"Segoe UI Symbol\",\n
            \"Noto Color Emoji\";\n
        }\n
    </style>\n
    <script>\n
        setTimeout(() => {\n
        window.close();\n
        }, 5000);\n
    </script>\n
    </head>\n
    <body>\n
    <div class=\"logo\">\n
        SmartPOS\n
    </div>\n
    <p>You have connected the Google drive for backups.</p>\n
    </body>\n
</html>\n
";

            let response = format!("{status_line}{contents}");

            stream.write_all(response.as_bytes()).unwrap();
            break;
          }
          Err(ref e) if e.kind() == ErrorKind::WouldBlock => {
            break;
          }
          Err(e) => panic!("encountered IO error: {}", e),
        }
      }
    }
  }
}
