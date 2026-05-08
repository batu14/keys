const { app, BrowserWindow, ipcMain, dialog, clipboard } = require('electron');
const path = require('path');
const { initDatabase, customerOps, serverOps } = require('./database');

let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 980,
    minHeight: 640,
    title: 'ServerKeys - Müşteri Sunucu Yöneticisi',
    backgroundColor: '#0f172a',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));

  mainWindow.webContents.on('console-message', (_e, level, message, line, sourceId) => {
    if (level >= 2) {
      const levels = ['VERBOSE', 'INFO', 'WARNING', 'ERROR'];
      console.log(`[renderer:${levels[level] || level}] ${message} (${sourceId}:${line})`);
    }
  });

  if (process.argv.includes('--dev')) {
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  initDatabase();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

ipcMain.handle('customers:list', () => customerOps.getAll());
ipcMain.handle('customers:search', (_e, query) => customerOps.search(query));
ipcMain.handle('customers:get', (_e, id) => customerOps.getById(id));
ipcMain.handle('customers:create', (_e, data) => customerOps.create(data));
ipcMain.handle('customers:update', (_e, id, data) => customerOps.update(id, data));
ipcMain.handle('customers:delete', (_e, id) => customerOps.delete(id));

ipcMain.handle('servers:listByCustomer', (_e, customerId) => serverOps.getByCustomer(customerId));
ipcMain.handle('servers:get', (_e, id) => serverOps.getById(id));
ipcMain.handle('servers:create', (_e, data) => serverOps.create(data));
ipcMain.handle('servers:update', (_e, id, data) => serverOps.update(id, data));
ipcMain.handle('servers:delete', (_e, id) => serverOps.delete(id));

ipcMain.handle('clipboard:write', (_e, text) => {
  clipboard.writeText(text || '');
  return true;
});

ipcMain.handle('dialog:confirm', async (_e, options) => {
  const result = await dialog.showMessageBox(mainWindow, {
    type: 'question',
    buttons: [options.confirmLabel || 'Evet', options.cancelLabel || 'İptal'],
    defaultId: 1,
    cancelId: 1,
    title: options.title || 'Onay',
    message: options.message || 'Emin misiniz?',
    detail: options.detail || ''
  });
  return result.response === 0;
});
