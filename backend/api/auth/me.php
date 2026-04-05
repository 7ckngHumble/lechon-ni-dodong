<?php

require_once __DIR__ . '/../../lib/bootstrap.php';

$user = require_auth();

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

send_json(true, 'Current user loaded.', [
  'user' => $user,
  'profile' => $profile
]);
