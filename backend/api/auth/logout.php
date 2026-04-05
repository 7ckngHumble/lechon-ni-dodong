<?php

require_once __DIR__ . '/../../lib/bootstrap.php';

$token = authorization_bearer_token();
if ($token) {
  revoke_api_token($token);
}

send_json(true, 'Logged out successfully.');
