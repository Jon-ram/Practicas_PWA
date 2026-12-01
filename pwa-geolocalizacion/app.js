// ---------- Referencias al DOM ----------
const btnUbicar = document.getElementById('btn-ubicar');
const btnSeguir = document.getElementById('btn-seguir');
const btnVibrar = document.getElementById('btn-vibrar');
const coordsEl = document.getElementById('coordenadas');

// ---------- Mapa (se crea UNA sola vez) ----------
// Centro inicial: México. Se reajusta al obtener la ubicación.
const map = L.map('mapa').setView([23.6345, -102.5528], 5);
L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

let marcador = null;

// ---------- Destino y distancia ----------
let destino = null;
let zonaDestino = null;
let ultimaPos = null;
let yaLlego = false;
let centrado = false;

const distanciaEl = document.getElementById('distancia');
const chkVibrar = document.getElementById('chk-vibrar');
const radioEl = document.getElementById('radio');

function radioLlegada() {
  return Number(radioEl.value) || 20;
}

// Tocar el mapa = elegir destino
map.on('click', (e) => {
  destino = e.latlng;
  yaLlego = false;

  if (!zonaDestino) {
    zonaDestino = L.circle(destino, {
      radius: radioLlegada(), color: '#ea580c', fillOpacity: 0.3
    }).addTo(map).bindPopup('Destino');
  } else {
    zonaDestino.setLatLng(destino);
  }
  zonaDestino.openPopup();

  // Si ya sabemos dónde estamos, muestra ambos puntos
  if (ultimaPos) map.fitBounds([ultimaPos, destino], { padding: [40, 40] });
  actualizarDistancia();
});

// Si cambias el radio, se actualiza el círculo
radioEl.addEventListener('input', () => {
  if (zonaDestino) zonaDestino.setRadius(radioLlegada());
});

function actualizarDistancia() {
  if (!destino) {
    distanciaEl.textContent = 'Toca el mapa para elegir un destino';
    return;
  }
  if (!ultimaPos) {
    distanciaEl.textContent = 'Destino marcado. Obtén tu ubicación para ver la distancia.';
    return;
  }

  const d = ultimaPos.distanceTo(destino); // metros

  if (d <= radioLlegada()) {
    distanciaEl.textContent = `✅ ¡Llegaste! (a ${Math.round(d)} m del destino)`;
    if (!yaLlego) {                // vibra solo la primera vez que entras
      yaLlego = true;
      if (chkVibrar.checked && 'vibrate' in navigator) {
        navigator.vibrate([300, 150, 300, 150, 600]);
      }
    }
  } else {
    yaLlego = false;               // si te alejas, se vuelve a armar
    distanciaEl.textContent = d >= 1000
      ? `Distancia al destino: ${(d / 1000).toFixed(2)} km`
      : `Distancia al destino: ${Math.round(d)} m`;
  }
}

// Opciones de precisión (Paso 6)
const opciones = {
  enableHighAccuracy: true, // chip GPS de alta precisión
  timeout: 10000,           // ms máximos para responder
  maximumAge: 0             // no usar posición en caché
};

// ---------- Mostrar posición en pantalla y mapa ----------
function mostrarPosicion(pos) {
  const { latitude, longitude } = pos.coords;
  ultimaPos = L.latLng(latitude, longitude);
  coordsEl.textContent = `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;

  if (!marcador) {
    marcador = L.marker(ultimaPos).addTo(map).bindPopup('Ubicación actual');
  } else {
    marcador.setLatLng(ultimaPos);
  }

  // Centra al pulsar "Obtener Ubicación" o en el primer punto del seguimiento,
  // para que no te quite el mapa cuando estés eligiendo el destino
  if (watchId === null || !centrado) {
    map.setView(ultimaPos, 16);
    centrado = true;
  }

  actualizarDistancia();
}

// ---------- Manejo de errores (Paso 6) ----------
function manejarError(err) {
  let mensaje;
  switch (err.code) {
    case err.PERMISSION_DENIED:    // 1
      mensaje = 'Rechazaste el permiso de ubicación. Actívalo en el navegador.';
      break;
    case err.POSITION_UNAVAILABLE: // 2
      mensaje = 'Señal satelital o de red no disponible.';
      break;
    case err.TIMEOUT:              // 3
      mensaje = 'Se agotó el tiempo de espera. Intenta de nuevo.';
      break;
    default:
      mensaje = 'Error: ' + err.message;
  }
  coordsEl.textContent = mensaje;
  alert(mensaje);
}

// ---------- Paso 4 y 5: Obtener ubicación una vez ----------
btnUbicar.addEventListener('click', () => {
  // 1. Validar soporte
  if (!('geolocation' in navigator)) {
    alert('Tu navegador no soporta geolocalización.');
    return;
  }
  coordsEl.textContent = 'Buscando ubicación...';
  // 2. Solicitar posición (3. extraer datos en mostrarPosicion)
  navigator.geolocation.getCurrentPosition(mostrarPosicion, manejarError, opciones);
});

// ---------- RETO: watchPosition + vibración ----------
let watchId = null;

btnSeguir.addEventListener('click', () => {
  if (!('geolocation' in navigator)) {
    alert('Tu navegador no soporta geolocalización.');
    return;
  }
  if (watchId === null) {
    watchId = navigator.geolocation.watchPosition(mostrarPosicion, manejarError, opciones);
    btnSeguir.textContent = 'Detener seguimiento';
  } else {
    navigator.geolocation.clearWatch(watchId);
    watchId = null;
    btnSeguir.textContent = 'Seguir movimiento';
  }
});

btnVibrar.addEventListener('click', () => {
  if ('vibrate' in navigator) {
    navigator.vibrate([200, 100, 200]); // patrón: vibra, pausa, vibra
  } else {
    alert('Este dispositivo/navegador no soporta vibración (en PC no se nota).');
  }
});

// ---------- Registro del Service Worker (Paso 7) ----------
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js')
      .then(() => console.log('Service Worker registrado'))
      .catch((e) => console.error('Error al registrar SW:', e));
  });
}
