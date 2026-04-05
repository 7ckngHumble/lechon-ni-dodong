<?php

declare(strict_types=1);

$config = require __DIR__ . '/../config/config.php';
$localConfigPath = __DIR__ . '/../config/config.local.php';
if (file_exists($localConfigPath)) {
  $localConfig = require $localConfigPath;
  if (is_array($localConfig)) {
    $config = array_replace_recursive($config, $localConfig);
  }
}

$autoload = __DIR__ . '/../vendor/autoload.php';
if (file_exists($autoload)) {
  require_once $autoload;
}

require_once __DIR__ . '/response.php';
require_once __DIR__ . '/security.php';
require_once __DIR__ . '/cors.php';

function app_config(): array
{
  global $config;
  return $config;
}

function get_request_data(): array
{
  $contentType = $_SERVER['CONTENT_TYPE'] ?? '';
  if (str_contains($contentType, 'application/json')) {
    $raw = file_get_contents('php://input');
    $decoded = json_decode($raw ?: '', true);
    return is_array($decoded) ? $decoded : [];
  }

  return array_merge($_GET, $_POST);
}

function db(): PDO
{
  static $pdo = null;

  if ($pdo instanceof PDO) {
    return $pdo;
  }

  $cfg = app_config()['db'];
  $dsn = sprintf(
    'mysql:host=%s;port=%d;dbname=%s;charset=%s',
    $cfg['host'],
    $cfg['port'],
    $cfg['name'],
    $cfg['charset']
  );

  $pdo = new PDO($dsn, $cfg['user'], $cfg['pass'], [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    PDO::ATTR_EMULATE_PREPARES => false
  ]);

  return $pdo;
}

function now(): string
{
  return date('Y-m-d H:i:s');
}

function add_minutes(int $minutes): string
{
  return date('Y-m-d H:i:s', time() + ($minutes * 60));
}

function add_days(int $days): string
{
  return date('Y-m-d H:i:s', time() + ($days * 86400));
}

function compose_full_name(array $parts): string
{
  return implode(' ', array_filter([
    trim((string)($parts['first_name'] ?? '')),
    trim((string)($parts['last_name'] ?? ''))
  ], static fn ($value) => $value !== ''));
}

function normalize_customer_identity_parts(array $data, array $fallback = []): array
{
  $firstName = trim((string)($data['firstName'] ?? $data['first_name'] ?? $fallback['first_name'] ?? ''));
  $lastName = trim((string)($data['lastName'] ?? $data['last_name'] ?? $fallback['last_name'] ?? ''));
  $gender = trim((string)($data['gender'] ?? $fallback['gender'] ?? ''));
  $birthdate = trim((string)($data['birthdate'] ?? $data['birth_date'] ?? $fallback['birthdate'] ?? $fallback['birth_date'] ?? ''));

  if ($firstName === '' && $lastName === '') {
    $legacyFullName = trim((string)($data['fullName'] ?? $data['full_name'] ?? $data['name'] ?? $fallback['full_name'] ?? ''));
    if ($legacyFullName !== '') {
      $segments = preg_split('/\s+/', $legacyFullName) ?: [];
      $firstName = trim((string)array_shift($segments));
      $lastName = trim(implode(' ', $segments));
    }
  }

  if ($birthdate !== '' && !preg_match('/^\d{4}-\d{2}-\d{2}$/', $birthdate)) {
    $birthdate = '';
  }

  return [
    'first_name' => $firstName,
    'last_name' => $lastName,
    'gender' => $gender,
    'birthdate' => $birthdate
  ];
}

function normalize_address_parts(array $data, array $fallback = []): array
{
  $houseStreet = trim((string)($data['houseStreet'] ?? $data['house_street'] ?? $fallback['house_street'] ?? ''));
  $barangay = trim((string)($data['barangay'] ?? $fallback['barangay'] ?? ''));
  $cityMunicipality = trim((string)($data['cityMunicipality'] ?? $data['city_municipality'] ?? $fallback['city_municipality'] ?? ''));
  $province = trim((string)($data['province'] ?? $fallback['province'] ?? ''));
  $postalCode = trim((string)($data['postalCode'] ?? $data['postal_code'] ?? $fallback['postal_code'] ?? ''));

  if (
    $houseStreet === '' &&
    $barangay === '' &&
    $cityMunicipality === '' &&
    $province === '' &&
    $postalCode === ''
  ) {
    $legacyAddress = trim((string)($data['address'] ?? $fallback['address'] ?? ''));
    if ($legacyAddress !== '') {
      $houseStreet = $legacyAddress;
    }
  }

  return [
    'house_street' => $houseStreet,
    'barangay' => $barangay,
    'city_municipality' => $cityMunicipality,
    'province' => $province,
    'postal_code' => $postalCode
  ];
}

