import { withExclusiveCourseLock } from "./orbit/src/core/course-lock.js";
import { DEMO_COURSE_ID } from "./orbit/src/core/demo-course.js";
import { ProgressionModel } from "./orbit/src/core/progression.js";

const invoke = window.__TAURI__?.core?.invoke;
const platform = document.querySelector('meta[name="orbit-launcher"]')?.content;
const android = platform === "android";
const form = document.querySelector("#connect");
const server = document.querySelector("#server");
const open = document.querySelector("#open-course");
const offline = document.querySelector("#open-offline");
const reset = document.querySelector("#reset-offline");
const resetDialog = document.querySelector("#reset-dialog");
const offlineStatus = document.querySelector("#offline-status");
const connectionStatus = document.querySelector("#connection-status");
const version = document.querySelector("#version");
const check = document.querySelector("#check-updates");
const install = document.querySelector("#install-update");
const updateStatus = document.querySelector("#update-status");
const installed = document.querySelector("#installed-release");
let hasSigningKey = false;
let launcherReady = false;

function setBusy(busy) {
  server.disabled = open.disabled = offline.disabled = reset.disabled = busy || !launcherReady;
  install.disabled = busy;
  check.disabled = busy || !hasSigningKey;
}

async function action(status, message, work) {
  setBusy(true);
  status.textContent = message;
  try {
    status.textContent = await work();
  } catch (error) {
    status.textContent = typeof error === "string" ? error : "La acción no pudo completarse. Vuelve a intentarlo.";
  } finally {
    setBusy(false);
  }
}

async function showInstalledRelease() {
  const response = await fetch("./installed-release.json");
  if (!response.ok) throw new Error("No se encontraron las notas empaquetadas.");
  const release = await response.json();
  version.textContent = `v${release.version}`;
  version.hidden = false;
  const label = document.createElement("p");
  label.className = "installed-version";
  label.textContent = `Versión instalada · ${release.version}`;
  installed.append(label);
  for (const group of release.notes) {
    const title = document.createElement("h3");
    title.textContent = group.title;
    const items = document.createElement("ul");
    for (const note of group.items) {
      const item = document.createElement("li");
      item.textContent = note;
      items.append(item);
    }
    installed.append(title, items);
  }
}

function navigateAndroid(destination, address) {
  const url = new URL(destination, window.location.href);
  if (address !== undefined) url.searchParams.set("address", address);
  window.location.assign(url);
}

if (invoke || android) {
  offline.addEventListener("click", () => {
    void action(offlineStatus, "Abriendo Primer recorrido…", async () => {
      if (android) navigateAndroid("./orbit/index.html");
      else await invoke("open_offline");
      return "";
    });
  });
  reset.addEventListener("click", () => {
    resetDialog.returnValue = "cancel";
    resetDialog.showModal();
  });
  resetDialog.addEventListener("close", () => {
    if (resetDialog.returnValue !== "reset") return;
    void action(offlineStatus, "Restableciendo el avance…", async () => {
      try {
        await withExclusiveCourseLock(() => {
          const progress = ProgressionModel.demoResetStorage();
          if (progress.inspect().pending) progress.recover();
          progress.reset();
        }, { courseId: DEMO_COURSE_ID });
      } catch (error) {
        if (error?.code === "course-in-use") throw "Cierra Primer recorrido antes de restablecer el avance.";
        throw "No se pudo restablecer el avance. Cierra la demo y vuelve a intentarlo.";
      }
      return "Avance de Estudiante y Docente restablecido.";
    });
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const address = server.value;
    if (android) {
      navigateAndroid("./connect", address);
      return;
    }
    void action(connectionStatus, "Abriendo el curso…", async () => {
      const saved = await invoke("connect_course", { address });
      return saved ? "" : "El curso se abrió. La dirección no pudo guardarse en este equipo.";
    });
  });
}

if (invoke) {
  check.hidden = false;
  check.addEventListener("click", () => {
    install.hidden = true;
    void action(updateStatus, "Buscando una versión nueva…", async () => {
      const available = await invoke("check_updates");
      if (!available) return "Ya tienes la versión más reciente.";
      install.hidden = false;
      return `ORBIT ${available} está disponible.`;
    });
  });

  install.addEventListener("click", () => {
    install.hidden = true;
    void action(updateStatus, "Descargando y verificando la actualización…", async () => {
      await invoke("install_update");
      return "Reiniciando ORBIT…";
    });
  });

  await action(connectionStatus, "Preparando la conexión…", async () => {
    const info = await invoke("launcher_info");
    server.value = info.server ?? "";
    version.textContent = `v${info.version}`;
    version.hidden = false;
    hasSigningKey = info.signedUpdates;
    launcherReady = true;
    updateStatus.textContent = hasSigningKey ? "" : "Las actualizaciones se habilitan en el instalador firmado.";
    return "";
  });
} else if (android) {
  const params = new URLSearchParams(window.location.search);
  server.value = params.get("server") ?? "";
  if (params.has("invalid")) connectionStatus.textContent = "Introduce un enlace HTTPS válido de ORBIT.";
  document.querySelector("#android-update").hidden = false;
  launcherReady = true;
  setBusy(false);
} else {
  connectionStatus.textContent = "Abre esta pantalla desde la aplicación ORBIT.";
}

try {
  await showInstalledRelease();
} catch {
  installed.textContent = "No se pudieron leer las notas de la versión instalada.";
}
