<?php

$root = getenv('MEREZ_BACKEND_DIR');
if (getenv('DB_DATABASE') !== 'merez_client_panel_qa' || getenv('DB_HOST') !== '127.0.0.1') {
    http_response_code(500);
    exit('refusing: only the local QA database is allowed');
}
$uri = urldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?? '/');
if ($uri !== '/' && is_file($root.'/public'.$uri)) {
    return false;
}
define('LARAVEL_START', microtime(true));
require $root.'/vendor/autoload.php';
$app = require $root.'/bootstrap/app.php';
$app->booted(function ($app) {
    if ($clock = (string) getenv('QA_NOW')) {
        Illuminate\Support\Carbon::setTestNow(Illuminate\Support\Carbon::parse($clock)->utc());
    }
    Illuminate\Support\Facades\Http::preventStrayRequests();
    Illuminate\Support\Facades\Http::fake(function ($request) {
        error_log('FAKE '.$request->method().' '.$request->url());

        if (preg_match('#/transactions/([\w-]+)$#', $request->url(), $match) && is_file($file = getenv('REAL_SERVER_WORK').'/tx/'.$match[1].'.json')) {
            return Illuminate\Support\Facades\Http::response(['data' => json_decode(file_get_contents($file), true)], 200);
        }

        if (str_contains($request->url(), '/audio/transcriptions')) {
            return Illuminate\Support\Facades\Http::response(['text' => 'Nota de voz simulada'], 200);
        }

        return Illuminate\Support\Facades\Http::response(['data' => []], 200);
    });
    config(['portal_assistant.enabled' => true]);
    $app->bind(App\Ai\SitePlanner::class, fn ($app) => new class($app->make(App\Services\AiManifest::class)) extends App\Ai\SitePlanner
    {
        public function options(): array
        {
            return [];
        }

        public function plan(App\Ai\SiteContext $context, string $message, array $history = [], string $capabilities = '', string $threadSummary = '', array $observed = []): App\Ai\AiPlan
        {
            $steps = preg_match('/(crea|anota)/iu', $message) ? [['id' => 'p1', 'tool' => 'crm.create_lead', 'arguments' => ['name' => 'Rosa de prueba', 'phone' => '3000000009']]] : [];

            if (preg_match('/cotizaci/iu', $message)) {
                $steps = [['id' => 'p1', 'tool' => 'quotes.search', 'arguments' => ['query' => 'Persona']]];
            }

            if (preg_match('/certificado/iu', $message)) {
                $steps = [['id' => 'p1', 'tool' => 'certifications.list', 'arguments' => []]];
            }

            return App\Ai\AiPlan::fromArray(['steps' => $steps], (string) Illuminate\Support\Str::uuid());
        }

        public function portalReply(App\Ai\SiteContext $context, string $message, array $outcomes, array $history = [], string $capabilities = '', string $threadSummary = ''): string
        {
            $seen = array_column($outcomes, 'outcome');

            return match (true) {
                $outcomes === [] => 'Respuesta simulada.',
                in_array('rejected', $seen, true) => 'No tienes acceso a eso en este negocio. Pídeselo al dueño.',
                in_array('proposed', $seen, true) => 'Dejé la propuesta lista para que la confirmes.',
                default => 'Esto encontré.',
            };
        }

        public function summarize(App\Ai\SiteContext $context, string $prior, array $turns): string
        {
            return 'Resumen.';
        }
    });
});
$app->handleRequest(Illuminate\Http\Request::capture());
