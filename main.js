const { app, BrowserWindow } = require("electron");
const serve = require("electron-serve").default;
const path = require("path");
const { spawn } = require("child_process");

const appServe = app.isPackaged ? serve({
  directory: path.join(__dirname, "out")
}) : null;

let pyProc = null;

const startBackend = () => {
  let pythonPath = "python";
  let scriptPath = path.join(__dirname, "CellExtractBackend", "api.py");
  let cwd = path.join(__dirname, "CellExtractBackend");

  if (app.isPackaged) {
    // When packaged, we expect a bundled executable in the 'resources/bin' folder
    // Created by PyInstaller
    pythonPath = path.join(process.resourcesPath, "bin", "api.exe");
    scriptPath = ""; // Not needed for .exe
    cwd = path.join(process.resourcesPath, "bin");
  }

  console.log("Starting backend:", pythonPath, scriptPath);

  const args = scriptPath ? [scriptPath] : [];

  pyProc = spawn(pythonPath, args, {
    cwd: cwd,
    env: { ...process.env, FLASK_DEBUG: "0", PYTHONIOENCODING: "utf-8" }
  });

  pyProc.stdout.on("data", (data) => console.log(`[BACKEND]: ${data}`));
  pyProc.stderr.on("data", (data) => console.error(`[BACKEND ERROR]: ${data}`));

  pyProc.on("error", (err) => {
    console.error("Failed to start backend process:", err);
  });
};

const createWindow = () => {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  if (app.isPackaged) {
    appServe(win).then(() => {
      win.loadURL("app://-");
    });
  } else {
    win.loadURL("http://localhost:3000");
    win.webContents.openDevTools();
  }
}

app.on("ready", () => {
  startBackend();
  createWindow();
});

app.on("window-all-closed", () => {
  if (pyProc) {
    pyProc.kill();
    pyProc = null;
  }
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("will-quit", () => {
  if (pyProc) {
    pyProc.kill();
  }
});