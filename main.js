// Onion Skin Notes: the part that owns the window, the menu bar item and the shortcuts.
const { app, BrowserWindow, ipcMain, globalShortcut, screen, Tray, Menu, nativeImage } = require("electron");
const path = require("path");

const isMac = process.platform === "darwin";
const KEYS = { through: "Alt+Shift+T", hide: "Alt+Shift+H", down: "Alt+Shift+J", up: "Alt+Shift+K", play: "Alt+Shift+P" };

let win = null;
let tray = null;
const state = { clickThrough: false, playing: false };

function send(cmd, data) {
  if (win && !win.isDestroyed()) win.webContents.send("osn:cmd", cmd, data);
}

function placeUnderCamera() {
  if (!win) return;
  const bounds = win.getBounds();
  const area = screen.getDisplayMatching(bounds).workArea;
  win.setPosition(Math.round(area.x + (area.width - bounds.width) / 2), area.y + 2);
}

// Window sizes the Size button steps through: width and height.
const SIZES = [[680, 250], [680, 420], [920, 320], [920, 560]];

function applySize(index) {
  if (!win) return;
  const [width, height] = SIZES[((Number(index) || 0) % SIZES.length + SIZES.length) % SIZES.length];
  const bounds = win.getBounds();
  const area = screen.getDisplayMatching(bounds).workArea;
  // Keep the top edge where it is and the window centred on the same spot, inside the screen.
  let x = Math.round(bounds.x + (bounds.width - width) / 2);
  x = Math.max(area.x, Math.min(x, area.x + area.width - width));
  const y = Math.max(area.y, Math.min(bounds.y, area.y + area.height - height));
  const target = { x, y, width, height };
  win.setBounds(target);
  // Windows can refuse to resize a window the user cannot drag-resize; unlock it for the change if so.
  if (win.getBounds().width !== width || win.getBounds().height !== height) {
    win.setResizable(true);
    win.setBounds(target);
    win.setResizable(isMac);
  }
}

function toggleVisible() {
  if (!win) return;
  if (win.isVisible()) win.hide();
  else win.showInactive();
  buildTray();
}

function buildTray() {
  if (!tray) return;
  const visible = !!win && win.isVisible();
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: visible ? "Hide notes" : "Show notes", click: toggleVisible },
    { label: "Click-through", type: "checkbox", checked: state.clickThrough, click: () => send("through") },
    { label: state.playing ? "Pause scrolling" : "Play scrolling", click: () => send("play") },
    { label: "Move under camera", click: placeUnderCamera },
    { type: "separator" },
    { label: "Quit Onion Skin Notes", click: () => app.quit() },
  ]));
}

function createWindow() {
  win = new BrowserWindow({
    width: 680,
    height: 250,
    minWidth: 420,
    minHeight: 110,
    frame: false,
    transparent: true,
    backgroundColor: "#00000000",
    hasShadow: false,
    alwaysOnTop: true,
    // Windows cannot reliably resize a see-through window, so only the Mac window resizes.
    resizable: isMac,
    maximizable: false,
    fullscreenable: false,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      // Keeps Play scrolling smoothly while another app has the focus.
      backgroundThrottling: false,
    },
  });

  win.setAlwaysOnTop(true, "screen-saver");
  if (isMac) {
    win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
    if (app.dock) app.dock.show();
  }
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", (event) => event.preventDefault());
  win.loadFile(path.join(__dirname, "index.html"));
  win.once("ready-to-show", () => {
    placeUnderCamera();
    win.show();
  });
  win.on("closed", () => { win = null; });
}

function registerShortcuts() {
  const missed = [];
  const reg = (key, fn) => {
    let ok = false;
    try { ok = globalShortcut.register(key, fn); } catch { ok = false; }
    if (!ok) missed.push(key);
  };
  reg(KEYS.through, () => send("through"));
  reg(KEYS.hide, toggleVisible);
  reg(KEYS.down, () => send("down"));
  reg(KEYS.up, () => send("up"));
  reg(KEYS.play, () => send("play"));
  return missed;
}

function start() {
  createWindow();

  const icon = nativeImage.createFromPath(path.join(__dirname, "assets", "icon.png"));
  const size = isMac ? 18 : 16;
  try {
    tray = new Tray(icon.resize({ width: size, height: size }));
    tray.setToolTip("Onion Skin Notes");
    if (!isMac) tray.on("click", toggleVisible);
    buildTray();
  } catch { tray = null; }

  const missed = registerShortcuts();
  win.webContents.once("did-finish-load", () => { if (missed.length) send("missed", missed); });

  const fromWindow = (event) => !!win && event.sender === win.webContents;
  ipcMain.on("osn:set-ignore", (event, on) => {
    if (!fromWindow(event)) return;
    if (on) win.setIgnoreMouseEvents(true, { forward: true });
    else win.setIgnoreMouseEvents(false);
  });
  ipcMain.on("osn:under-camera", (event) => { if (fromWindow(event)) placeUnderCamera(); });
  ipcMain.on("osn:size", (event, index) => { if (fromWindow(event)) applySize(index); });
  ipcMain.on("osn:hide", (event) => { if (fromWindow(event)) toggleVisible(); });
  ipcMain.on("osn:quit", (event) => { if (fromWindow(event)) app.quit(); });
  ipcMain.on("osn:protect", (event, on) => { if (fromWindow(event)) win.setContentProtection(!!on); });
  ipcMain.on("osn:state", (event, next) => {
    if (!fromWindow(event) || !next) return;
    state.clickThrough = !!next.clickThrough;
    state.playing = !!next.playing;
    buildTray();
  });
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => { if (win) win.show(); });
  app.whenReady().then(start);
  // Clicking the Dock icon brings hidden notes back.
  app.on("activate", () => {
    if (win && !win.isVisible()) {
      win.show();
      buildTray();
    }
  });
  app.on("window-all-closed", () => app.quit());
  app.on("will-quit", () => globalShortcut.unregisterAll());
}
