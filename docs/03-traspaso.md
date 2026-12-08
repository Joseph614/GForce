# 03 · Traspaso de GForce a su dueño

GForce se empezó en la cuenta de GitHub `andreasosagif` y pasa a la cuenta de su dueño o dueña.
Estos son los pasos, en orden.

## Parte A: quien entrega (cuenta andreasosagif)

1. Pide a la otra persona su **usuario de GitHub**. Si no tiene cuenta, que la cree en github.com.
2. En https://github.com/andreasosagif/GForce ve a **Settings → General**, baja hasta **Danger Zone**
   y pulsa **Transfer ownership**.
3. Escribe el usuario de la otra persona y confirma escribiendo `andreasosagif/GForce`.
4. Si pusiste tus secretos de Telegram en el repositorio, revoca ese token en @BotFather
   (`/mybots` → tu bot → API Token → Revoke). Así tu bot deja de funcionar y nadie puede usarlo.

## Parte B: quien recibe (dueño de la app)

1. Acepta la transferencia desde el correo de GitHub. El repositorio pasa a ser `SU_USUARIO/GForce`.
2. **Settings → Pages:** comprueba que "Source" sea **GitHub Actions**.
3. **Tu bot de Telegram:**
   - En @BotFather envía `/newbot` y guarda el token. No lo pegues en ningún chat.
   - Escribe "ciao" a tu bot.
   - En la carpeta del proyecto, en una sola línea:
     ```powershell
     $env:TELEGRAM_TOKEN="TU_TOKEN"; node motor/telegram.mjs
     ```
     Te mostrará tu `chat_id`.
4. **Settings → Secrets and variables → Actions:** crea o reemplaza `TELEGRAM_TOKEN` y `TELEGRAM_CHAT_ID` con tus datos.
5. **Actions → Motore GForce → Run workflow.** La app queda en `https://SU_USUARIO.github.io/GForce/`.
   En el teléfono, ábrela y elige "Añadir a pantalla de inicio".
6. Si las ejecuciones automáticas no arrancan, entra en la pestaña **Actions** y pulsa
   "I understand my workflows, go ahead and enable them". GitHub a veces las pausa tras una transferencia.

## Parte C: seguir el proyecto con Claude Code

1. Descarga el repositorio en tu PC:
   ```powershell
   git clone https://github.com/SU_USUARIO/GForce.git
   ```
2. Abre la carpeta `GForce` en Claude Code. El archivo `CLAUDE.md` le explica a Claude todas las decisiones
   tomadas: idioma, diseño, escala de MetaTrader, señales basadas en evidencia y lo que nunca debe hacer.
3. Antes de cambiar nada, ejecuta `git pull`: el robot de GitHub guarda cada 30 minutos el estado de las alertas.
4. El PDF de la guía de Castagna y la captura de MetaTrader no están en el repositorio. Si quieres que Claude
   los vea, ponlos en la carpeta: `.gitignore` ya impide subirlos.
