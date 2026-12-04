<?php
// Скопируйте в config.php (в той же папке api/) и заполните. config.php закрыт от чтения через .htaccess.
return [
    // Бот: создать у @BotFather, добавить в чат брокеров, chat_id узнать через getUpdates
    'telegram_bot_token' => '',
    'telegram_chat_id' => '',
    // Почта для копии заявок (через mail() хостинга; может попадать в спам — Telegram надёжнее)
    'notify_email' => '',
    'mail_from' => '',
    // Файл-журнал заявок вне публичной папки, например: __DIR__ . '/../../leads.jsonl'
    'log_file' => '',
];
