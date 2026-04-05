<?php

require_once __DIR__ . '/../../lib/bootstrap.php';
require_once __DIR__ . '/../../lib/mailer.php';

$admin = require_role(['admin']);
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

function customer_to_api(array $row): array
{
  $identity = customer_profile_identity_to_api($row);
  $address = customer_profile_address_to_api($row);

  return [
    'id' => (int)$row['id'],
    'name' => $identity['fullName'] !== '' ? $identity['fullName'] : $row['full_name'],
    'fullName' => $identity['fullName'] !== '' ? $identity['fullName'] : $row['full_name'],
    'email' => $row['email'],
    'phone' => $row['phone'],
    ...$identity,
    ...$address,
    'joinedDate' => $row['member_since'] ?? $row['created_at'],
    'status' => $row['status'],
    'role' => $row['user_role'],
    'username' => $row['username'],
    'emailVerifiedAt' => $row['email_verified_at']
  ];
}

function customer_profiles_select_sql(): string
{
  return 'SELECT u.*,
                 cp.first_name,
                 cp.last_name,
                 cp.gender,
                 cp.birthdate,
                 cp.house_street,
                 cp.barangay,
                 cp.city_municipality,
                 cp.province,
                 cp.postal_code,
                 cp.member_since
          FROM users u
          LEFT JOIN customer_profiles cp ON cp.user_id = u.id';
}

if ($method === 'GET') {
  $search = trim((string)($_GET['search'] ?? ''));
  $status = trim((string)($_GET['status'] ?? ''));

  $where = ['u.user_role = "customer"', 'u.deleted_at IS NULL'];
  $params = [];

  if ($search !== '') {
    $searchValue = '%' . $search . '%';
    $where[] = '(u.full_name LIKE :search_name
      OR u.email LIKE :search_email
      OR u.phone LIKE :search_phone
      OR cp.house_street LIKE :search_house
      OR cp.barangay LIKE :search_barangay
      OR cp.city_municipality LIKE :search_city
      OR cp.province LIKE :search_province
      OR cp.postal_code LIKE :search_postal)';
    $params[':search_name'] = $searchValue;
    $params[':search_email'] = $searchValue;
    $params[':search_phone'] = $searchValue;
    $params[':search_house'] = $searchValue;
    $params[':search_barangay'] = $searchValue;
    $params[':search_city'] = $searchValue;
    $params[':search_province'] = $searchValue;
    $params[':search_postal'] = $searchValue;
  }

  if ($status !== '') {
    $where[] = 'u.status = :status';
    $params[':status'] = $status;
  }

  $stmt = db()->prepare(
    customer_profiles_select_sql() . '
     WHERE ' . implode(' AND ', $where) . '
     ORDER BY u.id DESC'
  );
  $stmt->execute($params);

  $users = array_map('customer_to_api', $stmt->fetchAll());
  send_json(true, 'Customer accounts loaded.', ['users' => $users]);
}

if ($method === 'POST') {
  $data = get_request_data();

  $fullName = trim((string)($data['name'] ?? $data['fullName'] ?? ''));
  $email = normalize_email((string)($data['email'] ?? ''));
  $phone = trim((string)($data['phone'] ?? ''));
  $identityParts = normalize_customer_identity_parts($data);
  if ($fullName === '') {
    $fullName = compose_full_name($identityParts);
  }
  $addressParts = normalize_address_parts($data);
  $status = trim((string)($data['status'] ?? 'active'));

  if ($fullName === '' || $email === '') {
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
    $username = normalize_username(str_replace(' ', '.', $fullName)) . '.' . random_int(100, 999);

    $pdo->prepare(
      'INSERT INTO users
       (user_role, username, full_name, email, phone, password_hash, status, email_verified_at, created_at, updated_at)
       VALUES ("customer", :username, :full_name, :email, :phone, :password_hash, :status, NOW(), NOW(), NOW())'
    )->execute([
      ':username' => $username,
      ':full_name' => $fullName,
      ':email' => $email,
      ':phone' => $phone,
      ':password_hash' => $passwordHash,
      ':status' => $status
    ]);

    $userId = (int)$pdo->lastInsertId();
    $pdo->prepare(
      'INSERT INTO customer_profiles
       (user_id, first_name, last_name, gender, birthdate, house_street, barangay, city_municipality, province, postal_code, member_since, created_at, updated_at)
       VALUES (:user_id, :first_name, :last_name, :gender, :birthdate, :house_street, :barangay, :city_municipality, :province, :postal_code, CURDATE(), NOW(), NOW())'
    )->execute([
      ':user_id' => $userId,
      ':first_name' => $identityParts['first_name'],
      ':last_name' => $identityParts['last_name'],
      ':gender' => $identityParts['gender'],
      ':birthdate' => $identityParts['birthdate'] !== '' ? $identityParts['birthdate'] : null,
      ':house_street' => $addressParts['house_street'],
      ':barangay' => $addressParts['barangay'],
      ':city_municipality' => $addressParts['city_municipality'],
      ':province' => $addressParts['province'],
      ':postal_code' => $addressParts['postal_code']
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
      'full_name' => $fullName,
      'email' => $email
    ], $rawToken);

    log_activity((int)$admin['user_id'], 'admin', 'user', 'Customer created', "Created customer {$email}");

    send_json(true, 'Customer account created. A password setup email has been sent.', [
      'user' => customer_to_api([
        'id' => $userId,
        'full_name' => $fullName,
        'email' => $email,
        'phone' => $phone,
        'house_street' => $addressParts['house_street'],
        'barangay' => $addressParts['barangay'],
        'city_municipality' => $addressParts['city_municipality'],
        'province' => $addressParts['province'],
        'postal_code' => $addressParts['postal_code'],
        'status' => $status,
        'username' => $username,
        'user_role' => 'customer',
        'email_verified_at' => now(),
        'created_at' => now(),
        'member_since' => now()
      ])
    ], 201);
  } catch (Throwable $e) {
    if ($pdo->inTransaction()) {
      $pdo->rollBack();
    }
    send_error('Unable to create customer account.', 500);
  }
}

