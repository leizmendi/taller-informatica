import { exigirSesion, guardarIntento, misMejores, calcularRecords, mejora, mensajeRecord, sonar, celebrar, fmt } from './comun.js';
import { NIVELES, letrasHasta, EJERCICIOS, formatoValor, nombreNivel } from './ejercicios.js';
import { t, t1, tPlano, idiomaPrincipal } from './i18n.js';
import { PALABRAS, FRASES, TEXTOS_TEST, PRACTICA } from './textos.js';
import { crearTeclado, leyendaDedos } from './teclado.js';

const $ = id => document.getElementById(id);
const SUPERADO = 90;          // % de aciertos para dar un nivel por superado
const DURACION_TEST = 60;     // segundos

await exigirSesion();

const teclado = crearTeclado($('teclado'));
$('dedos').innerHTML = leyendaDedos();
const captura = $('captura');

let modo = null;      // { tipo: 'nivel', n } | { tipo: 'test' }
let sesion = null;    // estado del ejercicio en curso
let hechos = new Set();

// En los niveles solo cuenta como récord un intento superado (≥ 90 % de aciertos)
const esNivel = id => /^meca-\d+$/.test(id);
const misIntentos = await misMejores();
const records = calcularRecords(misIntentos, i => !esNivel(i.ejercicio) || i.acierto >= SUPERADO);
const idEjercicio = () => modo.tipo === 'test' ? 'meca-test' : `meca-${modo.n}`;

// ---------- Generar textos ----------

