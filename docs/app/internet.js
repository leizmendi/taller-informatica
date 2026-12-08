// Ficha 3A: Internet con cabeza. Tres pruebas con reloj en una página.
//  1. Busca con cabeza (elegir: navegador/buscador/web, qué escribir, qué resultado)
//  2. Caza del tesoro (se busca de verdad en Google y se escribe la respuesta)
//  3. Trucos del navegador (Ctrl + F, zoom, pestañas, copiar la dirección, F5)
import { exigirSesion, misMejores, calcularRecords } from './comun.js';
import { EJERCICIOS, nombreEj } from './ejercicios.js';
import * as busca from './mision-busca.js';
import * as caza from './mision-caza.js';
import * as trucos from './mision-trucos.js';

const $ = id => document.getElementById(id);
const perfil = await exigirSesion();
const records = calcularRecords(await misMejores());

const MODOS = { 'net-busca': busca, 'net-caza': caza, 'net-trucos': trucos };
let modo = MODOS[location.hash.slice(1)] ? location.hash.slice(1) : 'net-busca';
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
