const path = require("path");
const { app, BrowserWindow } = require("electron");
const { fork } = require("child_process");

let mainWindow;
let backendProcess;

function runBackend() {
  // Path to backend in dev vs packaged
  const backendDir = app.isPackaged
    ? path.join(process.resourcesPath, "backend") // packaged: resources/backend
    : path.join(__dirname, "backend");            // dev: project/backend

  const backendScript = path.join(backendDir, "app.js");

  // Fork backend with --backend flag
  backendProcess = fork(backendScript, ["--backend"], {
    cwd: backendDir,       // so node_modules are found
    stdio: "inherit"       // show logs in Electron console
  });

  backendProcess.on("error", (err) => console.error("❌ Backend failed:", err));
  backendProcess.on("exit", (code) => console.log(`❌ Backend exited with code ${code}`));
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
    icon: path.join(__dirname, "build", "logo.ico"), // 👈 here too

  });

  const startURL = app.isPackaged
    ? `file://${path.join(__dirname, "frontend", "build", "index.html")}`
    : "http://localhost:3000";

  mainWindow.loadURL(startURL);

  mainWindow.on("closed", () => {
    mainWindow = null;
    if (backendProcess) backendProcess.kill();
  });
}

// Run backend + create window when Electron is ready
app.on("ready", () => {
  runBackend();
  createWindow();
});

app.on("window-all-closed", () => {
  if (backendProcess) backendProcess.kill();
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (!mainWindow) createWindow();
});
