// Bicz: a whip on the mouse cursor, drawn over the whole Windows desktop.
// No window of its own: one see-through layer that lets every click through,
// an icon by the clock, and two shortcuts.
const { app, BrowserWindow, Menu, Tray, globalShortcut, nativeImage, screen } = require('electron');
const path = require('path');
const fs = require('fs');

app.setName('Bicz');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

const TOGGLE = 'Control+Shift+B';
const QUIT = 'Control+Shift+Q';

let overlay = null;
let tray = null;
// started with --hidden (the start with Windows): wait out of sight for the shortcut
let shown = !process.argv.includes('--hidden');
let sound = true;
let ticker = null;

if (!app.requestSingleInstanceLock()) app.exit(0);
// Starting Bicz again while it runs switches the whip on or off, so a Windows
// shortcut key on Bicz.exe both starts it and toggles it.
app.on('second-instance', () => toggle());

const LOGIN = { args: ['--hidden'] };
const startsWithWindows = () => app.getLoginItemSettings(LOGIN).openAtLogin;

// every screen at once
function allScreens() {
  let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
  for (const d of screen.getAllDisplays()) {
    x1 = Math.min(x1, d.bounds.x); y1 = Math.min(y1, d.bounds.y);
    x2 = Math.max(x2, d.bounds.x + d.bounds.width); y2 = Math.max(y2, d.bounds.y + d.bounds.height);
  }
  return { x: x1, y: y1, width: x2 - x1, height: y2 - y1 };
}

function trayIcon() {
  // a 16x16 picture drawn here, so the app needs no image file: a brown lash with a pale tip
  const n = 16, buf = Buffer.alloc(n * n * 4);
  const dot = (x, y, r, g, b) => {
    if (x < 0 || y < 0 || x >= n || y >= n) return;
    const i = (y * n + x) * 4;
    buf[i] = b; buf[i + 1] = g; buf[i + 2] = r; buf[i + 3] = 255;
  };
  for (let t = 0; t <= 60; t++) {
    const f = t / 60;
    const x = Math.round(1 + f * 13), y = Math.round(13 - f * 9 - Math.sin(f * Math.PI) * 4);
    const tip = f > 0.85;
    dot(x, y, tip ? 255 : 217, tip ? 240 : 119, tip ? 200 : 87);
    if (f < 0.45) dot(x, y + 1, 217, 119, 87);
  }
  return nativeImage.createFromBitmap(buf, { width: n, height: n });
}

function menu() {
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Bicz na ekranie', type: 'checkbox', checked: shown, accelerator: 'Ctrl+Shift+B', click: toggle },
    { label: 'Dźwięk', type: 'checkbox', checked: sound, click: () => { sound = !sound; send('sound', sound); menu(); } },
    { label: 'Uruchamiaj z Windowsem (schowany, czeka na Ctrl+Shift+B)', type: 'checkbox', checked: startsWithWindows(), click: () => { app.setLoginItemSettings({ ...LOGIN, openAtLogin: !startsWithWindows() }); menu(); } },
    { type: 'separator' },
    { label: 'Zamknij Bicz', accelerator: 'Ctrl+Shift+Q', click: () => app.quit() },
  ]));
}

// false once quitting starts: the layer is gone then, and touching it would throw
function alive() {
  return !!overlay && !overlay.isDestroyed();
}

function send(channel, value) {
  if (alive()) overlay.webContents.send(channel, value);
}

function toggle() {
  if (!alive()) return;
  shown = !shown;
  if (shown) { overlay.showInactive(); overlay.setAlwaysOnTop(true, 'screen-saver'); } else overlay.hide();
  send('shown', shown);
  menu();
}

function fit() {
  if (alive()) overlay.setBounds(allScreens());
}

app.whenReady().then(() => {
  overlay = new BrowserWindow({
    ...allScreens(),
    show: false,
    transparent: true,
    frame: false,
    resizable: false,
    movable: false,
    focusable: false,
    skipTaskbar: true,
    hasShadow: false,
    thickFrame: false,
    enableLargerThanScreen: true,
    alwaysOnTop: true,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), backgroundThrottling: false },
  });
  overlay.setAlwaysOnTop(true, 'screen-saver');
  overlay.setIgnoreMouseEvents(true);
  overlay.loadFile(path.join(__dirname, 'bicz.html'));
  overlay.once('ready-to-show', () => { if (shown) overlay.showInactive(); fit(); });

  // The layer lets clicks through, so it gets no mouse events of its own:
  // the cursor position is read here and sent to it.
  ticker = setInterval(() => {
    if (!shown || !alive()) return;
    const p = screen.getCursorScreenPoint();
    const b = overlay.getBounds();
    send('cursor', { x: p.x - b.x, y: p.y - b.y });
  }, 8);

  screen.on('display-added', fit);
  screen.on('display-removed', fit);
  screen.on('display-metrics-changed', fit);

  tray = new Tray(trayIcon());
  tray.setToolTip('Bicz (Ctrl+Shift+B chowa, Ctrl+Shift+Q zamyka)');
  tray.on('click', toggle);
  menu();

  globalShortcut.register(TOGGLE, toggle);
  globalShortcut.register(QUIT, () => app.quit());

  // Self-check, run by hand: BICZ_CHECK=<folder> waits, then writes there what
  // the layer reports and a picture of it, and quits.
  if (process.env.BICZ_CHECK) {
    setTimeout(async () => {
      const dir = process.env.BICZ_CHECK;
      const state = await overlay.webContents.executeJavaScript('for (let i = 0; i < 12; i++) crackSound(1, i % 2 === 0); swishSound(1); JSON.stringify({ ...window.__biczState(), audio: ac.state })');
      fs.writeFileSync(path.join(dir, 'bicz-state.json'), state);
      const img = await Promise.race([overlay.webContents.capturePage(), new Promise((r) => setTimeout(r, 3000))]);
      if (img) fs.writeFileSync(path.join(dir, 'bicz.png'), img.toPNG());
      app.quit();
    }, 3500);
  }
});

app.on('before-quit', () => clearInterval(ticker));
app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => app.quit());