function format_address(array $parts): string
{
  $segments = array_filter([
    trim((string)($parts['house_street'] ?? '')),
    trim((string)($parts['barangay'] ?? '')),
    trim((string)($parts['city_municipality'] ?? '')),
    trim((string)($parts['province'] ?? '')),
    trim((string)($parts['postal_code'] ?? ''))
  ], static fn ($value) => $value !== '');

  return implode(', ', $segments);
}

function customer_profile_address_to_api(array $row): array
{
  $parts = [
    'house_street' => $row['house_street'] ?? '',
    'barangay' => $row['barangay'] ?? '',
    'city_municipality' => $row['city_municipality'] ?? '',
    'province' => $row['province'] ?? '',
    'postal_code' => $row['postal_code'] ?? ''
  ];

  return [
    'houseStreet' => $parts['house_street'],
    'barangay' => $parts['barangay'],
    'cityMunicipality' => $parts['city_municipality'],
    'province' => $parts['province'],
    'postalCode' => $parts['postal_code'],
    'address' => format_address($parts)
  ];
}

function customer_profile_identity_to_api(array $row): array
{
  $parts = [
    'first_name' => $row['first_name'] ?? '',
    'last_name' => $row['last_name'] ?? '',
    'gender' => $row['gender'] ?? '',
    'birthdate' => $row['birthdate'] ?? ''
  ];

  return [
    'firstName' => $parts['first_name'],
    'lastName' => $parts['last_name'],
    'gender' => $parts['gender'],
    'birthdate' => $parts['birthdate'],
    'fullName' => compose_full_name($parts)
  ];
}

function log_activity(?int $actorUserId, string $role, string $category, string $action, string $details = '', string $status = 'success'): void
{
  $stmt = db()->prepare(
    'INSERT INTO activity_logs (actor_user_id, actor_role, category, action, details, status, created_at)
     VALUES (:actor_user_id, :actor_role, :category, :action, :details, :status, NOW())'
  );
  $stmt->execute([
    ':actor_user_id' => $actorUserId,
    ':actor_role' => $role,
    ':category' => $category,
    ':action' => $action,
    ':details' => $details,
    ':status' => $status
  ]);
}

function authorization_bearer_token(): ?string
{
  $header = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';

  if ($header === '' && function_exists('getallheaders')) {
    $headers = getallheaders();
    foreach ($headers as $key => $value) {
      if (strtolower((string)$key) === 'authorization') {
        $header = (string)$value;
        break;
      }
    }
  }

  if (preg_match('/Bearer\s+(.*)$/i', $header, $matches)) {
    return trim($matches[1]);
  }

  return null;
}

function current_user(): ?array
{
  static $user = null;
  if (is_array($user)) {
    return $user;
  }

  $token = authorization_bearer_token();
  if (!$token) {
    return null;
  }

  $tokenHash = hash_token($token);
  $stmt = db()->prepare(
    'SELECT at.user_id, u.user_role, u.username, u.full_name, u.avatar_url, u.email, u.phone, u.status, u.email_verified_at, u.created_at, u.last_login_at
     FROM api_tokens at
     JOIN users u ON u.id = at.user_id
     WHERE at.token_hash = :token_hash
       AND at.revoked_at IS NULL
       AND at.expires_at > NOW()
       AND u.status <> "blocked"
     LIMIT 1'
  );
  $stmt->execute([':token_hash' => $tokenHash]);
  $user = $stmt->fetch() ?: null;

  return $user ?: null;
}

function require_auth(): array
{
  $user = current_user();
  if (!$user) {
    send_error('Unauthorized', 401);
  }

  return $user;
}

function require_role(array $roles): array
{
  $user = require_auth();
  if (!in_array($user['user_role'], $roles, true)) {
    send_error('Forbidden', 403);
  }

  return $user;
}

function create_api_token(int $userId): string
{
  $plain = generate_token(32);
  $hash = hash_token($plain);
  $expiresAt = add_days(app_config()['app']['token_ttl_days']);

  $stmt = db()->prepare(
    'INSERT INTO api_tokens (user_id, token_hash, expires_at, created_at)
     VALUES (:user_id, :token_hash, :expires_at, NOW())'
  );
  $stmt->execute([
    ':user_id' => $userId,
    ':token_hash' => $hash,
    ':expires_at' => $expiresAt
  ]);

  return $plain;
}

function revoke_api_token(string $plainToken): void
{
  $hash = hash_token($plainToken);
  $stmt = db()->prepare('UPDATE api_tokens SET revoked_at = NOW() WHERE token_hash = :token_hash AND revoked_at IS NULL');
  $stmt->execute([':token_hash' => $hash]);
}
