# GForce: contesto per Claude

GForce è un'app personale di analisi dei mercati. Misura la forza delle 8 valute principali e di 9 asset,
invia avvisi su Telegram e si pubblica da sola su GitHub Pages ogni 30 minuti. Il proprietario dell'app
opera per conto suo: l'app analizza e avvisa e basta.

Il progetto è nato in un'altra conversazione ed è stato passato al proprietario. Il racconto completo, con
richieste, decisioni e motivi, è in `docs/00-diario-del-progetto.md`. Leggilo prima di grandi modifiche.

## Regole da non cambiare senza chiedere

- **Mai eseguire operazioni.** Niente ordini, broker o trading automatico. L'app dà l'analisi, decide il proprietario.
- **Non è un consiglio di investimento.** Mostrare probabilità storiche con il numero di casi (n), mai certezze,
  e dire che il passato non garantisce il futuro.
- **Segnali basati sull'evidenza.** Una situazione è "segnale" solo se negli ultimi 5 anni la stessa situazione
  è finita in una direzione almeno nel 55% dei casi, con almeno 100 casi (`config/reglas.json → oportunidades`).
  Altrimenti resta "da osservare". Non aggiungere segnali che non superano questo filtro.
- **Chiedere prima di cambiare il design.** Il proprietario ha chiesto esplicitamente di ricevere domande prima
  delle modifiche visive.
- **Niente dati privati nel repository** (è pubblico): né token, né numeri di telefono, né email.
  Token e `chat_id` di Telegram stanno solo nei segreti di GitHub (`TELEGRAM_TOKEN`, `TELEGRAM_CHAT_ID`) o nel
  terminale locale. Non stamparli e non chiederli in chat.
- **Niente materiale con copyright:** il PDF di Castagna e lo screenshot di MetaTrader restano fuori (`.gitignore`).

## Lingue

- **App, avvisi Telegram, documenti e chat: in italiano.** Date (`gen feb mar…`) e numeri (`1,86`) in formato it-IT.
- I commenti nel codice e le chiavi di `config/reglas.json` sono in spagnolo, per la storia del progetto.
  Non tradurre le chiavi: il codice le usa. I nuovi commenti possono essere in italiano.

## Come deve somigliare a MetaTrader

Riferimento: lo screenshot dell'indicatore "Force" del proprietario.
- Due pannelli giornalieri uno sotto l'altro:
  - **Force · valute:** EUR, GBP, AUD, NZD, CAD, CHF, JPY e USD, scala **±1,8653**;
  - **Force 2.0 · asset:** BTC, XAU, US100, SP500, JP225, BRENT, WHEAT, DAX e USD, scala **±2,09**.
- Linee tratteggiate a ±scala e a 0, il nome di ogni mercato in fondo alla linea e pulsanti per mostrarlo o nasconderlo.
- Vista iniziale di circa 2,5 mesi (56 candele). Intervalli: 1M, 2,5M, 6M, 1A.
- Gli asset hanno lo stesso trattamento delle valute: segnali, scheda, esplorazione e avvisi.

## Design

Minimalista, scuro e luminoso, con palette lilla, viola e blu:
- sfondo quasi nero, card di vetro, sfumatura `#c3a6ff → #8b6cff → #6f9bff` e leggero bagliore sulle linee;
- rialzi in verde acqua `#5ef0c2`, ribassi in rosa `#ff7c9c`;
- ogni mercato tiene il colore di MetaTrader in versione più luminosa (USD bianco), definito in `config/reglas.json`;
- sul telefono il menu sta in basso.

## Come si calcola (in breve)

- **Prezzi:** Yahoo Finance, giornalieri, 5 anni. Le valute usano i futures CME contro il dollaro (6E, 6B, 6A, 6N,
  6C, 6S, 6J) e il USD esce dal paniere; gli asset si misurano sul proprio prezzo. Un picco che rientra il giorno
  dopo viene scartato.
- **COT:** API Socrata della CFTC (Legacy e TFF). Si usa dalla data del report + 3 giorni, per non guardare al futuro.
- **Forza:** cinque componenti tra −1 e +1:
  - posizione nel range di 20 giorni: 30%;
  - RSI 14: 20%;
  - MACD 12-26-9: 20%;
  - Momentum 10: 15%;
  - indice COT a 52 settimane: 15%.

  Risultato = `scala · tanh(2,2 · media ponderata)`. L'intensità 2,2 è un compromesso: con una saturazione
  più forte, come in MetaTrader, si perdeva il vantaggio statistico dei casi estremi.
- **Risultato principale del backtest:** con un differenziale estremo tra due valute il trend è continuato a
  10 giorni solo nel ~39% dei casi: più spesso c'è stato un rimbalzo. Negli incroci per lo zero non c'è vantaggio.

## Struttura e comandi

```powershell
node motor/calcular.mjs     # scarica i dati, ricalcola e mostra gli avvisi senza inviarli
node servidor.mjs           # app su http://localhost:8787
node --test pruebas/        # test (devono passare prima di caricare modifiche)
```

- `config/reglas.json`: mercati, colori, scale, pesi, soglie e avvisi. È il file del proprietario.
- `motor/` (Node.js ESM, senza dipendenze):
  - `datos.mjs`: prezzi e COT;
  - `indicadores.mjs`: RSI, MACD, Momentum e posizione;
  - `fuerza.mjs`: forza dei due pannelli;
  - `oportunidades.mjs`: segnali con statistica storica;
  - `alertas.mjs` e `telegram.mjs`: avvisi;
  - `calcular.mjs`: punto di avvio.
- `app/index.html`: tutta l'app in un solo file, PWA con `manifest.webmanifest` e `sw.js`.
- `.github/workflows/motore.yml`: ogni 30 minuti calcola, salva `estado/alertas.json` e pubblica `app/` su Pages.
- `estado/alertas.json`: lo aggiorna il robot di GitHub. Fare `git pull` prima di lavorare.

## Aperto

- La formula esatta dell'indicatore "Force" di MetaTrader (.mq4/.mq5): con quella i valori potrebbero coincidere.
- I colori di EUR e GBP sono stati scelti verde e arancione perché erano tagliati nello screenshot.
