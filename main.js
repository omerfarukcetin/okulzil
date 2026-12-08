// Electron kabuğu: sunucuyu başlatır, panoyu TV'lere tam ekran açar.
const path = require('path');
const { app, BrowserWindow, globalShortcut, powerSaveBlocker, dialog } = require('electron');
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

function createPano() {
  pano = new BrowserWindow({
    fullscreen: true,
    kiosk: true,
    frame: false,
    autoHideMenuBar: true,
    backgroundColor: '#0E1A2B',
    webPreferences: { backgroundThrottling: false }
  });
  pano.loadURL(`http://localhost:${PORT}/pano/`);

  // Pano çökerse ya da donarsa kendini yeniden yükler
  pano.webContents.on('render-process-gone', () => setTimeout(() => pano && pano.reload(), 2000));
  pano.on('unresponsive', () => pano && pano.reload());
  pano.webContents.on('did-fail-load', () => setTimeout(() => pano && pano.reload(), 3000));
  pano.on('closed', () => { pano = null; });
  // Windows kapatılırken düzgün kapan (beklenmedik kapanma sayılmasın)
  pano.on('session-end', () => { quitting = true; if (server) { server.close(); server = null; } });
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

  // Windows açılınca otomatik başla (paketlenmiş sürümde)
  if (app.isPackaged) app.setLoginItemSettings({ openAtLogin: true });

  setTimeout(createPano, 500);

  globalShortcut.register('Control+Shift+P', togglePanel);
  // Programdan çıkış (kiosk modunda başka yol yok)
  globalShortcut.register('Control+Shift+Alt+Q', () => {
    const r = dialog.showMessageBoxSync({ type: 'warning', buttons: ['Vazgeç', 'Kapat'], defaultId: 0, message: 'Zil programı kapatılsın mı? Kapalıyken zil çalmaz.' });
    if (r === 1) { quitting = true; if (server) { server.close(); server = null; } app.exit(0); }
  });
});

app.on('second-instance', () => { if (pano) pano.focus(); });
app.on('window-all-closed', () => {
  // Pano kapanırsa yeniden aç; zil sistemi kapanmamalı
  if (quitting) return;
  setTimeout(() => { if (!pano && !quitting) createPano(); }, 1000);
});
app.on('before-quit', () => { quitting = true; });
app.on('will-quit', () => {
  globalShortcut.unregisterAll();
  if (server) { server.close(); server = null; }
});
