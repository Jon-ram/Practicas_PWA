const CLAVE = "tareas";

// ---------- Estado local (arreglo en memoria) ----------
let tareas = cargarTareas();

// ---------- Persistencia (LocalStorage + JSON) ----------
function cargarTareas() {
  try {
    const raw = localStorage.getItem(CLAVE);
    return raw ? JSON.parse(raw) : [];   // String -> Objeto
  } catch (e) {
    console.error("Datos corruptos en LocalStorage:", e);
    return [];
  }
}

function guardarTareas() {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(tareas)); // Objeto -> String
  } catch (e) {
    alert("No se pudo guardar (¿cuota llena?)");
  }
}

// ---------- CRUD ----------
function agregarTarea(texto) {
  tareas.push({ id: Date.now(), texto, hecha: false });
  guardarTareas();
  render();
}

function alternarTarea(id) {
  const t = tareas.find(t => t.id === id);
  if (t) t.hecha = !t.hecha;
  guardarTareas();
  render();
}

function eliminarTarea(id) {
  tareas = tareas.filter(t => t.id !== id);
  guardarTareas();
  render();
}

function limpiarTodo() {
  if (!confirm("¿Borrar todas las tareas?")) return;
  tareas = [];
  localStorage.removeItem(CLAVE);
  render();
}

// ---------- Render DOM ----------
function render() {
  const lista = document.getElementById("lista");
  lista.innerHTML = "";

  if (tareas.length === 0) {
    lista.innerHTML = '<li class="vacio">No hay tareas todavía</li>';
  }

  tareas.forEach(t => {
    const li = document.createElement("li");
    if (t.hecha) li.classList.add("hecha");

    const span = document.createElement("span");
    span.textContent = t.texto;          // textContent evita inyección XSS
    span.addEventListener("click", () => alternarTarea(t.id));

    const btn = document.createElement("button");
    btn.textContent = "Eliminar";
    btn.addEventListener("click", () => eliminarTarea(t.id));

    li.append(span, btn);
    lista.appendChild(li);
  });

  const pendientes = tareas.filter(t => !t.hecha).length;
  document.getElementById("contador").textContent =
    `${tareas.length} en total · ${pendientes} pendientes`;
}

// ---------- Eventos ----------
document.addEventListener("DOMContentLoaded", () => {
  render(); // resistencia a recargas

  document.getElementById("form-tarea").addEventListener("submit", e => {
    e.preventDefault();
    const input = document.getElementById("texto");
    const texto = input.value.trim();
    if (texto) agregarTarea(texto);
    input.value = "";
    input.focus();
  });

  document.getElementById("btn-limpiar").addEventListener("click", limpiarTodo);
  actualizarEstadoRed();
});

// ---------- Indicador online/offline ----------
function actualizarEstadoRed() {
  const b = document.getElementById("estado-red");
  const online = navigator.onLine;
  b.textContent = online ? "Online" : "Offline";
  b.classList.toggle("offline", !online);
}
window.addEventListener("online", actualizarEstadoRed);
window.addEventListener("offline", actualizarEstadoRed);

// ---------- Service Worker (App Shell offline) ----------
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js")
      .then(reg => console.log("SW registrado:", reg.scope))
      .catch(err => console.error("Error SW:", err));
  });
}
