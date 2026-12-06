// Envio de mensajes por Telegram. El token y el chat id llegan por variables de entorno
// (secretos de GitHub o tu terminal) y nunca se imprimen.
export async function enviarTelegram(texto) {
  const token = process.env.TELEGRAM_TOKEN, chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) return { enviado: false, motivo: 'Telegram sin configurar' };
  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chat, text: texto.slice(0, 4000), parse_mode: 'HTML', disable_web_page_preview: true }),
    });
    const j = await r.json().catch(() => ({}));
    return j.ok ? { enviado: true } : { enviado: false, motivo: `Telegram HTTP ${r.status}: ${j.description || 'errore'}` };
  } catch (e) {
    return { enviado: false, motivo: `Telegram non raggiungibile: ${e.message}` };
  }
}

// Muestra tu chat id: escribe cualquier cosa a tu bot y luego ejecuta
//   $env:TELEGRAM_TOKEN="..."; node motor/telegram.mjs
if (process.argv[1]?.endsWith('telegram.mjs')) {
  const token = process.env.TELEGRAM_TOKEN;
  if (!token) { console.log('Falta la variable TELEGRAM_TOKEN.'); process.exit(1); }
  const j = await (await fetch(`https://api.telegram.org/bot${token}/getUpdates`)).json();
  const chats = [...new Map((j.result || []).map((u) => u.message?.chat).filter(Boolean).map((c) => [c.id, c])).values()];
  if (!chats.length) console.log('Sin mensajes: escribe "ciao" a tu bot en Telegram y vuelve a ejecutar.');
  for (const c of chats) console.log(`chat id: ${c.id}  (${c.first_name || c.title || ''})`);
}
