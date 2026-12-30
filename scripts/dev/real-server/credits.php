<?php

require __DIR__.'/boot.php';

app(App\Services\CreditLedger::class)->topUp(App\Models\Site::where('slug', 'certifica-muestra')->firstOrFail(), 200);
