# GForce: contexto para Claude

GForce es una app personal de análisis de mercados. Mide la fuerza de las 8 divisas principales y de 9 activos,
manda alertas por Telegram y se publica sola en GitHub Pages cada 30 minutos. La persona dueña de la app opera
por su cuenta: la app solo analiza y avisa.

El proyecto se empezó en otra cuenta y se traspasó a su dueño (ver `docs/03-traspaso.md`).

## Reglas que no se cambian sin preguntar

- **Nunca ejecutar operaciones.** Nada de órdenes, brokers ni auto-trading. La app da el análisis; la persona decide.
- **No es consejo de inversión.** Mostrar probabilidades históricas con el número de casos (n), nunca certezas.
  El pasado no garantiza el futuro, y hay que decirlo.
- **Señales basadas en evidencia.** Una situación solo es "segnale" si, en los últimos 5 años, la misma situación
  terminó al menos un 55% de las veces en una dirección, con al menos 100 casos (`config/reglas.json → oportunidades`).
  Si no, queda como "da osservare". No añadir señales que no pasen ese filtro.
- **Preguntar antes de cambiar el diseño.** La dueña o el dueño pidió explícitamente que le hagan preguntas antes de hacer cambios visuales.
- **Nada privado en el repositorio** (es público): ni tokens, ni números de teléfono, ni correos.
  El token de Telegram y el chat_id viven solo en los secretos de GitHub (`TELEGRAM_TOKEN`, `TELEGRAM_CHAT_ID`)
  o en la terminal local. Nunca imprimirlos ni pedirlos en el chat.
- **No subir material con copyright:** el PDF de Castagna y la captura de MetaTrader quedan fuera (`.gitignore`).

## Idiomas

- **La app y las alertas de Telegram: en italiano.** Textos, fechas (`gen feb mar…`) y números (`1,86`) en formato it-IT.
- Código, comentarios y documentos: en español.
- El chat: en el idioma de la persona que escribe.

## Lo que la app debe parecerse a MetaTrader

Base: la captura del indicador "Force" de MetaTrader de la dueña o el dueño.
- Dos paneles diarios uno debajo del otro:
  - **Force · valute:** EUR, GBP, AUD, NZD, CAD, CHF, JPY, USD, escala **±1,8653**;
  - **Force 2.0 · asset:** BTC, XAU, US100, SP500, JP225, BRENT, WHEAT, DAX, USD, escala **±2,09**.
- Líneas punteadas en ±escala y en 0, nombres al final de cada línea y botones para mostrar u ocultar cada mercado.
- Vista por defecto: unos 2,5 meses (56 velas). Rangos: 1M, 2,5M, 6M, 1A.
- Los activos tienen el mismo trato que las divisas: señales, ficha, explorador y alertas.

## Diseño

Minimalista, oscuro y luminoso, con paleta lila, morado y azul: fondo casi negro, tarjetas de vidrio,
degradado `#c3a6ff → #8b6cff → #6f9bff` y brillo suave en las líneas. Subidas en verde agua `#5ef0c2`
y bajadas en rosa `#ff7c9c`. Cada mercado conserva el color de MetaTrader en versión más luminosa
(USD en blanco), definido en `config/reglas.json`. En el móvil, el menú va abajo.

## Cómo se calcula (resumen)

- **Precios:** Yahoo Finance, diario, 5 años. Divisas con sus futuros CME frente al dólar (6E, 6B, 6A, 6N, 6C, 6S, 6J);
  el USD sale de la cesta. Los activos se miden sobre su propio precio. Un pico que revierte al día siguiente se descarta.
- **COT:** API Socrata de la CFTC (Legacy y TFF). Se usa desde la fecha del informe + 3 días, para no mirar al futuro.
- **Fuerza:** cinco componentes entre −1 y +1:
  - posición en el rango de 20 días: 30%;
  - RSI 14: 20%;
  - MACD 12-26-9: 20%;
  - Momentum 10: 15%;
  - índice COT a 52 semanas: 15%.
  Resultado = `escala · tanh(2,2 · media ponderada)`. La intensidad 2,2 es un compromiso: con más saturación
  (como en MetaTrader) se perdía la ventaja estadística de los extremos.
- **Hallazgo principal del backtest:** con un diferencial extremo entre dos divisas, la tendencia continuó a 10 días
  solo un ~39% de las veces: más a menudo hubo rebote. En los cruces por cero no hay ventaja.

## Estructura y comandos

```powershell
node motor/calcular.mjs     # descarga datos, recalcula y muestra las alertas sin enviarlas
node servidor.mjs           # app en http://localhost:8787
node --test pruebas/        # pruebas (deben pasar antes de subir cambios)
```

- `config/reglas.json`: mercados, colores, escalas, pesos, umbrales y alertas. Es el archivo de la persona dueña.
- `motor/`: `datos.mjs`, `indicadores.mjs`, `fuerza.mjs`, `oportunidades.mjs`, `alertas.mjs`, `telegram.mjs`, `calcular.mjs`.
  Node.js ESM sin dependencias.
- `app/index.html`: toda la app en un solo archivo (PWA con `manifest.webmanifest` y `sw.js`).
- `.github/workflows/motore.yml`: cada 30 minutos calcula, guarda `estado/alertas.json` y publica `app/` en Pages.
- `estado/alertas.json`: lo actualiza el robot de GitHub. Hacer `git pull` antes de trabajar.

## Pendiente o abierto

- La fórmula exacta del indicador "Force" de MetaTrader (.mq4/.mq5): con ella se podrían igualar los valores.
- Los colores de EUR y GBP se supusieron verde y naranja, porque estaban cortados en la captura.
