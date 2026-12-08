// Ficha 3A, prueba 3: "Trucos del navegador" (los de fichas/s03-trucos.html) con reloj.
// Cinco retos que se hacen con el teclado en el navegador de verdad, y la app los comprueba:
//   1. Ctrl + F: encontrar la palabra «tesoro» en un texto largo y escribir el número que va detrás
//   2. Ctrl + +: leer un código escrito en letra diminuta; después Ctrl + 0 para dejarlo como estaba
//      (se nota en window.devicePixelRatio, que cambia con el zoom)
//   3. Ctrl + T y Ctrl + W: abrir una pestaña nueva y cerrarla (la app nota que se va y vuelve)
//   4. Ctrl + L, Ctrl + C, Ctrl + V: copiar la dirección de esta página y pegarla aquí
//   5. F5: recargar. El estado se guarda en sessionStorage, así que el reloj sigue después de recargar
//      (y si alguien recarga sin querer en otro reto, sigue donde estaba)
// Textos: claves trucos.*, reloj.* y comun.* de idiomas/*.js
import { t, t1 } from './i18n.js';
import { esc } from './comun.js';
import { reloj, final, barajar } from './reloj.js';

const EJ = 'net-trucos';
const GUARDADO = 'taller-trucos';
const ETAPAS = [['buscar', '🔎'], ['zoom', '🔍'], ['pestana', '📑'], ['direccion', '🔗'], ['f5', '🔄']];

// ¿Se ha cargado la página con F5? Solo cuenta para la primera vez que se monta la prueba.
let recarga = performance.getEntriesByType?.('navigation')[0]?.type === 'reload';

const FRASES = [
  'Internet es una red que une ordenadores de todo el mundo.',
  'El navegador es el programa que abre las páginas web.',
  'Con el buscador encuentras páginas sobre casi cualquier tema.',
  'Bamako está a orillas del río Níger.',
  'En la biblioteca puedes leer libros y usar los ordenadores.',
  'Antes de hacer clic, mira bien la dirección de la página.',
  'Los anuncios llevan la palabra «Patrocinado» al lado de la dirección.',
  'En YouTube hay vídeos para aprender casi todo.',
  'Google Traductor traduce frases en más de cien idiomas.',
  'Si una página promete premios, desconfía.',
  'La contraseña no se le dice a nadie.',
  'Los marcadores sirven para volver a una página otro día.',
  'El autobús {n} pasa cada quince minutos.',
  'Esta página ha tenido {n} visitas hoy.',
  'El libro que buscas está en la estantería {n}.',
  'Para ir a la estación hay que andar {n} metros.',
  'Las palabras cortas dan mejores resultados en el buscador.',
  'Al terminar, cierra la sesión y apaga el ordenador.',
  'Una pestaña nueva es como abrir otro libro sin cerrar el primero.',
  'El candado de la barra de direcciones no quiere decir que la página sea buena.',
];
const n3 = () => 100 + Math.floor(Math.random() * 900);

function textoLargo(secreto) {
  const parrafos = Array.from({ length: 36 }, () =>
    barajar(FRASES).slice(0, 4).map(f => f.replace('{n}', n3())).join(' '));
  // El tesoro, más bien hacia el final, para que haya que buscarlo
  const i = 18 + Math.floor(Math.random() * 16);
  const frases = parrafos[i].split('. ');
  frases.splice(2, 0, `El tesoro escondido es el número ${secreto}`);
  parrafos[i] = frases.join('. ');
  return parrafos.map(p => `<p>${esc(p)}</p>`).join('');
}
const codigo = () => Array.from({ length: 4 }, () => 'ACEFHKLMNPRTXYZ'[Math.floor(Math.random() * 15)]).join('');

