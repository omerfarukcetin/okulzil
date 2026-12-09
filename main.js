// Electron kabuğu: sunucuyu başlatır, panoyu TV'lere tam ekran açar.
const path = require('path');
const fs = require('fs');
const { app, BrowserWindow, powerSaveBlocker, dialog, Tray, Menu, nativeImage, shell } = require('electron');
const { startServer } = require('./server/server');

const PORT = Number(process.env.ZIL_PORT) || 3000;

// Tarayıcı kuralı: kullanıcı tıklamadan ses çalınmaz. Zil için bunu kapatıyoruz.
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

if (!app.requestSingleInstanceLock()) {
  app.quit();
}

let pano = null;
let panel = null;
let server = null;
let quitting = false;

// --- Otomatik güncelleme (sadece kurulum dosyasıyla kurulan programda) ---
// Yeni sürüm GitHub'dan arka planda iner; ders yokken (akşam/gece, hafta sonu) kendiliğinden kurulur ve program yeniden açılır.
const upd = { supported: false, state: 'idle', version: null, progress: 0, error: null, lastCheck: null, current: app.getVersion() };
let autoUpdater = null;
function setupUpdater() {
  if (!app.isPackaged) return null;
  try {
    autoUpdater = require('electron-updater').autoUpdater;
  } catch (e) {
    return null;
  }
  upd.supported = true;
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on('checking-for-update', () => { upd.state = 'checking'; upd.error = null; });
  autoUpdater.on('update-available', (i) => { upd.state = 'downloading'; upd.version = i.version; upd.progress = 0; });
  autoUpdater.on('update-not-available', () => { upd.state = 'latest'; });
  autoUpdater.on('download-progress', (p) => { upd.state = 'downloading'; upd.progress = Math.round(p.percent || 0); });
  autoUpdater.on('update-downloaded', (i) => {
    upd.state = 'downloaded'; upd.version = i.version; upd.progress = 100;
    if (server) server.log('Yeni sürüm indirildi: ' + i.version + ' (ders yokken kurulacak)');
  });
  autoUpdater.on('error', (e) => { upd.state = 'error'; upd.error = String((e && e.message) || e).slice(0, 200); });
  const check = async () => {
    upd.lastCheck = Date.now();
    try { await autoUpdater.checkForUpdates(); } catch (e) { upd.state = 'error'; upd.error = String((e && e.message) || e).slice(0, 200); }
    return { ...upd };
  };
  const install = () => {
    if (upd.state !== 'downloaded') return { ok: false, error: 'Kurulmayı bekleyen güncelleme yok' };
    if (server) server.log('Güncelleme kuruluyor: ' + upd.version);
    quitting = true;
    setTimeout(() => {
      if (server) { server.close(); server = null; }
      autoUpdater.quitAndInstall(true, true); // sessiz kur, sonra programı yeniden aç
    }, 1500);
    return { ok: true };
  };
  setTimeout(check, 60 * 1000);
  setInterval(check, 3 * 60 * 60 * 1000);
  // İndirilmiş güncelleme ders yokken kurulsun
  setInterval(() => { if (upd.state === 'downloaded' && server && server.isQuiet()) install(); }, 5 * 60 * 1000);
  return { status: () => ({ ...upd }), check, install };
}

// --- Pencere tercihi (bu bilgisayara özel) ---
// Sistem odasında tam ekran olmalı; başka bir bilgisayarda denerken pencere ya da gizli kullanılabilir.
const prefsFile = () => path.join(app.getPath('userData'), 'pencere.json');
let prefs = { mode: 'fullscreen' };
function loadPrefs() {
  try { prefs = { ...prefs, ...JSON.parse(fs.readFileSync(prefsFile(), 'utf8')) }; } catch (e) { /* ilk açılış */ }
}
function savePrefs() {
  try { fs.writeFileSync(prefsFile(), JSON.stringify(prefs)); } catch (e) { /* yoksay */ }
}

