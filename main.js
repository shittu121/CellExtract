const { app, BrowserWindow } = require("electron");
const serve = require("electron-serve").default;
const path = require("path");
const { spawn } = require("child_process");
const http = require("http");

const appServe = app.isPackaged ? serve({
  directory: path.join(__dirname, "out")
}) : null;

let pyProc = null;

// Poll http://localhost:5000/ until it responds OK, then resolve.
// Gives up after maxWaitMs and resolves anyway so the window always shows.
const waitForBackend = (maxWaitMs = 20000, intervalMs = 500) => {
  return new Promise((resolve) => {
    const start = Date.now();
    const check = () => {
      const req = http.get("http://localhost:5000/", (res) => {
        if (res.statusCode === 200) return resolve(true);
        retry();
      });
      req.on("error", retry);
      req.setTimeout(400, () => { req.destroy(); retry(); });
    };
    const retry = () => {
      if (Date.now() - start >= maxWaitMs) return resolve(false);
      setTimeout(check, intervalMs);
    };
    check();
  });
};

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

  return win;
};

app.on("ready", async () => {
  startBackend();
  const win = createWindow();

  // Show loading screen immediately so users see progress instead of a blank window
  win.loadFile(path.join(__dirname, "loading.html"));

  // Wait up to 20s for Python backend to become ready, then navigate to the app
  await waitForBackend(20000, 500);

  if (app.isPackaged) {
    appServe(win).then(() => {
      win.loadURL("app://-");
    });
  } else {
    win.loadURL("http://localhost:3000");
    win.webContents.openDevTools();
  }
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