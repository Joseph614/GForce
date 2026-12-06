// Alertas: compara el calculo nuevo con el estado anterior y decide que mensajes enviar.
// Funcion pura (sin red) para poder probarla. Mensajes en italiano, formato HTML de Telegram.

const it = (v, d = 2) => v.toLocaleString('it-IT', { minimumFractionDigits: d, maximumFractionDigits: d });
const s = (v) => (v > 0 ? '+' : '') + it(v);
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function horaLocal(fecha, zona) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short', hour12: false })
    .formatToParts(fecha).map((x) => [x.type, x.value]));
  return { dia: `${p.year}-${p.month}-${p.day}`, hora: `${p.hour === '24' ? '00' : p.hour}:${p.minute}`, laborable: !['Sat', 'Sun'].includes(p.weekday) };
}

const zonaDe = (v, ext) => (v == null ? null : v >= ext ? 'alta' : v <= -ext ? 'bassa' : 'neutra');

export function lineaSegnale(o, H) {
  const g = o.storicoGlobale[H];
  const cosa = o.lettura.tipo === 'inversione' ? 'possibile rimbalzo' : 'possibile continuazione';
  return `<b>${o.id}</b> ${o.dir > 0 ? '▲' : '▼'} ${cosa} · ${o.nomeSetup.toLowerCase()} (${s(o.valore)}) · in passato ${o.lettura.prob}% a ${H} giorni (n=${g.n})`;
}

