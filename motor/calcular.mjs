// Punto de entrada del motor: descarga datos, calcula Fuerza y oportunidades, escribe los
// resultados que lee la app (app/datos.js y app/datos.json) y envia las alertas.
// Uso:  node motor/calcular.mjs            calcula y muestra las alertas sin enviarlas
//       node motor/calcular.mjs --enviar   ademas las envia por Telegram (lo usa GitHub)
import { readFile, writeFile, mkdir, appendFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { preciosDiarios, cot } from './datos.mjs';
import { calcularPanel, paresDestacados } from './fuerza.mjs';
import { calcularOportunidades } from './oportunidades.mjs';
import { detectarAlertas, pie } from './alertas.mjs';
import { enviarTelegram } from './telegram.mjs';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const reglas = JSON.parse(await readFile(join(raiz, 'config', 'reglas.json'), 'utf8'));
const enviar = process.argv.includes('--enviar');
const salidaCi = async (clave, valor) => { if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `${clave}=${valor}\n`); };

const avisos = [];
const simbolos = new Set(), codigos = new Set();
for (const panel of reglas.paneles) for (const ins of panel.instrumentos) {
  if (ins.yahoo) simbolos.add(ins.yahoo);
  if (ins.cot) codigos.add(ins.cot);
}

const precios = {};
await Promise.all([...simbolos].map(async (s) => {
  for (let intento = 1; intento <= 3; intento++) {
    try { precios[s] = await preciosDiarios(s, reglas.historia?.precios || '5y'); return; }
    catch (e) { if (intento === 3) { avisos.push(`Prezzi non disponibili per ${s}: ${e.message}`); precios[s] = new Map(); } else await new Promise((r) => setTimeout(r, 2000 * intento)); }
  }
}));
const informes = {};
for (const c of codigos) { // en serie: la CFTC limita peticiones simultaneas
  try { informes[c] = await cot(c, reglas.historia?.cot_semanas || 330); }
  catch (e) { avisos.push(`COT non disponibile (${c}): ${e.message}`); informes[c] = []; }
}

// Sin los precios de las divisas no se publica nada: la app sigue mostrando el ultimo calculo bueno.
const faltan = reglas.paneles.find((p) => p.id === 'divisas').instrumentos.filter((i) => i.yahoo && !precios[i.yahoo].size).map((i) => i.id);
const archivoEstado = join(raiz, 'estado', 'alertas.json');
const previo = JSON.parse(await readFile(archivoEstado, 'utf8').catch(() => 'null'));
if (faltan.length) {
  console.error(`Faltan precios de: ${faltan.join(', ')}. No se publica.`);
  await salidaCi('ok', 'false');
  const hoy = new Date().toISOString().slice(0, 10);
  if (enviar && previo?.ultimoErrore !== hoy) {
    await enviarTelegram(`⚠️ Indicatore: dati non disponibili per ${faltan.join(', ')}. L'app mostra l'ultimo calcolo valido.`);
    await mkdir(join(raiz, 'estado'), { recursive: true });
    await writeFile(archivoEstado, JSON.stringify({ ...(previo || {}), ultimoErrore: hoy }, null, 1));
  }
  process.exit(0);
}

const paneles = reglas.paneles.map((panel) => {
  const preciosPorId = {}, cotPorId = {};
  for (const ins of panel.instrumentos) {
    if (ins.yahoo) preciosPorId[ins.id] = precios[ins.yahoo];
    cotPorId[ins.id] = ins.cot ? informes[ins.cot] : null;
  }
  return calcularPanel({ ...panel, instrumentos: panel.instrumentos }, preciosPorId, cotPorId, reglas);
});
const divisas = paneles.find((p) => p.id === 'divisas');
const activos = paneles.find((p) => p.id === 'activos');
for (const p of paneles) avisos.push(...p.avisos);

const resultado = {
  generado: new Date().toISOString(),
  ultimaVela: divisas.fechas.at(-1),
  parametros: { pesos: reglas.pesos, ventana: reglas.ventana_grafico_dias, oportunidades: reglas.oportunidades },
  paneles,
  pares: paresDestacados(divisas),
  oportunidades: calcularOportunidades(divisas, activos, reglas),
  avisos,
};

await mkdir(join(raiz, 'datos'), { recursive: true });
await writeFile(join(raiz, 'datos', 'ultimo.json'), JSON.stringify(resultado, null, 1));
const json = JSON.stringify(resultado);
await writeFile(join(raiz, 'app', 'datos.json'), json);
await writeFile(join(raiz, 'app', 'datos.js'), `window.DATOS = ${json};\n`);
await salidaCi('ok', 'true');

// Alertas
const { mensajes, estado } = detectarAlertas(resultado, previo, reglas);
await mkdir(join(raiz, 'estado'), { recursive: true });
await writeFile(archivoEstado, JSON.stringify(estado, null, 1) + '\n');
for (const m of mensajes) {
  const texto = m + pie(process.env.URL_APP);
  if (!enviar) { console.log('\n[alerta, no enviada]\n' + texto.replace(/<[^>]+>/g, '')); continue; }
  const r = await enviarTelegram(texto);
  if (!r.enviado) console.log('Alerta no enviada:', r.motivo);
}

// Resumen en consola
for (const p of paneles) {
  console.log(`\n${p.titulo} (ultima vela ${p.fechas.at(-1)})`);
  for (const id of p.ranking) {
    const x = p.instrumentos.find((i) => i.id === id);
    console.log(`  ${id.padEnd(6)} ${x.fuerza.toFixed(2).padStart(6)}  RSI ${x.rsi}  COT ${x.cot ? x.cot.indice52s + '%' : '-'}`);
  }
}
const H = resultado.oportunidades.horizonteDias;
console.log(`\nSituaciones activas (lectura historica a ${H} dias):`);
for (const o of resultado.oportunidades.segnali) {
  const g = o.storicoGlobale[H];
  console.log(`  ${o.id.padEnd(7)} ${o.nomeSetup.padEnd(22)} ${String(o.valore).padStart(6)}  continua ${g.continua}% (n=${g.n}) -> ${o.lettura.tipo}${o.dir ? (o.dir > 0 ? ' ▲' : ' ▼') : ''}`);
}
for (const [k, v] of Object.entries(resultado.oportunidades.studio)) console.log(`Estudio ${k}:`, JSON.stringify(Object.fromEntries(['estremo', 'forte', 'uscita'].map((t) => [t, v[t]?.[H]]))));
if (avisos.length) console.log('\nAvisos:\n  ' + avisos.join('\n  '));
