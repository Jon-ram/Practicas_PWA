// ---------- Paso 2: LocalStorage (preferencias) ----------
const config = JSON.parse(localStorage.getItem('pwa_pref')) || { theme: 'cyber-dark', lang: 'es' };
function guardarConfig() {
  localStorage.setItem('pwa_pref', JSON.stringify(config));
}
function aplicarTema() {
  document.body.classList.toggle('cyber-dark', config.theme === 'cyber-dark');
}
aplicarTema();
guardarConfig();

document.getElementById('btnTema').addEventListener('click', () => {
  config.theme = config.theme === 'cyber-dark' ? 'light' : 'cyber-dark';
  guardarConfig();
  aplicarTema();
});

// ---------- Reto relámpago: estado de conexión con toggle ----------
const estado = document.getElementById('estado');
let online = JSON.parse(localStorage.getItem('pwa_online') ?? 'true');

function pintarEstado() {
  estado.textContent = online ? 'Online' : 'Offline';
  estado.classList.toggle('off', !online);
}
document.getElementById('btnConexion').addEventListener('click', () => {
  online = !online;
  localStorage.setItem('pwa_online', JSON.stringify(online));
  pintarEstado();
});
window.addEventListener('online', () => { online = true; localStorage.setItem('pwa_online', 'true'); pintarEstado(); });
window.addEventListener('offline', () => { online = false; localStorage.setItem('pwa_online', 'false'); pintarEstado(); });
pintarEstado();

// ---------- Pedidos con IndexedDB ----------
const lista = document.getElementById('lista');

async function render() {
  const pedidos = await obtenerPedidos();
  lista.innerHTML = '';
  pedidos.forEach((p) => {
    const li = document.createElement('li');
    li.textContent = `#${p.id} - ${p.item} (${new Date(p.fecha).toLocaleString()})`;
    const btn = document.createElement('button');
    btn.textContent = 'Eliminar';
    btn.onclick = async () => { await eliminarPedido(p.id); render(); };
    li.appendChild(btn);
    lista.appendChild(li);
  });
}

document.getElementById('form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const input = document.getElementById('item');
  await agregarPedido({ id: Date.now(), item: input.value.trim(), fecha: Date.now() });
  input.value = '';
  render();
});

render();

// Service Worker (para que recargue sin red)
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(console.error);
}
