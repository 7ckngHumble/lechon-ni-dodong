<?php

require_once __DIR__ . '/../../lib/bootstrap.php';

$token = trim((string)($_GET['token'] ?? ''));

if ($token === '') {
  send_error('Missing verification token.', 422);
}

$tokenHash = hash_token($token);
$pdo = db();

$stmt = $pdo->prepare(
  'SELECT evt.id, evt.user_id, evt.expires_at, evt.used_at, u.email, u.full_name, u.user_role
   FROM email_verification_tokens evt
   JOIN users u ON u.id = evt.user_id
   WHERE evt.token_hash = :token_hash
   LIMIT 1'
);
$stmt->execute([':token_hash' => $tokenHash]);
$row = $stmt->fetch();

if (!$row) {
  send_error('Verification link is invalid.', 400);
}

if ($row['used_at'] !== null) {
  header('Location: ' . app_config()['app']['frontend_url'] . '/?verified=already');
  exit;
}

if (strtotime($row['expires_at']) < time()) {
  send_error('Verification link has expired. Please request a new one.', 400);
}

$pdo->beginTransaction();
try {
  $pdo->prepare(
    'UPDATE users
     SET email_verified_at = NOW(),
         status = "active",
         updated_at = NOW()
     WHERE id = :user_id'
  )->execute([':user_id' => $row['user_id']]);

  $pdo->prepare(
    'UPDATE email_verification_tokens
     SET used_at = NOW()
     WHERE id = :id'
  )->execute([':id' => $row['id']]);

  $pdo->commit();

  log_activity((int)$row['user_id'], $row['user_role'], 'auth', 'Email verified', "Verified email {$row['email']}");

  header('Location: ' . app_config()['app']['frontend_url'] . '/?verified=1');
  exit;
} catch (Throwable $e) {
  if ($pdo->inTransaction()) {
    $pdo->rollBack();
  }
  send_error('Unable to verify account at this time.', 500);
}
