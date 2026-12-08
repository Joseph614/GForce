# 03 · Traspaso de GForce a su dueño

GForce se empezó en la cuenta de GitHub `andreasosagif` y pasa a la cuenta de su dueño o dueña.
Estos son los pasos, en orden.

## Parte A: quien entrega (cuenta andreasosagif)

1. Pide a la otra persona su **usuario de GitHub**. Si no tiene cuenta, que la cree en github.com.
2. En https://github.com/andreasosagif/GForce ve a **Settings → General**, baja hasta **Danger Zone**
   y pulsa **Transfer ownership**.
3. Escribe el usuario de la otra persona y confirma escribiendo `andreasosagif/GForce`.

El bot de Telegram ya es del dueño de la app (su número), así que no hace falta cambiarlo.

## Parte B: quien recibe (dueño de la app)

1. Acepta la transferencia desde el correo de GitHub. El repositorio pasa a ser `SU_USUARIO/GForce`.
2. **Settings → Pages:** comprueba que "Source" sea **GitHub Actions**.
3. **Telegram:** el bot ya es tuyo. En **Settings → Secrets and variables → Actions** comprueba que siguen
   `TELEGRAM_TOKEN` y `TELEGRAM_CHAT_ID`. Si no están, créalos otra vez:
   - el token lo encuentras en @BotFather con `/mybots` → tu bot → API Token;
   - el `chat_id` lo obtienes en la carpeta del proyecto, en una sola línea:
     ```powershell
     $env:TELEGRAM_TOKEN="TU_TOKEN"; node motor/telegram.mjs
     ```
4. Recomendado: el token se vio una vez en una captura durante la creación de la app. Para mayor seguridad,
   genera uno nuevo (`/mybots` → tu bot → API Token → Revoke) y actualiza el secreto `TELEGRAM_TOKEN`.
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
