# Tauri shell around the forked JavaScript Rules, not a Rust rewrite

The goal is a portable Windows exe that runs offline and that someone who isn't technical can just double-click. Being "written in Rust" was never the point. So the app is a Tauri shell: Rust handles the window, opening files, the clipboard, network lookups and packaging, and the existing JavaScript .docx extraction and **Rules** run inside the webview. This is a one-off fork: we never merge from PatrickFrankAIU/APA-Coach again. That lets us rework the Rules freely, for example so each one reports **Finding** positions for the **Annotated view**.

## Considered Options

- **Full Rust rewrite with a native UI:** rejected. It means porting about 4,000 lines of heuristic citation and reference parsing and then chasing behaviour drift, and it buys nothing the user asked for.
- **Tauri while still tracking upstream:** rejected. Adding Finding positions touches all 52 Rules, so every upstream merge would conflict.

## Consequences

- WebView2 must be present. It ships with Windows 11 and current Windows 10.
- Fixes in upstream's Rules after the fork point are only ported by hand, if at all.
