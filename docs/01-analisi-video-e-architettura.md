# 01 · Analisi del video di base e architettura

Video: "Ho trasformato Claude in un sistema di trading 24/7 e gli ho dato 10k€ veri"
Autore: Giuseppe Castagna (27:23 min, pubblicato il 4 dicembre 2026)
URL: https://www.youtube.com/watch?v=5zJIWf5EzPI

---

## 1. Cosa costruisce il video ("Castagna Capital 2.0")

Un sistema di **day trading** su **16 azioni americane** che gira 24 ore su un Mac Mini. È costruito con
Claude Code a partire da un "contratto", cioè un documento di specifiche, senza scrivere codice a mano.

### Strategia
- Quando un'azione **apre con un gap superiore al 4%** rispetto alla chiusura del giorno prima, in media
  **recupera circa lo 0,4%** durante la giornata: il mercato esagera al mattino e poi si corregge.
- L'IA **legge la notizia** per distinguere tra panico eccessivo (rimbalza) e notizia vera (continua a scendere).
- Regola fissa: **niente posizioni di notte**, tutto si chiude prima della chiusura.
- Trucchi che secondo la sua analisi **non funzionano più**: "prima mezz'ora = ultima mezz'ora" (2018) e il
  breakout di apertura a 2 minuti (+657% nel 2016-2023, negativo oggi).

### I 4 ruoli del "desk"
| Ruolo | Chi | Cosa fa |
|---|---|---|
| **Analista** | IA (Claude) | Al mattino guarda i gap, cerca il perché, legge notizie e bilanci e cita le fonti. Manda un briefing alle 15:00. |
| **Tecnico** | Solo codice | Guarda i prezzi minuto per minuto e trova i segnali (il "radar"). |
| **Gestore** | IA (Claude) | Quando il radar trova qualcosa, decide sì o no e lo spiega in una frase. |
| **Risk manager** | Solo codice | Limiti, spread, quando comprare. Niente emozioni, solo regole ("la gabbia"). |

### Strumenti
- Claude Code, che costruisce tutto dal contratto usando l'abbonamento.
- Un Mac Mini acceso 24/7, sostituibile con un VPS.
- Il broker Scalable Capital, via CLI e server MCP, per comprare in euro sulle borse tedesche.
- Dati: prima Yahoo Finance gratuito, che **ha fallito** perché poco affidabile; poi Alpaca.
- Un bot **Telegram** con briefing, proposte di ordine, pulsanti approva / rifiuta / riproponi e stop loss.

### Come è stato costruito
1. Contratto con le 4 funzioni e le regole.
2. Claude fa il piano e scarica i profili dei 16 titoli e gli orari di New York.
3. Scrive il codice, poi 46 test e un replay del venerdì precedente.
4. "Avvocato del diavolo": prova a rompere il sistema, trova 2 falle reali e le corregge.
5. Miglioramento grafico: grafico 3D e candele.

### Dashboard (tema scuro)
- 3 schede: **Soldi veri**, **Simulazione** e **Settimana scorsa** (replay a velocità 60x, 300x o 900x).
- Il P&L grande in alto a sinistra, la "corsa" 3D dei titoli e il grafico a candele al centro.
- A destra, i messaggi del bot Telegram.
- Le card dei 4 ruoli, "la gabbia" con i limiti giornalieri e settimanali, posizioni, settimana, registro
  (decisioni, rifiuti, ordini, messaggi) e due prezzi (New York e borsa europea).

### Risultato e lezioni (la parte più utile per noi)
- 22 operazioni in una settimana, risultato **−89,36 €**.
- Problemi:
  - dati gratuiti cattivi;
  - regole troppo rigide, quindi poche operazioni;
  - **l'approvazione manuale ha fatto perdere segnali**;
  - la connessione di casa caduta ha fatto perdere un'operazione;
  - una settimana di mercato molto negativa.
- Conclusione dell'autore: scettico sul day trading, preferisce orizzonti più lunghi.

---

## 2. Cosa abbiamo preso e cosa abbiamo cambiato

| Dal video | Tenuto | Cambiato |
|---|---|---|
| Contratto, poi Claude costruisce | ✅ `config/reglas.json` e `CLAUDE.md` sono il nostro contratto | — |
| 4 ruoli | ✅ Stessa logica: il codice calcola, l'IA commenta | Adattati a valute, futures e COT |
| Dashboard scura | ✅ | Al centro c'è **il tuo indicatore Force** come in MetaTrader |
| Bot Telegram | ✅ Per gli avvisi quando non guardi | Niente ordini: **solo avvisi e analisi**, operi tu |
| Day trading di azioni con gap | ❌ | **Forza di valute e asset** su dati giornalieri, con RSI, Momentum, MACD e COT |
| Esecuzione sul broker | ❌ | Non si esegue nulla: decidi tu |
| Dati gratuiti Yahoo | ⚠️ Usati, ma con un filtro dei dati anomali | Il COT arriva dalla fonte ufficiale (CFTC) |
| Replay e simulazione | ✅ | Diventa il **backtest a 5 anni** dietro ogni segnale |

---

## 3. Architettura realizzata

| Ruolo | Chi | Nella nostra app |
|---|---|---|
| **Dati** | Codice | Prezzi giornalieri dei futures di ogni valuta contro il dollaro (6E, 6B, 6A, 6N, 6C, 6S, 6J) e degli asset; COT dalla CFTC (report Legacy e TFF). |
| **Tecnico (radar)** | Codice | Calcola RSI, Momentum, MACD, posizione nel range e indice COT e li combina nella Forza. |
| **Gestore (sintesi)** | Codice | Classifica, matrice, segnali con statistica storica e motivazioni. |
| **Filtro rischio** | Codice | Scarta i prezzi anomali, non pubblica se mancano dati e non usa il COT prima che sia uscito. |
| **Messaggero** | Codice | Avvisi Telegram in italiano, senza ripetizioni. |

Dettagli del calcolo in `02-indicatore-forza-e-funzionamento-24-7.md`.

### COT report (CFTC, settimanale)
- **Report TFF** (Traders in Financial Futures): dealer, asset manager e fondi a leva.
- **Report Legacy:** non commerciali (speculatori) contro commerciali.
- Dati mostrati:
  - posizione netta e variazione settimanale;
  - open interest;
  - **indice COT a 52 settimane** (0–100%);
  - storico delle ultime 52 settimane.
- Ritardo: i dati del martedì escono il venerdì. Servono per l'orientamento di medio periodo, non per il timing.
