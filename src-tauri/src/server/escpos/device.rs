use std::fs;
use std::io;
use std::net;
use std::path;

pub struct Usb {}
pub struct Serial {}

#[derive(Debug)]
pub struct Network {
  _host: String,
  _port: u16,
  stream: net::TcpStream,
}

use std::net::{IpAddr, Ipv4Addr, SocketAddr};

impl Network {
  pub fn new(host: &str, port: u16) -> Result<Network, &str> {
    let ip_address: Ipv4Addr = host.parse().expect("Unable to parse socket address");
    let address = SocketAddr::new(IpAddr::V4(ip_address), 9100);
    if let Ok(stream) = net::TcpStream::connect_timeout(&address, std::time::Duration::new(2, 0)) {
      println!("Connected to the server!");
      Ok(Network {
        _host: host.to_string(),
        _port: port,
        stream,
      })
    } else {
      error!("Couldn't connect to network printer at {}", address);
      return Err("Printer is not connected.");
    }
    // let stream = net::TcpStream::connect((host, port)).unwrap();
    // Network {
    //   _host: host.to_string(),
    //   _port: port,
    //   stream,
    // }
  }
}

impl io::Write for Network {
  fn write(&mut self, buf: &[u8]) -> io::Result<usize> {
    self.stream.write(buf)
  }

  fn flush(&mut self) -> io::Result<()> {
    self.stream.flush()
  }
}

#[derive(Debug)]
pub struct File<W> {
  fobj: W,
}

impl<W: io::Write> File<W> {
  pub fn from_path<P: AsRef<path::Path> + ToString>(path: P) -> File<fs::File> {
    let fobj = fs::OpenOptions::new()
      .write(true)
      .create(true)
      .open(&path)
      .unwrap();
    File { fobj }
  }

  pub fn from(fobj: W) -> File<W> {
    File { fobj }
  }
}

impl<W: io::Write> io::Write for File<W> {
  fn write(&mut self, buf: &[u8]) -> io::Result<usize> {
    self.fobj.write(buf)
  }

  fn flush(&mut self) -> io::Result<()> {
    self.fobj.flush()
  }
}
