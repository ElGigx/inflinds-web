<?php

use App\Models\{Lead, Module, PartnerConnection, ProviderProfile, Site, SiteFile, SiteIntegration, User};
use App\Services\{CreditLedger, MediaUsage};
use Illuminate\Support\Facades\{DB, Hash, Storage};
use Modules\Catalog\Models\OfferItem;

$app = require __DIR__.'/boot.php';

(new Database\Seeders\PlansModulesSeeder)->setContainer($app)->__invoke();

$enable = function (Site $site, string ...$modules) {
    foreach ($modules as $key) {
        $site->modules()->syncWithoutDetaching([Module::firstOrCreate(['key' => $key], ['name' => $key])->id => ['is_enabled' => true, 'source' => 'extra']]);
    }
};
$person = fn (string $name, string $email) => User::factory()->customer()->create(['name' => $name, 'email' => $email, 'password' => Hash::make(getenv('QA_PASSWORD'))]);

$partner = Site::create(['name' => 'Proveedor de prueba', 'slug' => 'proveedor-prueba', 'is_active' => true]);
ProviderProfile::create(['site_id' => $partner->id, 'is_listed' => false, 'kind' => 'services', 'partner_kind' => 'studio', 'portal_url' => 'http://localhost:3396/account']);
$enable($partner, 'cobros', 'pedidos', 'crm');
$partner->users()->attach($person('Persona Proveedora', 'proveedor@example.test')->id, ['role' => 'owner']);

$wompi = ['mode' => 'test', 'test' => ['public_key' => 'pub_test_local', 'private_key' => 'prv_test_local', 'integrity_secret' => 'int_test_local', 'events_secret' => 'evt_test_local']];
$collector = Site::create(['name' => 'Merez', 'slug' => 'merez', 'is_active' => true]);
$enable($collector, 'cobros', 'pedidos');
OfferItem::create(['site_id' => $collector->id, 'type' => 'service', 'name' => 'Recarga de créditos', 'slug' => 'recarga-de-creditos', 'price' => 0, 'is_active' => true]);
SiteIntegration::create(['site_id' => $collector->id, 'app_key' => 'wompi', 'is_enabled' => true, 'config' => $wompi]);
SiteIntegration::create(['site_id' => $partner->id, 'app_key' => 'wompi', 'is_enabled' => true, 'config' => $wompi]);

$business = function (string $name, string $slug, User $owner, array $modules) use ($partner, $enable) {
    $site = Site::create(['name' => $name, 'slug' => $slug, 'is_active' => true]);
    $site->users()->attach($owner->id, ['role' => 'owner']);
    $lead = Lead::create(['site_id' => $partner->id, 'type' => 'contact', 'name' => $name, 'email' => "{$slug}@example.test"]);
    PartnerConnection::create(['partner_site_id' => $partner->id, 'client_site_id' => $site->id, 'status' => PartnerConnection::STATUS_ACTIVE, 'can_operate' => false, 'accepted_at' => now(), 'lead_id' => $lead->id]);
    $enable($site, ...$modules);

    return $site;
};
$join = fn (Site $site, User $user, array $permissions) => $site->users()->attach($user->id, ['role' => 'member', 'permissions' => json_encode($permissions)]);

$ana = $person('Ana Prueba', 'duena@example.test');
$beto = $person('Beto Prueba', 'certificados@example.test');

$a = $business('Taller Ejemplo', 'taller-ejemplo', $ana, ['crm', 'cotizaciones', 'inventory']);
$b = $business('Certifica Muestra', 'certifica-muestra', $beto, ['certificaciones']);
$c = $business('Cubiertas Modelo', 'cubiertas-modelo', $ana, ['crm']);
$join($a, $person('Carla Prueba', 'vendedora@example.test'), ['crm' => 'write', 'cotizaciones' => 'write']);
$join($b, $person('Darío Prueba', 'auxiliar@example.test'), ['certificaciones' => 'write']);
$join($c, $person('Elsa Prueba', 'recepcion@example.test'), ['crm' => 'read']);

app(CreditLedger::class)->topUp($a->fresh(), 500);

foreach (['Silla de muestra', 'Mesa de muestra', 'Lámpara de muestra'] as $i => $name) {
    OfferItem::create(['site_id' => $a->id, 'type' => 'product', 'name' => $name, 'slug' => 'producto-'.$i, 'price' => 90000 + $i * 30000, 'is_active' => true]);
}

