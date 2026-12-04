// POST /api/lead — заявка с сайта (Cloudflare Pages Functions).
// Каждая заявка уходит во все настроенные каналы независимо друг от друга.
// Переменные и секреты в Pages → Settings → Variables and Secrets:
//   TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID        → сообщение и файл инвойса в Telegram
//   RESEND_API_KEY + NOTIFY_EMAIL [+ MAIL_FROM]  → письмо с вложением через Resend
//   KV-привязка LEADS (необязательно)            → копия заявки без файла, чтобы ничего не потерять
// Посетитель видит успех, если заявку принял хотя бы один канал.

const MAX_BODY = 12 * 1024 * 1024; // файл до 10 МБ плюс поля
const MAX_FILE = 10 * 1024 * 1024;
const FILE_TYPES = /\.(pdf|jpe?g|png|heic|webp|xlsx?|docx?)$/i;

export async function onRequestPost({ request, env }) {
  const wantsJson = (request.headers.get('Accept') || '').includes('application/json');
  const reply = (ok, status = 200, message = '') =>
    wantsJson ? json({ ok, message }, status) : Response.redirect(new URL(ok ? '/spasibo/' : '/#kontakty', request.url).toString(), 303);

  if (!sameOrigin(request)) return reply(false, 403, 'Forbidden');
  if (Number(request.headers.get('Content-Length') || 0) > MAX_BODY) return reply(false, 413, 'Too large');

  let form;
  try {
    form = await request.formData();
  } catch {
    return reply(false, 400, 'Bad request');
  }
  const get = (k, max = 500) => String(form.get(k) || '').trim().slice(0, max);

  // Ловушка для ботов: скрытое поле заполнено — делаем вид, что всё хорошо
  if (get('website')) return reply(true);
  if (Number(get('elapsed')) && Number(get('elapsed')) < 2) return reply(true);

  const lead = {
    name: get('name', 80),
    phone: get('phone', 24),
    message: get('message', 2000),
    page: get('page', 200),
    pageTitle: get('page_title', 160),
    headline: get('headline', 40),
    calc: get('calc', 600),
    gaCid: get('ga_cid', 60),
    ymUid: get('ym_uid', 40),
  };
  if (!lead.name || lead.phone.replace(/\D/g, '').length < 10) return reply(false, 400, 'Name and phone are required');

  let attr = {};
  try { attr = JSON.parse(get('attr', 4000)) || {}; } catch { attr = {}; }
  const last = attr.last || {};
  const first = attr.first || {};

  let file = form.get('invoice');
  if (!(file && typeof file === 'object' && file.size > 0)) file = null;
  if (file && (file.size > MAX_FILE || !FILE_TYPES.test(file.name || ''))) file = null;

  const receivedAt = new Date();
  const text = formatText(lead, last, first, file, receivedAt);
  const key = `lead:${receivedAt.toISOString()}:${crypto.randomUUID().slice(0, 8)}`;

  const sinks = await Promise.allSettled([
    env.LEADS ? env.LEADS.put(key, JSON.stringify({ ...lead, attr, file: file ? file.name : '', receivedAt: receivedAt.toISOString() })).then(() => true) : Promise.resolve(false),
    sendTelegram(env, text, file),
    sendEmail(env, text, file, lead),
  ]);
  sinks.forEach((r) => r.status === 'rejected' && console.error('lead sink failed:', String(r.reason).slice(0, 500)));
  if (!sinks.some((r) => r.status === 'fulfilled' && r.value === true)) return reply(false, 503, 'Temporarily unavailable');
  return reply(true);
}

const SOURCE = {
  google_ads: 'Google Ads',
  yandex_direct: 'Яндекс Директ',
  google_organic: 'Google, поиск',
  yandex_organic: 'Яндекс, поиск',
  '2gis': '2ГИС',
  social: 'Соцсети',
  referral: 'Переход с сайта',
  direct: 'Прямой заход',
};

function formatText(l, last, first, file, at) {
  const time = at.toLocaleString('ru-RU', { timeZone: 'Asia/Almaty', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  const src = SOURCE[last.source] || last.source || 'неизвестно';
  const opt = (cond, str) => (cond ? str : null);
  const clickId = last.gclid || last.gbraid || last.wbraid;
  const lines = [
    `Новая заявка с сайта · ${time}`,
    '',
    `Имя: ${l.name}`,
    `Телефон: ${l.phone}`,
    opt(l.message, `Груз: ${l.message}`),
    opt(file, `Файл: ${file && file.name} (${file && Math.round(file.size / 1024)} КБ)`),
    opt(l.calc, `\nКалькулятор:\n${l.calc}`),
    '',
    `Источник: ${src}${last.utm_campaign ? ` · кампания ${last.utm_campaign}` : ''}`,
    opt(last.utm_term, `Ключ: ${last.utm_term}`),
    opt(clickId, `gclid: ${clickId}`),
    opt(last.yclid, `yclid: ${last.yclid}`),
    opt(first.source && first.source !== last.source, `Первый заход: ${SOURCE[first.source] || first.source}`),
    `Страница: ${l.page}${l.headline ? ` (заголовок: ${l.headline})` : ''}`,
    opt(l.ymUid, `Метрика ClientID: ${l.ymUid}`),
  ];
  return lines.filter((x) => x !== null).join('\n');
}

async function sendTelegram(env, text, file) {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return false;
  const api = `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}`;
  const res = await fetch(`${api}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text: text.slice(0, 4000), disable_web_page_preview: true }),
  });
  if (!res.ok) throw new Error(`telegram ${res.status}: ${(await res.text()).slice(0, 300)}`);
  if (file) {
    const fd = new FormData();
    fd.append('chat_id', env.TELEGRAM_CHAT_ID);
    fd.append('document', file, file.name);
    fd.append('caption', 'Файл к заявке выше');
    const r2 = await fetch(`${api}/sendDocument`, { method: 'POST', body: fd });
    if (!r2.ok) console.error('telegram file', r2.status, (await r2.text()).slice(0, 300));
  }
  return true;
}

async function sendEmail(env, text, file, lead) {
  if (!env.RESEND_API_KEY || !env.NOTIFY_EMAIL) return false;
  const body = {
    from: env.MAIL_FROM || 'Сайт AcBroker <onboarding@resend.dev>',
    to: env.NOTIFY_EMAIL.split(',').map((s) => s.trim()).filter(Boolean),
    subject: `Заявка с сайта: ${lead.name}, ${lead.phone}`,
    text,
  };
  if (file) body.attachments = [{ filename: file.name, content: toBase64(await file.arrayBuffer()) }];
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`resend ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return true;
}

function toBase64(buf) {
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

function sameOrigin(request) {
  const origin = request.headers.get('Origin');
  if (!origin) return true;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
