<?php

require_once __DIR__ . '/../../lib/bootstrap.php';

$admin = require_role(['admin']);

$search = trim((string)($_GET['search'] ?? ''));
$role = trim((string)($_GET['role'] ?? ''));
$category = trim((string)($_GET['category'] ?? ''));

$where = ['1=1'];
$params = [];

if ($search !== '') {
  $searchValue = '%' . $search . '%';
  $where[] = '(al.action LIKE :search_action OR al.details LIKE :search_details OR al.actor_role LIKE :search_role OR u.full_name LIKE :search_name OR u.email LIKE :search_email)';
  $params[':search_action'] = $searchValue;
  $params[':search_details'] = $searchValue;
  $params[':search_role'] = $searchValue;
  $params[':search_name'] = $searchValue;
  $params[':search_email'] = $searchValue;
}

if ($role !== '' && strtolower($role) !== 'all') {
  $where[] = 'al.actor_role = :role';
  $params[':role'] = $role;
}

if ($category !== '' && strtolower($category) !== 'all') {
  $where[] = 'al.category = :category';
  $params[':category'] = $category;
}

$stmt = db()->prepare(
  'SELECT al.*, u.full_name AS actor_name, u.email AS actor_email
   FROM activity_logs al
   LEFT JOIN users u ON u.id = al.actor_user_id
   WHERE ' . implode(' AND ', $where) . '
   ORDER BY al.id DESC
   LIMIT 250'
);
$stmt->execute($params);

send_json(true, 'Activity logs loaded.', [
  'logs' => $stmt->fetchAll()
]);
