#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
use std::sync::atomic::{AtomicBool, Ordering};
use tauri::{
    menu::{Menu, MenuItem},
    tray::TrayIconBuilder,
    AppHandle, Manager, PhysicalPosition, WebviewUrl, WebviewWindow, WebviewWindowBuilder,
};
#[derive(Default)]
struct Pet {
    enabled: AtomicBool,
    pass: AtomicBool,
}
fn reveal(app: &AppHandle) {
    if let Some(main) = app.get_webview_window("main") {
        let _ = main.show();
        let _ = main.unminimize();
        let _ = main.set_focus();
    }
}
fn dispatch(app: &AppHandle, id: &str) {
    match id {
        "show" => reveal(app),
        "exit" => app.exit(0),
        "preferences" | "toggle" | "walk" | "pin" | "home" => {
            if id == "preferences" {
                reveal(app)
            }
            if let Some(main) = app.get_webview_window("main") {
                let _ = main.eval(format!(
                    "window.dispatchEvent(new CustomEvent('pet-command',{{detail:'{id}'}}))"
                ));
            }
        }
        _ => {}
    }
}
fn menu(app: &AppHandle) -> tauri::Result<Menu<tauri::Wry>> {
    let menu = Menu::new(app)?;
    for (key, label) in [
        ("show", "打开主窗口"),
        ("preferences", "小象设置"),
        ("walk", "暂停 / 继续散步"),
        ("pin", "切换置顶"),
        ("home", "移回主屏幕"),
        ("toggle", "显示 / 隐藏桌面小象"),
        ("exit", "退出应用"),
    ] {
        menu.append(&MenuItem::with_id(app, key, label, true, None::<&str>)?)?;
    }
    Ok(menu)
}
fn home(w: &WebviewWindow) -> tauri::Result<()> {
    if let Some(m) = w.primary_monitor()? {
        let a = m.work_area();
        let size = w.outer_size()?;
        w.set_position(PhysicalPosition::new(
            a.position.x + (a.size.width.saturating_sub(size.width + 40)) as i32,
            a.position.y + (a.size.height.saturating_sub(size.height + 30)) as i32,
        ))?;
    }
    Ok(())
}
#[tauri::command]
async fn configure_pet(
    window: WebviewWindow,
    enabled: bool,
    pinned: bool,
    reset: bool,
) -> Result<(), String> {
    if window.label() != "main" {
        return Err("invalid host".into());
    }
    let app = window.app_handle();
    let state = app.state::<Pet>();
    let result = (|| -> tauri::Result<()> {
        let existing = app.get_webview_window("pet");
        if !enabled {
            state.enabled.store(false, Ordering::Relaxed);
            if let Some(w) = existing {
                w.hide()?
            }
            return Ok(());
        }
        let w = if let Some(w) = existing {
            w
        } else {
            let w = WebviewWindowBuilder::new(
                app,
                "pet",
                WebviewUrl::App("index.html?companion=1".into()),
            )
            .title("桌面小象")
            .inner_size(224., 176.)
            .decorations(false)
            .shadow(false)
            .transparent(true)
            .visible(false)
            .focused(false)
            .resizable(false)
            .skip_taskbar(true)
            .always_on_top(pinned)
            .build()?;
            home(&w)?;
            w
        };
        if reset {
            home(&w)?
        }
        w.set_always_on_top(pinned)?;
        w.show()?;
        state.enabled.store(true, Ordering::Relaxed);
        Ok(())
    })();
    result.map_err(|e| e.to_string())
}
#[tauri::command]
fn pet_notice(window: WebviewWindow, message: String) -> tauri::Result<()> {
    if window.label() == "main" {
        if let Some(w) = window.get_webview_window("pet") {
            let text = message
                .chars()
                .take(56)
                .map(|c| format!("\\u{{{:x}}}", c as u32))
                .collect::<String>();
            w.eval(format!(
                "window.dispatchEvent(new CustomEvent('pet-notice',{{detail:'{text}'}}))"
            ))?;
        }
    }
    Ok(())
}
#[tauri::command]
fn pet_menu(window: WebviewWindow) -> tauri::Result<()> {
    if window.label() == "pet" {
        window.popup_menu(&menu(window.app_handle())?)?
    }
    Ok(())
}
#[tauri::command]
fn pet_step(
    window: WebviewWindow,
    delta: f64,
    drag: Option<(f64, f64)>,
    bubble: bool,
) -> tauri::Result<(f64, f64, bool)> {
    let state = window.state::<Pet>();
    if window.label() != "pet" || !state.enabled.load(Ordering::Relaxed) {
        return Ok((999., 999., false));
    }
    let pos = window.outer_position()?;
    let cursor = window.cursor_position()?;
    let scale = window.scale_factor()?;
    let dx = (cursor.x - pos.x as f64) / scale - 112.;
    let dy = (cursor.y - pos.y as f64) / scale - 118.;
    let pass = drag.is_none()
        && !(dx.abs() < 50. && dy.abs() < 50.
            || bubble && dx.abs() < 108. && dy >= -114. && dy < -50.);
    if state.pass.load(Ordering::Relaxed) != pass {
        window.set_ignore_cursor_events(pass)?;
        state.pass.store(pass, Ordering::Relaxed)
    }
    let monitor = if drag.is_some() {
        window.monitor_from_point(cursor.x, cursor.y)?
    } else {
        window.current_monitor()?
    };
    let mut edge = false;
    if let Some(m) = monitor.or(window.primary_monitor()?) {
        let a = m.work_area();
        let size = window.outer_size()?;
        let left = a.position.x;
        let top = a.position.y;
        let right = left + a.size.width.saturating_sub(size.width) as i32;
        let bottom = top + a.size.height.saturating_sub(size.height) as i32;
        let (x, y) = if let Some((x, y)) = drag {
            (
                (cursor.x - x * scale).round() as i32,
                (cursor.y - y * scale).round() as i32,
            )
        } else {
            (pos.x + (delta.clamp(-8., 8.) * scale).round() as i32, pos.y)
        };
        let target = PhysicalPosition::new(x.clamp(left, right), y.clamp(top, bottom));
        edge = target.x != x;
        if target != pos {
            window.set_position(target)?
        }
    }
    Ok((dx, dy, edge))
}
fn main() {
    let app = tauri::Builder::default()
        .manage(Pet::default())
        .setup(|app| {
            let tray = menu(app.handle())?;
            TrayIconBuilder::new()
                .icon(app.default_window_icon().unwrap().clone())
                .tooltip("桌面助手")
                .menu(&tray)
                .build(app)?;
            Ok(())
        })
        .on_menu_event(|app, event| dispatch(app, event.id().as_ref()))
        .on_window_event(|w, event| {
            if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                if w.label() == "main" && w.state::<Pet>().enabled.load(Ordering::Relaxed) {
                    api.prevent_close();
                    let _ = w.hide();
                } else if w.label() == "main" {
                    w.app_handle().exit(0)
                } else if w.label() == "pet" {
                    api.prevent_close();
                    dispatch(w.app_handle(), "toggle")
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            configure_pet,
            pet_step,
            pet_menu,
            pet_notice
        ])
        .build(tauri::generate_context!())
        .expect("Desktop startup failed");
    app.run(|_app, _event| {
        #[cfg(target_os = "macos")]
        if let tauri::RunEvent::Reopen { .. } = _event {
            reveal(_app)
        }
    });
}
