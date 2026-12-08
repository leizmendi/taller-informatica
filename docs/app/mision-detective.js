// Ficha 3B, prueba 1: "Detective de idiomas", con reloj. Llegan seis mensajes en idiomas que no conocen.
// Con Google Traductor (en otra pestaña, "Detectar idioma") averiguan de qué idioma es cada uno
// y contestan una pregunta sobre lo que dice. Cada fallo suma 5 segundos: no compensa adivinar.
// Hay trampas para los que no leen: en el mensaje en portugués sale "21", pero no es la hora.
// Los nombres de los idiomas y de los días salen en el idioma de cada uno (Intl).
// Textos: claves det.*, reloj.* y comun.* de idiomas/*.js
import { t, t1, idiomaPrincipal, idiomaSecundario } from './i18n.js';
import { esc } from './comun.js';
import { reloj, final, barajar } from './reloj.js';

const EJ = 'trad-detective';
const CASTIGO = 5;
const TRADUCTOR = 'https://translate.google.com/?sl=auto&tl=es&op=translate';

// Días para las opciones: 1 = lunes … 7 = domingo
const DH = (dia, h) => ({ dia, h });
// Cada mensaje: idioma, idiomas para elegir (el bueno el primero), pregunta y opciones (la buena la primera)
const MENSAJES = [
  { lang: 'en', texto: 'The library is closed on Monday. On Tuesday it opens at ten.', idiomas: ['en', 'nl', 'de', 'sv'],
    q: 'biblioteca', opciones: [{ dia: 1 }, { dia: 2 }, { dia: 6 }, { dia: 7 }] },
  { lang: 'it', texto: 'Il tuo appuntamento dal medico è giovedì alle nove.', idiomas: ['it', 'pt', 'ro', 'ca'],
    q: 'medico', opciones: [DH(4, 9), DH(2, 9), DH(4, 11), DH(5, 9)] },
  { lang: 'de', texto: 'Bitte bring morgen ein Foto und deinen Ausweis mit.', idiomas: ['de', 'nl', 'en', 'sv'],
    q: 'llevar', opciones: ['fotoDoc', 'dineroFoto', 'comida', 'movil'] },
  { lang: 'pt', texto: 'O ônibus 21 vai para o hospital. Ele sai da praça às oito.', idiomas: ['pt', 'it', 'gl', 'ro'],
    q: 'bus', opciones: [{ h: 8 }, { h: 21 }, { h: 6 }, { h: 11 }] },
  { lang: 'ar', texto: 'المباراة يوم السبت في الساعة الخامسة.', idiomas: ['ar', 'fa', 'ur', 'he'],
    q: 'partido', opciones: [DH(6, 5), DH(7, 5), DH(6, 3), DH(5, 7)] },
  { lang: 'zh', texto: '明天会下雨。', idiomas: ['zh', 'ja', 'ko', 'vi'],
    q: 'tiempo', opciones: ['lluvia', 'sol', 'nieve', 'viento'] },
];

// Nombre de un idioma o de un día en el idioma principal (y el secundario al lado, como t())
function intl(fn) {
  const a = fn(idiomaPrincipal()) ?? fn('es');
  const s = idiomaSecundario() && fn(idiomaSecundario());
  const may = x => x && x[0].toLocaleUpperCase() + x.slice(1);
  return s && s !== a ? `${may(a)} <span class="sec">${may(s)}</span>` : may(a);
}
// Solo si el navegador conoce ese idioma (si no, en castellano y no en el idioma del sistema)
const seguro = (Clase, f) => l => {
  try { return Clase.supportedLocalesOf([l]).length ? f(l) || null : null; } catch { return null; }
};
const nombreIdioma = c => intl(seguro(Intl.DisplayNames, l => new Intl.DisplayNames([l], { type: 'language', fallback: 'none' }).of(c)));
// 1 de enero de 2024 fue lunes
const nombreDia = d => intl(seguro(Intl.DateTimeFormat, l => new Date(2024, 0, d).toLocaleDateString(l, { weekday: 'long' })));

