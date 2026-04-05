<?php

require_once __DIR__ . '/../lib/bootstrap.php';

$user = require_auth();

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
  send_error('Method not allowed.', 405);
}

if (!isset($_FILES['file'])) {
  send_error('No file uploaded.', 422);
}

$file = $_FILES['file'];

if (!empty($file['error'])) {
  send_error('Upload failed.', 400);
}

$maxSize = 5 * 1024 * 1024; // 5MB
if ($file['size'] > $maxSize) {
  send_error('File is too large. Max 5MB.', 422);
}

$allowed = [
  'image/jpeg' => 'jpg',
  'image/png' => 'png',
  'image/webp' => 'webp'
];

$kind = trim((string)($_POST['kind'] ?? $_GET['kind'] ?? 'product'));
if (!in_array($kind, ['product', 'profile'], true)) {
  send_error('Invalid upload type.', 422);
}

if ($kind === 'product' && !in_array($user['user_role'], ['admin', 'staff'], true)) {
  send_error('Forbidden', 403);
}

$finfo = new finfo(FILEINFO_MIME_TYPE);
$mime = $finfo->file($file['tmp_name']);

if (!isset($allowed[$mime])) {
  send_error('Only JPG, PNG, or WEBP images are allowed.', 422);
}

$ext = $allowed[$mime];
$subDir = $kind === 'profile' ? 'profiles' : 'products';
$targetDir = __DIR__ . '/../uploads/' . $subDir;
if (!is_dir($targetDir)) {
  mkdir($targetDir, 0755, true);
}

$filename = bin2hex(random_bytes(16)) . '.' . $ext;
$targetPath = $targetDir . '/' . $filename;

if (!move_uploaded_file($file['tmp_name'], $targetPath)) {
  send_error('Unable to save file.', 500);
}

$baseUrl = rtrim(app_config()['app']['base_url'], '/');
$url = $baseUrl . '/uploads/' . $subDir . '/' . $filename;

log_activity(
  (int)$user['user_id'],
  $user['user_role'],
  $kind === 'profile' ? 'profile' : 'product',
  'Image uploaded',
  $kind === 'profile' ? 'Uploaded profile image' : 'Uploaded product image'
);

send_json(true, 'Image uploaded.', [
  'url' => $url
]);
