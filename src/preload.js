'use strict';

const { contextBridge, ipcRenderer, webUtils } = require('electron');

const invoke = (channel, payload) => ipcRenderer.invoke(channel, payload);

contextBridge.exposeInMainWorld('cloud', {
  getPathForFile: (file) => {
    try {
      return webUtils.getPathForFile(file) || '';
    } catch (e) {
      return '';
    }
  },
  getState: () => invoke('app:get-state'),
  requestCode: (payload) => invoke('auth:request-code', payload),
  resendCode: () => invoke('auth:resend-code'),
  submitCode: (payload) => invoke('auth:submit-code', payload),
  submitPassword: (payload) => invoke('auth:submit-password', payload),
  reconnect: () => invoke('auth:reconnect'),
  logout: () => invoke('auth:logout'),
  pickFiles: () => invoke('files:pick'),
  describeFiles: (paths) => invoke('files:describe', { paths }),
  upload: (payload) => invoke('files:upload', payload),
  download: (payload) => invoke('files:download', payload),
  preview: (payload) => invoke('files:preview', payload),
  edit: (payload) => invoke('files:edit', payload),
  remove: (payload) => invoke('files:delete', payload),
  sync: () => invoke('files:sync'),
  showItem: (payload) => invoke('shell:show-item', payload),
  openExternal: (payload) => invoke('shell:open-external', payload),
  onEvent: (callback) => {
    const listener = (_event, payload) => {
      try { callback(payload); } catch (err) { console.error('event handler failed', err); }
    };
    ipcRenderer.on('event', listener);
    return () => ipcRenderer.removeListener('event', listener);
  },
});
