<?php
// Приём заявок на обычном хостинге с PHP (если сайт не на Cloudflare Pages).
// Собирается командой: node build.mjs --php  → файл попадает в dist/api/lead.php
// Настройки — в config.php рядом (скопируйте config.sample.php и заполните).
declare(strict_types=1);

$config = is_file(__DIR__ . '/config.php') ? require __DIR__ . '/config.php' : [];
$wantsJson = str_contains($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json');

function reply(bool $ok, int $status = 200, string $msg = ''): never {
    global $wantsJson;
    if ($wantsJson) {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: no-store');
        echo json_encode(['ok' => $ok, 'message' => $msg], JSON_UNESCAPED_UNICODE);
    } else {
        header('Location: ' . ($ok ? '/spasibo/' : '/#kontakty'), true, 303);
    }
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') reply(false, 405, 'Method not allowed');
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin && parse_url($origin, PHP_URL_HOST) !== ($_SERVER['HTTP_HOST'] ?? '')) reply(false, 403, 'Forbidden');

$get = fn(string $k, int $max = 500): string => mb_substr(trim((string)($_POST[$k] ?? '')), 0, $max);

if ($get('website') !== '') reply(true);
if ($get('elapsed') !== '' && (int)$get('elapsed') < 2) reply(true);

// Не больше 5 заявок с одного адреса за 10 минут
$ip = $_SERVER['REMOTE_ADDR'] ?? '';
$rlFile = sys_get_temp_dir() . '/ab_rl_' . md5($ip);
$hits = array_filter(is_file($rlFile) ? (array)json_decode((string)file_get_contents($rlFile), true) : [], fn($t) => $t > time() - 600);
if (count($hits) >= 5) reply(false, 429, 'Too many requests');
$hits[] = time();
@file_put_contents($rlFile, json_encode(array_values($hits)));

$lead = [
    'name' => $get('name', 80),
    'phone' => $get('phone', 24),
    'message' => $get('message', 2000),
    'page' => $get('page', 200),
    'headline' => $get('headline', 40),
    'calc' => $get('calc', 600),
    'ym_uid' => $get('ym_uid', 40),
];
if ($lead['name'] === '' || strlen(preg_replace('/\D/', '', $lead['phone'])) < 10) reply(false, 400, 'Name and phone are required');

$attr = json_decode($get('attr', 4000), true) ?: [];
$last = $attr['last'] ?? [];
$first = $attr['first'] ?? [];

$file = null;
if (!empty($_FILES['invoice']['tmp_name']) && is_uploaded_file($_FILES['invoice']['tmp_name'])) {
    $f = $_FILES['invoice'];
    if ($f['error'] === UPLOAD_ERR_OK && $f['size'] <= 10 * 1024 * 1024 && preg_match('/\.(pdf|jpe?g|png|heic|webp|xlsx?|docx?)$/i', $f['name'])) {
        $file = ['path' => $f['tmp_name'], 'name' => basename($f['name']), 'size' => (int)$f['size']];
    }
}

$sources = [
    'google_ads' => 'Google Ads', 'yandex_direct' => 'Яндекс Директ', 'google_organic' => 'Google, поиск',
    'yandex_organic' => 'Яндекс, поиск', '2gis' => '2ГИС', 'social' => 'Соцсети', 'referral' => 'Переход с сайта', 'direct' => 'Прямой заход',
];
$src = $sources[$last['source'] ?? ''] ?? ($last['source'] ?? 'неизвестно');
$time = (new DateTime('now', new DateTimeZone('Asia/Almaty')))->format('d.m, H:i');
$click = $last['gclid'] ?? $last['gbraid'] ?? $last['wbraid'] ?? '';

$lines = [
    "Новая заявка с сайта · $time", '',
    "Имя: {$lead['name']}",
    "Телефон: {$lead['phone']}",
    $lead['message'] !== '' ? "Груз: {$lead['message']}" : null,
    $file ? sprintf('Файл: %s (%d КБ)', $file['name'], round($file['size'] / 1024)) : null,
    $lead['calc'] !== '' ? "\nКалькулятор:\n{$lead['calc']}" : null,
    '',
    'Источник: ' . $src . (!empty($last['utm_campaign']) ? ' · кампания ' . $last['utm_campaign'] : ''),
    !empty($last['utm_term']) ? 'Ключ: ' . $last['utm_term'] : null,
    $click !== '' ? "gclid: $click" : null,
    !empty($last['yclid']) ? 'yclid: ' . $last['yclid'] : null,
    (!empty($first['source']) && $first['source'] !== ($last['source'] ?? '')) ? 'Первый заход: ' . ($sources[$first['source']] ?? $first['source']) : null,
    "Страница: {$lead['page']}" . ($lead['headline'] !== '' ? " (заголовок: {$lead['headline']})" : ''),
    $lead['ym_uid'] !== '' ? "Метрика ClientID: {$lead['ym_uid']}" : null,
];
$text = implode("\n", array_filter($lines, fn($l) => $l !== null));

$sent = false;

// Telegram
if (!empty($config['telegram_bot_token']) && !empty($config['telegram_chat_id'])) {
    $api = 'https://api.telegram.org/bot' . $config['telegram_bot_token'];
    $ch = curl_init("$api/sendMessage");
    curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 15,
        CURLOPT_POSTFIELDS => ['chat_id' => $config['telegram_chat_id'], 'text' => mb_substr($text, 0, 4000), 'disable_web_page_preview' => 'true']]);
    curl_exec($ch);
    $sent = curl_getinfo($ch, CURLINFO_HTTP_CODE) === 200 || $sent;
    curl_close($ch);
    if ($file) {
        $ch = curl_init("$api/sendDocument");
        curl_setopt_array($ch, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 30,
            CURLOPT_POSTFIELDS => ['chat_id' => $config['telegram_chat_id'], 'caption' => 'Файл к заявке выше', 'document' => new CURLFile($file['path'], '', $file['name'])]]);
        curl_exec($ch);
        curl_close($ch);
    }
}

// Почта через mail() хостинга
if (!empty($config['notify_email'])) {
    $subject = '=?UTF-8?B?' . base64_encode("Заявка с сайта: {$lead['name']}, {$lead['phone']}") . '?=';
    $from = $config['mail_from'] ?? ('no-reply@' . preg_replace('/^www\./', '', $_SERVER['HTTP_HOST'] ?? 'localhost'));
    $boundary = 'ab' . bin2hex(random_bytes(8));
    $headers = "From: $from\r\nMIME-Version: 1.0\r\nContent-Type: multipart/mixed; boundary=\"$boundary\"";
    $body = "--$boundary\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($text));
    if ($file) {
        $body .= "--$boundary\r\nContent-Type: application/octet-stream; name=\"=?UTF-8?B?" . base64_encode($file['name']) . "?=\"\r\nContent-Transfer-Encoding: base64\r\nContent-Disposition: attachment\r\n\r\n" . chunk_split(base64_encode((string)file_get_contents($file['path'])));
    }
    $body .= "--$boundary--";
    $sent = @mail($config['notify_email'], $subject, $body, $headers) || $sent;
}

// Копия в файл: заявка не потеряется, даже если Telegram и почта не сработали
if (!empty($config['log_file'])) {
    $ok = @file_put_contents($config['log_file'], json_encode(['at' => date('c'), 'lead' => $lead, 'attr' => $attr, 'file' => $file['name'] ?? ''], JSON_UNESCAPED_UNICODE) . "\n", FILE_APPEND | LOCK_EX);
    $sent = $ok !== false || $sent;
}

$sent ? reply(true) : reply(false, 503, 'Temporarily unavailable');
