<?php

function generate_token(int $bytes = 32): string
{
  return bin2hex(random_bytes($bytes));
}

function hash_token(string $token): string
{
  return hash("sha256", $token);
}

function normalize_email(string $email): string
{
  return strtolower(trim($email));
}

function normalize_username(string $username): string
{
  return strtolower(trim($username));
}

function slugify(string $text): string
{
  $text = trim(mb_strtolower($text));
  $text = preg_replace('/[^a-z0-9]+/u', '-', $text) ?? '';
  $text = trim($text, '-');

  return $text !== '' ? $text : generate_token(4);
}
