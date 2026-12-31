<?php

require __DIR__.'/boot.php';

$site = App\Models\Site::where('slug', 'taller-ejemplo')->firstOrFail();
$lead = App\Models\Lead::where('site_id', $site->id)->firstOrFail();
$quote = Modules\Quotes\Models\Quote::forceCreate(['site_id' => $site->id, 'lead_id' => $lead->id, 'customer_name' => $lead->name, 'customer_email' => $lead->email, 'valid_for_days' => 1]);
$quote->items()->create(['description' => 'Trabajo de muestra', 'quantity' => 1, 'unit_price' => 50000, 'subtotal' => 50000]);
$quote->forceFill(['status' => 'confirmed', 'number' => 'QA-'.$quote->id, 'expires_at' => App\Support\LocalDate::today($site), 'subtotal' => 50000, 'total' => 50000])->save();
echo $quote->id;
