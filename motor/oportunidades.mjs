// Oportunidades basadas en evidencia: para cada situacion actual (fuerza fuerte, extrema o
// saliendo de un extremo) se mide que paso en el pasado en situaciones iguales: si la tendencia
// continuo o si hubo rebote. Solo hay "segnale" cuando el historico muestra una ventaja clara.
// Los textos estan en italiano porque los muestra la app.
import { nombrarPar } from './fuerza.mjs';

const it = (v, d = 2) => (v == null ? '–' : v.toLocaleString('it-IT', { minimumFractionDigits: d, maximumFractionDigits: d }));
const s = (v, d = 2) => (v > 0 ? '+' : '') + it(v, d);
const signo = Math.sign;
const cotIdx = (v) => (v == null ? null : (v + 1) / 2);
const rsiReal = (v) => (v == null ? null : Math.round(50 + v * 25));

export const NOMI_SETUP = { estremo: 'Forza estrema', forte: 'Forza marcata', uscita: 'Uscita da un estremo' };

// Situacion en el dia t de una serie (diferencial de un par o fuerza de un activo).
export function setupEn(v, t, u) {
  const x = v[t], prev = t > 0 ? v[t - 1] : null;
  if (x == null) return null;
  if (prev != null && Math.abs(prev) >= u.extremo && Math.abs(x) <= Math.abs(prev) - u.retroceso) return { tipo: 'uscita', trend: signo(prev) };
  if (Math.abs(x) >= u.extremo) return { tipo: 'estremo', trend: signo(x) };
  if (Math.abs(x) >= u.fuerte) return { tipo: 'forte', trend: signo(x) };
  return null;
}

// Recorre la historia de cada serie y acumula, por tipo de situacion y horizonte, cuantas
// veces el precio siguio en la direccion de la tendencia.
export function estudiarHistoria(series, u, horizontes) {
  const vacio = () => Object.fromEntries(horizontes.map((h) => [h, { n: 0, cont: 0, suma: 0 }]));
  const global = { estremo: vacio(), forte: vacio(), uscita: vacio() };
  const porId = {};
  for (const { id, valores, precios } of series) {
    porId[id] = { estremo: vacio(), forte: vacio(), uscita: vacio() };
    for (let t = 1; t < valores.length; t++) {
      const st = setupEn(valores, t, u);
      if (!st) continue;
      for (const h of horizontes) {
        if (t + h >= valores.length || !precios[t] || !precios[t + h]) continue;
        const r = Math.log(precios[t + h] / precios[t]) * st.trend;
        for (const acc of [global[st.tipo][h], porId[id][st.tipo][h]]) { acc.n++; acc.suma += r; if (r > 0) acc.cont++; }
      }
    }
  }
  const fin = (o) => Object.fromEntries(Object.entries(o).map(([tipo, hs]) => [tipo, Object.fromEntries(Object.entries(hs).map(([h, a]) => [h, {
    n: a.n, continua: a.n ? Math.round((a.cont / a.n) * 100) : null, mediaPct: a.n ? +((a.suma / a.n) * 100).toFixed(2) : null,
  }]))]));
  return { global: fin(global), porId: Object.fromEntries(Object.entries(porId).map(([id, o]) => [id, fin(o)])) };
}

// Decide la lectura a partir del historico: continuacion, rebote o sin ventaja.
function lettura(stat, cfg) {
  if (!stat || stat.n < cfg.casos_minimos) return { tipo: 'neutra', testo: 'Casi storici insufficienti per una lettura' };
  const p = stat.continua / 100;
  if (p >= cfg.umbral_ventaja) return { tipo: 'continuazione', prob: stat.continua };
  if (1 - p >= cfg.umbral_ventaja) return { tipo: 'inversione', prob: 100 - stat.continua };
  return { tipo: 'neutra', prob: Math.max(stat.continua, 100 - stat.continua), testo: 'Nessun vantaggio storico chiaro: in passato è andata in entrambe le direzioni' };
}

function quadroPar(base, cot, h, t) {
  const F = h.fuerza, C = h.componentes;
  const dif = F[base][t] - F[cot][t], dir = signo(dif) || 1;
  const dif3 = F[base][t - 3] != null && F[cot][t - 3] != null ? dif - (F[base][t - 3] - F[cot][t - 3]) : 0;
  const motivi = [{ ok: null, testo: `${base} ${s(F[base][t])} contro ${cot} ${s(F[cot][t])}: differenziale ${s(dif)}` }];
  motivi.push({ ok: dif3 * dir > 0, testo: dif3 * dir > 0 ? `Il divario si allarga (${s(dif3)} in 3 giorni)` : `Il divario si restringe (${s(dif3)} in 3 giorni)` });
  const mB = signo(C[base].macd[t] ?? 0) === dir, mQ = signo(C[cot].macd[t] ?? 0) === -dir;
  motivi.push({ ok: mB && mQ, testo: mB && mQ ? 'MACD nella direzione del trend su entrambe' : mB || mQ ? `MACD nella direzione del trend solo su ${mB ? base : cot}` : 'MACD contro il trend' });
  const cB = cotIdx(C[base].cot[t]), cQ = cotIdx(C[cot].cot[t]);
  if (cB != null && cQ != null) {
    const [forte, debole, pf, pd] = dir > 0 ? [base, cot, cB, cQ] : [cot, base, cQ, cB];
    motivi.push({ ok: pf > pd, testo: `COT speculatori: ${forte} ${Math.round(pf * 100)}% · ${debole} ${Math.round(pd * 100)}% del range annuale` });
  }
  const eB = (C[base].rsi[t] ?? 0) * dir >= 1, eQ = (C[cot].rsi[t] ?? 0) * -dir >= 1;
  if (eB || eQ) motivi.push({ ok: false, testo: `RSI in eccesso su ${eB ? base : cot} (${rsiReal(eB ? C[base].rsi[t] : C[cot].rsi[t])})` });
  return { valore: +dif.toFixed(2), motivi };
}

