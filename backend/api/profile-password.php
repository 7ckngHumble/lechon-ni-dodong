<?php

require_once __DIR__ . '/../lib/bootstrap.php';

$user = require_auth();
$data = get_request_data();

$currentPassword = (string)($data['currentPassword'] ?? $data['current_password'] ?? '');
$newPassword = (string)($data['newPassword'] ?? $data['new_password'] ?? '');
$confirmPassword = (string)($data['confirmPassword'] ?? $data['confirm_password'] ?? '');

if ($currentPassword === '' || $newPassword === '' || $confirmPassword === '') {
  send_error('All password fields are required.', 422);
}

if ($newPassword !== $confirmPassword) {
  send_error('New password and confirm password do not match.', 422);
}

if (strlen($newPassword) < 8) {
  send_error('New password must be at least 8 characters long.', 422);
}

$stmt = db()->prepare('SELECT id, password_hash FROM users WHERE id = :id LIMIT 1');
$stmt->execute([':id' => $user['user_id']]);
$currentUser = $stmt->fetch();

if (!$currentUser || !password_verify($currentPassword, $currentUser['password_hash'])) {
  send_error('Current password is incorrect.', 401);
}

$pdo = db();
$pdo->beginTransaction();

try {
  $pdo->prepare(
    'UPDATE users
     SET password_hash = :password_hash,
         updated_at = NOW()
     WHERE id = :id'
  )->execute([
    ':password_hash' => password_hash($newPassword, PASSWORD_DEFAULT),
    ':id' => $currentUser['id']
  ]);

  $pdo->prepare(
    'UPDATE api_tokens
     SET revoked_at = NOW()
     WHERE user_id = :user_id AND revoked_at IS NULL'
  )->execute([':user_id' => $currentUser['id']]);

  $pdo->commit();

  log_activity((int)$currentUser['id'], $user['user_role'], 'auth', 'Password changed', 'Password updated successfully');

  send_json(true, 'Password changed successfully. Please log in again.', [
    'require_relogin' => true
  ]);
} catch (Throwable $e) {
  if ($pdo->inTransaction()) {
    $pdo->rollBack();
  }
  send_error('Unable to change password.', 500);
}
