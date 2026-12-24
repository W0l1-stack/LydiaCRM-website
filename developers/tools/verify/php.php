<?php
// $rawBody comes from file_get_contents('php://input').
function isGenuine(string $rawBody, string $timestamp, string $signature): bool
{
    if (!ctype_digit($timestamp) || abs(time() - (int) $timestamp) > 300) {
        return false;
    }
    $digest = hash_hmac('sha256', $timestamp . '.' . $rawBody, getenv('LYDIA_SIGNING_SECRET'));
    return hash_equals('sha256=' . $digest, $signature);
}
