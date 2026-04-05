<?php

require_once __DIR__ . '/../lib/bootstrap.php';
require_once __DIR__ . '/../lib/mailer.php';

$user = require_auth();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
  $profile = [];

  if ($user['user_role'] === 'customer') {
    $stmt = db()->prepare(
      'SELECT first_name, last_name, gender, birthdate,
              house_street, barangay, city_municipality, province, postal_code, member_since
       FROM customer_profiles
       WHERE user_id = :user_id
       LIMIT 1'
    );
    $stmt->execute([':user_id' => $user['user_id']]);
    $row = $stmt->fetch() ?: [];
    $profile = [
      ...customer_profile_identity_to_api($row),
      ...customer_profile_address_to_api($row),
      'member_since' => $row['member_since'] ?? ''
    ];
} elseif ($user['user_role'] === 'staff') {
    $stmt = db()->prepare('SELECT first_name, last_name, gender, birthdate, employee_id, role_title, joined_date FROM staff_profiles WHERE user_id = :user_id LIMIT 1');
    $stmt->execute([':user_id' => $user['user_id']]);
    $row = $stmt->fetch() ?: [];
    $profile = [
      ...customer_profile_identity_to_api($row),
      'employee_id' => $row['employee_id'] ?? '',
      'role_title' => $row['role_title'] ?? '',
      'joined_date' => $row['joined_date'] ?? ''
    ];
  } elseif ($user['user_role'] === 'admin') {
    $stmt = db()->prepare('SELECT first_name, last_name, gender, birthdate FROM admin_profiles WHERE user_id = :user_id LIMIT 1');
    $stmt->execute([':user_id' => $user['user_id']]);
    $row = $stmt->fetch() ?: [];
    $profile = customer_profile_identity_to_api($row);
  }

  send_json(true, 'Profile loaded.', [
    'user' => $user,
    'profile' => $profile
  ]);
}

$data = get_request_data();

$stmt = db()->prepare('SELECT * FROM users WHERE id = :id LIMIT 1');
$stmt->execute([':id' => $user['user_id']]);
$currentUser = $stmt->fetch();

if (!$currentUser) {
  send_error('User not found.', 404);
}

$existingProfileRow = [];
if ($currentUser['user_role'] === 'customer') {
  $profileStmt = db()->prepare(
    'SELECT first_name, last_name, gender, birthdate,
            house_street, barangay, city_municipality, province, postal_code
     FROM customer_profiles
     WHERE user_id = :user_id
     LIMIT 1'
  );
  $profileStmt->execute([':user_id' => $currentUser['id']]);
  $existingProfileRow = $profileStmt->fetch() ?: [];
} elseif ($currentUser['user_role'] === 'staff') {
  $profileStmt = db()->prepare(
    'SELECT first_name, last_name, gender, birthdate
     FROM staff_profiles
     WHERE user_id = :user_id
     LIMIT 1'
  );
  $profileStmt->execute([':user_id' => $currentUser['id']]);
  $existingProfileRow = $profileStmt->fetch() ?: [];
} elseif ($currentUser['user_role'] === 'admin') {
  $profileStmt = db()->prepare(
    'SELECT first_name, last_name, gender, birthdate
     FROM admin_profiles
     WHERE user_id = :user_id
     LIMIT 1'
  );
  $profileStmt->execute([':user_id' => $currentUser['id']]);
  $existingProfileRow = $profileStmt->fetch() ?: [];
}

$mergedData = $data;

if (!array_key_exists('fullName', $mergedData) && !array_key_exists('name', $mergedData)) {
  $mergedData['fullName'] = $currentUser['full_name'] ?? '';
}

if (!array_key_exists('email', $mergedData)) {
  $mergedData['email'] = $currentUser['email'] ?? '';
}

if (!array_key_exists('phone', $mergedData)) {
  $mergedData['phone'] = $currentUser['phone'] ?? '';
}

if (!array_key_exists('username', $mergedData)) {
  $mergedData['username'] = $currentUser['username'] ?? '';
}

$profileFieldAliases = [
  'first_name' => ['firstName', 'first_name'],
  'last_name' => ['lastName', 'last_name'],
  'gender' => ['gender'],
  'birthdate' => ['birthdate', 'birth_date'],
  'house_street' => ['houseStreet', 'house_street'],
  'barangay' => ['barangay'],
  'city_municipality' => ['cityMunicipality', 'city_municipality'],
  'province' => ['province'],
  'postal_code' => ['postalCode', 'postal_code']
];

