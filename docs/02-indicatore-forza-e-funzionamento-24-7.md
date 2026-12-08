# 02 · Indicatore Force e funzionamento 24/7

Stato: **in funzione**, con aggiornamento ogni 30 minuti su GitHub.

---

## 1. Il riferimento: lo screenshot di MetaTrader

Due pannelli di MetaTrader su timeframe **giornaliero** (16 settembre – 3 dicembre 2026):

| | Pannello 1 · "Force" | Pannello 2 · "Force 2.0" |
|---|---|---|
| Mercati | EUR, GBP, AUD, NZD, CAD, CHF, JPY, USD | BTC, XAU, US100, SP500, JP225, BRENT, WHEAT, DAX, USD |
| Scala | ±1,8653 | ±2,09 |
| Elementi | Pulsanti per accendere e spegnere ogni linea, linee tratteggiate ai livelli estremi e allo zero, nome di ogni mercato in fondo alla sua linea | Uguale |

**Colori.**
- Dalla legenda: AUD bordeaux, NZD rosso chiaro, CAD blu, CHF viola, JPY rosa chiaro, USD nero, BTC arancione,
  XAU verde, US100 bordeaux, SP500 rosso, JP225 blu.
- **EUR e GBP erano tagliati nello screenshot:** si sono scelti verde e arancione, da confermare.
- Nell'app i colori sono gli stessi in versione più luminosa (il USD è bianco), perché lo sfondo è scuro.

## 2. Cosa abbiamo preso dalla guida PDF di Castagna

| Dalla guida | Nella nostra app |
|---|---|
| Tutte le decisioni in un file dell'utente; il codice non inventa valori | `config/reglas.json`: mercati, colori, scale, pesi, soglie e avvisi |
| Ciò che è un numero lo decide il **codice**, l'IA dà solo opinioni | La forza e i segnali li calcola il codice |
| Test prima di fidarsi di ogni pezzo | `pruebas/`, con `node --test` e 11 test (tra cui "il COT non guarda al futuro") |
| Dati sospetti = nessuna decisione | Filtro dei prezzi anomali; se mancano le valute non si pubblica nulla |
| Bot Telegram solo per la tua chat, token in un posto segreto | Segreti di GitHub `TELEGRAM_TOKEN` e `TELEGRAM_CHAT_ID` |
| Replay dei giorni passati | Backtest a 5 anni per ogni segnale |
| Approvazione ordini, esecutore, portafoglio simulato | **Non si applica:** l'app non esegue ordini, analizza e avvisa |

## 3. Come si calcola la Forza (in `motor/`)

1. **Prezzi giornalieri** (Yahoo Finance, 5 anni):
   - futures CME di ogni valuta contro il dollaro (6E, 6B, 6A, 6N, 6C, 6S, 6J);
   - asset: BTC-USD, oro GC, Nasdaq NQ, S&P ES, Nikkei NIY, Brent BZ, grano ZW, DAX, indice del dollaro.
   Un picco che rientra il giorno dopo viene scartato come dato anomalo.
2. **Valute, modalità "paniere":** ogni valuta contro la media delle 8. Poiché tutti i futures sono quotati
   contro il dollaro, il USD esce dagli stessi dati e le 8 linee sono coerenti tra loro.
   **Asset, modalità "individuale":** ogni asset sul proprio prezzo.
3. **Cinque componenti**, ciascuno tra −1 e +1:
   | Componente | Calcolo | Peso |
   |---|---|---|
   | Posizione | Dove si trova il prezzo nel range di 20 giorni | 30% |
   | RSI | RSI(14) di Wilder, (RSI − 50) / 25 | 20% |
   | MACD | Linea MACD(12,26,9) divisa per la sua ampiezza abituale a 120 giorni | 20% |
   | Momentum | Variazione a 10 giorni divisa per la sua ampiezza abituale a 120 giorni | 15% |
   | COT | Indice a 52 settimane della posizione netta degli speculatori | 15% |
