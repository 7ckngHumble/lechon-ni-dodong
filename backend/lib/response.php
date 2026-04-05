<?php

function send_json(bool $success, string $message, array $data = [], int $status = 200): void
{
  http_response_code($status);
  header("Content-Type: application/json; charset=utf-8");

  echo json_encode([
    "success" => $success,
    "message" => $message,
    "data" => $data
  ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  exit;
}

function send_error(string $message, int $status = 400, array $data = []): void
{
  send_json(false, $message, $data, $status);
}