foreach ($profileFieldAliases as $sourceKey => $aliases) {
  $hasValue = false;
  foreach ($aliases as $alias) {
    if (array_key_exists($alias, $mergedData)) {
      $hasValue = true;
      break;
    }
  }

  if ($hasValue || !array_key_exists($sourceKey, $existingProfileRow)) {
    continue;
  }

  $mergedData[$aliases[0]] = $existingProfileRow[$sourceKey] ?? '';
}

$identityParts = normalize_customer_identity_parts($mergedData);
$fullName = trim((string)($mergedData['fullName'] ?? $mergedData['name'] ?? compose_full_name($identityParts)));
$avatarUrl = trim((string)($data['avatarUrl'] ?? $data['avatar_url'] ?? ''));
$username = trim((string)($mergedData['username'] ?? ''));
$email = normalize_email((string)($mergedData['email'] ?? ''));
$phone = trim((string)($mergedData['phone'] ?? ''));
$addressParts = normalize_address_parts($mergedData);

$pdo = db();
$pdo->beginTransaction();

try {
  if ($fullName !== '') {
    $pdo->prepare('UPDATE users SET full_name = :full_name, updated_at = NOW() WHERE id = :id')
      ->execute([
        ':full_name' => $fullName,
        ':id' => $currentUser['id']
      ]);
  }

  if (array_key_exists('avatarUrl', $data) || array_key_exists('avatar_url', $data)) {
    $pdo->prepare('UPDATE users SET avatar_url = :avatar_url, updated_at = NOW() WHERE id = :id')
      ->execute([
        ':avatar_url' => $avatarUrl !== '' ? $avatarUrl : null,
        ':id' => $currentUser['id']
      ]);
  }

  $shouldUpdateUsername =
    $currentUser['user_role'] === 'admin' &&
    array_key_exists('username', $data) &&
    $username !== '' &&
    strcasecmp($username, (string)$currentUser['username']) !== 0;

  if ($shouldUpdateUsername) {
    if (!preg_match('/^[A-Za-z0-9._-]{3,30}$/', $username)) {
      $pdo->rollBack();
      send_error('Username must be 3 to 30 characters and can only use letters, numbers, dots, underscores, or hyphens.', 422);
    }

    $duplicate = $pdo->prepare('SELECT id FROM users WHERE username = :username AND id <> :id LIMIT 1');
    $duplicate->execute([
      ':username' => $username,
      ':id' => $currentUser['id']
    ]);

    if ($duplicate->fetch()) {
      $pdo->rollBack();
      send_error('That username is already in use.', 409);
    }

    $pdo->prepare('UPDATE users SET username = :username, updated_at = NOW() WHERE id = :id')
      ->execute([
        ':username' => $username,
        ':id' => $currentUser['id']
      ]);
  }

  $shouldUpdateEmail = $email !== '' && strcasecmp($email, (string)$currentUser['email']) !== 0;

  if ($shouldUpdateEmail) {
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
      $pdo->rollBack();
      send_error('That email address is invalid.', 422);
    }

    $duplicate = $pdo->prepare('SELECT id FROM users WHERE email = :email AND id <> :id LIMIT 1');
    $duplicate->execute([
      ':email' => $email,
      ':id' => $currentUser['id']
    ]);

    if ($duplicate->fetch()) {
      $pdo->rollBack();
      send_error('That email address is already in use.', 409);
    }

    $pdo->prepare(
      'UPDATE users
       SET email = :email,
           email_verified_at = NULL,
           status = "inactive",
           updated_at = NOW()
       WHERE id = :id'
    )->execute([
      ':email' => $email,
      ':id' => $currentUser['id']
    ]);

    $rawToken = generate_token(32);
    $pdo->prepare(
      'INSERT INTO email_verification_tokens (user_id, token_hash, expires_at, created_at)
       VALUES (:user_id, :token_hash, :expires_at, NOW())'
    )->execute([
      ':user_id' => $currentUser['id'],
      ':token_hash' => hash_token($rawToken),
      ':expires_at' => add_minutes(app_config()['app']['verification_ttl_minutes'])
    ]);

    if ($currentUser['email'] !== $email) {
      send_verification_email([
        'full_name' => $fullName !== '' ? $fullName : $currentUser['full_name'],
        'email' => $email
      ], $rawToken);
    }
  }

  if ($phone !== '') {
    $pdo->prepare('UPDATE users SET phone = :phone, updated_at = NOW() WHERE id = :id')
      ->execute([
        ':phone' => $phone,
        ':id' => $currentUser['id']
      ]);
  }

  if ($currentUser['user_role'] === 'customer') {
    $pdo->prepare(
      'INSERT INTO customer_profiles (user_id, first_name, last_name, gender, birthdate, house_street, barangay, city_municipality, province, postal_code, member_since, created_at, updated_at)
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
      ':user_id' => $currentUser['id'],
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
  } elseif ($currentUser['user_role'] === 'staff') {
    $pdo->prepare(
      'UPDATE staff_profiles
       SET first_name = :first_name,
           last_name = :last_name,
           gender = :gender,
           birthdate = :birthdate,
           updated_at = NOW()
       WHERE user_id = :user_id'
    )->execute([
      ':first_name' => $identityParts['first_name'],
      ':last_name' => $identityParts['last_name'],
      ':gender' => $identityParts['gender'],
      ':birthdate' => $identityParts['birthdate'] !== '' ? $identityParts['birthdate'] : null,
      ':user_id' => $currentUser['id']
    ]);
  } elseif ($currentUser['user_role'] === 'admin') {
    $pdo->prepare(
      'INSERT INTO admin_profiles (user_id, first_name, last_name, gender, birthdate, created_at, updated_at)
       VALUES (:user_id, :first_name, :last_name, :gender, :birthdate, NOW(), NOW())
       ON DUPLICATE KEY UPDATE
         first_name = VALUES(first_name),
         last_name = VALUES(last_name),
         gender = VALUES(gender),
         birthdate = VALUES(birthdate),
         updated_at = NOW()'
    )->execute([
      ':user_id' => $currentUser['id'],
      ':first_name' => $identityParts['first_name'],
      ':last_name' => $identityParts['last_name'],
      ':gender' => $identityParts['gender'],
      ':birthdate' => $identityParts['birthdate'] !== '' ? $identityParts['birthdate'] : null
    ]);
  }

  $pdo->commit();

  log_activity((int)$currentUser['id'], $currentUser['user_role'], 'profile', 'Profile updated', "Updated profile for {$currentUser['username']}");

  $freshUserStmt = db()->prepare('SELECT id, user_role, username, full_name, avatar_url, email, phone, status, email_verified_at, created_at, last_login_at FROM users WHERE id = :id LIMIT 1');
  $freshUserStmt->execute([':id' => $currentUser['id']]);
  $freshUser = $freshUserStmt->fetch() ?: $currentUser;

  $freshProfile = [];
  if ($freshUser['user_role'] === 'customer') {
    $freshProfileStmt = db()->prepare(
      'SELECT first_name, last_name, gender, birthdate,
              house_street, barangay, city_municipality, province, postal_code, member_since
       FROM customer_profiles
       WHERE user_id = :user_id
       LIMIT 1'
    );
    $freshProfileStmt->execute([':user_id' => $currentUser['id']]);
    $row = $freshProfileStmt->fetch() ?: [];
    $freshProfile = [
      ...customer_profile_identity_to_api($row),
      ...customer_profile_address_to_api($row),
      'member_since' => $row['member_since'] ?? ''
    ];
  } elseif ($freshUser['user_role'] === 'staff') {
    $freshProfileStmt = db()->prepare('SELECT first_name, last_name, gender, birthdate, employee_id, role_title, joined_date FROM staff_profiles WHERE user_id = :user_id LIMIT 1');
    $freshProfileStmt->execute([':user_id' => $currentUser['id']]);
    $row = $freshProfileStmt->fetch() ?: [];
    $freshProfile = [
      ...customer_profile_identity_to_api($row),
      'employee_id' => $row['employee_id'] ?? '',
      'role_title' => $row['role_title'] ?? '',
      'joined_date' => $row['joined_date'] ?? ''
    ];
  } elseif ($freshUser['user_role'] === 'admin') {
    $freshProfileStmt = db()->prepare('SELECT first_name, last_name, gender, birthdate FROM admin_profiles WHERE user_id = :user_id LIMIT 1');
    $freshProfileStmt->execute([':user_id' => $currentUser['id']]);
    $row = $freshProfileStmt->fetch() ?: [];
    $freshProfile = customer_profile_identity_to_api($row);
  }

  send_json(true, 'Profile updated successfully.', [
    'user' => $freshUser,
    'profile' => $freshProfile
  ]);
} catch (Throwable $e) {
  if ($pdo->inTransaction()) {
    $pdo->rollBack();
  }
  send_error('Unable to update profile.', 500);
}
