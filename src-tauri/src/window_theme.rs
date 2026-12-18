// Windows 11 draws the native caption outside the webview.
#[tauri::command]
pub fn set_window_colors(window: tauri::WebviewWindow, background: u32, foreground: u32, dark: bool) -> Result<(), String> {
    #[cfg(target_os = "windows")]
    {
        use std::ffi::c_void;
        #[link(name = "dwmapi")]
        extern "system" {
            fn DwmSetWindowAttribute(hwnd: *mut c_void, attribute: u32, value: *const c_void, size: u32) -> i32;
        }
        let hwnd = window.hwnd().map_err(|_| "Could not access the window")?.0 as *mut c_void;
        let dark_value: i32 = if dark { 1 } else { 0 };
        // Caption and text colors are supported on Windows 11. Older versions ignore them.
        unsafe {
            DwmSetWindowAttribute(hwnd, 20, &dark_value as *const _ as *const c_void, 4);
            DwmSetWindowAttribute(hwnd, 35, &background as *const _ as *const c_void, 4);
            DwmSetWindowAttribute(hwnd, 36, &foreground as *const _ as *const c_void, 4);
        }
    }
    #[cfg(not(target_os = "windows"))]
    let _ = (window, background, foreground, dark);
    Ok(())
}
