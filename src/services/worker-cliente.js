import { SERVICIOS } from '../core/servicios.js';

// ====================================================================
// WORKER horarios-push — dirección y cabeceras comunes (recordatorios push, estadísticas y OAuth de Google Drive)
// ====================================================================
// Las direcciones y la clave son de la cuenta (core/servicios.js). Publicada (l-lus.github.io o lushibosca.github.io), la app usa el
// Worker de producción; abierta en la computadora (localhost), el de pruebas: el de producción no acepta localhost.
const _esLocal = ['localhost', '127.0.0.1'].includes(globalThis.location?.hostname ?? '');
const WORKER_URL = _esLocal ? SERVICIOS.worker.pruebas : SERVICIOS.worker.produccion;
// El OAuth de Google Drive va al mismo Worker
const WORKER_OAUTH_URL = WORKER_URL;

function cabeceras() {
    return { 'Content-Type': 'application/json', 'X-App-Secret': SERVICIOS.worker.claveApp };
}

/** POST con JSON al Worker. Devuelve la Response (no lanza por estados HTTP; sí por errores de red). */
function post(path, payload, keepalive = false, base = WORKER_URL) {
    return fetch(`${base}${path}`, {
        method: 'POST',
        headers: cabeceras(),
        body: JSON.stringify(payload),
        keepalive: !!keepalive
    });
}

/** POST a las rutas de OAuth de Google Drive (/api/oauth/google/…). */
function postOAuth(path, payload) { return post(path, payload, false, WORKER_OAUTH_URL); }

export const WorkerCliente = { WORKER_URL, WORKER_OAUTH_URL, cabeceras, post, postOAuth };
