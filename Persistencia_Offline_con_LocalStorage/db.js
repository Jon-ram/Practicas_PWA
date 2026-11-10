// ---------- IndexedDB: instancia y operaciones ----------
const DB_NOMBRE = "UTXJ_Store";
const DB_VERSION = 1;
const STORE = "pedidos";
let db = null;

function abrirDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NOMBRE, DB_VERSION);

    request.onupgradeneeded = e => {
      const d = e.target.result;
      if (!d.objectStoreNames.contains(STORE)) {
        d.createObjectStore(STORE, { keyPath: "id" });
      }
    };
    request.onsuccess = e => {
      db = e.target.result;
      console.log("DB Lista");
      resolve(db);
    };
    request.onerror = e => reject(e.target.error);
  });
}

// Ejecuta una escritura dentro de una transacción y espera oncomplete
function escribir(accion) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    accion(tx.objectStore(STORE));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

// CREATE
function agregarPedido(pedido) {
  return escribir(store => store.add(pedido));
}

// READ
function listarPedidos() {
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE, "readonly").objectStore(STORE).getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

// UPDATE
function actualizarPedido(pedido) {
  return escribir(store => store.put(pedido));
}

// DELETE
function eliminarPedido(id) {
  return escribir(store => store.delete(id));
}