const azar = arr => arr[Math.floor(Math.random() * arr.length)];
function mezclar(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function grupo(letras, largo) {
  let g = '';
  for (let i = 0; i < largo; i++) g += azar(letras);
  return g;
}

export function textoNivel(n, objetivo = 64) {
  const nivel = NIVELES.find(l => l.n === n);
  if (nivel.frases) return mezclar(FRASES).slice(0, 3).join(' ');
  if (nivel.practica) return textoPractica(nivel, objetivo);

  const letras = letrasHasta(n).filter(c => c !== ' ');
  const nuevas = [...nivel.nuevas];
  const permitidas = new Set(letras);
  const palabras = PALABRAS.filter(p => [...p].every(c => permitidas.has(c)));
  const conNuevas = palabras.filter(p => [...p].some(c => nuevas.includes(c)));

  const trozos = [];
  let largo = 0;
  const pon = t => { trozos.push(t); largo += t.length + 1; };

  if (n === 1) {
    // Solo F y J: repeticiones y alternancias
    const base = ['fff', 'jjj', 'fj', 'jf', 'ffj', 'jjf', 'fjf', 'jfj', 'fjj', 'jff'];
    while (largo < objetivo) pon(azar(base));
  } else if (palabras.length < 6) {
    // Pocas palabras posibles: grupos con las letras nuevas y las de antes
    while (largo < objetivo) {
      pon(Math.random() < 0.5 ? azar(nuevas).repeat(3) : grupo(Math.random() < 0.6 ? nuevas.concat(azar(letras)) : letras, 3));
    }
    if (palabras.length) trozos.splice(2, 0, ...mezclar(palabras).slice(0, 2));
  } else {
    // Empieza calentando las teclas nuevas y luego palabras
    for (const c of nuevas.slice(0, 2)) pon(c.repeat(3));
    const fuente = mezclar(conNuevas.length >= 4 ? [...conNuevas, ...conNuevas, ...palabras] : palabras);
    let i = 0;
    while (largo < objetivo) pon(fuente[i++ % fuente.length]);
  }
  return trozos.join(' ');
}

// Números y símbolos: calentamiento con tres teclas nuevas y luego trozos reales
function textoPractica(nivel, objetivo) {
  const trozos = mezclar([...nivel.nuevas]).slice(0, 3).map(c => c.repeat(3));
  let largo = trozos.join(' ').length;
  const fuente = mezclar(PRACTICA[nivel.practica]);
  for (let i = 0; largo < objetivo; i++) {
    const t = fuente[i % fuente.length];
    trozos.push(t); largo += t.length + 1;
  }
  return trozos.join(' ');
}

function textoTest() {
  return mezclar(TEXTOS_TEST[idiomaPrincipal()] || TEXTOS_TEST.es).slice(0, 3).join(' ');
}

// ---------- Escritura ----------

function empezar(nuevoModo) {
  modo = nuevoModo;
  const texto = modo.tipo === 'test' ? textoTest() : textoNivel(modo.n);
  sesion = { texto, pos: 0, errores: 0, fallo: false, inicio: null, fin: null, timer: null, falladas: {} };

  const caja = $('texto');
  caja.innerHTML = [...texto].map(c => c === ' ' ? '<span class="esp"> </span>' : `<span>${c.replace('&', '&amp;').replace('<', '&lt;')}</span>`).join('');
  sesion.spans = [...caja.children];
  $('resultado').classList.add('oculto');
  $('zona').classList.remove('oculto');

  if (modo.tipo === 'test') {
    teclado.usadas([]);
    $('titulo-ej').innerHTML = t('ej.meca-test');
    $('ayuda-ej').innerHTML = t('meca.ayudaTest');
  } else {
    const nivel = NIVELES.find(l => l.n === modo.n);
    teclado.usadas(nivel.frases ? [] : letrasHasta(modo.n));
    $('titulo-ej').innerHTML = nombreNivel(nivel.n);
    $('ayuda-ej').innerHTML = nivel.ayuda ? t(`nivel.${nivel.n}.ayuda`) : nivel.frases
      ? t('meca.ayudaFrases')
      : nivel.nuevas ? `${t('meca.teclasNuevas')}: ${nivel.nuevas.toUpperCase().split('').join(' ')}` : '';
  }
  pintarMarcador();
  pintarPosicion();
  marcarNiveles();
  enfocar();
}

function enfocar() {
  captura.value = '';
  captura.focus({ preventScroll: true });
  $('texto').classList.add('activo');
}

function pintarPosicion() {
  const { spans, pos, fallo } = sesion;
  spans.forEach((s, i) => {
    s.classList.toggle('hecho', i < pos);
    s.classList.toggle('actual', i === pos && !fallo);
    s.classList.toggle('fallo', i === pos && fallo);
  });
  teclado.siguiente(sesion.texto[pos]);
  spans[pos]?.scrollIntoView({ block: 'nearest' });
}

function segundos() {
  if (!sesion.inicio) return 0;
  return ((sesion.fin ?? performance.now()) - sesion.inicio) / 1000;
}

function calcular() {
  const s = Math.max(segundos(), 1);
  const ppm = (sesion.pos / 5) / (s / 60);
  const total = sesion.pos + sesion.errores;
  const acierto = total ? (sesion.pos / total) * 100 : 100;
  return { ppm, acierto, s };
}

function pintarMarcador() {
  const { ppm, acierto } = calcular();
  const quedan = modo.tipo === 'test' ? Math.max(0, DURACION_TEST - segundos()) : null;
  $('marcador').innerHTML = `
    ${quedan != null ? `<span>⏱️ <b>${Math.ceil(quedan)}</b> s</span>` : `<span>⏱️ <b>${fmt(segundos())}</b> s</span>`}
    <span>${t('meca.velocidad')} <b>${sesion.inicio ? fmt(ppm) : 0}</b> ppm</span>
    <span>${t('meca.aciertos')} <b>${fmt(acierto)}</b> %</span>
    <span>${t('meca.fallos')} <b>${sesion.errores}</b></span>
    ${records[idEjercicio()] != null ? `<span>🏆 ${t1('record.record')} <b>${formatoValor(EJERCICIOS[idEjercicio()], records[idEjercicio()])}</b></span>` : ''}`;
}

function teclaRecibida(ch) {
  if (!sesion || sesion.fin) return;
  if (ch === '\n' || ch === '\r') return;
  if (!sesion.inicio) {
    sesion.inicio = performance.now();
    sesion.timer = setInterval(() => {
      pintarMarcador();
      if (modo.tipo === 'test' && segundos() >= DURACION_TEST) terminar();
    }, 200);
  }
  const esperado = sesion.texto[sesion.pos];
  teclado.pulsar(ch);
  if (ch === esperado) {
    sesion.pos++;
    sesion.fallo = false;
    if (sesion.pos >= sesion.texto.length) return terminar();
  } else {
    // Un fallo por letra: si se insiste en la misma letra no se suma otra vez
    if (!sesion.fallo) {
      sesion.errores++;
      sesion.falladas[esperado] = (sesion.falladas[esperado] || 0) + 1;
    }
    sesion.fallo = true;
  }
  pintarPosicion();
  pintarMarcador();
}

async function terminar() {
  if (sesion.fin) return;
  sesion.fin = performance.now();
  if (modo.tipo === 'test') sesion.fin = Math.min(sesion.fin, sesion.inicio + DURACION_TEST * 1000);
  clearInterval(sesion.timer);
  teclado.siguiente(null);
  $('texto').classList.remove('activo');
  pintarMarcador();

  const { ppm, acierto, s } = calcular();
  const superado = acierto >= SUPERADO;
  const ejercicio = idEjercicio();
  const peores = Object.entries(sesion.falladas).sort((a, b) => b[1] - a[1]).slice(0, 3)
    .map(([c]) => c === ' ' ? t1('meca.espacio') : c.toUpperCase());

  const r = $('resultado');
  r.classList.remove('oculto');
  r.innerHTML = `
    <h2>${t(modo.tipo === 'test' ? 'meca.tiempo' : superado ? 'meca.muyBien' : 'meca.casi')}</h2>
    <p class="marcador">
      <span>${t1('meca.velocidad')} <b>${fmt(ppm)}</b> ppm</span>
      <span>${t1('meca.aciertos')} <b>${fmt(acierto)}</b> %</span>
      <span>${t1('comun.tiempo')} <b>${fmt(s, 1)}</b> s</span>
    </p>
    ${modo.tipo === 'nivel' ? `<p>${superado ? '✓ ' + t('meca.superado') : t('meca.necesitas', { n: SUPERADO })}</p>` : ''}
    ${peores.length ? `<p class="muted">${t('meca.repasa')}: ${peores.join(', ')}</p>` : ''}
    <p id="record"></p>
    <p class="muted" id="guardado">${t('comun.guardando')}</p>
    <div class="fila">
      <button id="btn-repetir">${t('meca.repetir')}</button>
      ${modo.tipo === 'nivel' && modo.n < NIVELES.length ? `<button id="btn-siguiente" class="ghost">${t1('meca.nivel', { n: modo.n + 1 })} →</button>` : ''}
      ${modo.tipo === 'test' ? `<a class="btn ghost" href="clasificacion.html?ej=meca-test">🏆 ${t1('clasif.titulo')}</a>` : ''}
    </div>`;
  $('btn-repetir').onclick = () => empezar(modo);
  const sig = $('btn-siguiente');
  if (sig) sig.onclick = () => empezar({ tipo: 'nivel', n: modo.n + 1 });
  r.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

  if (sesion.pos === 0) { $('guardado').textContent = ''; return; }
  const valor = Math.round(ppm * 10) / 10;
  const cuenta = modo.tipo === 'test' || superado;
  // Récord de verdad: mejorar una marca anterior (la primera no lleva confeti)
  const previoAhora = records[ejercicio];
  if (cuenta && previoAhora != null && mejora(EJERCICIOS[ejercicio], valor, previoAhora)) { sonar('record'); celebrar(); }
  else sonar(cuenta ? 'ok' : 'fallo');
  const ok = await guardarIntento({
    ejercicio, valor, acierto: Math.round(acierto * 10) / 10,
    segundos: Math.round(s * 10) / 10, errores: sesion.errores,
    detalle: { caracteres: sesion.pos, superado, falladas: sesion.falladas },
  });
  $('guardado').innerHTML = ok ? '✓ ' + t('comun.guardado') : t('comun.noGuardado');
  const ej = EJERCICIOS[ejercicio], previo = records[ejercicio];
  if (ok && cuenta) {
    $('record').innerHTML = mensajeRecord(ej, valor, previo);
    if (mejora(ej, valor, previo)) { records[ejercicio] = valor; pintarMarcador(); }
  } else if (previo != null) {
    // Nivel no superado: no cuenta, solo se recuerda el récord
    $('record').innerHTML = t('record.tuRecord', { marca: formatoValor(ej, previo) });
  }
  if (ok && superado && modo.tipo === 'nivel') { hechos.add(modo.n); marcarNiveles(); }
}

// Captura del teclado con un textarea oculto: así funcionan los acentos (tecla muerta).
let componiendo = false;
function vaciar() {
  const v = captura.value;
  captura.value = '';
  for (const ch of v) teclaRecibida(ch);
}
captura.addEventListener('compositionstart', () => { componiendo = true; });
captura.addEventListener('compositionend', () => { componiendo = false; vaciar(); });
captura.addEventListener('input', () => { if (!componiendo) vaciar(); });
captura.addEventListener('blur', () => $('texto').classList.remove('activo'));
captura.addEventListener('keydown', e => { if (e.key === 'Tab') e.preventDefault(); });
$('texto').addEventListener('click', enfocar);
document.addEventListener('keydown', e => {
  if (document.activeElement !== captura && sesion && !sesion.fin && e.key.length === 1 && (!e.ctrlKey || e.altKey) && !e.metaKey) enfocar();
});

// ---------- Selector de niveles ----------

function marcarNiveles() {
  for (const b of $('niveles').children) {
    const n = Number(b.dataset.n);
    b.classList.toggle('hecho', hechos.has(n));
    b.classList.toggle('actual', modo?.tipo === 'nivel' ? modo.n === n : b.dataset.test != null && modo?.tipo === 'test');
  }
}

$('niveles').innerHTML = NIVELES.map(l => `<button class="ghost" data-n="${l.n}" title="${tPlano(`nivel.${l.n}`)}">${l.n}</button>`).join('')
  + `<button data-test>${t1('meca.botonTest')}</button>`;
$('niveles').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (sesion && !sesion.fin) clearInterval(sesion.timer);
  empezar(b.dataset.test != null ? { tipo: 'test' } : { tipo: 'nivel', n: Number(b.dataset.n) });
};
// Con el teclado a la vista, la caja del texto se acorta (CSS: body.con-teclado) para que quepa todo.
// La elección se recuerda en este ordenador.
function verTeclado(si) {
  $('ver-teclado').checked = si;
  $('bloque-teclado').classList.toggle('oculto', !si);
  document.body.classList.toggle('con-teclado', si);
  localStorage.setItem('taller-ver-teclado', si ? '1' : '0');
  sesion?.spans?.[sesion.pos]?.scrollIntoView({ block: 'nearest' });
}
$('ver-teclado').onchange = e => verTeclado(e.target.checked);
verTeclado(localStorage.getItem('taller-ver-teclado') !== '0');

for (const i of misIntentos) {
  const m = /^meca-(\d+)$/.exec(i.ejercicio);
  if (m && i.acierto >= SUPERADO) hechos.add(Number(m[1]));
}
const primero = NIVELES.find(l => !hechos.has(l.n))?.n;
empezar(primero ? { tipo: 'nivel', n: primero } : { tipo: 'test' });
