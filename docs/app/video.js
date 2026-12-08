// Vídeos cortos "Cómo se hace": grabaciones de pantalla sin voz, en bucle.
// Los archivos van en app/videos/<id>.mp4 (ver videos/README.md).
//
// Uso en una misión:
//   const videos = activarVideos(caja, perfil);   // una vez, después de pintar la caja
//   ... ${videoAyuda('guardar-html')} ...          // dentro de la caja; el botón dice t('video.guardar-html')
//   videos.vistos()                                 // ids que ha abierto (para guardarlos con el intento)
//   videos.quitar()                                 // al salir de la misión (la caja se reutiliza)
//
// Si un vídeo aún no existe, el alumno no ve nada; el monitor ve un aviso
// con el nombre del archivo que falta.
import { t } from './i18n.js';

export const videoAyuda = id => `<details class="video-ayuda" data-video="${id}">
    <summary>▶ ${t('video.' + id)}</summary>
    <video src="videos/${id}.mp4" muted loop playsinline preload="metadata"></video>
  </details>`;

export function activarVideos(caja, perfil) {
  const vistos = new Set();
  const esMonitor = perfil?.rol === 'admin';

  // 'error' y 'toggle' no suben por el árbol: se escuchan en la fase de captura.
  const alFallar = e => {
    const v = e.target;
    if (v.tagName !== 'VIDEO') return;
    const d = v.closest('.video-ayuda'); if (!d) return;
    if (esMonitor) {
      d.outerHTML = `<p class="video-falta">🎬 ${t('video.pendiente', { archivo: `videos/${d.dataset.video}.mp4` })}</p>`;
    } else d.remove();
  };

  const alAbrir = e => {
    const d = e.target;
    if (!d.classList?.contains('video-ayuda')) return;
    const v = d.querySelector('video'); if (!v) return;
    if (d.open) { vistos.add(d.dataset.video); v.currentTime = 0; v.play().catch(() => {}); } else v.pause();
  };

  caja.addEventListener('error', alFallar, true);
  caja.addEventListener('toggle', alAbrir, true);
  return {
    vistos: () => [...vistos],
    quitar: () => { caja.removeEventListener('error', alFallar, true); caja.removeEventListener('toggle', alAbrir, true); },
  };
}
