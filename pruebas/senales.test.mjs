// Pruebas de datos anomalos, escala por panel, senales historicas y alertas:  node --test pruebas/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { limpiarAtipicos, calcularPanel } from '../motor/fuerza.mjs';
import { setupEn, estudiarHistoria } from '../motor/oportunidades.mjs';
import { detectarAlertas } from '../motor/alertas.mjs';

test('Dato anomalo: un pico que vuelve al dia siguiente se reemplaza por el cierre anterior', () => {
  const serie = [...Array.from({ length: 30 }, (_, i) => 100 + (i % 3) * 0.1), 180, 100.1, 100.2];
  const { serie: limpia, descartados } = limpiarAtipicos(serie);
  assert.deepEqual(descartados, [30]);
  assert.equal(limpia[30], limpia[29]);
});

test('Escala por panel: la fuerza nunca supera la escala del panel (como en MetaTrader)', () => {
  const fechas = Array.from({ length: 300 }, (_, i) => new Date(Date.UTC(2025, 0, 1) + i * 864e5).toISOString().slice(0, 10));
  const reglas = {
    parametros: { rsi_periodo: 14, rsi_escala: 25, momentum_periodo: 10, macd_rapida: 12, macd_lenta: 26, macd_senal: 9, posicion_periodo: 20, normalizacion_dias: 120, cot_semanas_indice: 52, cot_dias_publicacion: 3, intensidad_final: 2.2, escala_final: 2, nivel_extremo_fraccion: 0.85 },
    pesos: { posicion: 0.3, rsi: 0.2, macd: 0.2, momentum: 0.15, cot: 0.15 },
  };
  const panel = { id: 'activos', titulo: 't', modo: 'individual', escala: 2.09, instrumentos: [{ id: 'BTC', yahoo: 'x' }] };
  const p = calcularPanel(panel, { BTC: new Map(fechas.map((d, i) => [d, 100 * 1.01 ** i])) }, { BTC: null }, reglas);
  assert.equal(p.escala, 2.09);
  assert.equal(p.nivelExtremo, +(2.09 * 0.85).toFixed(4));
  const max = Math.max(...p.series.BTC.filter((v) => v != null));
  assert.ok(max <= 2.09 && max > 1.9, `maximo ${max}`);
});

test('Setup: extremo, fuerte y salida de un extremo', () => {
  const u = { fuerte: 2, extremo: 3, retroceso: 0.3 };
  assert.deepEqual(setupEn([0, 3.2], 1, u), { tipo: 'estremo', trend: 1 });
  assert.deepEqual(setupEn([0, -2.5], 1, u), { tipo: 'forte', trend: -1 });
  assert.deepEqual(setupEn([3.4, 2.9], 1, u), { tipo: 'uscita', trend: 1 });
  assert.equal(setupEn([0, 1], 1, u), null);
});

test('Historia: cuenta si el precio siguio la tendencia a cada horizonte', () => {
  // Fuerza siempre extrema al alza; el precio sube los primeros dias y despues baja.
  const valores = new Array(12).fill(3.5);
  const precios = [100, 101, 102, 103, 104, 105, 104, 103, 102, 101, 100, 99];
  const e = estudiarHistoria([{ id: 'X', valores, precios }], { fuerte: 2, extremo: 3, retroceso: 0.3 }, [2]);
  const g = e.global.estremo[2];
  assert.equal(g.n, 9); // t = 1..9
  assert.equal(g.continua, Math.round((3 / 9) * 100)); // solo t=1..3 sube 2 dias despues
});

test('Alertas: la primera vez no avisa; despues avisa al entrar en zona extrema y no repite', () => {
  const reglas = { zona_horaria: 'Europe/Rome', alertas: { zona_extrema: true, cambio_lider: true, segnale_nuevo: true, segnale_repetir_tras_dias: 3, cot_nuevo: true, resumen_diario_hora: '23:59', resumen_solo_dias_laborables: true } };
  const res = (f) => ({ paneles: [{ id: 'divisas', titulo: 'Force', nivelExtremo: 1.58, ranking: ['EUR', 'USD'], instrumentos: [{ id: 'EUR', nombre: 'Euro', fuerza: f, cot: null }, { id: 'USD', nombre: 'Dollaro', fuerza: -f, cot: null }] }], oportunidades: { horizonteDias: 10, segnali: [] } });
  const ora = new Date('2026-12-07T09:00:00Z');
  const a = detectarAlertas(res(0.5), null, reglas, ora);
  assert.equal(a.mensajes.length, 0);
  const b = detectarAlertas(res(1.7), a.estado, reglas, ora);
  assert.equal(b.mensajes.length, 2);
  assert.match(b.mensajes[0], /EUR.*forza estrema/);
  const c = detectarAlertas(res(1.7), b.estado, reglas, ora);
  assert.equal(c.mensajes.length, 0);
});
