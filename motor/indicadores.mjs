// Indicadores tecnicos puros: reciben una serie de numeros y devuelven otra
// del mismo largo (null donde todavia no hay datos suficientes).

export function ema(serie, n) {
  const out = new Array(serie.length).fill(null);
  const k = 2 / (n + 1);
  let prev = null, suma = 0, cuenta = 0;
  for (let i = 0; i < serie.length; i++) {
    const v = serie[i];
    if (v == null) continue;
    if (prev == null) {
      suma += v; cuenta++;
      if (cuenta === n) { prev = suma / n; out[i] = prev; }
      continue;
    }
    prev = v * k + prev * (1 - k);
    out[i] = prev;
  }
  return out;
}

// RSI de Wilder.
export function rsi(serie, n) {
  const out = new Array(serie.length).fill(null);
  let avgG = 0, avgP = 0;
  for (let i = 1; i < serie.length; i++) {
    const d = serie[i] - serie[i - 1];
    const g = Math.max(d, 0), p = Math.max(-d, 0);
    if (i <= n) {
      avgG += g / n; avgP += p / n;
      if (i < n) continue;
    } else {
      avgG = (avgG * (n - 1) + g) / n;
      avgP = (avgP * (n - 1) + p) / n;
    }
    out[i] = avgP === 0 ? 100 : 100 - 100 / (1 + avgG / avgP);
  }
  return out;
}

export function macd(serie, rapida, lenta, senal) {
  const r = ema(serie, rapida), l = ema(serie, lenta);
  const linea = serie.map((_, i) => (r[i] == null || l[i] == null ? null : r[i] - l[i]));
  const sig = ema(linea, senal);
  const hist = linea.map((v, i) => (v == null || sig[i] == null ? null : v - sig[i]));
  return { linea, senal: sig, hist };
}

// Rate of change: variacion porcentual en n barras.
export function momentum(serie, n) {
  return serie.map((v, i) => (i < n || serie[i - n] == null ? null : v / serie[i - n] - 1));
}

// Posicion del precio dentro de su rango de n barras, de -1 (minimo) a +1 (maximo).
export function posicion(serie, n) {
  return serie.map((v, i) => {
    if (i < n - 1) return null;
    let min = Infinity, max = -Infinity;
    for (let j = i - n + 1; j <= i; j++) { min = Math.min(min, serie[j]); max = Math.max(max, serie[j]); }
    return max === min ? 0 : (2 * (v - min)) / (max - min) - 1;
  });
}

// Divide cada valor por la desviacion tipica (sin restar la media) de los
// ultimos n valores: asi el signo se conserva y la escala es comparable entre mercados.
export function escalarPorDesvio(serie, n) {
  return serie.map((v, i) => {
    if (v == null) return null;
    const ventana = serie.slice(Math.max(0, i - n + 1), i + 1).filter((x) => x != null);
    if (ventana.length < Math.min(n, 30)) return null;
    const rms = Math.sqrt(ventana.reduce((a, x) => a + x * x, 0) / ventana.length);
    return rms === 0 ? 0 : v / rms;
  });
}

export const limitar = (v, min = -1, max = 1) => (v == null ? null : Math.min(max, Math.max(min, v)));
