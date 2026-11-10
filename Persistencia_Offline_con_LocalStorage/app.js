/* =========================================================
   1) PREFERENCIAS (LocalStorage) - Paso 2 + reto relámpago
   ========================================================= */
const PREF_KEY = "pwa_pref";

function cargarPrefs() {
  try {
    const raw = localStorage.getItem(PREF_KEY);
    return raw ? JSON.parse(raw) : { theme: "claro", lang: "es", conectado: true };
  } catch (e) {
    return { theme: "claro", lang: "es", conectado: true };
  }
}
function guardarPrefs() {
  localStorage.setItem(PREF_KEY, JSON.stringify(prefs));
}
let prefs = cargarPrefs();

function aplicarPrefs() {
  document.body.dataset.theme = prefs.theme;
  document.getElementById("chk-conexion").checked = prefs.conectado;
}

/* =========================================================
   2) TAREAS (LocalStorage) - CRUD completo
   ========================================================= */
const CLAVE = "tareas";

function cargarTareas() {
  try {
    const raw = localStorage.getItem(CLAVE);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error("Datos corruptos en LocalStorage:", e);
    return [];
  }
}
function guardarTareas() {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(tareas));
  } catch (e) {
    alert("No se pudo guardar (¿cuota llena?)");
  }
}
let tareas = cargarTareas();

function agregarTarea(texto) {
  tareas.push({ id: Date.now(), texto, hecha: false });
  guardarTareas(); render();
}
function alternarTarea(id) {
  const t = tareas.find(t => t.id === id);
  if (t) t.hecha = !t.hecha;
  guardarTareas(); render();
}
function editarTarea(id, nuevoTexto) {
  const t = tareas.find(t => t.id === id);
  if (t && nuevoTexto.trim()) t.texto = nuevoTexto.trim();
  guardarTareas(); render();
}
function eliminarTarea(id) {
  tareas = tareas.filter(t => t.id !== id);
  guardarTareas(); render();
}
function limpiarTodo() {
  if (!confirm("¿Borrar todas las tareas?")) return;
  tareas = [];
  localStorage.removeItem(CLAVE);
  render();
}

function activarEdicion(li, t) {
  li.innerHTML = "";
  const input = document.createElement("input");
  input.type = "text";
  input.value = t.texto;
  input.className = "input-edicion";

  const btnGuardar = document.createElement("button");
  btnGuardar.textContent = "Guardar";
  btnGuardar.addEventListener("click", () => editarTarea(t.id, input.value));

  const btnCancelar = document.createElement("button");
  btnCancelar.textContent = "Cancelar";
  btnCancelar.className = "cancelar";
  btnCancelar.addEventListener("click", render);

  input.addEventListener("keydown", e => {
    if (e.key === "Enter") editarTarea(t.id, input.value);
    if (e.key === "Escape") render();
  });
  li.append(input, btnGuardar, btnCancelar);
  input.focus(); input.select();
}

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
    span.textContent = t.texto;
    span.addEventListener("click", () => alternarTarea(t.id));

    const btnEditar = document.createElement("button");
    btnEditar.textContent = "Editar";
    btnEditar.className = "editar";
    btnEditar.addEventListener("click", () => activarEdicion(li, t));

    const btnEliminar = document.createElement("button");
    btnEliminar.textContent = "Eliminar";
    btnEliminar.className = "eliminar";
    btnEliminar.addEventListener("click", () => eliminarTarea(t.id));

    li.append(span, btnEditar, btnEliminar);
    lista.appendChild(li);
  });
  const pendientes = tareas.filter(t => !t.hecha).length;
  document.getElementById("contador").textContent =
    `${tareas.length} en total · ${pendientes} pendientes`;
}

/* =========================================================
   3) PEDIDOS (IndexedDB) - CRUD asíncrono
   ========================================================= */
async function renderPedidos() {
  const ul = document.getElementById("lista-pedidos");
  ul.innerHTML = "";
  const pedidos = await listarPedidos();

  if (pedidos.length === 0) {
    ul.innerHTML = '<li class="vacio">No hay pedidos todavía</li>';
    return;
  }
  pedidos.forEach(p => {
    const li = document.createElement("li");

    const span = document.createElement("span");
    span.textContent = p.item + " ";
    const fecha = document.createElement("small");
    fecha.textContent = new Date(p.fecha).toLocaleString("es-MX");
    span.appendChild(fecha);

    const btnEditar = document.createElement("button");
    btnEditar.textContent = "Editar";
    btnEditar.className = "editar";
    btnEditar.addEventListener("click", async () => {
      const nuevo = prompt("Editar pedido:", p.item);
      if (nuevo && nuevo.trim()) {
        await actualizarPedido({ ...p, item: nuevo.trim() });
        renderPedidos();
      }
    });

    const btnEliminar = document.createElement("button");
    btnEliminar.textContent = "Eliminar";
    btnEliminar.className = "eliminar";
    btnEliminar.addEventListener("click", async () => {
      await eliminarPedido(p.id);
      renderPedidos();
    });

    li.append(span, btnEditar, btnEliminar);
    ul.appendChild(li);
  });
}

/* =========================================================
   4) Eventos, red y Service Worker
   ========================================================= */
function actualizarEstadoRed() {
  const b = document.getElementById("estado-red");
  const online = navigator.onLine;
  b.textContent = online ? "Online" : "Offline";
  b.classList.toggle("offline", !online);
}
window.addEventListener("online", actualizarEstadoRed);
window.addEventListener("offline", actualizarEstadoRed);

document.addEventListener("DOMContentLoaded", async () => {
  aplicarPrefs();
  render();
  actualizarEstadoRed();

  // Preferencias
  document.getElementById("btn-tema").addEventListener("click", () => {
    prefs.theme = prefs.theme === "claro" ? "oscuro" : "claro";
    guardarPrefs(); aplicarPrefs();
  });
  document.getElementById("chk-conexion").addEventListener("change", e => {
    prefs.conectado = e.target.checked;
    guardarPrefs();
  });

  // Tareas
  document.getElementById("form-tarea").addEventListener("submit", e => {
    e.preventDefault();
    const input = document.getElementById("texto");
    const texto = input.value.trim();
    if (texto) agregarTarea(texto);
    input.value = ""; input.focus();
  });
  document.getElementById("btn-limpiar").addEventListener("click", limpiarTodo);

  // Pedidos (IndexedDB)
  try {
    await abrirDB();
    renderPedidos();
  } catch (err) {
    console.error("Error al abrir IndexedDB:", err);
  }
  document.getElementById("form-pedido").addEventListener("submit", async e => {
    e.preventDefault();
    const input = document.getElementById("item");
    const item = input.value.trim();
    if (!item) return;
    await agregarPedido({ id: Date.now(), item, fecha: Date.now() });
    input.value = ""; input.focus();
    renderPedidos();
  });
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("sw.js")
      .then(reg => console.log("SW registrado:", reg.scope))
      .catch(err => console.error("Error SW:", err));
  });
}