export function montar({ records, caja, marcadorEl }) {
  const q = sel => caja.querySelector(sel);
  let vivo = true;
  let st = null; // { inicio, errores, etapa, secreto, codigo }
  let quitarEscucha = () => {};
  const r = reloj({ ej: EJ, records, marcadorEl });
  const base = window.devicePixelRatio;

  const guardar = () => { if (st) sessionStorage.setItem(GUARDADO, JSON.stringify({ ...st, errores: r.errores() })); };
  const olvidar = () => sessionStorage.removeItem(GUARDADO);

  // Número de la etapa actual (zoom0 es la segunda parte de zoom; 'fin' = todas hechas)
  const num = () => st.etapa === 'fin' ? ETAPAS.length : ETAPAS.findIndex(e => e[0] === (st.etapa === 'zoom0' ? 'zoom' : st.etapa));
  const pasos = () => `<ol class="etapas">${ETAPAS.map(([id, ico], i) => {
    const k = num();
    return `<li class="${i < k ? 'hecha' : i === k ? 'actual' : ''}">${i < k ? '✅' : ico} ${t1('trucos.e.' + id)}</li>`;
  }).join('')}</ol>`;

  function inicio() {
    r.quitar(); r.pintar();
    caja.innerHTML = `<h2>${t('trucos.titulo')}</h2>
      <p>${t('trucos.intro')}</p>
      <div><button id="btn-empezar" class="grande">▶ ${t('comun.empezar')}</button></div>`;
    q('#btn-empezar').onclick = empezar;
  }

  function empezar() {
    st = { inicio: Date.now(), errores: 0, etapa: 'buscar', secreto: n3(), codigo: codigo() };
    r.empezar(st.inicio);
    etapa();
  }

  function siguiente() {
    const k = num();
    if (k === ETAPAS.length - 1) return terminar();
    st.etapa = ETAPAS[k + 1][0];
    etapa();
  }

  function mal(msg) {
    r.fallo(); guardar();
    const p = q('.reto-msg');
    p.className = 'reto-msg mal';
    p.innerHTML = msg;
  }

  function pintar(html) {
    quitarEscucha(); quitarEscucha = () => {};
    caja.innerHTML = `<h2>${t('trucos.titulo')}</h2>${pasos()}<div class="reto">${html}<p class="reto-msg"></p></div>`;
  }

  // Formulario de una respuesta: "valida" devuelve true si está bien
  function pregunta(valida, msgMal) {
    return () => {
      const f = q('.reto form');
      f.onsubmit = e => {
        e.preventDefault();
        const v = f.elements.r.value.trim();
        if (!v) return;
        if (valida(v)) siguiente(); else { mal(msgMal); f.elements.r.select(); }
      };
      f.elements.r.focus({ preventScroll: true });
    };
  }
  const formulario = (etiqueta, extra = '') => `<form class="fila" autocomplete="off">
      <input name="r" aria-label="${etiqueta}" placeholder="${etiqueta}" spellcheck="false" ${extra}>
      <button type="submit">✓</button></form>`;

  function etapa() {
    guardar();
    if (st.etapa === 'buscar') {
      pintar(`<p>${t('trucos.buscar')}</p>
        ${formulario(t1('trucos.numero'), 'inputmode="numeric"')}
        <div class="texto-largo" tabindex="0">${textoLargo(st.secreto)}</div>`);
      pregunta(v => v.replace(/\D/g, '') === String(st.secreto), t('trucos.buscarMal'))();
    }

    if (st.etapa === 'zoom') {
      pintar(`<p>${t('trucos.zoom')}</p>
        <div class="diminuto" aria-hidden="true">${t1('trucos.elCodigo')} <b>${st.codigo}</b></div>
        ${formulario(t1('trucos.codigo'), 'autocapitalize="characters"')}`);
      const f = q('.reto form');
      f.onsubmit = e => {
        e.preventDefault();
        const v = f.elements.r.value.trim().toUpperCase().replace(/\s/g, '');
        if (!v) return;
        if (v !== st.codigo) { mal(t('trucos.zoomMal')); f.elements.r.select(); return; }
        if (Math.abs(window.devicePixelRatio - base) < 0.01) return siguiente();
        st.etapa = 'zoom0'; restaurar();
      };
      f.elements.r.focus({ preventScroll: true });
    }

    if (st.etapa === 'zoom0') restaurar();

    if (st.etapa === 'pestana') {
      pintar(`<p>${t('trucos.pestana')}</p><p class="espera">⏳ ${t('trucos.esperando')}</p>`);
      let fuera = false;
      const vis = () => {
        if (document.hidden) { fuera = true; return; }
        if (fuera && vivo) siguiente();
      };
      document.addEventListener('visibilitychange', vis);
      quitarEscucha = () => document.removeEventListener('visibilitychange', vis);
    }

    if (st.etapa === 'direccion') {
      pintar(`<p>${t('trucos.direccion')}</p>${formulario(t1('trucos.pegaAqui'))}`);
      const aqui = location.origin + location.pathname;
      pregunta(v => v.split('#')[0].split('?')[0] === aqui || v.split('#')[0] === aqui, t('trucos.direccionMal'))();
    }

    if (st.etapa === 'f5') {
      pintar(`<p>${t('trucos.f5')}</p><p class="espera">⏳ ${t('trucos.esperando')}</p>`);
    }
  }

  // Después de leer el código con zoom: dejarlo como estaba
  function restaurar() {
    st.etapa = 'zoom0'; guardar();
    pintar(`<p>${t('comun.bien')} ${t('trucos.zoom0')}</p><p class="espera">⏳ ${t('trucos.esperando')}</p>`);
    const mirar = () => { if (Math.abs(window.devicePixelRatio - base) < 0.01 && vivo) siguiente(); };
    const timer = setInterval(mirar, 300);
    addEventListener('resize', mirar);
    quitarEscucha = () => { clearInterval(timer); removeEventListener('resize', mirar); };
  }

  function terminar() {
    quitarEscucha();
    olvidar();
    const res = r.parar();
    st.etapa = 'fin';
    pintar('');
    st = null;
    final({ el: q('.reto'), ej: EJ, records, res, total: ETAPAS.length, titulo: '🧭 ' + t('trucos.hecho'),
      vivo: () => vivo, otraVez: empezar, r });
  }

  // ¿Viene de recargar a mitad de la prueba?
  let previo = null;
  try { previo = JSON.parse(sessionStorage.getItem(GUARDADO)); } catch { /* nada */ }
  if (recarga && previo?.inicio) {
    recarga = false;
    st = previo;
    r.empezar(st.inicio, st.errores || 0);
    if (st.etapa === 'f5') terminar(); else etapa();
  } else {
    recarga = false;
    olvidar();
    inicio();
  }

  return () => { vivo = false; quitarEscucha(); r.quitar(); if (st) olvidar(); };
}
