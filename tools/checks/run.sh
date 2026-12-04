#!/usr/bin/env bash
# Все проверки разом: bash tools/checks/run.sh  (нужны Node 18+, Python 3 и Playwright с Chromium)
# Собирает рабочую, черновую и тестовые версии, поднимает их на локальных портах и гоняет:
#   lead.test.mjs      — обработчик заявок и парсер курсов (Cloudflare Functions)
#   e2e.cjs / e2e2.cjs — заголовок по utm_term, статус, калькулятор, форма, метки (G)/(Я), WhatsApp
#   an.cjs             — GA4 / Google Ads / Метрика / Mixpanel с тестовыми ID, телефон не утекает в события
#   overflow.cjs       — нет горизонтальной прокрутки и обрезанных кнопок на 9 страницах × 11 ширин
#   header-status.cjs  — шапка помещается при всех вариантах статуса «на связи»
#   barba.cjs          — после переходов без перезагрузки работают калькулятор, форма, метки (G)/(Я), head и page_view
set -e
cd "$(dirname "$0")/../.."
C=tools/checks
node build.mjs >/dev/null
node build.mjs --drafts >/dev/null
node build.mjs --content=$C/content.test.json --out=.checks/test >/dev/null
node build.mjs --content=$C/content.test2.json --out=.checks/test2 >/dev/null
node build.mjs --content=$C/content.full.json --out=.checks/full >/dev/null
node build.mjs --content=$C/content.full-static.json --out=.checks/fullst >/dev/null
PIDS=""
serve() { python3 -m http.server "$1" --directory "$2" >/dev/null 2>&1 & PIDS="$PIDS $!"; }
serve 8811 dist-drafts; serve 8092 dist; serve 8814 .checks/test; serve 8815 .checks/test2; serve 8094 .checks/full; serve 8095 .checks/fullst
trap 'kill $PIDS 2>/dev/null' EXIT
for p in 8811 8092 8814 8815 8094 8095; do for i in $(seq 1 30); do curl -s -o /dev/null "localhost:$p/" && break; sleep 0.2; done; done
echo "== functions"; node $C/lead.test.mjs
echo "== e2e (черновик)"; node $C/e2e.cjs
echo "== e2e (с WhatsApp)"; node $C/e2e2.cjs
echo "== аналитика"; node $C/an.cjs
echo "== переполнение"; node $C/overflow.cjs
echo "== статус в шапке"; node $C/header-status.cjs
echo "== переходы Barba"; node $C/barba.cjs
