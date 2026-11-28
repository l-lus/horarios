// ====================================================================
// SERVICIOS EXTERNOS DE ESTA INSTALACIÓN (solo los datos que dependen de la cuenta)
// ====================================================================
// Lo que cambia si la app pasa a usar otra cuenta de Cloudflare (otro Worker) u otro proyecto de Google, o si alguien hace un fork y despliega
// lo suyo (ver "Usar tu propia infraestructura" en el README). Acá solo van valores: cómo se usan sigue en cada módulo (worker-cliente.js,
// recordatorio-push.js, sincronizacion-drive.js). Las direcciones de Google y de GitHub son de esos servicios y no dependen de la cuenta.
// Al cambiar las URLs del Worker, actualizar también el connect-src del CSP en index.html (un test verifica que coincidan).

export const SERVICIOS = Object.freeze({
    worker: Object.freeze({
        /** El Worker horarios-push (recordatorios push, estadísticas y OAuth de Google Drive) que usa la app publicada. */
        produccion: 'https://horarios-push.lushibosca.workers.dev',
        /** El que usa la app abierta en la computadora (localhost): el de producción no acepta ese origen. `wrangler deploy --env pruebas` */
        pruebas: 'https://horarios-push.l-lus.workers.dev',
        /** Clave compartida que manda cada pedido (X-App-Secret): la misma que el secreto APP_SECRET del Worker. No es un secreto real,
         *  cualquiera la ve en el código: solo filtra pedidos al azar. */
        claveApp: '487e4c492604b653b56e9ba234cb9eda007fc149c66650e9', // que mira bobo, anda paya
        /** Clave pública VAPID de los avisos: la misma que VAPID_PUBLIC_KEY del Worker (la privada vive solo allá). */
        vapidPublica: 'BMU-iLslFVrTxUKMHRUn8r_CtyCLX41ppVTUgdATAdPYE8ayJ0U_ew6d50CmvghkIdv34fGuXvf-KP5W62rs3ms',
    }),
    google: Object.freeze({
        /** Cliente OAuth "Aplicación web" del proyecto de Google Cloud (el mismo GOOGLE_CLIENT_ID del Worker). Vacío = sin Google Drive. */
        clientId: '735444541286-4kadct48eo67jopcbg565ej5e0cd3m4s.apps.googleusercontent.com',
    }),
});
