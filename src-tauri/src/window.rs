use std::sync::Once;

#[cfg(target_os = "macos")]
use cocoa::appkit::{NSWindow, NSWindowStyleMask, NSWindowTitleVisibility};
use tauri::{Runtime, Window};

#[allow(dead_code)]
pub enum ToolbarThickness {
    Thick,
    Medium,
    Thin,
}

pub trait WindowExt {
    #[cfg(target_os = "macos")]
    fn set_transparent_titlebar(&self, title_transparent: bool, remove_toolbar: bool, thickness: ToolbarThickness);
}

impl<R: Runtime> WindowExt for Window<R> {
    #[cfg(target_os = "macos")]
    fn set_transparent_titlebar(&self, title_transparent: bool, remove_tool_bar: bool, thickness: ToolbarThickness) {
        unsafe {
            let id = self.ns_window().unwrap() as cocoa::base::id;
            NSWindow::setTitlebarAppearsTransparent_(id, cocoa::base::YES);
            let mut style_mask = id.styleMask();
            style_mask.set(
                NSWindowStyleMask::NSFullSizeContentViewWindowMask,
                title_transparent,
            );

            if remove_tool_bar {
                style_mask.remove(
                    NSWindowStyleMask::NSClosableWindowMask
                        | NSWindowStyleMask::NSMiniaturizableWindowMask
                        | NSWindowStyleMask::NSResizableWindowMask,
                );
            }

            id.setStyleMask_(style_mask);

            id.setTitleVisibility_(if title_transparent {
                NSWindowTitleVisibility::NSWindowTitleHidden
            } else {
                NSWindowTitleVisibility::NSWindowTitleVisible
            });

            id.setTitlebarAppearsTransparent_(if title_transparent {
                cocoa::base::YES
            } else {
                cocoa::base::NO
            });

            match thickness {
              ToolbarThickness::Thick => {
                  self.set_title("").expect("Title wasn't set to ''");
                  make_toolbar(id);
              }
              ToolbarThickness::Medium => {
                  id.setTitleVisibility_(NSWindowTitleVisibility::NSWindowTitleHidden);
                  make_toolbar(id);
              }
              ToolbarThickness::Thin => {
                  id.setTitleVisibility_(NSWindowTitleVisibility::NSWindowTitleHidden);
              }
          }
        }
    }
}

#[cfg(target_os = "macos")]
unsafe fn make_toolbar(id: cocoa::base::id) {
    use cocoa::appkit::{NSToolbar, NSWindow};

    let new_toolbar = NSToolbar::alloc(id);
    new_toolbar.init_();
    id.setToolbar_(new_toolbar);
}

pub(crate) fn main_window(window: Option<Window>) -> Window {
  static mut SINGLETON: *const Window = 0 as *const Window;
  static ONCE: Once = Once::new();
  if window.is_some() {
    ONCE.call_once(|| {
      let main_window = window.unwrap();

      #[cfg(target_os = "macos")]
      main_window.set_transparent_titlebar(true, false, ToolbarThickness::Thin);

      #[cfg(target_os = "windows")]
      main_window.set_decorations(false).unwrap();

      unsafe {
        SINGLETON = std::mem::transmute(Box::new(main_window));
      }
    });
  }
  unsafe { (*SINGLETON).clone() }
}
