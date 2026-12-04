// Типографика: короткие слова (предлоги, союзы, частицы) не висят в конце строки,
// тире не переносится в начало строки. Неразрывный пробел вместо обычного.
const NB = ' ';
const SHORT = /(^|[\s(«„"—– >])([А-Яа-яЁёA-Za-z]{1,2}|[Пп]од|[Нн]ад|[Дд]ля|[Бб]ез|[Пп]ри|[Пп]ро|[Чч]ем|№) (?=\S)/g;
export const typoText = (t) => {
  let prev;
  do { prev = t; t = t.replace(SHORT, `$1$2${NB}`); } while (t !== prev);
  return t.replace(/ ([—–]) /g, `${NB}$1 `);
};
// Применить только к тексту между тегами, не трогая script, style, svg, textarea и атрибуты
export const typoHtml = (html) =>
  html.replace(/(<(script|style|svg|textarea|title)\b[\s\S]*?<\/\2>)|>([^<]+)(?=<)/g, (m, skip, _t, text) => (skip ? skip : `>${typoText(text)}`));
