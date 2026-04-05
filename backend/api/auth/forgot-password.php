<?php

require_once __DIR__ . '/../../lib/bootstrap.php';
require_once __DIR__ . '/../../lib/mailer.php';

$data = get_request_data();
$email = normalize_email((string)($data['email'] ?? ''));

if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
  send_error('Please enter a valid email address.', 422);
}

$stmt = db()->prepare(
  'SELECT id, full_name, email, user_role, status
   FROM users
   WHERE email = :email
   LIMIT 1'
);
$stmt->execute([':email' => $email]);
$user = $stmt->fetch();

if (!$user || $user['status'] === 'blocked') {
  send_json(true, 'If the email exists, a password reset link has been sent.');
}

$pdo = db();
$pdo->prepare('UPDATE password_reset_tokens SET used_at = NOW() WHERE user_id = :user_id AND used_at IS NULL')
  ->execute([':user_id' => $user['id']]);

$rawToken = generate_token(32);
$tokenHash = hash_token($rawToken);
$expiresAt = add_minutes(app_config()['app']['reset_ttl_minutes']);

$pdo->prepare(
  'INSERT INTO password_reset_tokens (user_id, token_hash, expires_at, created_at)
   VALUES (:user_id, :token_hash, :expires_at, NOW())'
)->execute([
  ':user_id' => $user['id'],
  ':token_hash' => $tokenHash,
  ':expires_at' => $expiresAt
]);

send_password_reset_email([
  'full_name' => $user['full_name'],
  'email' => $user['email']
], $rawToken);

log_activity((int)$user['id'], $user['user_role'], 'auth', 'Password reset requested', "Reset email sent to {$user['email']}");

send_json(true, 'If the email exists, a password reset link has been sent.');
