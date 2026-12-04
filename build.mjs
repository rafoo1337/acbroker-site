#!/usr/bin/env node
// Сборка сайта: node build.mjs            → dist/        (рабочая версия: пустые факты скрыты)
//               node build.mjs --drafts   → dist-drafts/ (черновик: пустые факты подсвечены)
//               node build.mjs --php      → dist/ с обработчиком заявок на PHP (для обычного хостинга)
// Зависимостей нет, нужен Node 18+.
import { typoHtml } from './src/typo.mjs';
import { readFile, writeFile, mkdir, cp, rm, readdir, access } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSite } from './src/site.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const args = new Set(argv);
const opt = (name) => (argv.find((a) => a.startsWith(`--${name}=`)) || '').split('=').slice(1).join('=');
const drafts = args.has('--drafts');
const php = args.has('--php');
const out = opt('out') ? join(root, opt('out')) : join(root, drafts ? 'dist-drafts' : 'dist');

// --content=other.json — собрать из другого файла (например, проверочного или казахской версии)
const content = JSON.parse(await readFile(join(root, opt('content') || 'content.json'), 'utf8'));
if (php && content.site.leadEndpoint === '/api/lead') content.site.leadEndpoint = '/api/lead.php';
if (php && content.site.ratesEndpoint === '/api/rates') content.site.ratesEndpoint = '/api/rates.php';

// Версия файлов для сброса кеша: хеш CSS и JS
const hash = createHash('sha1');
for (const f of ['assets/css/site.css', 'assets/js/site.js', 'assets/js/analytics.js', 'assets/js/motion.js', 'assets/js/globe.js']) hash.update(await readFile(join(root, f)));
const version = hash.digest('hex').slice(0, 8);

// Suisse Intl подключается, только если клиент купил веб-лицензию и положил файлы (README, раздел «Шрифт»)
const exists = (f) => access(join(root, f)).then(() => true, () => false);
const suisse = (await exists('assets/fonts/suisse/SuisseIntl-Regular.woff2')) && (await exists('assets/fonts/suisse/SuisseIntl-Medium.woff2'));

const { pages, missing, confirm, services } = buildSite(content, { drafts, version, suisse });

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await cp(join(root, 'assets'), join(out, 'assets'), { recursive: true });
await cp(join(root, 'assets/img/favicon.ico'), join(out, 'favicon.ico')).catch(() => {});

// --base=/acbroker-site — предпросмотр по адресу с подпапкой (GitHub Pages): ссылки от корня получают префикс,
// страницы закрыты от индексации. Для рабочего сайта не нужно.
const prefix = opt('base').replace(/\/$/, '');
const rebase = (s) =>
  prefix
    ? s
        .replace(/(href|src|action|data-src|data-dots|data-mod|poster)="\/(?!\/)/g, `$1="${prefix}/`)
        .replace(/url\((['"]?)\/(?!\/)/g, `url($1${prefix}/`)
        .replace(/"(lead|rates)":"\/api\//g, `"$1":"${prefix}/api/`)
        .replace(/<link rel="canonical"[^>]*>/, '<meta name="robots" content="noindex">')
    : s;
if (prefix) {
  const css = join(out, 'assets/css/site.css');
  await writeFile(css, rebase(await readFile(css, 'utf8')));
  await writeFile(join(out, '.nojekyll'), '');
}

for (const p of pages) {
  const file = p.path.endsWith('.html') ? join(out, p.path) : join(out, p.path, 'index.html');
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, rebase(typoHtml(p.html)));
}

const base = content.site.url.replace(/\/$/, '');
const today = new Date().toISOString().slice(0, 10);
const indexable = pages.filter((p) => !p.html.includes('name="robots" content="noindex"'));
await writeFile(
  join(out, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${indexable
    .map((p) => `  <url><loc>${base}${p.path}</loc><lastmod>${today}</lastmod></url>`)
    .join('\n')}\n</urlset>\n`
);
await writeFile(join(out, 'robots.txt'), drafts ? 'User-agent: *\nDisallow: /\n' : `User-agent: *\nDisallow: /spasibo/\nDisallow: /api/\n\nSitemap: ${base}/sitemap.xml\n`);

// Заголовки для Cloudflare Pages (на другом хостинге файл просто лежит и не мешает)
await writeFile(
  join(out, '_headers'),
  `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: SAMEORIGIN
  Permissions-Policy: camera=(), microphone=(), geolocation=()

/assets/fonts/*
  Cache-Control: public, max-age=31536000, immutable

/assets/css/*
  Cache-Control: public, max-age=31536000, immutable

/assets/js/*
  Cache-Control: public, max-age=31536000, immutable

/assets/vendor/*
  Cache-Control: public, max-age=2592000
`
);

if (php) {
  await mkdir(join(out, 'api'), { recursive: true });
  for (const f of await readdir(join(root, 'php'))) await cp(join(root, 'php', f), join(out, 'api', f));
  await writeFile(join(out, '.htaccess'), 'ErrorDocument 404 /404.html\nOptions -Indexes\n<Files "config.php">\n  Require all denied\n</Files>\n');
}

// Отчёт
const line = (s) => console.log(s);
line(`\nСобрано: ${out.replace(root + '/', '')}  (${pages.length} страниц, версия ${version}${drafts ? ', черновик' : ''}${php ? ', PHP' : ''})`);
line(`Услуги: ${services.map((s) => `${s.slug}${s.enabled ? '' : ' (выкл.)'}`).join(', ')}`);
if (missing.length) {
  line(`\nНе заполнено в content.json (на сайте скрыто):`);
  [...new Set(missing)].sort().forEach((m) => line(`  · ${m}`));
}
if (confirm.length) {
  line(`\nСогласовать с клиентом:`);
  [...new Set(confirm)].forEach((m) => line(`  · ${m}`));
}
const critical = ['contacts.whatsapp', 'contacts.phone'].filter((k) => missing.includes(k));
if (critical.length && !drafts) line(`\n⚠ Без ${critical.join(' и ')} кнопки связи ведут на форму. Заполните до запуска рекламы.`);
const a = content.analytics;
const an = [a.ga4 && 'GA4', a.ym && 'Метрика', a.mixpanel && 'Mixpanel', a.gads && 'Google Ads'].filter(Boolean);
line(`Шрифт: ${suisse ? 'Suisse Intl' : 'Inter Tight (запасной; Suisse Intl — после покупки лицензии, см. README)'}`);
line(`\nАналитика: ${an.length ? an.join(', ') : 'не подключена (заполните analytics в content.json)'}\n`);
