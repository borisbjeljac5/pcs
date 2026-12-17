const { app, BrowserWindow, Menu, shell, dialog, ipcMain, nativeTheme } = require('electron');
const path = require('path');
const fs = require('fs');

const isWin = process.platform === 'win32';
let win = null;

// Single instance: second launch focuses the existing window (Windows 11 + Linux).
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
  });
}

function createWindow() {
  const opts = {
    width: 1600,
    height: 1000,
    minWidth: 1024,
    minHeight: 640,
    show: false,
    autoHideMenuBar: false,
    backgroundColor: '#14161a',
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: true
    }
  };
  // Windows 11: Mica backdrop + native title bar overlay when available.
  if (isWin) {
    opts.backgroundMaterial = 'mica';
    opts.titleBarStyle = 'hidden';
    opts.titleBarOverlay = { color: '#14161a', symbolColor: '#e8eaed', height: 40 };
  }
  win = new BrowserWindow(opts);
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  win.loadFile(path.join(__dirname, 'app', 'index.html'));

  // External links open in the system browser (Firefox on Boris's machines).
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file://')) { e.preventDefault(); shell.openExternal(url); }
  });

  // Downloads (PDF/SVG/ZIP exports) go through the native save dialog.
  win.webContents.session.on('will-download', (e, item) => {
    const name = item.getFilename();
    const target = dialog.showSaveDialogSync(win, {
      title: 'Save export',
      defaultPath: path.join(app.getPath('downloads'), name)
    });
    if (target) item.setSavePath(target); else e.preventDefault();
  });

  const template = [
    {
      label: 'File',
      submenu: [
        { label: 'Open project…', accelerator: 'CmdOrCtrl+O', click: () => win.webContents.send('menu', 'open-project') },
        { label: 'Save project', accelerator: 'CmdOrCtrl+S', click: () => win.webContents.send('menu', 'save-project') },
        { type: 'separator' },
        { label: 'Print…', accelerator: 'CmdOrCtrl+P', click: () => win.webContents.print() },
        { type: 'separator' },
        isWin ? { role: 'quit', label: 'Exit' } : { role: 'quit' }
      ]
    },
    { label: 'Edit', submenu: [
      { role: 'undo' }, { role: 'redo' }, { type: 'separator' },
      { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }
    ]},
    { label: 'View', submenu: [
      { role: 'reload' }, { role: 'forceReload' }, { type: 'separator' },
      { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' },
      { type: 'separator' }, { role: 'togglefullscreen' }, { role: 'toggleDevTools' }
    ]},
    { label: 'Help', submenu: [
      { label: 'Contact the developer', click: () => {
        shell.openExternal('mailto:borisbjeljac5@gmail.com?subject=' +
          encodeURIComponent('Pocket Card Studio 0.1 - inquiry'));
      }},
      { label: 'About Pocket Card Studio', click: async () => {
        const r = await dialog.showMessageBox(win, {
          type: 'info',
          title: 'About Pocket Card Studio',
          message: 'Pocket Card Studio, version 0.1',
          detail: 'Nursing pocket card designer.\nEnglish interface, Slovenian card text.\nWorks fully offline; projects and local fonts stay on this device.\n\nDeveloper: Boris Bjeljac\nContact for inquiries or questions:\nborisbjeljac5@gmail.com',
          buttons: ['Close', 'Email the developer'],
          defaultId: 0,
          cancelId: 0
        });
        if (r.response === 1) {
          shell.openExternal('mailto:borisbjeljac5@gmail.com?subject=' +
            encodeURIComponent('Pocket Card Studio 0.1 - inquiry'));
        }
      }}
    ]}
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

// Native file bridge for project open/save (used when the studio calls it).
ipcMain.handle('dialog:openProject', async () => {
  const r = await dialog.showOpenDialog(win, {
    title: 'Open Pocket Card Studio project',
    filters: [
      { name: 'Pocket Card Studio project', extensions: ['json', 'pcard'] },
      { name: 'All files', extensions: ['*'] }
    ],
    properties: ['openFile']
  });
  if (r.canceled || !r.filePaths.length) return null;
  return { path: r.filePaths[0], content: fs.readFileSync(r.filePaths[0], 'utf8') };
});
ipcMain.handle('dialog:saveProject', async (_e, content, suggested) => {
  const r = await dialog.showSaveDialog(win, {
    title: 'Save Pocket Card Studio project',
    defaultPath: path.join(app.getPath('documents'), suggested || 'pocket-cards.pcard.json'),
    filters: [{ name: 'Pocket Card Studio project', extensions: ['json'] }]
  });
  if (r.canceled || !r.filePath) return null;
  fs.writeFileSync(r.filePath, content, 'utf8');
  return r.filePath;
});
ipcMain.handle('app:info', () => ({
  version: app.getVersion(),
  platform: process.platform,
  dark: nativeTheme.shouldUseDarkColors
}));

app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
