// Ficha 3B, prueba 2: "Frases útiles", sin reloj (las de fichas/s03-traductor.html).
// Copian cada frase en francés al traductor, pegan aquí el castellano y la app mira que tenga
// las palabras clave. Después la escuchan (voz del navegador) y la repiten en voz alta.
// Al final, juego de memoria sin mirar: unir cada frase en francés con su traducción.
// Textos: claves fr.*, det.* y comun.* de idiomas/*.js
import { t, t1 } from './i18n.js';
import { guardarIntento, sonar, celebrar, esc } from './comun.js';
import { barajar, limpio } from './reloj.js';

const EJ = 'trad-frases';
const TRADUCTOR = 'https://translate.google.com/?sl=fr&tl=es&op=translate';

// claves: grupos de palabras; de cada grupo tiene que salir al menos una
const FRASES = [
  { id: 'bus', fr: "Où est l'arrêt de bus ?", es: '¿Dónde está la parada de autobús?', claves: [['donde'], ['parada']] },
  { id: 'repetir', fr: 'Je ne comprends pas. Vous pouvez répéter ?', es: 'No entiendo. ¿Puede repetir?', claves: [['entiendo', 'comprendo'], ['repetir']] },
  { id: 'medico', fr: "J'ai rendez-vous chez le médecin.", es: 'Tengo cita con el médico.', claves: [['cita'], ['medico', 'doctor']] },
];
const FRANCES = ['est', 'je', 'vous', 'chez', 'arret', 'comprends', 'pouvez', 'rendez'];

function hablar(texto) {
  if (!('speechSynthesis' in window)) return false;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(texto);
  u.lang = 'es-ES'; u.rate = 0.85;
  const voz = speechSynthesis.getVoices().find(v => v.lang?.startsWith('es-ES')) || speechSynthesis.getVoices().find(v => v.lang?.startsWith('es'));
  if (voz) u.voice = voz;
  speechSynthesis.speak(u);
  return true;
}

