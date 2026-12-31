<?php

require __DIR__.'/boot.php';

$sql = $argv[1] ?? '';
$result = str_starts_with(strtolower(ltrim($sql)), 'select') ? Illuminate\Support\Facades\DB::select($sql) : Illuminate\Support\Facades\DB::affectingStatement($sql);
echo json_encode($result);
