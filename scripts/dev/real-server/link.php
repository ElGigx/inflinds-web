<?php

require __DIR__.'/boot.php';

$partner = App\Models\Site::where('slug', 'proveedor-prueba')->firstOrFail();
$out = [];
foreach (array_slice($argv, 1) as $who) {
    $token = Illuminate\Support\Str::random(48);
    App\Models\PortalLoginLink::forceCreate(['partner_site_id' => $partner->id, 'user_id' => App\Models\User::where('email', $who.'@example.test')->firstOrFail()->id, 'token_hash' => hash('sha256', $token), 'expires_at' => now()->addHour()]);
    $out[$who] = $token;
}
echo json_encode($out);
