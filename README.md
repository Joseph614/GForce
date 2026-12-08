# GForce · Indicador de Fuerza

App personal (interfaz en italiano) que mide la fuerza de las 8 divisas principales, a partir de sus futuros frente al dólar,
y de 9 activos (BTC, XAU, US100, SP500, JP225, BRENT, WHEAT, DAX, USD). Combina RSI, Momentum, MACD, posición en rango y COT report,
con la escala de tu MetaTrader: Force ±1,8653 y Force 2.0 ±2,09.

Señales basadas en evidencia: solo aparecen como "con ventaja" cuando, en los últimos 5 años, la misma situación terminó
al menos un 55% de las veces en una dirección (mínimo 100 casos).

## Uso en este PC (requiere Node.js)

```powershell
node motor/calcular.mjs     # descarga datos, recalcula y muestra las alertas sin enviarlas
node servidor.mjs           # abre la app en http://localhost:8787
node --test pruebas/        # pruebas del cálculo
```

## Funcionamiento 24/7 gratis (GitHub + Telegram)

`.github/workflows/motore.yml` corre cada 30 minutos en los servidores de GitHub con el PC apagado:
recalcula, publica la app en GitHub Pages y manda las alertas por Telegram.

1. Crea un repositorio **público** en GitHub llamado `GForce` y sube esta carpeta.
   `.gitignore` ya excluye el PDF, el screenshot y `.claude/`.
2. En el repositorio: Settings → Pages → Source: **GitHub Actions**.
3. Telegram: habla con **@BotFather**, envía `/newbot` y guarda el token. Escribe "ciao" a tu bot.
4. En tu terminal, sin pegar el token en ningún chat:
   ```powershell
   $env:TELEGRAM_TOKEN="EL_TOKEN"; node motor/telegram.mjs
   ```
   Muestra tu `chat_id`.
5. Settings → Secrets and variables → Actions → crea `TELEGRAM_TOKEN` y `TELEGRAM_CHAT_ID`.
6. Pestaña Actions → "Motore GForce" → Run workflow. La app queda en `https://TU_USUARIO.github.io/GForce/`.
   En el teléfono: ábrela y elige "Añadir a pantalla de inicio".

## Carpetas
- `config/reglas.json`: **tu** archivo: mercados, colores, escalas, pesos, umbrales y alertas.
- `motor/`: datos (`datos.mjs`), indicadores, Fuerza (`fuerza.mjs`), señales históricas (`oportunidades.mjs`),
  alertas (`alertas.mjs`, `telegram.mjs`) y arranque (`calcular.mjs`).
- `app/`: la app (`index.html`, instalable en el móvil) y los últimos resultados (`datos.js`, `datos.json`).
- `estado/alertas.json`: memoria de las alertas ya enviadas (para no repetirlas).
- `docs/`: análisis del video, arquitectura, metodología y [guía de traspaso](docs/03-traspaso.md).
- `CLAUDE.md`: decisiones del proyecto para seguir trabajando con Claude Code.

Herramienta de análisis personal: no es una recomendación de inversión.
