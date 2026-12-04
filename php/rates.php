<?php
// Курсы Нацбанка РК для калькулятора на хостинге с PHP. Кеш в файле на 3 часа.
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');

$cache = sys_get_temp_dir() . '/ab_rates.json';
if (is_file($cache) && filemtime($cache) > time() - 3 * 3600) {
    header('Cache-Control: public, max-age=3600');
    readfile($cache);
    exit;
}

$want = ['USD', 'CNY', 'EUR', 'RUB'];
$now = new DateTime('now', new DateTimeZone('Asia/Almaty'));
for ($back = 0; $back < 6; $back++) {
    $d = (clone $now)->modify("-$back day")->format('d.m.Y');
    $ctx = stream_context_create(['http' => ['timeout' => 8]]);
    $xml = @file_get_contents("https://nationalbank.kz/rss/get_rates.cfm?fdate=$d", false, $ctx);
    if (!$xml) continue;
    $rates = [];
    if (preg_match_all('#<item>(.*?)</item>#s', $xml, $items)) {
        foreach ($items[1] as $it) {
            preg_match('#<title>\s*(.*?)\s*</title>#', $it, $t);
            preg_match('#<description>\s*(.*?)\s*</description>#', $it, $v);
            preg_match('#<quant>\s*(.*?)\s*</quant>#', $it, $q);
            $code = strtoupper($t[1] ?? '');
            if (!in_array($code, $want, true)) continue;
            $val = (float)str_replace(',', '.', $v[1] ?? '0');
            $quant = (float)str_replace(',', '.', $q[1] ?? '1') ?: 1.0;
            if ($val > 0) $rates[$code] = round($val / $quant, 4);
        }
    }
    if ($rates) {
        $out = json_encode(['date' => $d, 'source' => 'nationalbank.kz', 'rates' => $rates]);
        @file_put_contents($cache, $out);
        header('Cache-Control: public, max-age=3600');
        echo $out;
        exit;
    }
}
http_response_code(502);
echo json_encode(['rates' => new stdClass()]);
