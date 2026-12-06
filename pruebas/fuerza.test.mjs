// Pruebas del calculo:  node --test pruebas/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rsi, ema, posicion, momentum } from '../motor/indicadores.mjs';
import { calcularPanel, paresDestacados } from '../motor/fuerza.mjs';

const reglas = {
  parametros: { rsi_periodo: 14, rsi_escala: 25, momentum_periodo: 10, macd_rapida: 12, macd_lenta: 26, macd_senal: 9, posicion_periodo: 20, normalizacion_dias: 120, cot_semanas_indice: 52, cot_dias_publicacion: 3, intensidad_final: 1.6, escala_final: 2 },
  pesos: { posicion: 0.3, rsi: 0.2, macd: 0.2, momentum: 0.15, cot: 0.15 },
};
const fechas = Array.from({ length: 300 }, (_, i) => new Date(Date.UTC(2025, 0, 1) + i * 864e5).toISOString().slice(0, 10));
const mapa = (f) => new Map(fechas.map((d, i) => [d, f(i)]));

test('RSI: serie que solo sube = 100, solo baja = 0', () => {
  assert.equal(rsi(Array.from({ length: 30 }, (_, i) => i + 1), 14).at(-1), 100);
  assert.equal(rsi(Array.from({ length: 30 }, (_, i) => 100 - i), 14).at(-1), 0);
});

test('EMA de una serie constante es la constante', () => {
  assert.equal(ema(new Array(40).fill(5), 12).at(-1), 5);
});

test('Posicion: maximo del rango = +1, minimo = -1; momentum correcto', () => {
  assert.equal(posicion([1, 2, 3, 4, 5], 5).at(-1), 1);
  assert.equal(posicion([5, 4, 3, 2, 1], 5).at(-1), -1);
  assert.ok(Math.abs(momentum([100, 110], 1)[1] - 0.1) < 1e-12);
});

test('Cesta: una divisa que sube contra el dolar es la mas fuerte y el USD queda debil', () => {
  const panel = { id: 'divisas', titulo: 't', modo: 'cesta', instrumentos: [
    { id: 'EUR', yahoo: 'a' }, { id: 'GBP', yahoo: 'b' }, { id: 'USD', yahoo: null },
  ] };
  const r = calcularPanel(panel, { EUR: mapa((i) => 1 + i * 0.002 + 0.01 * Math.sin(i)), GBP: mapa(() => 1.3) }, {}, reglas);
  assert.equal(r.ranking[0], 'EUR');
  const f = Object.fromEntries(r.instrumentos.map((x) => [x.id, x.fuerza]));
  assert.ok(f.EUR > 0 && f.USD < f.EUR, JSON.stringify(f));
  for (const v of Object.values(f)) assert.ok(Math.abs(v) <= 2);
});

test('COT sin mirar al futuro: un informe del martes solo cuenta desde el viernes', () => {
  const panel = { id: 'x', titulo: 't', modo: 'individual', instrumentos: [{ id: 'A', yahoo: 'a' }] };
  const martes = fechas[250];
  const informes = [{ fecha: martes, mercado: 'M', especuladores: 10, oi: 1, comerciales: 0, tff: null }];
  const precios = { A: mapa((i) => 100 + Math.sin(i / 5)) };
  // Con la ultima vela 2 dias despues del martes, el informe aun no esta publicado
  const corto = { A: new Map([...precios.A].filter(([d]) => d <= fechas[252])) };
  assert.equal(calcularPanel(panel, corto, { A: informes }, reglas).instrumentos[0].cot, null);
  // 3 dias despues (viernes) ya cuenta
  const largo = { A: new Map([...precios.A].filter(([d]) => d <= fechas[253])) };
  assert.equal(calcularPanel(panel, largo, { A: informes }, reglas).instrumentos[0].cot.fechaInforme, martes);
});

test('Pares: se nombran en el orden del mercado (EURUSD, no USDEUR)', () => {
  const p = paresDestacados({ instrumentos: [{ id: 'USD', fuerza: 1 }, { id: 'EUR', fuerza: -1 }] });
  assert.equal(p[0].par, 'EURUSD');
  assert.equal(p[0].sesgo, 'bajista');
});
