# 03 · Passaggio di GForce al proprietario

GForce è stato avviato sull'account GitHub `andreasosagif` e passa all'account del proprietario dell'app.
Ecco i passi, in ordine.

## Parte A: chi consegna (account andreasosagif)

1. Chiedi al proprietario il suo **nome utente GitHub**. Se non ha un account, lo crea su github.com.
2. Su https://github.com/andreasosagif/GForce vai in **Settings → General**, scorri fino a **Danger Zone**
   e premi **Transfer ownership**.
3. Scrivi il nome utente del proprietario e conferma scrivendo `andreasosagif/GForce`.

Il bot Telegram è già del proprietario (è legato al suo numero), quindi non va cambiato.

## Parte B: chi riceve (il proprietario dell'app)

1. Accetta il trasferimento dall'email di GitHub. Il repository diventa `TUO_UTENTE/GForce`.
2. **Settings → Pages:** controlla che "Source" sia **GitHub Actions**.
3. **Telegram:** il bot è già tuo. In **Settings → Secrets and variables → Actions** controlla che ci siano
   ancora `TELEGRAM_TOKEN` e `TELEGRAM_CHAT_ID`. Se mancano, ricreali:
   - il token si trova in @BotFather con `/mybots` → il tuo bot → API Token;
   - il `chat_id` si ottiene scrivendo "ciao" al bot e poi, nella cartella del progetto, in una sola riga:
     ```powershell
     $env:TELEGRAM_TOKEN="IL_TUO_TOKEN"; node motor/telegram.mjs
     ```
4. **Consigliato:** durante la configurazione il token è comparso in uno screenshot. Per sicurezza generane
   uno nuovo (`/mybots` → il tuo bot → API Token → Revoke current token) e aggiorna il segreto `TELEGRAM_TOKEN`.
   Non incollare mai il token in una chat.
5. **Actions → Motore GForce → Run workflow.** L'app sarà su `https://TUO_UTENTE.github.io/GForce/`.
   Sul telefono, aprila e scegli "Aggiungi a schermata Home".
6. Se le esecuzioni automatiche non partono, apri la scheda **Actions** e premi
   "I understand my workflows, go ahead and enable them". A volte GitHub le sospende dopo un trasferimento.

## Parte C: continuare il progetto con Claude Code

1. Scarica il repository sul tuo PC:
   ```powershell
   git clone https://github.com/TUO_UTENTE/GForce.git
   ```
2. Apri la cartella `GForce` in Claude Code. Il file `CLAUDE.md` spiega a Claude tutte le decisioni prese:
   lingua, design, scala di MetaTrader, segnali basati sull'evidenza e cosa non deve mai fare.
   Il racconto completo è in `docs/00-diario-del-progetto.md`.
3. Prima di modificare qualcosa, esegui `git pull`: il robot di GitHub salva lo stato degli avvisi ogni 30 minuti.
4. Il PDF della guida di Castagna e lo screenshot di MetaTrader non sono nel repository. Se vuoi che Claude li
   veda, mettili nella cartella: `.gitignore` impedisce già di caricarli.
