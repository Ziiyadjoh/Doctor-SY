const path = require("path");
const { app, BrowserWindow } = require("electron");
const { fork } = require("child_process");
const fs = require("fs");

let mainWindow;
let backendProcess;

function iconPath() {
  const packaged = path.join(process.resourcesPath || __dirname, "assets", "logo.ico");
  const dev = path.join(__dirname, "assets", "logo.ico");
  if (fs.existsSync(dev)) return dev;
  if (fs.existsSync(packaged)) return packaged;
  return undefined;
}

function runBackend() {
  if (!app.isPackaged && process.env.SKIP_BACKEND_FORK === "1") {
    console.log("Skipping backend fork (already started by npm script).");
    return;
  }

  const backendDir = app.isPackaged
    ? path.join(process.resourcesPath, "backend")
    : path.join(__dirname, "backend");

  const backendScript = path.join(backendDir, "app.js");

  backendProcess = fork(backendScript, ["--backend"], {
    cwd: backendDir,
    stdio: "inherit",
  });

  backendProcess.on("error", (err) => console.error("Backend failed:", err));
  backendProcess.on("exit", (code) => console.log(`Backend exited with code ${code}`));
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    title: "Doctor Sy",
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
    icon: iconPath(),
  });

  if (app.isPackaged) {
    mainWindow.loadFile(path.join(__dirname, "frontend", "build", "index.html"));
  } else {
    mainWindow.loadURL("http://localhost:3000");
  }

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

function stopBackend() {
  if (backendProcess) {
    backendProcess.kill();
    backendProcess = null;
  }
}

app.on("ready", () => {
  runBackend();
  createWindow();
});

app.on("window-all-closed", () => {
  stopBackend();
  if (process.platform !== "darwin") app.quit();
});

app.on("before-quit", stopBackend);

app.on("activate", () => {
  if (!mainWindow) {
    runBackend();
    createWindow();
  }
});
