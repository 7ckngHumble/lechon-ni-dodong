<?php

require_once __DIR__ . '/../lib/bootstrap.php';

$token = trim((string)($_GET['token'] ?? $_POST['token'] ?? ''));
$error = '';
$success = '';
$validTokenRow = null;

if ($token !== '') {
  $stmt = db()->prepare(
    'SELECT prt.id, prt.user_id, prt.expires_at, prt.used_at, u.full_name, u.email
     FROM password_reset_tokens prt
     JOIN users u ON u.id = prt.user_id
     WHERE prt.token_hash = :token_hash
     LIMIT 1'
  );
  $stmt->execute([':token_hash' => hash_token($token)]);
  $validTokenRow = $stmt->fetch() ?: null;
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $newPassword = (string)($_POST['new_password'] ?? '');
  $confirmPassword = (string)($_POST['confirm_password'] ?? '');

  if (!$validTokenRow) {
    $error = 'Reset link is invalid.';
  } elseif ($validTokenRow['used_at'] !== null) {
    $error = 'This reset link has already been used.';
  } elseif (strtotime($validTokenRow['expires_at']) < time()) {
    $error = 'This reset link has expired. Please request a new one.';
  } elseif (strlen($newPassword) < 8) {
    $error = 'Password must be at least 8 characters long.';
  } elseif ($newPassword !== $confirmPassword) {
    $error = 'Passwords do not match.';
  } else {
    $pdo = db();
    $pdo->beginTransaction();

    try {
      $pdo->prepare(
        'UPDATE users
         SET password_hash = :password_hash,
             status = "active",
             updated_at = NOW()
         WHERE id = :user_id'
      )->execute([
        ':password_hash' => password_hash($newPassword, PASSWORD_DEFAULT),
        ':user_id' => $validTokenRow['user_id']
      ]);

      $pdo->prepare(
        'UPDATE password_reset_tokens
         SET used_at = NOW()
         WHERE id = :id'
      )->execute([':id' => $validTokenRow['id']]);

      $pdo->prepare(
        'UPDATE api_tokens
         SET revoked_at = NOW()
         WHERE user_id = :user_id AND revoked_at IS NULL'
      )->execute([':user_id' => $validTokenRow['user_id']]);

      $pdo->commit();

      $success = 'Your password has been reset successfully. You can now log in.';
      log_activity((int)$validTokenRow['user_id'], 'customer', 'auth', 'Password reset completed', "Password reset for {$validTokenRow['email']}");
    } catch (Throwable $e) {
      if ($pdo->inTransaction()) {
        $pdo->rollBack();
      }
      $error = 'Unable to reset your password right now.';
    }
  }
}

header('Content-Type: text/html; charset=utf-8');
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Reset Password - Lechon Ni Dodong</title>
  <style>
    body { font-family: Arial, sans-serif; background: #fff7ed; margin: 0; padding: 0; color: #1f2937; }
    .wrap { min-height: 100vh; display: grid; place-items: center; padding: 24px; }
    .card { width: 100%; max-width: 420px; background: #fff; border-radius: 16px; padding: 28px; box-shadow: 0 12px 40px rgba(0,0,0,.08); }
    h1 { margin: 0 0 8px; font-size: 28px; color: #ea580c; }
    p { line-height: 1.5; }
    label { display: block; margin: 16px 0 8px; font-weight: 600; }
    input { width: 100%; box-sizing: border-box; padding: 12px 14px; border: 1px solid #d1d5db; border-radius: 10px; font-size: 14px; }
    button { width: 100%; margin-top: 20px; padding: 12px 14px; border: 0; border-radius: 10px; background: #ea580c; color: #fff; font-size: 15px; font-weight: 700; cursor: pointer; }
    .error { background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; padding: 12px 14px; border-radius: 10px; margin: 14px 0 0; }
    .success { background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; padding: 12px 14px; border-radius: 10px; margin: 14px 0 0; }
    .link { display: inline-block; margin-top: 18px; color: #ea580c; text-decoration: none; font-weight: 600; }
    .muted { color: #6b7280; font-size: 14px; }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="card">
      <h1>Reset Password</h1>
      <p class="muted">Enter your new password below.</p>

      <?php if ($success): ?>
        <div class="success"><?php echo htmlspecialchars($success); ?></div>
        <a class="link" href="<?php echo htmlspecialchars(app_config()['app']['frontend_url']); ?>">Go to Login</a>
      <?php elseif ($validTokenRow): ?>
        <form method="post">
          <input type="hidden" name="token" value="<?php echo htmlspecialchars($token); ?>">
          <label for="new_password">New Password</label>
          <input id="new_password" name="new_password" type="password" minlength="8" required>

          <label for="confirm_password">Confirm Password</label>
          <input id="confirm_password" name="confirm_password" type="password" minlength="8" required>

          <button type="submit">Update Password</button>
        </form>
      <?php else: ?>
        <div class="error">Reset link is invalid or expired.</div>
        <a class="link" href="<?php echo htmlspecialchars(app_config()['app']['frontend_url']); ?>">Back to Login</a>
      <?php endif; ?>

      <?php if ($error): ?>
        <div class="error"><?php echo htmlspecialchars($error); ?></div>
      <?php endif; ?>
    </div>
  </div>
</body>
</html>
