// Reloj, marcador y pantalla final de las pruebas cronometradas de las fichas 3A y 3B.
//
//   const r = reloj({ ej: 'net-busca', records, marcadorEl, castigo: 5 });
//   r.empezar();        // pone el reloj en marcha (o r.empezar(inicio) para seguir después de recargar)
//   r.fallo();          // cuenta un fallo y, si hay castigo, suma esos segundos
//   r.extra = html;     // algo más para el marcador (por ejemplo, "Pregunta 3/12")
//   r.parar();          // → { segundos, errores, valor } con el castigo ya sumado
//   r.quitar();         // al salir de la prueba
//
// "castigo" son los segundos que suma cada fallo en las pruebas de elegir:
// así no compensa pulsar a lo loco y hay que leer antes de contestar.
import { guardarIntento, mejora, mensajeRecord, sonar, celebrar, fmt } from './comun.js';
import { EJERCICIOS, formatoValor } from './ejercicios.js';
import { t, t1 } from './i18n.js';

export function reloj({ ej, records, marcadorEl, castigo = 0 }) {
  let inicio = null, timer = null, errores = 0;
  const r = { extra: '' };

  const textoRecord = () => records[ej] != null
    ? `<span>🏆 ${t1('record.record')} <b>${formatoValor(EJERCICIOS[ej], records[ej])}</b></span>` : '';
  const segundos = () => (Date.now() - inicio) / 1000 + errores * castigo;

  r.pintar = () => {
    if (inicio == null) { marcadorEl.innerHTML = textoRecord(); return; }
    marcadorEl.innerHTML = `<span>⏱️ <b>${fmt(segundos(), 0)}</b> s</span>
      ${r.extra}
      <span>${t('comun.fallos')} <b>${errores}</b>${castigo ? ` <span class="muted">(+${castigo} s ${t1('reloj.cadaUno')})</span>` : ''}</span>
      ${textoRecord()}`;
  };
  r.empezar = (desde = Date.now(), erroresPrevios = 0) => {
    clearInterval(timer);
    inicio = desde; errores = erroresPrevios;
    timer = setInterval(r.pintar, 250);
    r.pintar();
  };
  r.fallo = () => { errores++; sonar('fallo'); r.pintar(); };
  r.errores = () => errores;
  r.inicio = () => inicio;
  r.enMarcha = () => inicio != null;
  r.parar = () => {
    clearInterval(timer);
    const s = segundos();
    const res = { segundos: Math.round((s - errores * castigo) * 10) / 10, errores, valor: Math.round(s * 10) / 10 };
    inicio = null; r.extra = '';
    r.pintar();
    return res;
  };
  r.quitar = () => { clearInterval(timer); inicio = null; };
  r.pintar();
  return r;
}

// Pantalla final: tiempo, fallos, récord y guardado. "total" es el número de preguntas (para el % de aciertos).
export async function final({ el, ej, records, res, total, titulo, castigo = 0, detalle, vivo, otraVez, r }) {
  const { valor, segundos, errores } = res;
  el.innerHTML = `<div class="final">
      <h2>${titulo}</h2>
      <p class="marcador"><span>${t1('comun.tiempo')} <b>${fmt(valor, 1)}</b> s</span><span>${t1('comun.fallos')} <b>${errores}</b></span></p>
      ${castigo && errores ? `<p class="muted">${t('reloj.desglose', { s: fmt(segundos, 1), n: errores, c: castigo, total: fmt(valor, 1) })}</p>` : ''}
      <p class="rec"></p>
      <p class="muted guardado">${t('comun.guardando')}</p>
      <div class="fila">
        <button class="btn-otra">${t('comun.otraVez')}</button>
        <a class="btn ghost" href="clasificacion.html?ej=${ej}">🏆 ${t1('clasif.titulo')}</a>
      </div></div>`;
  el.querySelector('.btn-otra').onclick = otraVez;
  const E = EJERCICIOS[ej], previo = records[ej];
  if (previo != null && mejora(E, valor, previo)) { sonar('record'); celebrar(); } else { sonar('ok'); if (previo == null) celebrar(); }
  const ok = await guardarIntento({
    ejercicio: ej, valor, segundos, errores,
    acierto: Math.round(total / (total + errores) * 1000) / 10,
    ...(detalle ? { detalle } : {}),
  });
  if (!vivo() || !el.querySelector('.guardado')) return;
  if (!ok) { el.querySelector('.guardado').innerHTML = t('comun.noGuardado'); return; }
  el.querySelector('.guardado').innerHTML = '✓ ' + t('comun.guardado');
  el.querySelector('.rec').innerHTML = mensajeRecord(E, valor, previo);
  if (mejora(E, valor, previo)) { records[ej] = valor; r?.pintar(); }
}

// Mezcla una lista (copia)
export const barajar = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// Para comparar respuestas escritas: sin mayúsculas, acentos, signos ni espacios de más
export const limpio = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9ñ\s]/g, ' ').replace(/\s+/g, ' ').trim();
