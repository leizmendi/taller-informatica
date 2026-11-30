// Ficha 2B: instalar dos programas. Sin reloj.
//  1. Scratch, desde Microsoft Store (se instala como una app)
//  2. Luanti, desde luanti.org (un .zip que se descomprime: no pide administrador)
// Cada uno tiene para qué sirve, qué hace falta y los pasos para marcar.
// Al terminar, el alumno pulsa "Ya lo tengo" y se guarda como hecho (valor 1).
// Textos: claves inst.*, scratch.*, luanti.* y comun.* de idiomas/*.js
import { exigirSesion, misMejores, calcularRecords, guardarIntento, sonar, celebrar } from './comun.js';
import { EJERCICIOS, nombreEj } from './ejercicios.js';
import { t } from './i18n.js';

const $ = id => document.getElementById(id);
await exigirSesion();
const records = calcularRecords(await misMejores());

const PROGRAMAS = {
  'prog-scratch': { clave: 'scratch', icono: '🐱', requisitos: 4, pasos: 7 },
  'prog-luanti':  { clave: 'luanti',  icono: '⛏️', requisitos: 4, pasos: 8 },
};
let modo = PROGRAMAS[location.hash.slice(1)] ? location.hash.slice(1) : 'prog-scratch';

const hecha = () => `<span>✅ ${t('comun.yaHecha')}</span>`;
const lista = (n, f) => Array.from({ length: n }, (_, i) => f(i + 1)).join('');

function elegir(id) {
  modo = id;
  history.replaceState(null, '', '#' + id);
  $('modos').innerHTML = Object.keys(PROGRAMAS).map((m, i) =>
    `<button data-id="${m}" class="${m === modo ? 'elegido' : 'ghost'}">${i + 1} · ${PROGRAMAS[m].icono} ${nombreEj(EJERCICIOS[m])}</button>`).join('');
  $('marcador').innerHTML = records[id] != null ? hecha() : '';

  const { clave, icono, requisitos, pasos } = PROGRAMAS[id];
  const caja = $('mision');
  caja.innerHTML = `<h2>${icono} ${nombreEj(EJERCICIOS[id])}</h2>
    <h3>${t('inst.paraQue')}</h3>
    <p>${t(`${clave}.paraQue`)}</p>
    <h3>${t('inst.requisitos')}</h3>
    <ul>${lista(requisitos, i => `<li>${t(`${clave}.req${i}`)}</li>`)}</ul>
    <h3>${t('inst.pasos')}</h3>
    <p class="muted">${t('inst.norma')}</p>
    <ul class="checklist">${lista(pasos, i => `<li><label><input type="checkbox"> <b>${i}.</b> ${t(`${clave}.paso${i}`)}</label></li>`)}</ul>
    <div class="fila"><button id="btn-hecho" class="grande" disabled>✅ ${t('inst.yaLoTengo')}</button></div>
    <p class="muted" id="guardado">${t('inst.marcaTodo')}</p>`;

  const casillas = [...caja.querySelectorAll('.checklist input')];
  const boton = $('btn-hecho');
  caja.querySelector('.checklist').onchange = () => { boton.disabled = !casillas.every(c => c.checked); };

  boton.onclick = async () => {
    boton.disabled = true;
    sonar('ok'); celebrar();
    $('guardado').innerHTML = t('comun.guardando');
    const ok = await guardarIntento({ ejercicio: id, valor: 1 });
    if (modo !== id) return;
    $('guardado').innerHTML = ok ? `${t('comun.cumplida')} ✓ ${t('comun.guardado')}` : t('comun.noGuardado');
    if (ok) { records[id] = 1; $('marcador').innerHTML = hecha(); }
    else boton.disabled = false;
  };
}

$('modos').onclick = e => {
  const b = e.target.closest('button');
  if (b && b.dataset.id !== modo) elegir(b.dataset.id);
};

elegir(modo);