function textoOpcion(o) {
  if (typeof o === 'string') return t('det.o.' + o);
  if (o.dia && o.h) return t('det.diaHora', { dia: nombreDia(o.dia), h: o.h });
  if (o.dia) return nombreDia(o.dia);
  return t('det.hora', { h: o.h });
}

export function montar({ records, caja, marcadorEl }) {
  const q = sel => caja.querySelector(sel);
  let vivo = true, lista = [], idx = 0, paso = 'idioma', espera;
  const r = reloj({ ej: EJ, records, marcadorEl, castigo: CASTIGO });

  caja.innerHTML = `<h2>${t('det.titulo')}</h2>
    <p>${t('det.intro', { c: CASTIGO })}</p>
    <ol class="pasos"><li>${t('det.paso1')}</li><li>${t('det.paso2', { enlace: `<a href="${TRADUCTOR}" target="_blank" rel="noopener">translate.google.com</a>` })}</li><li>${t('det.paso3')}</li></ol>
    <div class="juego" id="escenario" aria-live="polite"></div>`;
  const escenario = q('#escenario');

  function inicio() {
    r.quitar(); r.pintar();
    escenario.innerHTML = `<div class="centro-juego"><button id="btn-empezar" class="grande">▶ ${t('comun.empezar')}</button></div>`;
    q('#btn-empezar').onclick = empezar;
  }

  function empezar() {
    lista = barajar(MENSAJES); idx = 0; paso = 'idioma';
    r.empezar();
    mostrar();
  }

  function mostrar() {
    if (!vivo) return;
    if (idx >= lista.length) return terminar();
    const m = lista[idx];
    r.extra = `<span>${t('det.mensaje')} <b>${idx + 1}/${lista.length}</b></span>`;
    r.pintar();
    const opciones = paso === 'idioma'
      ? barajar(m.idiomas.map((c, i) => ({ html: nombreIdioma(c), ok: i === 0 })))
      : barajar(m.opciones.map((o, i) => ({ html: textoOpcion(o), ok: i === 0 })));
    escenario.innerHTML = `
      <div class="progreso"><div style="width:${100 * (idx * 2 + (paso === 'idioma' ? 0 : 1)) / (lista.length * 2)}%"></div></div>
      <div class="tipo">🕵️ ${t('det.mensaje')} ${idx + 1}</div>
      <blockquote class="mensaje" lang="${m.lang}" dir="auto">${esc(m.texto)}</blockquote>
      <div class="enunciado">${paso === 'idioma' ? t('det.queIdioma') : t('det.q.' + m.q)}</div>
      <div class="opts fila2">${opciones.map((o, i) => `<button type="button" class="opt centrada" data-i="${i}">${o.html}</button>`).join('')}</div>
      <div class="explica"></div>`;
    const cajaOps = escenario.querySelector('.opts'), explica = escenario.querySelector('.explica');
    cajaOps.onclick = e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      if (opciones[b.dataset.i].ok) {
        b.classList.add('ok');
        cajaOps.querySelectorAll('button').forEach(x => { x.disabled = true; });
        explica.className = 'explica bien';
        explica.innerHTML = t('comun.bien');
        espera = setTimeout(() => {
          if (paso === 'idioma') paso = 'pregunta'; else { paso = 'idioma'; idx++; }
          mostrar();
        }, 700);
      } else {
        r.fallo();
        b.disabled = true;
        b.classList.remove('no'); void b.offsetWidth; b.classList.add('no');
        explica.className = 'explica mal';
        explica.innerHTML = `+${CASTIGO} s · ${t(paso === 'idioma' ? 'det.malIdioma' : 'det.malPregunta')}`;
      }
    };
  }

  function terminar() {
    const res = r.parar();
    final({ el: escenario, ej: EJ, records, res, total: lista.length * 2, titulo: '🕵️ ' + t('det.hecho'),
      castigo: CASTIGO, vivo: () => vivo, otraVez: empezar, r });
  }

  inicio();
  return () => { vivo = false; clearTimeout(espera); r.quitar(); };
}