function createPano() {
  const full = prefs.mode === 'fullscreen';
  pano = new BrowserWindow({
    width: 1280,
    height: 760,
    fullscreen: full,
    kiosk: full,
    show: prefs.mode !== 'hidden',
    autoHideMenuBar: true,
    title: 'Okul Zil ve Pano',
    icon: path.join(__dirname, 'build', 'icon.png'),
    backgroundColor: '#0E1A2B',
    webPreferences: { backgroundThrottling: false }
  });
  pano.setMenuBarVisibility(false);
  pano.loadURL(`http://localhost:${PORT}/pano/`);

  // Ses kilidi: bazı Windows bilgisayarlarda ses ilk tıklamaya kadar kapalı kalıyor.
  // Program, kullanıcı tıklamış gibi sesi kendisi açar (kimsenin ekrana tıklaması gerekmesin).
  const unlockAudio = () => {
    if (!pano || pano.isDestroyed()) return;
    pano.webContents.executeJavaScript("document.dispatchEvent(new MouseEvent('click'))", true).catch(() => {});
  };
  pano.webContents.on('did-finish-load', () => { setTimeout(unlockAudio, 800); setTimeout(unlockAudio, 4000); });
  const unlockTimer = setInterval(unlockAudio, 60 * 1000);
  pano.on('closed', () => clearInterval(unlockTimer));

  // Pano çökerse ya da donarsa kendini yeniden yükler
  pano.webContents.on('render-process-gone', () => setTimeout(() => pano && pano.reload(), 2000));
  pano.on('unresponsive', () => pano && pano.reload());
  pano.webContents.on('did-fail-load', () => setTimeout(() => pano && pano.reload(), 3000));
  // Pencere kapatma düğmesi programı kapatmasın: pano gizlenir, zil çalmaya devam eder
  pano.on('close', (e) => {
    if (quitting) return;
    e.preventDefault();
    setMode('hidden');
    showTrayHint();
  });
  pano.on('closed', () => { pano = null; });
  // Windows kapatılırken düzgün kapan (beklenmedik kapanma sayılmasın)
  pano.on('session-end', () => { quitting = true; if (server) { server.close(); server = null; } });
  // Kısayollar sadece pano penceresindeyken çalışır (başka programların Ctrl+Shift+P'sini çalmasın)
  pano.webContents.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown' || !input.control || !input.shift) return;
    const k = input.key.toLowerCase();
    if (k === 'p' && !input.alt) { e.preventDefault(); togglePanel(); }
    else if (k === 'f' && !input.alt) { e.preventDefault(); setMode(prefs.mode === 'fullscreen' ? 'window' : 'fullscreen'); }
    else if (k === 'h' && !input.alt) { e.preventDefault(); setMode('hidden'); showTrayHint(); }
    else if (k === 'q' && input.alt) { e.preventDefault(); askQuit(); }
  });
}

// mode: fullscreen | window | hidden  (gizliyken de zil ve anons çalar)
function setMode(mode) {
  prefs.mode = mode;
  savePrefs();
  if (!pano) { createPano(); return refreshTray(); }
  if (mode === 'hidden') {
    pano.setKiosk(false);
    pano.setFullScreen(false);
    pano.hide();
  } else if (mode === 'window') {
    pano.setKiosk(false);
    pano.setFullScreen(false);
    pano.show();
    pano.focus();
  } else {
    pano.show();
    pano.setKiosk(true);
    pano.focus();
  }
  refreshTray();
}

function askQuit() {
  const r = dialog.showMessageBoxSync(pano && pano.isVisible() ? pano : null, { type: 'warning', buttons: ['Vazgeç', 'Kapat'], defaultId: 0, cancelId: 0, message: 'Zil programı kapatılsın mı?', detail: 'Kapalıyken zil çalmaz. Sadece ekranı kaldırmak istiyorsanız "Panoyu gizle"yi kullanın.' });
  if (r === 1) { quitting = true; if (server) { server.close(); server = null; } app.exit(0); }
}

function openPanelInBrowser() {
  shell.openExternal(`http://localhost:${PORT}/panel/`);
}

