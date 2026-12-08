// Ficha 3B: el traductor. Dos pruebas en una página.
//  1. Detective de idiomas (con reloj: de qué idioma es un mensaje y qué dice)
//  2. Frases útiles (sin reloj: del francés al castellano, escucharla y repetirla)
import { exigirSesion, misMejores, calcularRecords } from './comun.js';
import { EJERCICIOS, nombreEj } from './ejercicios.js';
import * as detective from './mision-detective.js';
import * as frases from './mision-frases.js';

const $ = id => document.getElementById(id);
const perfil = await exigirSesion();
const records = calcularRecords(await misMejores());

const MODOS = { 'trad-detective': detective, 'trad-frases': frases };
let modo = MODOS[location.hash.slice(1)] ? location.hash.slice(1) : 'trad-detective';
let salir = null;

function elegir(id) {
  salir?.();
  modo = id;
  history.replaceState(null, '', '#' + id);
  $('modos').innerHTML = Object.keys(MODOS).map((m, i) =>
    `<button data-id="${m}" class="${m === modo ? 'elegido' : 'ghost'}">${i + 1} · ${nombreEj(EJERCICIOS[m])}</button>`).join('');
  salir = MODOS[id].montar({ perfil, records, caja: $('mision'), marcadorEl: $('marcador') });
}

$('modos').onclick = e => {
  const b = e.target.closest('button');
  if (b && b.dataset.id !== modo) elegir(b.dataset.id);
};

elegir(modo);
