<?php

require_once __DIR__ . '/../../lib/bootstrap.php';
require_once __DIR__ . '/../../lib/mailer.php';

$admin = require_role(['admin']);
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

function staff_to_api(array $row): array
{
  $identity = customer_profile_identity_to_api($row);

  return [
    'id' => (int)$row['id'],
    'name' => $identity['fullName'] !== '' ? $identity['fullName'] : $row['full_name'],
    'fullName' => $identity['fullName'] !== '' ? $identity['fullName'] : $row['full_name'],
    ...$identity,
    'email' => $row['email'],
    'phone' => $row['phone'],
    'role' => $row['role_title'],
    'joinedDate' => $row['joined_date'],
    'status' => $row['status'],
    'employeeId' => $row['employee_id'],
    'username' => $row['username'],
    'emailVerifiedAt' => $row['email_verified_at']
  ];
}

if ($method === 'GET') {
  $search = trim((string)($_GET['search'] ?? ''));
  $status = trim((string)($_GET['status'] ?? ''));

  $where = ['u.user_role = "staff"', 'u.deleted_at IS NULL'];
  $params = [];

  if ($search !== '') {
    $searchValue = '%' . $search . '%';
    $where[] = '(u.full_name LIKE :search_name OR u.email LIKE :search_email OR u.phone LIKE :search_phone OR sp.role_title LIKE :search_role OR sp.employee_id LIKE :search_employee_id)';
    $params[':search_name'] = $searchValue;
    $params[':search_email'] = $searchValue;
    $params[':search_phone'] = $searchValue;
    $params[':search_role'] = $searchValue;
    $params[':search_employee_id'] = $searchValue;
  }

  if ($status !== '') {
    $where[] = 'u.status = :status';
    $params[':status'] = $status;
  }

  $stmt = db()->prepare(
    'SELECT u.*, sp.first_name, sp.last_name, sp.gender, sp.birthdate, sp.employee_id, sp.role_title, sp.joined_date
     FROM users u
     LEFT JOIN staff_profiles sp ON sp.user_id = u.id
     WHERE ' . implode(' AND ', $where) . '
     ORDER BY u.id DESC'
  );
  $stmt->execute($params);

  $staff = array_map('staff_to_api', $stmt->fetchAll());
  send_json(true, 'Staff accounts loaded.', ['staff' => $staff]);
}

if ($method === 'POST') {
  $data = get_request_data();

  $fullName = trim((string)($data['name'] ?? $data['fullName'] ?? ''));
  $identityParts = normalize_customer_identity_parts($data);
  $resolvedFullName = $fullName !== '' ? $fullName : compose_full_name($identityParts);
  $email = normalize_email((string)($data['email'] ?? ''));
  $phone = trim((string)($data['phone'] ?? ''));
  $roleTitle = trim((string)($data['role'] ?? $data['roleTitle'] ?? 'Order Manager'));
  $status = trim((string)($data['status'] ?? 'active'));

  if ($resolvedFullName === '' || $email === '') {
    send_error('Name and email are required.', 422);
  }

  if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    send_error('Invalid email address.', 422);
  }

  $pdo = db();
  $pdo->beginTransaction();

  try {
    $check = $pdo->prepare('SELECT id FROM users WHERE email = :email LIMIT 1');
    $check->execute([':email' => $email]);
    if ($check->fetch()) {
      $pdo->rollBack();
      send_error('Email is already in use.', 409);
    }

    $tempPassword = generate_token(8);
    $passwordHash = password_hash($tempPassword, PASSWORD_DEFAULT);
    $username = normalize_username(str_replace(' ', '.', $resolvedFullName)) . '.staff.' . random_int(100, 999);
    $employeeId = 'EMP-' . date('Y') . '-' . str_pad((string)random_int(1, 999), 3, '0', STR_PAD_LEFT);

    $pdo->prepare(
      'INSERT INTO users
       (user_role, username, full_name, email, phone, password_hash, status, email_verified_at, created_at, updated_at)
       VALUES ("staff", :username, :full_name, :email, :phone, :password_hash, :status, NOW(), NOW(), NOW())'
    )->execute([
      ':username' => $username,
      ':full_name' => $resolvedFullName,
      ':email' => $email,
      ':phone' => $phone,
      ':password_hash' => $passwordHash,
      ':status' => $status
    ]);

    $userId = (int)$pdo->lastInsertId();
    $pdo->prepare(
      'INSERT INTO staff_profiles (user_id, first_name, last_name, gender, birthdate, employee_id, role_title, joined_date, created_at, updated_at)
       VALUES (:user_id, :first_name, :last_name, :gender, :birthdate, :employee_id, :role_title, CURDATE(), NOW(), NOW())'
    )->execute([
      ':user_id' => $userId,
      ':first_name' => $identityParts['first_name'],
      ':last_name' => $identityParts['last_name'],
      ':gender' => $identityParts['gender'],
      ':birthdate' => $identityParts['birthdate'] !== '' ? $identityParts['birthdate'] : null,
      ':employee_id' => $employeeId,
      ':role_title' => $roleTitle
    ]);

    $rawToken = generate_token(32);
    $pdo->prepare(
      'INSERT INTO password_reset_tokens (user_id, token_hash, expires_at, created_at)
       VALUES (:user_id, :token_hash, :expires_at, NOW())'
    )->execute([
      ':user_id' => $userId,
      ':token_hash' => hash_token($rawToken),
      ':expires_at' => add_minutes(app_config()['app']['reset_ttl_minutes'])
    ]);

    $pdo->commit();

    send_password_reset_email([
      'full_name' => $resolvedFullName,
      'email' => $email
    ], $rawToken);

    log_activity((int)$admin['user_id'], 'admin', 'staff', 'Staff created', "Created staff {$email}");

    send_json(true, 'Staff account created. A password setup email has been sent.', [
      'staff' => staff_to_api([
        'id' => $userId,
        'full_name' => $resolvedFullName,
        'first_name' => $identityParts['first_name'],
        'last_name' => $identityParts['last_name'],
        'gender' => $identityParts['gender'],
        'birthdate' => $identityParts['birthdate'],
        'email' => $email,
        'phone' => $phone,
        'role_title' => $roleTitle,
        'joined_date' => now(),
        'status' => $status,
        'employee_id' => $employeeId,
        'username' => $username,
        'email_verified_at' => now()
      ])
    ], 201);
  } catch (Throwable $e) {
    if ($pdo->inTransaction()) {
      $pdo->rollBack();
    }
    send_error('Unable to create staff account.', 500);
  }
}

