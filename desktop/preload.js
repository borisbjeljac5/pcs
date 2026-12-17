const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('pocketCardDesktop', {
  isDesktop: true,
  openProject: () => ipcRenderer.invoke('dialog:openProject'),
  saveProject: (content, suggested) => ipcRenderer.invoke('dialog:saveProject', content, suggested),
  appInfo: () => ipcRenderer.invoke('app:info'),
  onMenu: (cb) => ipcRenderer.on('menu', (_e, action) => cb(action))
});