function quadroActivo(id, h, t, escala) {
  const F = h.fuerza[id], C = h.componentes[id];
  const v = F[t], dir = signo(v) || 1, d3 = F[t - 3] != null ? v - F[t - 3] : 0;
  const motivi = [{ ok: null, testo: `Forza ${s(v)} su una scala da −${it(escala)} a +${it(escala)}` }];
  motivi.push({ ok: d3 * dir > 0, testo: d3 * dir > 0 ? `La forza aumenta (${s(d3)} in 3 giorni)` : `La forza cala (${s(d3)} in 3 giorni)` });
  motivi.push({ ok: signo(C.macd[t] ?? 0) === dir, testo: signo(C.macd[t] ?? 0) === dir ? 'MACD nella direzione del trend' : 'MACD contro il trend' });
  if (C.cot[t] != null) motivi.push({ ok: C.cot[t] * dir > 0, testo: `COT speculatori al ${Math.round(cotIdx(C.cot[t]) * 100)}% del range annuale` });
  if ((C.rsi[t] ?? 0) * dir >= 1) motivi.push({ ok: false, testo: `RSI in eccesso (${rsiReal(C.rsi[t])})` });
  return { valore: +v.toFixed(2), motivi };
}

function armar(item, st, estudio, cfg) {
  const H = cfg.horizonte_dias;
  const g = estudio.global[st.tipo], p = estudio.porId[item.id][st.tipo];
  const lt = lettura(g[H], cfg);
  const dirSegnale = lt.tipo === 'continuazione' ? st.trend : lt.tipo === 'inversione' ? -st.trend : 0;
  return { ...item, setup: st.tipo, nomeSetup: NOMI_SETUP[st.tipo], trend: st.trend, lettura: lt, dir: dirSegnale,
    vantaggio: lt.tipo === 'neutra' ? 0 : lt.prob - 50, storicoGlobale: g, storicoProprio: p };
}

export function calcularOportunidades(divisas, activos, reglas) {
  const cfg = reglas.oportunidades;
  const salida = { horizonteDias: cfg.horizonte_dias, horizontes: cfg.horizontes, segnali: [], studio: {} };

  if (divisas?.historia) {
    const h = divisas.historia, u = h.fechas.length - 1;
    const E = divisas.escala ?? 2;
    const um = { fuerte: +(cfg.diferencial_fuerte * E).toFixed(3), extremo: +(cfg.diferencial_extremo * E).toFixed(3), retroceso: +(cfg.retroceso_salida * E).toFixed(3) };
    const ids = Object.keys(h.fuerza).filter((id) => h.fuerza[id][u] != null);
    const series = [];
    for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
      const [base, cot] = nombrarPar(ids[i], ids[j]);
      series.push({ id: base + cot, base, cot,
        valores: h.fuerza[base].map((v, t) => (v == null || h.fuerza[cot][t] == null ? null : v - h.fuerza[cot][t])),
        precios: h.precios[base].map((v, t) => v / h.precios[cot][t]) });
    }
    const estudio = estudiarHistoria(series, um, cfg.horizontes);
    salida.studio.coppie = { soglie: um, dal: h.fechas.find((_, t) => series[0].valores[t] != null), ...estudio.global };
    for (const x of series) {
      const st = setupEn(x.valores, u, um);
      if (!st) continue;
      salida.segnali.push(armar({ tipo: 'coppia', id: x.id, base: x.base, cotizada: x.cot, ...quadroPar(x.base, x.cot, h, u) }, st, estudio, cfg));
    }
  }

  if (activos?.historia) {
    const h = activos.historia, u = h.fechas.length - 1;
    const E = activos.escala ?? 2;
    const um = { fuerte: +(cfg.activo_fuerte * E).toFixed(3), extremo: +(cfg.activo_extremo * E).toFixed(3), retroceso: +(cfg.retroceso_salida * E).toFixed(3) };
    const series = Object.keys(h.fuerza).filter((id) => h.fuerza[id][u] != null).map((id) => ({ id, valores: h.fuerza[id], precios: h.precios[id] }));
    const estudio = estudiarHistoria(series, um, cfg.horizontes);
    salida.studio.asset = { soglie: um, ...estudio.global };
    for (const x of series) {
      const st = setupEn(x.valores, u, um);
      if (!st) continue;
      salida.segnali.push(armar({ tipo: 'asset', id: x.id, ...quadroActivo(x.id, h, u, E) }, st, estudio, cfg));
    }
  }

  // Primero las que tienen ventaja historica, despues el resto por intensidad.
  salida.segnali.sort((a, b) => b.vantaggio - a.vantaggio || Math.abs(b.valore) - Math.abs(a.valore));
  return salida;
}
