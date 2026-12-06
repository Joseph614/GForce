// Descarga de datos: precios diarios (Yahoo Finance, gratis, con retraso)
// y COT report (API publica oficial de la CFTC).

const UA = { 'User-Agent': 'Mozilla/5.0 (indicador-fuerza personal)' };

export async function preciosDiarios(simbolo, rango = '2y') {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(simbolo)}?range=${rango}&interval=1d`;
  const r = await fetch(url, { headers: UA });
  if (!r.ok) throw new Error(`Yahoo ${simbolo}: HTTP ${r.status}`);
  const j = await r.json();
  const res = j.chart?.result?.[0];
  if (!res?.timestamp) throw new Error(`Yahoo ${simbolo}: respuesta sin datos`);
  const off = res.meta?.gmtoffset ?? 0;
  const cierres = res.indicators.quote[0].close;
  const filas = new Map();
  res.timestamp.forEach((t, i) => {
    if (cierres[i] == null || !Number.isFinite(cierres[i])) return;
    filas.set(new Date((t + off) * 1000).toISOString().slice(0, 10), cierres[i]);
  });
  return filas; // Map fecha -> cierre
}

const CFTC = 'https://publicreporting.cftc.gov/resource';
const LEGACY = '6dca-aqww'; // Legacy, solo futuros
const TFF = 'gpe5-46if';    // Traders in Financial Futures, solo futuros

async function consultaCftc(dataset, codigo, semanas) {
  const q = `${CFTC}/${dataset}.json?$where=cftc_contract_market_code='${codigo}'&$order=report_date_as_yyyy_mm_dd DESC&$limit=${semanas}`;
  const r = await fetch(encodeURI(q).replace(/'/g, '%27'));
  if (!r.ok) throw new Error(`CFTC ${dataset} ${codigo}: HTTP ${r.status}`);
  return (await r.json()).reverse();
}

const n = (x) => (x == null ? null : Number(x));

export async function cot(codigo, semanas = 160) {
  const [leg, tff] = await Promise.all([
    consultaCftc(LEGACY, codigo, semanas),
    consultaCftc(TFF, codigo, semanas).catch(() => []),
  ]);
  const porFecha = new Map(tff.map((f) => [f.report_date_as_yyyy_mm_dd.slice(0, 10), f]));
  return leg.map((f) => {
    const fecha = f.report_date_as_yyyy_mm_dd.slice(0, 10);
    const t = porFecha.get(fecha);
    return {
      fecha,
      mercado: f.market_and_exchange_names,
      oi: n(f.open_interest_all),
      especuladores: n(f.noncomm_positions_long_all) - n(f.noncomm_positions_short_all),
      comerciales: n(f.comm_positions_long_all) - n(f.comm_positions_short_all),
      especuladoresLargos: n(f.noncomm_positions_long_all),
      especuladoresCortos: n(f.noncomm_positions_short_all),
      tff: t ? {
        dealers: n(t.dealer_positions_long_all) - n(t.dealer_positions_short_all),
        assetManagers: n(t.asset_mgr_positions_long) - n(t.asset_mgr_positions_short),
        fondosApalancados: n(t.lev_money_positions_long) - n(t.lev_money_positions_short),
      } : null,
    };
  });
}
