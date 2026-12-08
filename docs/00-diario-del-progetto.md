# 00 · Diario del progetto GForce

Questo documento racconta come è nata l'app: cosa è stato chiesto, cosa si è deciso e perché, cosa è
pronto e cosa manca. Il progetto è stato avviato in un'altra conversazione con Claude, in spagnolo, ed è
stato poi passato a te, il proprietario dell'app. Le regole che Claude deve seguire sono in `CLAUDE.md`.

---

## 1. L'idea di partenza (6 dicembre 2026)

**Richiesta.** Un'app personale di indicatori che faccia da "occhi e orecchie" sui mercati che non si
possono seguire in ogni momento. Come base di struttura, il video di Giuseppe Castagna "Castagna Capital 2.0"
(https://www.youtube.com/watch?v=5zJIWf5EzPI), non da copiare uguale ma da adattare:
- forza delle 8 valute principali, misurata con il **future di ogni valuta contro il dollaro**;
- **RSI, Momentum e MACD**;
- **tutti i dati del COT report**.

Le operazioni le fai tu: l'app dà solo l'analisi e gli avvisi.

**Domanda: "può prevedere i mercati?"** Risposta data: con certezza no, nessuno può. Quello che si può
fare è misurare quante volte, in passato, una certa situazione è finita in una direzione, e mostrarlo con il
numero di casi. È diventato il principio di tutta l'app.

**Analisi del video.** Vedi `01-analisi-video-e-architettura.md`. Dal video si sono presi:
- il "contratto": un file di regole tue, da cui il codice non inventa valori;
- la divisione tra ciò che calcola il codice e ciò che commenta l'IA;
- i test prima di fidarsi;
- il bot Telegram;
- il tema scuro.

Non si è preso il day trading né l'esecuzione degli ordini. Il risultato del video (−89 € in una settimana,
con ordini persi per l'approvazione manuale e la connessione di casa) ha confermato la scelta di
un'app che analizza e avvisa, senza operare.

## 2. Lo screenshot di MetaTrader e la guida PDF

**Riferimento visivo.** Lo screenshot del tuo indicatore MetaTrader: due pannelli giornalieri.
- **"Force":** EUR, GBP, AUD, NZD, CAD, CHF, JPY e USD, con scala ±1,8653.
- **"Force 2.0":** BTC, XAU, US100, SP500, JP225, BRENT, WHEAT, DAX e USD, con scala ±2,09.
- In entrambi: pulsanti per accendere e spegnere le linee, il nome di ogni mercato in fondo alla sua
  linea e linee tratteggiate ai livelli estremi.

**Guida PDF di Castagna.** Ne sono state prese le regole:
- tutto ciò che è un numero lo decide il codice;
- dati sospetti non portano a nessuna decisione;
- il token di Telegram resta in un posto segreto.

**Primo prototipo.** Ha calcolato la forza con dati reali e ha mostrato i due pannelli.

**Domanda: "se scarico l'app sul telefono non si aggiorna da sola?"** Un telefono non può fare calcoli in
continuo, perché iOS e Android chiudono le app in background. Quindi si sono separati il **cervello**
(il motore nel cloud, sempre acceso) e lo **schermo** (l'app sul telefono, che mostra l'ultimo calcolo).
Tra le opzioni (VPS a pagamento, PC acceso, GitHub) è stata scelta l'**opzione gratuita**:
GitHub Actions ogni 30 minuti, GitHub Pages per l'app e Telegram per gli avvisi. Il PC può restare spento.

## 3. App interattiva: "dove c'è forza e dove investire"

**Richiesta.** Un'app interattiva per capire quali mercati hanno forza e su quali è più probabile
investire: "tu mi devi dare l'input".

**Scoperta importante.** Prima di mostrare segnali, si è controllato come sarebbero andati negli ultimi
5 anni. Il segnale più intuitivo ("compra la valuta più forte contro la più debole quando tutti gli
indicatori sono d'accordo") **ha funzionato solo nel 41–46% dei casi**: peggio di una moneta lanciata.
Mostrarlo come "opportunità" sarebbe stato fuorviante.

**Soluzione: segnali basati sull'evidenza.** Per ogni situazione di oggi (forza marcata, forza estrema,
uscita da un estremo), l'app conta cosa è successo nei casi uguali degli ultimi 5 anni. Diventa un
"segnale" solo se una direzione ha vinto almeno nel **55%** di almeno **100 casi**; altrimenti resta
"da osservare".

**Risultato principale.** Quando la differenza di forza tra due valute è estrema, nei 10 giorni
successivi il trend è continuato solo nel **39%** dei casi circa: **più spesso c'è stato un rimbalzo**.
Per gli asset con forza estrema la continuazione è stata del 42%. Negli incroci per lo zero non c'è nessun
vantaggio.

**Avvertenze mostrate nell'app.**
- I casi vicini nel tempo e le coppie con la stessa valuta non sono indipendenti.
- Il passato non garantisce il futuro.

## 4. Lingua, design e scala

**Lingua.** L'app e gli avvisi Telegram sono in **italiano**: testi, date e numeri in formato italiano.

**Telegram.** Un bot non può scrivere a un numero di telefono: serve che tu scriva prima al bot, e poi si
usa il tuo `chat_id`. Il numero di telefono non è stato salvato da nessuna parte.

**Design e scala.** Per scelta del proprietario, prima di ogni modifica visiva si fanno domande. Le
risposte date:
- **Range:** sia la scala verticale di MetaTrader (±1,8653 per le valute, ±2,09 per gli asset, con le linee
  tratteggiate) sia la finestra di circa 2,5 mesi come vista iniziale.
- **Asset (BTC, oro, indici, petrolio, grano, DAX, USD):** stesso trattamento delle valute, cioè segnali,
  scheda di dettaglio, esplorazione e avvisi.
- **Colori delle linee:** gli stessi di MetaTrader ma più luminosi, perché su fondo scuro il nero e i blu
  scuri non si vedevano. Il USD diventa bianco.
- **Stile:** minimalista, scuro e luminoso, con palette lilla, viola e blu, sul modello di alcune app di
  esempio. Le card sono di vetro, le linee hanno un leggero bagliore e, sul telefono, il menu sta in basso.

**Un compromesso tecnico.** In MetaTrader le linee restano spesso "incollate" al massimo o al minimo. Si è
provato a fare lo stesso, ma così tutte le situazioni estreme diventavano uguali e **il vantaggio statistico
spariva** (dal 38–39% di continuazione si tornava al 46%). Si è scelta una saturazione intermedia
(intensità 2,2): le linee si appiattiscono di più rispetto all'inizio, senza perdere informazione.

## 5. Pubblicazione

**Nome.** L'app si chiama **GForce**.

**Repository.** È stato creato il repository pubblico **GForce** su GitHub (sull'account `andreasosagif`,
da trasferire a te). Sono state attivate le Pages e lanciata la prima esecuzione, andata a buon fine.

**Cosa non è nel repository.**
- Il PDF di Castagna, perché ha il copyright.
- Lo screenshot di MetaTrader.
- Le impostazioni locali e qualsiasi dato personale.

**Telegram.**
- Il bot è tuo: è legato al tuo numero.
- Token e `chat_id` vanno solo nei segreti di GitHub (`TELEGRAM_TOKEN`, `TELEGRAM_CHAT_ID`).
- Durante la configurazione il token è comparso in uno screenshot: per sicurezza conviene generarne uno nuovo.

## 6. Il passaggio a te

L'app è tua: il progetto era stato solo avviato sull'altro account. Sono stati preparati:
- `CLAUDE.md`, con tutte le decisioni, così il tuo Claude lavora con le stesse regole;
- `03-passaggio.md`, con i passi per trasferire il repository e attivarlo a tuo nome;
- tutta la documentazione in italiano, compreso questo diario.

---

## Stato attuale

**Pronto e funzionante:**
- motore di calcolo con dati reali: prezzi Yahoo Finance a 5 anni e COT della CFTC, con filtro dei dati anomali;
- due pannelli Force e Force 2.0 con la scala di MetaTrader, i pulsanti e la finestra di 2,5 mesi;
- segnali con statistica storica a 5, 10 e 20 giorni e le motivazioni (✓/✗);
- matrice di forza 8×8, esplorazione di coppie e asset, scheda di ogni mercato con componenti e storico COT,
  tabelle con tutti i dati COT, guida "Come leggerla";
- app installabile sul telefono, che si aggiorna da sola ogni 10 minuti;
- avvisi Telegram in italiano:
  - riepilogo alle 07:30 nei giorni feriali;
  - nuovi segnali;
  - ingresso e uscita dalle zone estreme;
  - cambio del più forte o del più debole;
  - nuovo COT;
- motore su GitHub ogni 30 minuti, con 11 test automatici che passano.

**Da fare:**
1. Trasferire il repository al tuo account (vedi `03-passaggio.md`).
2. Controllare che i segreti Telegram siano presenti e che arrivino gli avvisi. Facoltativo ma consigliato:
   generare un nuovo token.
3. Se vuoi che i valori coincidano esattamente con MetaTrader, serve il file `.mq4`/`.mq5` del tuo
   indicatore "Force" o il suo nome esatto.
4. Confermare i colori di EUR e GBP: nello screenshot erano tagliati e si sono scelti verde e arancione.

**Idee possibili per il futuro** (non richieste):
- timeframe H4 o H1, che richiedono una fonte di dati intraday affidabile;
- un commento giornaliero scritto dall'IA su macro e COT.

**Da sapere.** GitHub sospende le attività programmate dopo 60 giorni senza movimenti nel repository. Il
motore salva lo stato degli avvisi a ogni esecuzione, quindi il repository resta attivo da solo.