export function detectarAlertas(res, previo, reglas, ahora = new Date()) {
  const cfg = reglas.alertas;
  const { dia, hora, laborable } = horaLocal(ahora, reglas.zona_horaria);
  const primeraVez = !previo || !previo.zonas;
  const estado = { zonas: {}, lider: {}, inviati: { ...(previo?.inviati || {}) }, ultimoCot: previo?.ultimoCot ?? null, ultimoRiepilogo: previo?.ultimoRiepilogo ?? null };
  const mensajes = [];
  const yaEnviado = (clave, dias = 0) => {
    const f = estado.inviati[clave];
    return f && (Date.parse(dia) - Date.parse(f)) / 864e5 < Math.max(1, dias);
  };
  const marcar = (clave) => { estado.inviati[clave] = dia; };

  for (const panel of res.paneles) {
    const ext = panel.nivelExtremo ?? 1.5;
    // 1. Entrada o salida de zona extrema
    for (const x of panel.instrumentos) {
      const clave = `${panel.id}:${x.id}`;
      const z = zonaDe(x.fuerza, ext);
      estado.zonas[clave] = z;
      const antes = previo?.zonas?.[clave];
      if (!cfg.zona_extrema || primeraVez || !antes || !z || z === antes) continue;
      const k = `zona:${clave}:${z}`;
      if (yaEnviado(k)) continue;
      marcar(k);
      const nombre = `<b>${x.id}</b> (${esc(x.nombre)})`;
      if (z === 'alta') mensajes.push(`🟢 ${nombre} entra in <b>forza estrema</b>: ${s(x.fuerza)}`);
      else if (z === 'bassa') mensajes.push(`🔴 ${nombre} entra in <b>debolezza estrema</b>: ${s(x.fuerza)}`);
      else mensajes.push(`⚪ ${nombre} esce dalla zona ${antes === 'alta' ? 'di forza' : 'di debolezza'} estrema (${s(x.fuerza)}): possibile inversione o pausa`);
    }
    // 2. Cambio de la mas fuerte / mas debil
    const forte = panel.ranking[0], debole = panel.ranking.at(-1);
    estado.lider[panel.id] = { forte, debole };
    const prev = previo?.lider?.[panel.id];
    if (cfg.cambio_lider && prev && !primeraVez) {
      if (prev.forte !== forte && !yaEnviado(`lider:${panel.id}:${forte}`)) { marcar(`lider:${panel.id}:${forte}`); mensajes.push(`🏆 ${esc(panel.titulo)}: il più forte ora è <b>${forte}</b> (prima ${prev.forte})`); }
      if (prev.debole !== debole && !yaEnviado(`ultimo:${panel.id}:${debole}`)) { marcar(`ultimo:${panel.id}:${debole}`); mensajes.push(`⬇️ ${esc(panel.titulo)}: il più debole ora è <b>${debole}</b> (prima ${prev.debole})`); }
    }
  }

  // 3. Nuevas senales con ventaja historica
  const H = res.oportunidades?.horizonteDias;
  const segnali = (res.oportunidades?.segnali || []).filter((o) => o.dir !== 0);
  for (const o of segnali) {
    const k = `segnale:${o.id}:${o.setup}:${o.dir}`;
    if (!cfg.segnale_nuevo || primeraVez || yaEnviado(k, cfg.segnale_repetir_tras_dias)) { if (primeraVez) marcar(k); continue; }
    marcar(k);
    const motivi = o.motivi.map((m) => `${m.ok == null ? '•' : m.ok ? '✅' : '❌'} ${esc(m.testo)}`).join('\n');
    mensajes.push(`💡 <b>Nuovo segnale</b>\n${lineaSegnale(o, H)}\n${motivi}`);
  }

  // 4. Nuevo COT publicado
  const cotFecha = res.paneles.flatMap((p) => p.instrumentos).map((x) => x.cot?.fechaInforme).filter(Boolean).sort().at(-1);
  if (cotFecha && cotFecha !== estado.ultimoCot) {
    if (cfg.cot_nuevo && estado.ultimoCot) {
      const righe = res.paneles.flatMap((p) => p.instrumentos).filter((x, i, arr) => x.cot && arr.findIndex((y) => y.id === x.id) === i).sort((a, b) => b.cot.indice52s - a.cot.indice52s)
        .map((x) => `${x.id}: ${x.cot.indice52s}% · netto ${x.cot.especuladores.toLocaleString('it-IT')} (${x.cot.cambioSemanal >= 0 ? '+' : ''}${(x.cot.cambioSemanal ?? 0).toLocaleString('it-IT')})`);
      mensajes.push(`📊 <b>Nuovo COT report</b> (dati del ${cotFecha})\nSpeculatori, indice a 52 settimane:\n${righe.join('\n')}`);
    }
    estado.ultimoCot = cotFecha;
  }

  // 5. Riepilogo giornaliero
  if (hora >= cfg.resumen_diario_hora && estado.ultimoRiepilogo !== dia && (laborable || !cfg.resumen_solo_dias_laborables)) {
    estado.ultimoRiepilogo = dia;
    const divisas = res.paneles.find((p) => p.id === 'divisas');
    const by = Object.fromEntries((divisas?.instrumentos || []).map((x) => [x.id, x]));
    const classifica = (divisas?.ranking || []).map((id) => `${id} ${s(by[id].fuerza)}`).join(' · ');
    const activos = res.paneles.find((p) => p.id === 'activos');
    const byA = Object.fromEntries((activos?.instrumentos || []).map((x) => [x.id, x]));
    const classificaA = (activos?.ranking || []).map((id) => `${id} ${s(byA[id].fuerza)}`).join(' · ');
    const top = segnali.slice(0, 4);
    mensajes.push(`☀️ <b>GForce · Riepilogo del ${dia.split('-').reverse().join('/')}</b>\nForza valute: ${classifica}\nForza asset: ${classificaA}\n\nSegnali con vantaggio storico:\n${top.length ? top.map((o) => lineaSegnale(o, H)).join('\n') : 'nessuno oggi: nessuna situazione con un vantaggio storico chiaro'}`);
  }

  // Limpieza: claves de mas de 15 dias
  for (const [k, f] of Object.entries(estado.inviati)) if ((Date.parse(dia) - Date.parse(f)) / 864e5 > 15) delete estado.inviati[k];
  return { mensajes, estado };
}

export function pie(urlApp) {
  return `\n\n<i>GForce · analisi automatica, non è un consiglio di investimento.</i>${urlApp ? `\n<a href="${urlApp}">Apri GForce</a>` : ''}`;
}