$image = function (int $r, int $g, int $b) {
    $im = imagecreatetruecolor(320, 240);
    for ($y = 0; $y < 240; $y++) {
        imageline($im, 0, $y, 320, $y, imagecolorallocate($im, max(0, $r - intdiv($y, 3)), max(0, $g - intdiv($y, 4)), max(0, $b - intdiv($y, 5))));
    }
    ob_start();
    imagejpeg($im);

    return ob_get_clean();
};
$pdf = "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n";
foreach ([$a, $c] as $site) {
    $lead = Lead::forceCreate(['site_id' => $site->id, 'type' => 'quote', 'name' => 'Persona interesada', 'phone' => '3000000001', 'email' => 'interesada@example.test', 'form_data' => ['service' => 'Cubierta', 'place' => 'Centro', 'whatsapp' => '+573000000005']]);
    Lead::forceCreate(['site_id' => $site->id, 'type' => 'contact', 'name' => 'Otra persona', 'phone' => '3000000002']);
    foreach (['frente.jpg' => ['image/jpeg', $image(200, 140, 90)], 'lado.jpg' => ['image/jpeg', $image(90, 150, 200)], 'plano.pdf' => ['application/pdf', $pdf]] as $name => [$mime, $bytes]) {
        $path = "sitios/{$site->id}/quotes/{$name}";
        Storage::disk('local')->put($path, $bytes);
        SiteFile::forceCreate(['site_id' => $site->id, 'disk' => 'local', 'path' => $path, 'name' => $name, 'mime' => $mime, 'bytes' => strlen($bytes), 'origin' => MediaUsage::ORIGIN_PUBLIC, 'subject_type' => SiteFile::SUBJECT_LEAD, 'subject_id' => $lead->id]);
    }
}
echo json_encode(['partner' => $partner->id, 'taller' => $a->id, 'certifica' => $b->id, 'cubiertas' => $c->id]), "\n";

$plan = App\Models\Plan::where('price_cop', '>', 0)->orderByDesc('price_cop')->value('id');
foreach ([$a, $b, $c] as $site) {
    $site->forceFill(['plan_id' => $plan, 'plan_ends_at' => now()->addYear(), 'on_trial' => false])->save();
}
foreach (['Nuevo', 'En conversación', 'Ganado'] as $position => $name) {
    foreach ([$a, $c] as $site) {
        $site->pipelineStages()->forceCreate(['site_id' => $site->id, 'name' => $name, 'position' => $position + 1]);
    }
}
Modules\Certifications\Models\Issuer::forceCreate(['site_id' => $b->id, 'name' => 'Escuela de muestra', 'nit' => '900000000']);
app(CreditLedger::class)->topUp($b->fresh(), 500);

$page = function (string ...$lines) {
    $body = 'BT /F1 22 Tf 40 340 Td 30 TL';
    foreach ($lines as $line) {
        $body .= ' ('.iconv('UTF-8', 'Windows-1252', $line).') Tj T*';
    }
    $body .= ' ET';
    $objects = ['<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[3 0 R]/Count 1>>', '<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 400]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>', '<</Length '.strlen($body).">>\nstream\n{$body}\nendstream", '<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>'];
    $out = "%PDF-1.4\n";
    $at = [];
    foreach ($objects as $i => $object) {
        $at[] = strlen($out);
        $out .= ($i + 1)." 0 obj\n{$object}\nendobj\n";
    }
    $start = strlen($out);
    $out .= "xref\n0 ".(count($objects) + 1)."\n0000000000 65535 f \n".implode('', array_map(fn ($offset) => sprintf("%010d 00000 n \n", $offset), $at));

    return $out.'trailer<</Size '.(count($objects) + 1)."/Root 1 0 R>>\nstartxref\n{$start}\n%%EOF\n";
};
foreach (['Curso de alturas' => 'Persona de muestra', 'Curso de soldadura' => 'Otra persona de muestra'] as $course => $who) {
    $path = "sitios/{$b->id}/certificados/".Illuminate\Support\Str::slug($course).'.pdf';
    Storage::disk('local')->put($path, $bytes = $page('CERTIFICADO', $course, $who));
    $file = SiteFile::forceCreate(['site_id' => $b->id, 'disk' => 'local', 'path' => $path, 'name' => basename($path), 'mime' => 'application/pdf', 'bytes' => strlen($bytes)]);
    Modules\Certifications\Models\Certificate::forceCreate(['site_id' => $b->id, 'source' => 'uploaded', 'file_id' => $file->id, 'document_number' => 'M-'.$file->id, 'recipient_name' => $who, 'achievement_name' => $course, 'issued_at' => now()->subDays(10)->toDateString(), 'access_code' => 'MUESTRA'.$file->id, 'verification_token' => Illuminate\Support\Str::random(40)]);
}
$sample = Modules\Quotes\Models\Quote::forceCreate(['site_id' => $a->id, 'customer_name' => 'Persona interesada', 'valid_for_days' => 15]);
$sample->items()->create(['description' => 'Cubierta de muestra', 'quantity' => 1, 'unit_price' => 350000, 'subtotal' => 350000]);
$sample->forceFill(['status' => 'confirmed', 'number' => 'MUESTRA-'.$sample->id, 'subtotal' => 350000, 'total' => 350000])->save();
