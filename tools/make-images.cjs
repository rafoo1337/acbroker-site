// Генерация og.png, apple-touch-icon.png, logo.png и favicon.ico из HTML (нужен Playwright).
// Запуск: node tools/make-images.cjs
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const font = 'file://' + path.join(root, 'assets/fonts');
const mark = fs.readFileSync(path.join(root, 'assets/img/favicon.svg'), 'utf8');
const css = `@font-face{font-family:Onest;font-weight:100 900;src:url(${font}/inter-tight/inter-tight-cyrillic-wght-normal.woff2)}@font-face{font-family:Onest;font-weight:100 900;src:url(${font}/inter-tight/inter-tight-latin-wght-normal.woff2);unicode-range:U+0000-00FF}@font-face{font-family:Onest;font-weight:100 900;src:url(${font}/inter-tight/inter-tight-latin-ext-wght-normal.woff2);unicode-range:U+20A0-20C0}*{margin:0;box-sizing:border-box}body{font-family:Onest;-webkit-font-smoothing:antialiased}`;
const og = `<html><head><style>${css}
body{width:1200px;height:630px;background:#F6F4EF;position:relative;overflow:hidden;color:#0F1E33}
.l{position:absolute;inset:0}.l path{fill:none;stroke:#D5CFC2;stroke-width:1.4}.l .t{stroke:#B9C2CF;stroke-width:3;stroke-dasharray:1.5 16;stroke-linecap:round}
.c{position:absolute;left:72px;top:72px;width:640px}
.lg{display:flex;align-items:center;gap:14px;font-size:30px;font-weight:650;letter-spacing:-.02em}.lg svg{width:56px;height:56px}
h1{font-size:72px;line-height:1.02;letter-spacing:-.04em;font-weight:600;margin-top:64px}
p{font-size:26px;line-height:1.4;color:#2C3746;margin-top:26px;max-width:560px}
.card{position:absolute;right:72px;top:118px;width:380px;background:#fff;border:1px solid #E4DFD4;border-radius:26px;padding:28px;box-shadow:0 30px 60px -24px rgba(15,30,51,.3)}
.k{font-size:17px;color:#687384}.v{font-size:44px;font-weight:650;letter-spacing:-.03em;margin-top:6px}
.bar{display:flex;gap:4px;height:12px;border-radius:99px;overflow:hidden;margin:20px 0}.bar i{display:block;height:100%}
.r{display:flex;justify-content:space-between;font-size:18px;color:#687384;margin-top:8px}.r b{color:#0F1E33}
.wa{margin-top:24px;height:58px;border-radius:99px;background:#0E8445;color:#fff;font-size:19px;font-weight:600;display:flex;align-items:center;justify-content:center;gap:10px}
.st{position:absolute;left:72px;bottom:64px;display:flex;align-items:center;gap:10px;font-size:20px;font-weight:600;color:#0A6234;background:#E2F3E9;padding:12px 20px;border-radius:99px}.st i{width:11px;height:11px;border-radius:50%;background:#16A35A}
</style></head><body>
<svg class="l" viewBox="0 0 1200 630" preserveAspectRatio="none"><path d="M-20 120 C 300 90, 560 230, 900 300 S 1180 330, 1240 320"/><path d="M-20 300 C 360 320, 620 300, 900 320 S 1180 340, 1240 345"/><path d="M-20 520 C 320 540, 600 420, 900 340 S 1180 360, 1240 370"/><path class="t" d="M-20 120 C 300 90, 560 230, 900 300 S 1180 330, 1240 320"/><path class="t" d="M-20 520 C 320 540, 600 420, 900 340 S 1180 360, 1240 370"/></svg>
<div class="c"><div class="lg">${mark}AcBroker</div><h1>Таможенный брокер в Алматы</h1><p>Проверим документы, посчитаем платежи, подадим декларацию. Всё в WhatsApp.</p></div>
<div class="card"><div class="k">Платежи в бюджет, ориентир</div><div class="v">≈ 1 203 150 ₸</div><div class="bar"><i style="width:22%;background:#14335E"></i><i style="width:75%;background:#EFA23A"></i><i style="width:3%;background:#B9C2CF"></i></div><div class="r"><span>Пошлина</span><b>270 000 ₸</b></div><div class="r"><span>НДС 16%</span><b>907 200 ₸</b></div><div class="wa">Точный расчёт в WhatsApp</div></div>
<div class="st"><i></i>Ответ брокера в WhatsApp</div>
</body></html>`;
const icon = (size, pad) => `<html><head><style>${css}body{width:${size}px;height:${size}px;background:${pad ? '#F6F4EF' : 'transparent'};display:grid;place-items:center}svg{width:${size - pad * 2}px;height:${size - pad * 2}px}</style></head><body>${mark}</body></html>`;
(async () => {
  const b = await chromium.launch();
  const shot = async (html, w, h, out, transparent = false) => {
    const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const f = path.join(root, 'tools', '.tmp.html');
    fs.writeFileSync(f, html);
    await p.goto('file://' + f, { waitUntil: 'load' });
    fs.unlinkSync(f);
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: out, omitBackground: transparent });
    await p.close();
  };
  await shot(og, 1200, 630, path.join(root, 'assets/img/og.png'));
  await shot(icon(180, 0).replace('transparent', '#14335E'), 180, 180, path.join(root, 'assets/img/apple-touch-icon.png'));
  await shot(icon(512, 0), 512, 512, path.join(root, 'assets/img/logo.png'), true);
  const tmp = path.join(root, 'assets/img/.f32.png');
  await shot(icon(32, 0), 32, 32, tmp, true);
  // ICO с одним PNG внутри
  const png = fs.readFileSync(tmp);
  const head = Buffer.alloc(22);
  head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(1, 4);
  head.writeUInt8(32, 6); head.writeUInt8(32, 7); head.writeUInt8(0, 8); head.writeUInt8(0, 9);
  head.writeUInt16LE(1, 10); head.writeUInt16LE(32, 12); head.writeUInt32LE(png.length, 14); head.writeUInt32LE(22, 18);
  fs.writeFileSync(path.join(root, 'assets/img/favicon.ico'), Buffer.concat([head, png]));
  fs.unlinkSync(tmp);
  await b.close();
  console.log('ok');
})();
