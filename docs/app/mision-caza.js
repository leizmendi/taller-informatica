// Ficha 3A, prueba 2: "Caza del tesoro" con reloj. Se busca de verdad en Google, en otra pestaña,
// y se escribe aquí la respuesta. Cada respuesta buena abre un candado del cofre;
// con los seis abiertos se para el reloj. Tras dos fallos en una pregunta sale qué escribir en Google.
// Las preguntas tienen respuestas que no cambian (las de la ciudad siguen en la ficha de papel).
// Textos: claves caza.*, reloj.* y comun.* de idiomas/*.js
import { t, t1 } from './i18n.js';
import { esc } from './comun.js';
import { reloj, final, limpio } from './reloj.js';

const EJ = 'net-caza';

// buenas: palabras que valen (ya en limpio). pista: lo que se escribe en Google (en castellano)
const PREGUNTAS = [
  { id: 'capital', icono: '🌍', buenas: ['bamako'], pista: 'capital Malí' },
  { id: 'rio', icono: '🌊', buenas: ['niger'], pista: 'río Bamako' },
  { id: 'monte', icono: '⛰️', buenas: ['teide'], pista: 'montaña más alta España' },
  { id: 'estrellas', icono: '🇪🇺', buenas: ['12', 'doce', 'douze', 'twelve', 'hamabi'], pista: 'estrellas bandera Unión Europea' },
  { id: 'mundial', icono: '🏆', buenas: ['2010'], pista: 'España campeona del Mundial año' },
  { id: 'eiffel', icono: '🗼', buenas: ['1889'], pista: 'Torre Eiffel año' },
];

export function montar({ records, caja, marcadorEl }) {
  const q = sel => caja.querySelector(sel);
  let vivo = true, hechas, fallosPor;
  const r = reloj({ ej: EJ, records, marcadorEl });

  const cabecera = `<h2>${t('caza.titulo')}</h2>
    <p>${t('caza.intro')}</p>
    <ul class="consejos"><li>${t('caza.consejo1')}</li><li>${t('caza.consejo2')}</li><li>${t('caza.consejo3')}</li></ul>`;

  function inicio() {
    r.quitar(); r.pintar();
    caja.innerHTML = `${cabecera}
      <div><button id="btn-empezar" class="grande">▶ ${t('comun.empezar')}</button></div>`;
    q('#btn-empezar').onclick = empezar;
  }

  const cofre = () => `<div class="cofre" aria-label="${t1('caza.cofre')}">
      <span class="tesoro">${hechas.size === PREGUNTAS.length ? '💎' : '🧰'}</span>
      ${PREGUNTAS.map(p => `<span class="candado${hechas.has(p.id) ? ' abierto' : ''}">${hechas.has(p.id) ? '🔓' : '🔒'}</span>`).join('')}
    </div>`;

  function empezar() {
    hechas = new Set(); fallosPor = {};
    r.empezar();
    caja.innerHTML = `${cabecera}
      <div id="cofre">${cofre()}</div>
      <p class="muted" id="otra-pestana">${t('caza.otraPestana')}</p>
      <div class="caza">${PREGUNTAS.map((p, i) => `
        <form class="caza-tarjeta" data-id="${p.id}" autocomplete="off">
          <div class="caza-q"><span class="caza-icono">${p.icono}</span><span><b>${i + 1}.</b> ${t('caza.q.' + p.id)}</span></div>
          <div class="fila">
            <input name="r" aria-label="${t1('caza.respuesta')}" placeholder="${t1('caza.respuesta')}" spellcheck="false">
            <button type="submit">✓</button>
          </div>
          <p class="caza-msg"></p>
        </form>`).join('')}</div>`;
    caja.querySelector('.caza').addEventListener('submit', comprobar);
    q('.caza-tarjeta input').focus();
  }

  function comprobar(e) {
    e.preventDefault();
    if (!r.enMarcha()) return;
    const form = e.target, p = PREGUNTAS.find(x => x.id === form.dataset.id);
    const input = form.elements.r, msg = form.querySelector('.caza-msg');
    const escrito = limpio(input.value);
    if (!escrito || hechas.has(p.id)) return;
    if (escrito.split(' ').some(w => p.buenas.includes(w))) {
      hechas.add(p.id);
      form.classList.remove('no'); form.classList.add('resuelta');
      input.disabled = true; form.querySelector('button').disabled = true;
      msg.innerHTML = '🔓 ' + t('comun.bien');
      q('#cofre').innerHTML = cofre();
      q('#cofre .cofre').classList.add('salta');
      if (hechas.size === PREGUNTAS.length) return terminar();
      // Siguiente sin hacer
      caja.querySelector('.caza-tarjeta:not(.resuelta) input')?.focus();
    } else {
      fallosPor[p.id] = (fallosPor[p.id] || 0) + 1;
      r.fallo();
      form.classList.remove('no'); void form.offsetWidth; form.classList.add('no');
      msg.innerHTML = fallosPor[p.id] >= 2
        ? t('caza.pista', { buscar: `<span class="nombre">${esc(p.pista)}</span>` })
        : t('caza.noEs');
      input.select();
    }
  }

  function terminar() {
    const res = r.parar();
    const el = document.createElement('div');
    caja.querySelector('.caza').before(el);
    caja.querySelector('.caza').remove();
    q('#otra-pestana')?.remove();
    final({ el, ej: EJ, records, res, total: PREGUNTAS.length, titulo: '💎 ' + t('caza.hecho'),
      detalle: { pistas: Object.keys(fallosPor).filter(k => fallosPor[k] >= 2) },
      vivo: () => vivo, otraVez: empezar, r });
  }

  inicio();
  return () => { vivo = false; r.quitar(); };
}
