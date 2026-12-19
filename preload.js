const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('bicz', {
  onCursor: (cb) => ipcRenderer.on('cursor', (_e, p) => cb(p)),
  onSound: (cb) => ipcRenderer.on('sound', (_e, on) => cb(on)),
  onShown: (cb) => ipcRenderer.on('shown', (_e, on) => cb(on)),
});