if (in_array($method, ['PUT', 'PATCH'], true)) {
  $data = get_request_data();
  $id = (int)($data['id'] ?? 0);

  if ($id <= 0) {
    send_error('Staff id is required.', 422);
  }

  $stmt = db()->prepare(
    'SELECT u.*, sp.first_name, sp.last_name, sp.gender, sp.birthdate, sp.employee_id, sp.role_title, sp.joined_date
     FROM users u
     LEFT JOIN staff_profiles sp ON sp.user_id = u.id
     WHERE u.id = :id AND u.user_role = "staff" AND u.deleted_at IS NULL
     LIMIT 1'
  );
  $stmt->execute([':id' => $id]);
  $existing = $stmt->fetch();

  if (!$existing) {
    send_error('Staff member not found.', 404);
  }

  $fullName = trim((string)($data['name'] ?? $data['fullName'] ?? $existing['full_name']));
  $identityParts = normalize_customer_identity_parts($data, $existing);
  $resolvedFullName = trim($fullName) !== '' ? $fullName : compose_full_name($identityParts);
  $email = normalize_email((string)($data['email'] ?? $existing['email']));
  $phone = trim((string)($data['phone'] ?? $existing['phone']));
  $roleTitle = trim((string)($data['role'] ?? $data['roleTitle'] ?? $existing['role_title']));
  $status = trim((string)($data['status'] ?? $existing['status']));

  $pdo = db();
  $pdo->beginTransaction();

  try {
    $duplicate = $pdo->prepare('SELECT id FROM users WHERE email = :email AND id <> :id LIMIT 1');
    $duplicate->execute([
      ':email' => $email,
      ':id' => $id
    ]);
    if ($duplicate->fetch()) {
      $pdo->rollBack();
      send_error('Email is already in use.', 409);
    }

    $pdo->prepare(
      'UPDATE users
       SET full_name = :full_name,
           email = :email,
           phone = :phone,
           status = :status,
           updated_at = NOW()
       WHERE id = :id'
    )->execute([
      ':full_name' => $resolvedFullName,
      ':email' => $email,
      ':phone' => $phone,
      ':status' => $status,
      ':id' => $id
    ]);

    $pdo->prepare(
      'UPDATE staff_profiles
       SET first_name = :first_name,
           last_name = :last_name,
           gender = :gender,
           birthdate = :birthdate,
           role_title = :role_title,
           updated_at = NOW()
       WHERE user_id = :user_id'
    )->execute([
      ':first_name' => $identityParts['first_name'],
      ':last_name' => $identityParts['last_name'],
      ':gender' => $identityParts['gender'],
      ':birthdate' => $identityParts['birthdate'] !== '' ? $identityParts['birthdate'] : null,
      ':role_title' => $roleTitle,
      ':user_id' => $id
    ]);

    $pdo->commit();
    log_activity((int)$admin['user_id'], 'admin', 'staff', 'Staff updated', "Updated staff #{$id}");
    send_json(true, 'Staff account updated successfully.');
  } catch (Throwable $e) {
    if ($pdo->inTransaction()) {
      $pdo->rollBack();
    }
    send_error('Unable to update staff account.', 500);
  }
}

if ($method === 'DELETE') {
  $data = get_request_data();
  $id = (int)($data['id'] ?? $_GET['id'] ?? 0);

  if ($id <= 0) {
    send_error('Staff id is required.', 422);
  }

  db()->prepare(
    'UPDATE users
     SET status = "blocked",
         deleted_at = NOW(),
         updated_at = NOW()
     WHERE id = :id AND user_role = "staff"'
  )->execute([':id' => $id]);

  log_activity((int)$admin['user_id'], 'admin', 'staff', 'Staff deleted', "Deleted staff #{$id}");
  send_json(true, 'Staff account deleted successfully.');
}

send_error('Method not allowed.', 405);
