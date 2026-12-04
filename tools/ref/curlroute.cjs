// Отдаёт браузеру ответы, скачанные через curl (браузер напрямую через прокси получает 502)
const { execFile } = require('child_process');
const crypto = require('crypto'); const fs = require('fs'); const path = require('path');
const CACHE = path.join(__dirname, '.cache'); fs.mkdirSync(CACHE, { recursive: true });
function curl(url, headers) {
  const key = crypto.createHash('sha1').update(url).digest('hex');
  const bf = path.join(CACHE, key + '.body'), hf = path.join(CACHE, key + '.hdr');
  if (fs.existsSync(bf) && fs.existsSync(hf)) return Promise.resolve({ body: fs.readFileSync(bf), hdr: fs.readFileSync(hf, 'utf8') });
  return new Promise((res) => {
    const args = ['-sS', '--compressed', '-L', '--max-time', '40', '-D', hf, '-o', bf, '-A', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'];
    if (headers && headers.referer) args.push('-e', headers.referer);
    args.push(url);
    execFile('curl', args, () => { try { res({ body: fs.readFileSync(bf), hdr: fs.readFileSync(hf, 'utf8') }); } catch (e) { res(null); } });
  });
}
module.exports = async function install(ctx, allow) {
  await ctx.route('**/*', async (route) => {
    const req = route.request(); const url = req.url();
    if (req.method() !== 'GET' || !allow.some(h => new URL(url).hostname.endsWith(h))) return route.abort();
    const r = await curl(url, req.headers());
    if (!r) return route.abort();
    const blocks = r.hdr.trim().split(/\r?\n\r?\n/); const last = blocks[blocks.length - 1].split(/\r?\n/);
    const status = +((last[0].match(/\s(\d{3})/) || [])[1] || 200);
    const headers = {}; last.slice(1).forEach(l => { const i = l.indexOf(':'); if (i > 0) { const k = l.slice(0, i).trim().toLowerCase(); if (!['content-encoding', 'content-length', 'transfer-encoding', 'content-security-policy', 'set-cookie'].includes(k)) headers[k] = l.slice(i + 1).trim(); } });
    await route.fulfill({ status, headers, body: r.body });
  });
};