export function montar({ records, caja, marcadorEl }) {
  const q = sel => caja.querySelector(sel);
  let vivo = true, fallosMemoria = 0;
  const hechas = new Set();
  const hecha = `<span>✅ ${t('comun.yaHecha')}</span>`;
  marcadorEl.innerHTML = records[EJ] != null ? hecha : '';

  caja.innerHTML = `<h2>${t('frases.titulo')}</h2>
    <p>${t('frases.intro')}</p>
    <ol class="pasos">
      <li>${t('frases.paso1', { enlace: `<a href="${TRADUCTOR}" target="_blank" rel="noopener">translate.google.com</a>` })}</li>
      <li>${t('frases.paso2')}</li>
      <li>${t('frases.paso3')}</li>
    </ol>
    <div class="frases">${FRASES.map((f, i) => `
      <form class="frase" data-id="${f.id}" autocomplete="off">
        <div class="frase-fr" lang="fr"><b>${i + 1}.</b> ${esc(f.fr)}</div>
        <div class="fila">
          <input name="r" lang="es" aria-label="${t1('frases.pega')}" placeholder="${t1('frases.pega')}" spellcheck="false">
          <button type="submit">✓</button>
        </div>
        <p class="frase-msg"></p>
        <div class="frase-oir oculto">
          <button type="button" class="ghost btn-oir">🔊 ${t('frases.escuchar')}</button>
          <label><input type="checkbox" class="dicha"> ${t('frases.repetida')}</label>
        </div>
      </form>`).join('')}</div>
    <div id="memoria"></div>`;

  caja.querySelector('.frases').addEventListener('submit', e => {
    e.preventDefault();
    const form = e.target, f = FRASES.find(x => x.id === form.dataset.id);
    const v = form.elements.r.value, msg = form.querySelector('.frase-msg');
    const palabras = limpio(v).split(' ');
    if (!palabras[0]) return;
    if (f.claves.every(g => g.some(w => palabras.includes(w)))) {
      sonar('ok');
      form.classList.remove('no'); form.classList.add('resuelta');
      form.elements.r.readOnly = true;
      form.querySelector('button[type=submit]').disabled = true;
      msg.innerHTML = t('frases.bien');
      form.querySelector('.frase-oir').classList.remove('oculto');
      form.querySelector('.btn-oir').onclick = () => { if (!hablar(v)) msg.innerHTML = t('frases.sinVoz'); };
      hablar(v);
    } else {
      sonar('fallo');
      form.classList.remove('no'); void form.offsetWidth; form.classList.add('no');
      msg.innerHTML = palabras.some(w => FRANCES.includes(w)) ? t('frases.esFrances') : t('frases.noEs');
    }
  });
  caja.querySelector('.frases').addEventListener('change', e => {
    if (!e.target.classList.contains('dicha')) return;
    const id = e.target.closest('.frase').dataset.id;
    if (e.target.checked) hechas.add(id); else hechas.delete(id);
    if (hechas.size === FRASES.length && !q('#memoria').innerHTML) memoria();
  });

  // Juego de memoria: con las frases tapadas, unir francés y castellano
  function memoria() {
    q('.frases').classList.add('oculto');
    const izq = barajar(FRASES), der = barajar(FRASES);
    let elegida = null, unidas = 0;
    q('#memoria').innerHTML = `<h3>🧠 ${t('frases.memoria')}</h3>
      <p>${t('frases.memoriaIntro')}</p>
      <div class="memoria">
        <div class="col">${izq.map(f => `<button type="button" class="ghost" data-id="${f.id}" lang="fr">${esc(f.fr)}</button>`).join('')}</div>
        <div class="col">${der.map(f => `<button type="button" class="ghost" data-es="${f.id}" lang="es">${esc(f.es)}</button>`).join('')}</div>
      </div>
      <p class="frase-msg" id="memoria-msg"></p>`;
    q('#memoria').scrollIntoView({ behavior: 'smooth', block: 'start' });
    q('.memoria').onclick = e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      if (b.dataset.id) {
        caja.querySelectorAll('.memoria [data-id]').forEach(x => x.classList.toggle('elegido', x === b));
        elegida = b.dataset.id;
        return;
      }
      if (!elegida) { q('#memoria-msg').innerHTML = t('frases.primeroFrances'); return; }
      const izqB = q(`.memoria [data-id="${elegida}"]`);
      if (b.dataset.es === elegida) {
        sonar('ok');
        [izqB, b].forEach(x => { x.disabled = true; x.classList.remove('elegido'); x.classList.add('unida'); });
        hablar(FRASES.find(f => f.id === elegida).es);
        elegida = null; unidas++;
        q('#memoria-msg').innerHTML = '';
        if (unidas === FRASES.length) terminar();
      } else {
        fallosMemoria++;
        sonar('fallo');
        b.classList.remove('no'); void b.offsetWidth; b.classList.add('no');
        q('#memoria-msg').innerHTML = t('frases.noPareja');
      }
    };
  }

  async function terminar() {
    celebrar();
    q('.frases').classList.remove('oculto');
    q('#memoria-msg').innerHTML = `${t('comun.cumplida')} <span id="guardado">${t('comun.guardando')}</span>`;
    const ok = await guardarIntento({
      ejercicio: EJ, valor: 1, errores: fallosMemoria,
      acierto: Math.round(FRASES.length / (FRASES.length + fallosMemoria) * 1000) / 10,
    });
    if (!vivo || !q('#guardado')) return;
    q('#guardado').innerHTML = ok ? '✓ ' + t('comun.guardado') : t('comun.noGuardado');
    if (ok) { records[EJ] = 1; marcadorEl.innerHTML = hecha; }
  }

  return () => { vivo = false; if ('speechSynthesis' in window) speechSynthesis.cancel(); };
}
