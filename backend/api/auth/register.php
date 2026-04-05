<?php

require_once __DIR__ . '/../../lib/bootstrap.php';
require_once __DIR__ . '/../../lib/mailer.php';

$data = get_request_data();

$identityParts = normalize_customer_identity_parts($data);
$fullName = trim((string)($data['fullName'] ?? compose_full_name($identityParts)));
$email = normalize_email((string)($data['email'] ?? ''));
$phone = trim((string)($data['phone'] ?? ''));
$username = normalize_username((string)($data['username'] ?? ''));
$password = (string)($data['password'] ?? '');
$confirmPassword = (string)($data['confirmPassword'] ?? '');

if ($fullName === '' || $email === '' || $phone === '' || $username === '' || $password === '') {
  send_error('Please fill in all required fields.', 422);
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
  send_error('Please enter a valid email address.', 422);
}

if ($password !== $confirmPassword) {
  send_error('Passwords do not match.', 422);
}

if (strlen($password) < 8) {
  send_error('Password must be at least 8 characters long.', 422);
}

$pdo = db();
$pdo->beginTransaction();

try {
  $check = $pdo->prepare('SELECT id FROM users WHERE username = :username OR email = :email LIMIT 1');
  $check->execute([
    ':username' => $username,
    ':email' => $email
  ]);

  if ($check->fetch()) {
    $pdo->rollBack();
    send_error('Username or email is already registered.', 409);
  }

  $passwordHash = password_hash($password, PASSWORD_DEFAULT);
  $stmt = $pdo->prepare(
    'INSERT INTO users (user_role, username, full_name, email, phone, password_hash, status, email_verified_at, created_at, updated_at)
     VALUES ("customer", :username, :full_name, :email, :phone, :password_hash, "inactive", NULL, NOW(), NOW())'
  );
  $stmt->execute([
    ':username' => $username,
    ':full_name' => $fullName,
    ':email' => $email,
    ':phone' => $phone,
    ':password_hash' => $passwordHash
  ]);

  $userId = (int)$pdo->lastInsertId();

  $profileStmt = $pdo->prepare(
    'INSERT INTO customer_profiles (user_id, first_name, last_name, gender, birthdate, house_street, barangay, city_municipality, province, postal_code, member_since, created_at, updated_at)
     VALUES (:user_id, :first_name, :last_name, :gender, :birthdate, "", "", "", "", "", CURDATE(), NOW(), NOW())'
  );
  $profileStmt->execute([
    ':user_id' => $userId,
    ':first_name' => $identityParts['first_name'],
    ':last_name' => $identityParts['last_name'],
    ':gender' => $identityParts['gender'],
    ':birthdate' => $identityParts['birthdate'] !== '' ? $identityParts['birthdate'] : null
  ]);

  $rawToken = generate_token(32);
  $tokenHash = hash_token($rawToken);
  $expiresAt = add_minutes(app_config()['app']['verification_ttl_minutes']);

  $tokenStmt = $pdo->prepare(
    'INSERT INTO email_verification_tokens (user_id, token_hash, expires_at, created_at)
     VALUES (:user_id, :token_hash, :expires_at, NOW())'
  );
  $tokenStmt->execute([
    ':user_id' => $userId,
    ':token_hash' => $tokenHash,
    ':expires_at' => $expiresAt
  ]);

  $pdo->commit();

  send_verification_email([
    'full_name' => $fullName,
    'email' => $email
  ], $rawToken);

  log_activity($userId, 'customer', 'auth', 'Customer registered', "New customer account created: {$username}");

  send_json(true, 'Registration successful. Please check your email to verify your account.', [
    'email' => $email,
    'username' => $username,
    'verification_required' => true
  ], 201);
} catch (Throwable $e) {
  if ($pdo->inTransaction()) {
    $pdo->rollBack();
  }
  send_error('Registration failed. Please try again.', 500);
}