4. **Il COT non guarda al futuro:** il report è del martedì ma si usa dal venerdì, quando viene pubblicato.
5. **Scala finale:** Forza = scala · tanh(2,2 · media ponderata), con scala ±1,8653 per le valute e ±2,09 per
   gli asset, come in MetaTrader. La zona estrema inizia all'85% della scala.
   - Con una saturazione più forte (linee quasi sempre incollate al bordo, come in MetaTrader) il vantaggio
     statistico dei casi estremi spariva: per questo si è scelto 2,2.
6. **Coppie:** differenza di forza tra due valute, nominate secondo la convenzione del mercato (EURUSD, non USDEUR).

I valori **non coincidono esattamente con il tuo indicatore MetaTrader**, perché la sua formula non è nota.
Con il file `.mq4`/`.mq5` o il nome esatto dell'indicatore si può replicare al decimale.

## 4. Segnali con vantaggio storico (in `motor/oportunidades.mjs`)

| Situazione | Valute (differenziale di una coppia) | Asset (forza) |
|---|---|---|
| Forza marcata | oltre 1,4 × scala (±2,61) | oltre 0,8 × scala (±1,67) |
| Forza estrema | oltre 1,75 × scala (±3,26) | oltre 0,95 × scala (±1,99) |
| Uscita da un estremo | il giorno prima era estremo e oggi è rientrato di almeno 0,15 × scala | uguale |

Per ogni situazione l'app conta, negli ultimi 5 anni e su tutte le coppie (o tutti gli asset), quante volte
il prezzo ha continuato nella direzione del trend dopo 5, 10 e 20 giorni.
- Continuazione nel ≥55% dei casi (con almeno 100 casi): **"possibile continuazione"**.
- Rimbalzo nel ≥55% dei casi: **"possibile rimbalzo"**.
- Altrimenti la situazione resta **"da osservare"**.

Risultati al 6 dicembre 2026, a 10 giorni:

| Situazione | Valute | Asset |
|---|---|---|
| Forza estrema | continua il 39% (n=1.510): **più spesso rimbalza** | continua il 42% (n=449) |
| Forza marcata | 48%, nessun vantaggio | 52%, nessun vantaggio |
| Uscita da un estremo | 44% | troppo pochi casi |

## 5. Come funziona senza il PC acceso

Un telefono non può fare da "cervello" 24/7: iOS e Android chiudono le app in background. Per questo
**cervello** e **schermo** sono separati:

```
   GITHUB (sempre acceso)                        IL TUO TELEFONO
 ┌─────────────────────────────┐
 │ MOTORE (ogni 30 minuti)     │   pagina web   ┌──────────────────┐
 │  1. scarica prezzi e COT    │ ─────────────► │ App GForce: icona│
 │  2. calcola la Forza        │  GitHub Pages  │ sulla schermata, │
 │  3. calcola i segnali       │                │ sempre aggiornata│
 │  4. rileva gli eventi       │   Telegram     ├──────────────────┤
 │  5. pubblica e avvisa       │ ─────────────► │ Notifica anche a │
 └─────────────────────────────┘                │ telefono bloccato│
                                                └──────────────────┘
```

- **Motore:** `.github/workflows/motore.yml` gira ogni 30 minuti (GitHub Actions, gratuito per i repository pubblici).
- **App:** una pagina web installabile ("Aggiungi a schermata Home"). Si apre come un'app e rilegge i dati
  ogni 10 minuti; non si scarica da nessuno store.
- **Avvisi Telegram:**
  - riepilogo alle 07:30 (ora di Roma) nei giorni feriali;
  - nuovi segnali, ripetuti al massimo ogni 3 giorni;
  - ingresso e uscita dalle zone estreme;
  - cambio del più forte o del più debole;
  - nuovo COT;
  - errore dei dati, una volta al giorno.
- **Memoria degli avvisi:** `estado/alertas.json` ricorda cosa è già stato inviato, per non ripeterlo.

## 6. Possibili sviluppi
- [ ] Formula esatta dell'indicatore Force di MetaTrader, per avere valori identici
- [ ] Conferma dei colori di EUR e GBP
- [ ] Timeframe H4 o H1, che richiedono una fonte di dati intraday affidabile
- [ ] Commento giornaliero e settimanale scritto dall'IA (macro e COT)