if (in_array($method, ['PUT', 'PATCH'], true)) {
  $data = get_request_data();
  $id = (int)($data['id'] ?? $data['customerId'] ?? $data['customer_id'] ?? $data['userId'] ?? $data['user_id'] ?? 0);

  if ($id <= 0) {
    send_error('Customer id is required.', 422);
  }

  $stmt = db()->prepare(
    customer_profiles_select_sql() . '
     WHERE u.id = :id AND u.user_role = "customer" AND u.deleted_at IS NULL
     LIMIT 1'
  );
  $stmt->execute([':id' => $id]);
  $existing = $stmt->fetch();

  if (!$existing) {
    send_error('Customer not found.', 404);
  }

  $fullName = trim((string)($data['name'] ?? $data['fullName'] ?? $existing['full_name']));
  $email = normalize_email((string)($data['email'] ?? $existing['email']));
  $phone = trim((string)($data['phone'] ?? $existing['phone']));
  $identityParts = normalize_customer_identity_parts($data, $existing);
  if (trim($fullName) === '') {
    $fullName = compose_full_name($identityParts);
  }
  $addressParts = normalize_address_parts($data, $existing);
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
      ':full_name' => $fullName,
      ':email' => $email,
      ':phone' => $phone,
      ':status' => $status,
      ':id' => $id
    ]);

    $pdo->prepare(
      'INSERT INTO customer_profiles
       (user_id, first_name, last_name, gender, birthdate, house_street, barangay, city_municipality, province, postal_code, member_since, created_at, updated_at)
       VALUES (:user_id, :first_name, :last_name, :gender, :birthdate, :house_street, :barangay, :city_municipality, :province, :postal_code, CURDATE(), NOW(), NOW())
       ON DUPLICATE KEY UPDATE
         first_name = VALUES(first_name),
         last_name = VALUES(last_name),
         gender = VALUES(gender),
         birthdate = VALUES(birthdate),
         house_street = VALUES(house_street),
         barangay = VALUES(barangay),
         city_municipality = VALUES(city_municipality),
         province = VALUES(province),
         postal_code = VALUES(postal_code),
         updated_at = NOW()'
    )->execute([
      ':user_id' => $id,
      ':first_name' => $identityParts['first_name'],
      ':last_name' => $identityParts['last_name'],
      ':gender' => $identityParts['gender'],
      ':birthdate' => $identityParts['birthdate'] !== '' ? $identityParts['birthdate'] : null,
      ':house_street' => $addressParts['house_street'],
      ':barangay' => $addressParts['barangay'],
      ':city_municipality' => $addressParts['city_municipality'],
      ':province' => $addressParts['province'],
      ':postal_code' => $addressParts['postal_code']
    ]);

    $pdo->commit();
    log_activity((int)$admin['user_id'], 'admin', 'user', 'Customer updated', "Updated customer #{$id}");

    $freshStmt = $pdo->prepare(
      customer_profiles_select_sql() . '
       WHERE u.id = :id AND u.user_role = "customer"
       LIMIT 1'
    );
    $freshStmt->execute([':id' => $id]);
    $fresh = $freshStmt->fetch() ?: $existing;

    send_json(true, 'Customer account updated successfully.', [
      'user' => customer_to_api($fresh)
    ]);
  } catch (Throwable $e) {
    if ($pdo->inTransaction()) {
      $pdo->rollBack();
    }
    send_error('Unable to update customer account.', 500);
  }
}

if ($method === 'DELETE') {
  $data = get_request_data();
  $id = (int)($data['id'] ?? $data['customerId'] ?? $data['customer_id'] ?? $data['userId'] ?? $data['user_id'] ?? $_GET['id'] ?? 0);

  if ($id <= 0) {
    send_error('Customer id is required.', 422);
  }

  db()->prepare(
    'UPDATE users
     SET status = "blocked",
         deleted_at = NOW(),
         updated_at = NOW()
     WHERE id = :id AND user_role = "customer"'
  )->execute([':id' => $id]);

  log_activity((int)$admin['user_id'], 'admin', 'user', 'Customer deleted', "Deleted customer #{$id}");
  send_json(true, 'Customer account deleted successfully.');
}

send_error('Method not allowed.', 405);
