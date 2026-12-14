// The only bridge between the notes page and the app. The page gets these few functions and nothing else.
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("osn", {
  platform: process.platform,
  setIgnore: (on) => ipcRenderer.send("osn:set-ignore", !!on),
  underCamera: () => ipcRenderer.send("osn:under-camera"),
  setSize: (index) => ipcRenderer.send("osn:size", index),
  toggleVisible: () => ipcRenderer.send("osn:hide"),
  setProtect: (on) => ipcRenderer.send("osn:protect", !!on),
  quit: () => ipcRenderer.send("osn:quit"),
  reportState: (state) => ipcRenderer.send("osn:state", state),
  onCommand: (fn) => ipcRenderer.on("osn:cmd", (_event, cmd, data) => fn(cmd, data)),
});
