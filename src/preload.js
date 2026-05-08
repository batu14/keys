const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('serverKeys', {
  customers: {
    list: () => ipcRenderer.invoke('customers:list'),
    search: (query) => ipcRenderer.invoke('customers:search', query),
    get: (id) => ipcRenderer.invoke('customers:get', id),
    create: (data) => ipcRenderer.invoke('customers:create', data),
    update: (id, data) => ipcRenderer.invoke('customers:update', id, data),
    delete: (id) => ipcRenderer.invoke('customers:delete', id)
  },
  servers: {
    listByCustomer: (customerId) => ipcRenderer.invoke('servers:listByCustomer', customerId),
    get: (id) => ipcRenderer.invoke('servers:get', id),
    create: (data) => ipcRenderer.invoke('servers:create', data),
    update: (id, data) => ipcRenderer.invoke('servers:update', id, data),
    delete: (id) => ipcRenderer.invoke('servers:delete', id)
  },
  clipboard: {
    write: (text) => ipcRenderer.invoke('clipboard:write', text)
  },
  dialog: {
    confirm: (options) => ipcRenderer.invoke('dialog:confirm', options)
  }
});