// --- Sistem tepsisi (saatin yanındaki simge) ---
let tray = null;
let hintShown = false;
function trayIcon() {
  const img = nativeImage.createFromPath(path.join(__dirname, 'build', 'icon.png'));
  return img.isEmpty() ? img : img.resize({ width: 16, height: 16 });
}
function refreshTray() {
  if (!tray) return;
  const login = app.isPackaged ? app.getLoginItemSettings().openAtLogin : false;
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Okul Zil ve Pano', enabled: false },
    { type: 'separator' },
    { label: 'Tam ekran pano', type: 'radio', checked: prefs.mode === 'fullscreen', click: () => setMode('fullscreen') },
    { label: 'Pencerede pano', type: 'radio', checked: prefs.mode === 'window', click: () => setMode('window') },
    { label: 'Panoyu gizle (zil çalmaya devam eder)', type: 'radio', checked: prefs.mode === 'hidden', click: () => setMode('hidden') },
    { type: 'separator' },
    { label: 'Kontrol panelini aç (tarayıcıda)', click: openPanelInBrowser },
    { label: 'Windows açılınca başlasın', type: 'checkbox', checked: login, enabled: app.isPackaged, click: (i) => { app.setLoginItemSettings({ openAtLogin: i.checked }); refreshTray(); } },
    { type: 'separator' },
    { label: 'Programı kapat…', click: askQuit }
  ]));
}
function createTray() {
  tray = new Tray(trayIcon());
  tray.setToolTip('Okul Zil ve Pano — zil çalışıyor');
  tray.on('click', () => setMode(prefs.mode === 'hidden' ? 'window' : prefs.mode));
  tray.on('double-click', () => setMode('fullscreen'));
  refreshTray();
}
function showTrayHint() {
  if (hintShown || !tray || process.platform !== 'win32') return;
  hintShown = true;
  tray.displayBalloon({ title: 'Okul Zil arka planda çalışıyor', content: 'Zil ve anonslar çalmaya devam eder. Panoyu geri açmak için saatin yanındaki simgeye tıklayın.', iconType: 'info' });
}

// Ctrl+Shift+P: sistem odasındaki bilgisayarda küçük kontrol paneli.
// Not: Ekran çoğaltıcı ile TV'lere yansıdığı için kısa süre açık tutun.
function togglePanel() {
  if (panel) { panel.close(); return; }
  panel = new BrowserWindow({ width: 440, height: 820, alwaysOnTop: true, autoHideMenuBar: true, title: 'Zil Paneli' });
  panel.loadURL(`http://localhost:${PORT}/panel/`);
  let idle = setTimeout(() => panel && panel.close(), 3 * 60 * 1000);
  panel.webContents.on('before-input-event', () => {
    clearTimeout(idle);
    idle = setTimeout(() => panel && panel.close(), 3 * 60 * 1000);
  });
  panel.on('closed', () => { clearTimeout(idle); panel = null; });
}

app.whenReady().then(() => {
  try {
    const updater = setupUpdater();
    server = startServer({
      dataDir: app.getPath('userData'),
      port: PORT,
      bundledSoundsDir: path.join(__dirname, 'sounds'),
      updater: updater || null,
      appVersion: app.isPackaged ? app.getVersion() : null
    });
  } catch (e) {
    dialog.showErrorBox('Sunucu başlatılamadı', String(e && e.message));
    app.quit();
    return;
  }

  // Ekran ve bilgisayar uykuya geçmesin
  powerSaveBlocker.start('prevent-display-sleep');

  loadPrefs();
  // Windows açılınca otomatik başla (paketlenmiş sürümde; ilk kurulumda bir kez açılır, sonra tepsi menüsünden değiştirilebilir)
  if (app.isPackaged && !prefs.loginSet) {
    app.setLoginItemSettings({ openAtLogin: true });
    prefs.loginSet = true;
    savePrefs();
  }

  createTray();
  setTimeout(createPano, 500);
});

// Masaüstü kısayoluna tekrar tıklanırsa: program zaten açık, panoyu göster
app.on('second-instance', () => setMode(prefs.mode === 'hidden' ? 'window' : prefs.mode));
app.on('window-all-closed', () => {
  // Pano kapanırsa yeniden aç; zil sistemi kapanmamalı
  if (quitting) return;
  setTimeout(() => { if (!pano && !quitting) createPano(); }, 1000);
});
app.on('before-quit', () => { quitting = true; });
app.on('will-quit', () => {
  if (server) { server.close(); server = null; }
});
