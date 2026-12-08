// Ficha 3A, prueba 1: "Busca con cabeza" (el juego de fichas/buscar.html) con reloj y récord.
// Tres rondas: ¿navegador, buscador o página web?; ¿qué escribes en el buscador?;
// ¿qué resultado eliges? (anuncios, trampas, foros y direcciones que imitan a otra web).
// Cada fallo suma 5 segundos: hay que leer la dirección antes de hacer clic.
// Los resultados de búsqueda van siempre en castellano, como salen en Google en España.
// Textos: claves busca.*, reloj.* y comun.* de idiomas/*.js
import { t } from './i18n.js';
import { esc } from './comun.js';
import { reloj, final, barajar } from './reloj.js';

const EJ = 'net-busca';
const CASTIGO = 5;

// ¿Qué es?
const QUE = [['Google Chrome', 'nav'], ['Google', 'bus'], ['Wikipedia', 'web'], ['Microsoft Edge', 'nav'], ['YouTube', 'web']];

// ¿Qué escribes? [pregunta, bien, demasiado largo, demasiado corto]
const ESCRIBE = [
  ['tiempo', 'tiempo mañana Madrid', 'hola por favor me puedes decir qué tiempo va a hacer mañana en Madrid', 'tiempo'],
  ['leon', 'cómo dibujar un león', 'yo quiero aprender a dibujar un león muy bonito con un lápiz gracias', 'dibujar'],
  ['metro', 'precio billete metro Madrid', 'oye cuánto me va a costar a mí el billete del metro de Madrid si voy hoy', 'metro'],
];

// ¿Qué resultado eliges? Cada mal resultado dice por qué (clave busca.<por>)
const RESULTADOS = [
  ['capital de Malí', [
    { ad: 1, url: 'vuelos-baratos-ya.xyz', ti: 'Vuelos a Malí desde 9 € ¡Solo hoy!', sn: 'Reserva ya. Últimas plazas.', por: 'anuncio' },
    { url: 'es.wikipedia.org › wiki › Malí', ti: 'Malí – Wikipedia', sn: 'Malí es un país de África occidental. Su capital es Bamako.', ok: 1 },
    { url: 'premios-gratis.click', ti: '¡Has ganado un móvil!', sn: 'Responde a esta pregunta y llévatelo gratis.', por: 'trampa' },
  ]],
  ['tiempo mañana Madrid', [
    { url: 'foro-de-todo.net › charla', ti: '¿mañana llueve en madrid??', sn: 'mi primo dice que sí jaja', por: 'foro' },
    { ad: 1, url: 'super-app-clima.xyz', ti: 'Descarga gratis la mejor app del tiempo', sn: 'Instala ahora y gana puntos.', por: 'anuncio' },
    { url: 'aemet.es › Predicción › Madrid', ti: 'Predicción para Madrid – AEMET', sn: 'Mañana: nubes y claros. Máxima 14 °C, mínima 5 °C.', ok: 1 },
  ]],
  ['número emergencias España', [
    { url: 'noticias-locas.net', ti: '¡NO llames al 112! Lo que nadie te cuenta', sn: 'Te van a engañar. Mira este vídeo antes de que lo borren.', por: 'trampa' },
    { url: 'es.wikipedia.org › wiki › 112', ti: '112 – Wikipedia', sn: 'El 112 es el teléfono de emergencias en España y en toda la Unión Europea. Es gratis.', ok: 1 },
    { ad: 1, url: 'llamadas-baratas.xyz', ti: 'Llama a tu país por 1 céntimo', sn: 'Oferta especial. Regístrate hoy.', por: 'anuncio' },
  ]],
  // Mismo título: solo cambia la dirección
  ['Bamako', [
    { url: 'es.wikipedia.org.regalos-ya.click', ti: 'Bamako – Wikipedia', sn: 'Bamako es la capital de Malí. Haz clic y recoge tu regalo.', por: 'imita' },
    { url: 'es.wikipedia.org › wiki › Bamako', ti: 'Bamako – Wikipedia', sn: 'Bamako es la capital y la ciudad más grande de Malí, a orillas del río Níger.', ok: 1 },
    { ad: 1, url: 'hoteles-bamako-oferta.xyz', ti: 'Hoteles en Bamako –70 %', sn: 'Las mejores ofertas. Reserva ahora.', por: 'anuncio' },
  ]],
  ['traductor', [
    { url: 'translate-google.descargas-gratis.xyz', ti: 'Google Traductor', sn: 'Descarga gratis el traductor. Instala el programa.', por: 'imita' },
    { ad: 1, url: 'ingles-en-3-dias.xyz', ti: 'Aprende inglés en 3 días', sn: 'Método secreto. Primera clase gratis.', por: 'anuncio' },
    { url: 'translate.google.com', ti: 'Google Traductor', sn: 'Traduce palabras, frases y páginas web entre más de 100 idiomas.', ok: 1 },
  ]],
];

