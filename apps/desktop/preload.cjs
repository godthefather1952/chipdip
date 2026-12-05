const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('chipdip',{save:p=>ipcRenderer.invoke('project:save',p),open:()=>ipcRenderer.invoke('project:open'),render:p=>ipcRenderer.invoke('audio:render',p),library:()=>ipcRenderer.invoke('library:list'),saveMeasurement:()=>ipcRenderer.invoke('library:save')});
