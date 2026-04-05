<?php

require_once __DIR__ . '/../lib/bootstrap.php';

$pdo = db();
$adminCount = (int)$pdo->query('SELECT COUNT(*) AS count FROM users WHERE user_role = "admin" AND deleted_at IS NULL')->fetch()['count'];

$message = '';
$error = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $fullName = trim((string)($_POST['full_name'] ?? ''));
  $email = normalize_email((string)($_POST['email'] ?? ''));
  $phone = trim((string)($_POST['phone'] ?? ''));
  $username = normalize_username((string)($_POST['username'] ?? ''));
  $password = (string)($_POST['password'] ?? '');
  $confirmPassword = (string)($_POST['confirm_password'] ?? '');

  if ($adminCount > 0) {
    $error = 'An admin account already exists.';
  } elseif ($fullName === '' || $email === '' || $username === '' || $password === '') {
    $error = 'Please complete all required fields.';
  } elseif (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $error = 'Please enter a valid email address.';
  } elseif ($password !== $confirmPassword) {
    $error = 'Passwords do not match.';
  } elseif (strlen($password) < 8) {
    $error = 'Password must be at least 8 characters long.';
  } else {
    try {
      $duplicate = $pdo->prepare('SELECT id FROM users WHERE username = :username OR email = :email LIMIT 1');
      $duplicate->execute([
        ':username' => $username,
        ':email' => $email
      ]);

      if ($duplicate->fetch()) {
        $error = 'Username or email already exists.';
      } else {
        $pdo->prepare(
          'INSERT INTO users
           (user_role, username, full_name, email, phone, password_hash, status, email_verified_at, created_at, updated_at)
           VALUES ("admin", :username, :full_name, :email, :phone, :password_hash, "active", NOW(), NOW(), NOW())'
        )->execute([
          ':username' => $username,
          ':full_name' => $fullName,
          ':email' => $email,
          ':phone' => $phone,
          ':password_hash' => password_hash($password, PASSWORD_DEFAULT)
        ]);

        $adminUserId = (int)$pdo->lastInsertId();
        $identityParts = normalize_customer_identity_parts(['fullName' => $fullName]);
        $pdo->prepare(
          'INSERT INTO admin_profiles (user_id, first_name, last_name, gender, birthdate, created_at, updated_at)
           VALUES (:user_id, :first_name, :last_name, "", NULL, NOW(), NOW())'
        )->execute([
          ':user_id' => $adminUserId,
          ':first_name' => $identityParts['first_name'],
          ':last_name' => $identityParts['last_name']
        ]);

        $message = 'Admin account created successfully. You can now log in from the frontend.';
        $adminCount = 1;
      }
    } catch (Throwable $e) {
      $error = 'Unable to create admin account.';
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
  <title>Create Admin - Lechon Ni Dodong</title>
  <style>
    body { font-family: Arial, sans-serif; background: #fff7ed; margin: 0; padding: 0; color: #1f2937; }
    .wrap { min-height: 100vh; display: grid; place-items: center; padding: 24px; }
    .card { width: 100%; max-width: 480px; background: #fff; border-radius: 16px; padding: 28px; box-shadow: 0 12px 40px rgba(0,0,0,.08); }
    h1 { margin: 0 0 8px; font-size: 28px; color: #ea580c; }
    p { line-height: 1.5; }
    label { display: block; margin: 16px 0 8px; font-weight: 600; }
    input { width: 100%; box-sizing: border-box; padding: 12px 14px; border: 1px solid #d1d5db; border-radius: 10px; font-size: 14px; }
    button { width: 100%; margin-top: 20px; padding: 12px 14px; border: 0; border-radius: 10px; background: #ea580c; color: #fff; font-size: 15px; font-weight: 700; cursor: pointer; }
    .error { background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; padding: 12px 14px; border-radius: 10px; margin: 14px 0 0; }
    .success { background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; padding: 12px 14px; border-radius: 10px; margin: 14px 0 0; }
    .muted { color: #6b7280; font-size: 14px; }
  </style>
</head>
<body>
  <div class="wrap">
    <div class="card">
      <h1>Create First Admin</h1>
      <p class="muted">Use this once to create the first administrator account.</p>

      <?php if ($message): ?>
        <div class="success"><?php echo htmlspecialchars($message); ?></div>
      <?php elseif ($error): ?>
        <div class="error"><?php echo htmlspecialchars($error); ?></div>
      <?php endif; ?>

      <?php if ($adminCount === 0): ?>
        <form method="post">
          <label for="full_name">Full Name</label>
          <input id="full_name" name="full_name" required>

          <label for="email">Email Address</label>
          <input id="email" name="email" type="email" required>

          <label for="phone">Phone Number</label>
          <input id="phone" name="phone">

          <label for="username">Username</label>
          <input id="username" name="username" required>

          <label for="password">Password</label>
          <input id="password" name="password" type="password" minlength="8" required>

          <label for="confirm_password">Confirm Password</label>
          <input id="confirm_password" name="confirm_password" type="password" minlength="8" required>

          <button type="submit">Create Admin</button>
        </form>
      <?php else: ?>
        <p class="muted">An admin account already exists. You can now use the frontend login page.</p>
      <?php endif; ?>
    </div>
  </div>
</body>
</html>
