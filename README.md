# GForce · Indicatore di forza

App personale che misura la forza delle 8 valute principali, partendo dai loro futures contro il dollaro,
e di 9 asset (BTC, XAU, US100, SP500, JP225, BRENT, WHEAT, DAX, USD). Combina RSI, Momentum, MACD, posizione
nel range e COT report, con la scala del tuo MetaTrader: Force ±1,8653 e Force 2.0 ±2,09.

I segnali sono basati sull'evidenza: compaiono come "con vantaggio" solo quando, negli ultimi 5 anni, la stessa
situazione è finita almeno nel 55% dei casi in una direzione, con almeno 100 casi.

## Uso su questo PC (serve Node.js)

```powershell
node motor/calcular.mjs     # scarica i dati, ricalcola e mostra gli avvisi senza inviarli
node servidor.mjs           # apre l'app su http://localhost:8787
node --test pruebas/        # test del calcolo
```

## Funzionamento 24/7 gratuito (GitHub + Telegram)

`.github/workflows/motore.yml` gira ogni 30 minuti sui server di GitHub, anche con il PC spento:
ricalcola, pubblica l'app su GitHub Pages e invia gli avvisi su Telegram.

1. Il repository `GForce` deve essere **pubblico** (Pages gratuito). `.gitignore` esclude già il PDF,
   lo screenshot e `.claude/`.
2. **Settings → Pages → Source:** **GitHub Actions**.
3. **Telegram:** su **@BotFather** invia `/newbot` e conserva il token. Poi scrivi "ciao" al tuo bot.
4. Nel tuo terminale, senza incollare il token in nessuna chat:
   ```powershell
   $env:TELEGRAM_TOKEN="IL_TOKEN"; node motor/telegram.mjs
   ```
   Ti mostra il tuo `chat_id`.
5. **Settings → Secrets and variables → Actions:** crea `TELEGRAM_TOKEN` e `TELEGRAM_CHAT_ID`.
6. **Actions → "Motore GForce" → Run workflow.** L'app sarà su `https://TUO_UTENTE.github.io/GForce/`.
   Sul telefono, aprila e scegli "Aggiungi a schermata Home".

## Cartelle
- `config/reglas.json`: il **tuo** file con mercati, colori, scale, pesi, soglie e avvisi.
- `motor/`:
  - `datos.mjs`: dati;
  - indicatori;
  - `fuerza.mjs`: forza;
  - `oportunidades.mjs`: segnali storici;
  - `alertas.mjs` e `telegram.mjs`: avvisi;
  - `calcular.mjs`: avvio.
- `app/`: l'app (`index.html`, installabile sul telefono) e gli ultimi risultati (`datos.js`, `datos.json`).
- `estado/alertas.json`: memoria degli avvisi già inviati, per non ripeterli.
- `docs/`:
  - [diario del progetto](docs/00-diario-del-progetto.md);
  - [analisi del video e architettura](docs/01-analisi-video-e-architettura.md);
  - [indicatore e funzionamento 24/7](docs/02-indicatore-forza-e-funzionamento-24-7.md);
  - [guida al passaggio](docs/03-passaggio.md).
- `CLAUDE.md`: le decisioni del progetto, per continuare a lavorare con Claude Code.

Strumento di analisi personale: non è un consiglio di investimento.
