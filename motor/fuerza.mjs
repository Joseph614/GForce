// Calculo del indicador de Fuerza para un panel (divisas o activos).
import { rsi, macd, momentum, posicion, escalarPorDesvio, limitar } from './indicadores.mjs';

const sumarDias = (fecha, d) => new Date(Date.parse(fecha) + d * 864e5).toISOString().slice(0, 10);

// Fechas en las que cotiza al menos la mitad de los instrumentos (quita fines de semana de cripto).
function calendario(mapas) {
  const cuenta = new Map();
  mapas.forEach((m) => m.forEach((_, f) => cuenta.set(f, (cuenta.get(f) || 0) + 1)));
  return [...cuenta].filter(([, c]) => c >= mapas.length / 2).map(([f]) => f).sort();
}

// Serie alineada al calendario; los huecos (festivos) repiten el ultimo cierre conocido
// y, si el mercado empieza mas tarde que el calendario, el inicio toma su primer cierre.
function alinear(mapa, fechas) {
  let ultimo = null;
  const serie = fechas.map((f) => (mapa.has(f) ? (ultimo = mapa.get(f)) : ultimo));
  const primero = serie.find((v) => v != null);
  return serie.map((v) => (v == null ? primero : v));
}

// Precios sospechosos: un cierre que se aleja muchisimo de lo normal y al dia siguiente
// vuelve donde estaba es un error de la fuente, no un movimiento real. Se sustituye por
// el cierre anterior. La ultima vela solo se descarta si el salto es descomunal.
export function limpiarAtipicos(serie, k = 15) {
  const mov = [];
  for (let i = 1; i < serie.length; i++) mov.push(Math.abs(Math.log(serie[i] / serie[i - 1])));
  const orden = mov.filter(Number.isFinite).sort((a, b) => a - b);
  const mediana = orden[Math.floor(orden.length / 2)] || 0;
  const limpia = [...serie], descartados = [];
  if (!mediana) return { serie: limpia, descartados };
  for (let i = 1; i < limpia.length; i++) {
    const salto = Math.abs(Math.log(limpia[i] / limpia[i - 1]));
    if (salto <= k * mediana) continue;
    const vuelve = i + 1 < limpia.length ? Math.abs(Math.log(limpia[i + 1] / limpia[i - 1])) < (k * mediana) / 3 : salto > 2 * k * mediana;
    if (vuelve) { limpia[i] = limpia[i - 1]; descartados.push(i); }
  }
  return { serie: limpia, descartados };
}

// Indice "cesta": cada divisa contra la media de las 8 (USD vale 1 contra si mismo).
function indicesCesta(precios) {
  const ids = Object.keys(precios);
  const largo = precios[ids[0]].length;
  const indices = Object.fromEntries(ids.map((id) => [id, new Array(largo).fill(null)]));
  const acumulado = Object.fromEntries(ids.map((id) => [id, 0]));
  for (let t = 1; t < largo; t++) {
    const r = {};
    for (const id of ids) {
      const a = precios[id][t - 1], b = precios[id][t];
      r[id] = a && b ? Math.log(b / a) : 0;
    }
    const media = ids.reduce((s, id) => s + r[id], 0) / ids.length;
    for (const id of ids) {
      acumulado[id] += r[id] - media;
      indices[id][t] = 100 * Math.exp(acumulado[id]);
    }
  }
  for (const id of ids) indices[id][0] = 100;
  return indices;
}

// COT diario: en cada fecha, el ultimo informe ya publicado (martes + 3 dias = viernes).
function cotDiario(informes, fechas, p) {
  if (!informes?.length) return { serie: fechas.map(() => null), porFecha: fechas.map(() => null), informes: [] };
  const conIndice = informes.map((inf, i) => {
    const ventana = informes.slice(Math.max(0, i - p.cot_semanas_indice + 1), i + 1).map((x) => x.especuladores);
    const min = Math.min(...ventana), max = Math.max(...ventana);
    const indice = max === min ? 0.5 : (inf.especuladores - min) / (max - min);
    const previo = informes[i - 1];
    return { ...inf, indice, cambio: previo ? inf.especuladores - previo.especuladores : null, publicado: sumarDias(inf.fecha, p.cot_dias_publicacion) };
  });
  let k = -1;
  const porFecha = fechas.map((f) => {
    while (k + 1 < conIndice.length && conIndice[k + 1].publicado <= f) k++;
    return k >= 0 ? conIndice[k] : null;
  });
  return { serie: porFecha.map((x) => (x ? 2 * x.indice - 1 : null)), porFecha, informes: conIndice };
}

const r2 = (v, d = 2) => (v == null ? null : +v.toFixed(d));

