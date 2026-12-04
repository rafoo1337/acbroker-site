// Общие помощники шаблонов. Без зависимостей.

export const esc = (v) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export const filled = (v) => (Array.isArray(v) ? v.length > 0 : v !== undefined && v !== null && String(v).trim() !== '');

// Склеивает куски разметки, выбрасывая пустые
export const join = (...parts) => parts.flat(Infinity).filter(Boolean).join('');

// Число с пробелами по-русски: 1 234 567
export const num = (v) => {
  const n = Number(String(v).replace(/[^\d.,-]/g, '').replace(',', '.'));
  return Number.isFinite(n) && String(v).trim() !== '' ? Math.round(n).toLocaleString('ru-RU').replace(/ /g, ' ') : esc(v);
};

// Только цифры номера: «+7 (701) 000-00-00» → «77010000000»
export const digits = (v) => String(v || '').replace(/\D/g, '');

export const waLink = (number, text) =>
  `https://wa.me/${digits(number)}${text ? `?text=${encodeURIComponent(text)}` : ''}`;

export const telLink = (phone) => `tel:+${digits(phone)}`;

// Склонение: plural(5, ['минута','минуты','минут'])
export const plural = (n, forms) => {
  const a = Math.abs(Number(n)) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return forms[2];
  if (b > 1 && b < 5) return forms[1];
  if (b === 1) return forms[0];
  return forms[2];
};

// Фабрика: даёт ph() и has() с учётом режима черновика.
// В черновике пустые факты видны как подсвеченные заглушки, в рабочей сборке их нет.
export function facts(drafts, missing) {
  const ph = (value, label, path) => {
    if (filled(value)) return esc(value);
    if (path) missing.add(path);
    return drafts ? `<span class="ph" title="Заполнить в content.json">${esc(label)}</span>` : '';
  };
  const has = (value, path) => {
    if (filled(value)) return true;
    if (path) missing.add(path);
    return drafts;
  };
  return { ph, has };
}
