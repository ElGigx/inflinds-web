<?php

$root = getenv('MEREZ_BACKEND_DIR');
if (! $root || ! is_file($root.'/vendor/autoload.php')) {
    fwrite(STDERR, "refusing: MEREZ_BACKEND_DIR is not a backend checkout\n");
    exit(1);
}
require $root.'/vendor/autoload.php';
$app = require $root.'/bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
$connection = config('database.connections.'.config('database.default'));
if (($connection['database'] ?? '') !== 'merez_client_panel_qa' || ($connection['host'] ?? '') !== '127.0.0.1') {
    fwrite(STDERR, "refusing: only the local QA database is allowed\n");
    exit(1);
}
if ($clock = (string) getenv('QA_NOW')) {
    Illuminate\Support\Carbon::setTestNow(Illuminate\Support\Carbon::parse($clock)->utc());
}
Illuminate\Support\Facades\Http::preventStrayRequests();
Illuminate\Support\Facades\Http::fake(fn () => Illuminate\Support\Facades\Http::response(['data' => []], 200));

return $app;