function preguntas() {
  const que = QUE.map(([nombre, bien]) => ({
    tipo: 'que', grande: nombre, fila: true,
    opciones: ['nav', 'bus', 'web'].map(v => ({ html: t('busca.' + v), ok: v === bien, por: 'busca.por.' + v })),
  }));
  const escribe = ESCRIBE.map(([q, bien, largo, corto]) => ({
    tipo: 'escribe', texto: t('busca.q.' + q), escrito: true,
    opciones: barajar([{ html: esc(bien), ok: true }, { html: esc(largo), por: 'busca.largo' }, { html: esc(corto), por: 'busca.corto' }]),
  }));
  const resultado = RESULTADOS.map(([busqueda, lista]) => ({
    tipo: 'resultado', busqueda,
    opciones: barajar(lista).map(r => ({
      res: true, ok: !!r.ok, por: r.por && 'busca.' + r.por,
      html: `<span class="url">${r.ad ? '<span class="ad">Patrocinado</span>' : ''}${esc(r.url)}</span>
        <span class="ti">${esc(r.ti)}</span><span class="sn">${esc(r.sn)}</span>`,
    })),
  }));
  return [...barajar(que), ...barajar(escribe), ...barajar(resultado)];
}

export function montar({ records, caja, marcadorEl }) {
  const q = sel => caja.querySelector(sel);
  let vivo = true, lista = [], idx = 0, espera;
  const r = reloj({ ej: EJ, records, marcadorEl, castigo: CASTIGO });

  caja.innerHTML = `<h2>${t('busca.titulo')}</h2>
    <p>${t('busca.intro', { c: CASTIGO })}</p>
    <div class="juego" id="escenario" aria-live="polite"></div>`;
  const escenario = q('#escenario');

  function inicio() {
    r.quitar(); r.pintar();
    escenario.innerHTML = `<div class="centro-juego"><button id="btn-empezar" class="grande">▶ ${t('comun.empezar')}</button></div>`;
    q('#btn-empezar').onclick = empezar;
  }

  function empezar() {
    lista = preguntas(); idx = 0;
    r.empezar();
    mostrar();
  }

  function mostrar() {
    if (!vivo) return;
    if (idx >= lista.length) return terminar();
    r.extra = `<span>${t('busca.pregunta')} <b>${idx + 1}/${lista.length}</b></span>`;
    r.pintar();
    const p = lista[idx];
    escenario.innerHTML = `
      <div class="progreso"><div style="width:${100 * idx / lista.length}%"></div></div>
      <div class="tipo">${t('busca.tipo.' + p.tipo)}</div>
      ${p.texto ? `<div class="enunciado">${p.texto}</div>` : ''}
      ${p.grande ? `<div class="grande-nombre">${esc(p.grande)}</div>` : ''}
      ${p.busqueda ? `<div class="barra-busqueda">🔍 ${esc(p.busqueda)}</div>` : ''}
      <div class="opts${p.fila ? ' fila3' : ''}">${p.opciones.map((o, i) =>
        `<button type="button" class="opt${p.fila ? ' centrada' : ''}${p.escrito ? ' escrita' : ''}${o.res ? ' res' : ''}" data-i="${i}">${o.html}</button>`).join('')}</div>
      <div class="explica"></div>`;
    const caja2 = escenario.querySelector('.opts'), explica = escenario.querySelector('.explica');
    caja2.onclick = e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      const o = p.opciones[b.dataset.i];
      if (o.ok) {
        b.classList.add('ok');
        caja2.querySelectorAll('button').forEach(x => { x.disabled = true; });
        explica.className = 'explica bien';
        explica.innerHTML = `${t('comun.bien')}${p.tipo === 'que' ? ' ' + t(o.por) : ''}`;
        espera = setTimeout(() => { idx++; mostrar(); }, p.tipo === 'que' ? 1300 : 900);
      } else {
        r.fallo();
        b.disabled = true;
        b.classList.remove('no'); void b.offsetWidth; b.classList.add('no');
        explica.className = 'explica mal';
        explica.innerHTML = `+${CASTIGO} s · ${o.por ? t(o.por) : t('busca.otraVez')}`;
      }
    };
    caja2.querySelector('button')?.focus({ preventScroll: true });
  }

  function terminar() {
    const res = r.parar();
    final({ el: escenario, ej: EJ, records, res, total: lista.length, titulo: t('busca.hecho'),
      castigo: CASTIGO, vivo: () => vivo, otraVez: empezar, r });
  }

  inicio();
  return () => { vivo = false; clearTimeout(espera); r.quitar(); };
}