export function calcularPanel(panel, preciosPorId, cotPorId, reglas, diasSalida = 260) {
  const p = { ...reglas.parametros, escala_final: panel.escala ?? reglas.parametros.escala_final }, w = reglas.pesos;
  const nivelExtremo = +(p.escala_final * (p.nivel_extremo_fraccion ?? 0.75)).toFixed(4);
  const conPrecio = panel.instrumentos.filter((ins) => ins.yahoo);
  const fechas = calendario(conPrecio.map((ins) => preciosPorId[ins.id]));
  const avisos = [];

  const precios = {};
  for (const ins of panel.instrumentos) {
    if (!ins.yahoo) { precios[ins.id] = fechas.map(() => 1); continue; }
    const { serie, descartados } = limpiarAtipicos(alinear(preciosPorId[ins.id], fechas));
    precios[ins.id] = serie;
    for (const i of descartados) if (i >= fechas.length - 10) avisos.push(`${ins.id}: prezzo anomalo del ${fechas[i]} ignorato`);
  }
  const indices = panel.modo === 'cesta' ? indicesCesta(precios) : precios;

  const desde = Math.max(0, fechas.length - diasSalida);
  const salida = { id: panel.id, titulo: panel.titulo, modo: panel.modo, escala: p.escala_final, nivelExtremo, fechas: fechas.slice(desde), series: {}, precios: {}, instrumentos: [], avisos };
  const historia = { fechas, fuerza: {}, precios, componentes: {} };

  for (const ins of panel.instrumentos) {
    const I = indices[ins.id];
    const rsiV = rsi(I, p.rsi_periodo);
    const momV = momentum(I, p.momentum_periodo);
    const macdV = macd(I, p.macd_rapida, p.macd_lenta, p.macd_senal);
    const comp = {
      posicion: posicion(I, p.posicion_periodo),
      rsi: rsiV.map((v) => limitar(v == null ? null : (v - 50) / p.rsi_escala)),
      macd: escalarPorDesvio(macdV.linea, p.normalizacion_dias).map((z) => limitar(z == null ? null : z / 2)),
      momentum: escalarPorDesvio(momV, p.normalizacion_dias).map((z) => limitar(z == null ? null : z / 2)),
    };
    const cot = cotDiario(cotPorId[ins.id], fechas, p);
    comp.cot = cot.serie;

    const fuerza = fechas.map((_, t) => {
      let suma = 0, pesoTotal = 0;
      for (const [clave, peso] of Object.entries(w)) {
        const v = comp[clave][t];
        if (v == null || !peso) continue;
        suma += v * peso; pesoTotal += peso;
      }
      // Sin precio suficiente (calentamiento) no se dibuja nada.
      if (comp.posicion[t] == null || comp.macd[t] == null || pesoTotal === 0) return null;
      return +(p.escala_final * Math.tanh(p.intensidad_final * (suma / pesoTotal))).toFixed(4);
    });
    historia.fuerza[ins.id] = fuerza;
    historia.componentes[ins.id] = comp;

    const u = fechas.length - 1;
    const c = cot.porFecha[u];
    salida.series[ins.id] = fuerza.slice(desde);
    salida.precios[ins.id] = ins.yahoo ? precios[ins.id].slice(desde).map((v) => +v.toPrecision(7)) : null;
    salida.instrumentos.push({
      id: ins.id,
      nombre: ins.nombre || ins.id,
      color: ins.color,
      fuerza: fuerza[u],
      cambio3d: fuerza[u] != null && fuerza[u - 3] != null ? r2(fuerza[u] - fuerza[u - 3], 3) : null,
      rsi: r2(rsiV[u], 1),
      momentumPct: momV[u] == null ? null : r2(momV[u] * 100),
      macd: { linea: comp.macd[u], histogramaPositivo: macdV.hist[u] == null ? null : macdV.hist[u] > 0 },
      posicion: r2(comp.posicion[u]),
      componentes: Object.fromEntries(Object.keys(w).map((k) => [k, r2(comp[k][u])])),
      cot: c ? {
        fechaInforme: c.fecha, publicado: c.publicado, mercado: c.mercado,
        especuladores: c.especuladores, cambioSemanal: c.cambio, comerciales: c.comerciales,
        interesAbierto: c.oi, indice52s: Math.round(c.indice * 100), tff: c.tff,
      } : null,
      cotHistoria: cot.informes.filter((x) => x.publicado <= fechas[u]).slice(-52).map((x) => ({ f: x.fecha, n: x.especuladores })),
    });
  }
  salida.ranking = salida.instrumentos.filter((x) => x.fuerza != null).sort((a, b) => b.fuerza - a.fuerza).map((x) => x.id);
  Object.defineProperty(salida, 'historia', { value: historia, enumerable: false }); // no se escribe en el JSON
  return salida;
}

// Orden estandar del mercado para nombrar pares (la de mas prioridad va primero).
export const PRIORIDAD = ['EUR', 'GBP', 'AUD', 'NZD', 'USD', 'CAD', 'CHF', 'JPY'];

export function nombrarPar(a, b) {
  return PRIORIDAD.indexOf(a) <= PRIORIDAD.indexOf(b) ? [a, b] : [b, a];
}

export function paresDestacados(panelDivisas, cuantos = 5) {
  const f = Object.fromEntries(panelDivisas.instrumentos.map((x) => [x.id, x.fuerza]));
  const ids = Object.keys(f).filter((id) => f[id] != null);
  const pares = [];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const [base, cotiz] = nombrarPar(ids[i], ids[j]);
    const dif = f[base] - f[cotiz];
    pares.push({ par: base + cotiz, base, cotizada: cotiz, diferencial: +dif.toFixed(2), sesgo: dif > 0 ? 'alcista' : 'bajista' });
  }
  return pares.sort((a, b) => Math.abs(b.diferencial) - Math.abs(a.diferencial)).slice(0, cuantos);
}
