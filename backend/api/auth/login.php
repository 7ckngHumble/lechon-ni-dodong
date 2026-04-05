<?php

require_once __DIR__ . '/../../lib/bootstrap.php';

$data = get_request_data();

$identifier = normalize_username((string)($data['username'] ?? $data['identifier'] ?? ''));
$password = (string)($data['password'] ?? '');
$expectedRole = strtolower(trim((string)($data['role'] ?? '')));

if ($identifier === '' || $password === '') {
  send_error('Username/email and password are required.', 422);
}

$stmt = db()->prepare(
  'SELECT id, user_role, username, full_name, email, phone, password_hash, status, email_verified_at
   FROM users
   WHERE LOWER(username) = :identifier_username OR LOWER(email) = :identifier_email
   LIMIT 1'
);
$stmt->execute([
  ':identifier_username' => $identifier,
  ':identifier_email' => $identifier
]);
$user = $stmt->fetch();

if (!$user || !password_verify($password, $user['password_hash'])) {
  log_activity(null, 'guest', 'auth', 'Failed login', "Invalid login attempt for {$identifier}", 'warning');
  send_error('Invalid username/email or password.', 401);
}

if ($user['status'] === 'blocked') {
  send_error('Your account has been blocked.', 403);
}

if ($user['email_verified_at'] === null) {
  send_error('Please verify your email before logging in.', 403, [
    'email_verified' => false
  ]);
}

if ($expectedRole !== '' && $expectedRole !== $user['user_role']) {
  send_error('You do not have access to this portal.', 403);
}

$token = create_api_token((int)$user['id']);
$redirectPath = match ($user['user_role']) {
  'admin' => '/admin/dashboard',
  'staff' => '/staff/dashboard',
  default => '/dashboard'
};

db()->prepare('UPDATE users SET last_login_at = NOW(), updated_at = NOW() WHERE id = :id')
  ->execute([':id' => $user['id']]);

log_activity((int)$user['id'], $user['user_role'], 'auth', 'Logged in', "User {$user['username']} signed in");

send_json(true, 'Login successful.', [
  'token' => $token,
  'redirectPath' => $redirectPath,
  'user' => [
    'id' => (int)$user['id'],
    'role' => $user['user_role'],
    'username' => $user['username'],
    'fullName' => $user['full_name'],
    'email' => $user['email'],
    'phone' => $user['phone']
  ]
]);


