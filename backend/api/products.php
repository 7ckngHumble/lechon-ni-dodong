<?php

require_once __DIR__ . '/../lib/bootstrap.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$user = current_user();

function products_table_has_base_price_column(): bool
{
  static $hasLegacyBasePriceColumn = null;

  if ($hasLegacyBasePriceColumn !== null) {
    return $hasLegacyBasePriceColumn;
  }

  $stmt = db()->query("SHOW COLUMNS FROM products LIKE 'base_price_per_kg'");
  $hasLegacyBasePriceColumn = (bool)$stmt->fetch();

  return $hasLegacyBasePriceColumn;
}

function fetch_product_price_tiers(PDO $pdo, int $productId): array
{
  $tierStmt = $pdo->prepare(
    'SELECT id, weight_kg, price
     FROM product_price_tiers
     WHERE product_id = :product_id
     ORDER BY weight_kg ASC, id ASC'
  );
  $tierStmt->execute([':product_id' => $productId]);

  return $tierStmt->fetchAll();
}

function normalize_price_tiers_payload($priceTiers): array
{
  if (!is_array($priceTiers)) {
    return [];
  }

  $normalized = [];
  foreach ($priceTiers as $tier) {
    $weight = (float)($tier['weight'] ?? $tier['weightKg'] ?? $tier['weight_kg'] ?? 0);
    $price = (float)($tier['price'] ?? 0);

    if ($weight > 0 && $price > 0) {
      $normalized[] = [
        'weight_kg' => $weight,
        'price' => $price
      ];
    }
  }

  usort($normalized, static function (array $left, array $right): int {
    return $left['weight_kg'] <=> $right['weight_kg'];
  });

  return $normalized;
}

function resolve_product_display_price(array $row, array $tiers): float
{
  if (count($tiers) > 0) {
    return (float)$tiers[0]['price'];
  }

  if (array_key_exists('base_price_per_kg', $row)) {
    return (float)$row['base_price_per_kg'];
  }

  return 0.0;
}

function product_row_to_api(array $row, float $displayPrice): array
{
  return [
    'id' => (int)$row['id'],
    'slug' => $row['slug'],
    'name' => $row['name'],
    'description' => $row['description'],
    'category' => $row['category'],
    'image' => $row['image_url'],
    'imageUrl' => $row['image_url'],
    'price' => $displayPrice,
    'pricePerKilo' => $displayPrice,
    'rating' => (float)$row['rating'],
    'stockStatus' => $row['stock_status'],
    'inStock' => $row['stock_status'] !== 'out_of_stock',
    'isActive' => (bool)$row['is_active'],
    'featured' => (bool)$row['featured']
  ];
}

if ($method === 'GET') {
  $search = trim((string)($_GET['search'] ?? ''));
  $category = trim((string)($_GET['category'] ?? 'all'));
  $id = trim((string)($_GET['id'] ?? ''));
  $slug = trim((string)($_GET['slug'] ?? ''));
  $includeInactive = (string)($_GET['include_inactive'] ?? '0') === '1';
  $isManageView = $user && in_array($user['user_role'], ['admin', 'staff'], true);

  $where = ['deleted_at IS NULL'];
  $params = [];

  if ($id !== '') {
    $where[] = 'id = :id';
    $params[':id'] = $id;
  }

  if ($slug !== '') {
    $where[] = 'slug = :slug';
    $params[':slug'] = $slug;
  }

  if ($search !== '') {
    $searchValue = '%' . $search . '%';
    $where[] = '(name LIKE :search_name OR description LIKE :search_description OR category LIKE :search_category)';
    $params[':search_name'] = $searchValue;
    $params[':search_description'] = $searchValue;
    $params[':search_category'] = $searchValue;
  }

  if ($category !== '' && strtolower($category) !== 'all') {
    $where[] = 'category = :category';
    $params[':category'] = $category;
  }

  if (!($includeInactive || $isManageView) && $id === '' && $slug === '') {
    $where[] = 'is_active = 1';
  }

  $sql = 'SELECT * FROM products WHERE ' . implode(' AND ', $where) . ' ORDER BY featured DESC, id DESC';
  $stmt = db()->prepare($sql);
  $stmt->execute($params);
  $rows = $stmt->fetchAll();

  $includeTiers = (string)($_GET['include_tiers'] ?? '0') === '1';
  $products = [];
  $pdo = db();

  foreach ($rows as $row) {
    $priceTiers = fetch_product_price_tiers($pdo, (int)$row['id']);
    $product = product_row_to_api($row, resolve_product_display_price($row, $priceTiers));

    if ($includeTiers) {
      $product['priceTiers'] = $priceTiers;
    }

    $products[] = $product;
  }

  send_json(true, 'Products loaded.', ['products' => $products]);
}

if ($method === 'POST') {
  require_role(['admin', 'staff']);
  $data = get_request_data();

  $name = trim((string)($data['name'] ?? ''));
  $description = trim((string)($data['description'] ?? ''));
  $category = trim((string)($data['category'] ?? 'lechon'));
  $imageUrl = trim((string)($data['imageUrl'] ?? $data['image'] ?? ''));
  $stockStatus = trim((string)($data['stockStatus'] ?? $data['stock'] ?? 'available'));
  $rating = (float)($data['rating'] ?? 4.8);
  $featured = !empty($data['featured']) ? 1 : 0;
  $priceTiers = normalize_price_tiers_payload($data['priceTiers'] ?? []);

  if ($name === '' || $description === '') {
    send_error('Name and description are required.', 422);
  }

  if (count($priceTiers) === 0) {
    send_error('At least one valid price tier is required.', 422);
  }

  $slug = slugify($name);
  $legacyDisplayPrice = (float)$priceTiers[0]['price'];
  $pdo = db();
  $pdo->beginTransaction();

  try {
    if (products_table_has_base_price_column()) {
      $stmt = $pdo->prepare(
        'INSERT INTO products
         (slug, name, description, category, image_url, base_price_per_kg, rating, stock_status, featured, is_active, created_by_user_id, created_at, updated_at)
         VALUES
         (:slug, :name, :description, :category, :image_url, :base_price_per_kg, :rating, :stock_status, :featured, 1, :created_by_user_id, NOW(), NOW())'
      );
      $stmt->execute([
        ':slug' => $slug,
        ':name' => $name,
        ':description' => $description,
        ':category' => $category,
        ':image_url' => $imageUrl,
        ':base_price_per_kg' => $legacyDisplayPrice,
        ':rating' => $rating,
        ':stock_status' => $stockStatus,
        ':featured' => $featured,
        ':created_by_user_id' => $user['user_id'] ?? null
      ]);
    } else {
      $stmt = $pdo->prepare(
        'INSERT INTO products
         (slug, name, description, category, image_url, rating, stock_status, featured, is_active, created_by_user_id, created_at, updated_at)
         VALUES
         (:slug, :name, :description, :category, :image_url, :rating, :stock_status, :featured, 1, :created_by_user_id, NOW(), NOW())'
      );
      $stmt->execute([
        ':slug' => $slug,
        ':name' => $name,
        ':description' => $description,
        ':category' => $category,
        ':image_url' => $imageUrl,
        ':rating' => $rating,
        ':stock_status' => $stockStatus,
        ':featured' => $featured,
        ':created_by_user_id' => $user['user_id'] ?? null
      ]);
    }

    $productId = (int)$pdo->lastInsertId();

    foreach ($priceTiers as $tier) {
      $pdo->prepare(
        'INSERT INTO product_price_tiers (product_id, weight_kg, price, created_at)
         VALUES (:product_id, :weight_kg, :price, NOW())'
      )->execute([
        ':product_id' => $productId,
        ':weight_kg' => $tier['weight_kg'],
        ':price' => $tier['price']
      ]);
    }

    $pdo->commit();

    log_activity($user['user_id'] ?? null, $user['user_role'] ?? 'guest', 'product', 'Product created', "Created product {$name}");

    send_json(true, 'Product created successfully.', [
      'product' => [
        ...product_row_to_api([
          'id' => $productId,
          'slug' => $slug,
          'name' => $name,
          'description' => $description,
          'category' => $category,
          'image_url' => $imageUrl,
          'rating' => $rating,
          'stock_status' => $stockStatus,
          'is_active' => 1,
          'featured' => $featured
        ], $legacyDisplayPrice),
        'priceTiers' => $priceTiers
      ]
    ], 201);
  } catch (Throwable $e) {
    if ($pdo->inTransaction()) {
      $pdo->rollBack();
    }
    send_error('Unable to create product.', 500);
  }
}

if (in_array($method, ['PUT', 'PATCH'], true)) {
  require_role(['admin', 'staff']);
  $data = get_request_data();
  $productId = (int)($data['id'] ?? 0);

  if ($productId <= 0) {
    send_error('Product id is required.', 422);
  }

  $existing = db()->prepare('SELECT * FROM products WHERE id = :id AND deleted_at IS NULL LIMIT 1');
  $existing->execute([':id' => $productId]);
  $product = $existing->fetch();

  if (!$product) {
    send_error('Product not found.', 404);
  }

  $name = trim((string)($data['name'] ?? $product['name']));
  $description = trim((string)($data['description'] ?? $product['description']));
  $category = trim((string)($data['category'] ?? $product['category']));
  $imageUrl = trim((string)($data['imageUrl'] ?? $data['image'] ?? $product['image_url']));
  $stockStatus = trim((string)($data['stockStatus'] ?? $data['stock'] ?? $product['stock_status']));
  $rating = (float)($data['rating'] ?? $product['rating']);
  $featured = !empty($data['featured']) ? 1 : (int)$product['featured'];
  $isActive = isset($data['isActive']) ? (int)((bool)$data['isActive']) : (int)$product['is_active'];
  $priceTiers = array_key_exists('priceTiers', $data) ? normalize_price_tiers_payload($data['priceTiers']) : null;

  if (is_array($priceTiers) && count($priceTiers) === 0) {
    send_error('At least one valid price tier is required.', 422);
  }

  $legacyDisplayPrice = is_array($priceTiers)
    ? (float)$priceTiers[0]['price']
    : (array_key_exists('base_price_per_kg', $product) ? (float)$product['base_price_per_kg'] : 0.0);

  $pdo = db();
  $pdo->beginTransaction();

  try {
    if (products_table_has_base_price_column()) {
      $pdo->prepare(
        'UPDATE products
         SET slug = :slug,
             name = :name,
             description = :description,
             category = :category,
             image_url = :image_url,
             base_price_per_kg = :base_price_per_kg,
             rating = :rating,
             stock_status = :stock_status,
             featured = :featured,
             is_active = :is_active,
             updated_at = NOW()
         WHERE id = :id'
      )->execute([
        ':slug' => slugify($name),
        ':name' => $name,
        ':description' => $description,
        ':category' => $category,
        ':image_url' => $imageUrl,
        ':base_price_per_kg' => $legacyDisplayPrice,
        ':rating' => $rating,
        ':stock_status' => $stockStatus,
        ':featured' => $featured,
        ':is_active' => $isActive,
        ':id' => $productId
      ]);
    } else {
      $pdo->prepare(
        'UPDATE products
         SET slug = :slug,
             name = :name,
             description = :description,
             category = :category,
             image_url = :image_url,
             rating = :rating,
             stock_status = :stock_status,
             featured = :featured,
             is_active = :is_active,
             updated_at = NOW()
         WHERE id = :id'
      )->execute([
        ':slug' => slugify($name),
        ':name' => $name,
        ':description' => $description,
        ':category' => $category,
        ':image_url' => $imageUrl,
        ':rating' => $rating,
        ':stock_status' => $stockStatus,
        ':featured' => $featured,
        ':is_active' => $isActive,
        ':id' => $productId
      ]);
    }

    if (is_array($priceTiers)) {
      $pdo->prepare('DELETE FROM product_price_tiers WHERE product_id = :product_id')
        ->execute([':product_id' => $productId]);

      foreach ($priceTiers as $tier) {
        $pdo->prepare(
          'INSERT INTO product_price_tiers (product_id, weight_kg, price, created_at)
           VALUES (:product_id, :weight_kg, :price, NOW())'
        )->execute([
          ':product_id' => $productId,
          ':weight_kg' => $tier['weight_kg'],
          ':price' => $tier['price']
        ]);
      }
    }

    $pdo->commit();
    log_activity($user['user_id'] ?? null, $user['user_role'] ?? 'guest', 'product', 'Product updated', "Updated product {$name}");
    send_json(true, 'Product updated successfully.');
  } catch (Throwable $e) {
    if ($pdo->inTransaction()) {
      $pdo->rollBack();
    }
    send_error('Unable to update product.', 500);
  }
}

if ($method === 'DELETE') {
  require_role(['admin', 'staff']);
  $data = get_request_data();
  $productId = (int)($data['id'] ?? $_GET['id'] ?? 0);

  if ($productId <= 0) {
    send_error('Product id is required.', 422);
  }

  $pdo = db();
  $pdo->beginTransaction();

  try {
    $existingStmt = $pdo->prepare('SELECT name FROM products WHERE id = :id LIMIT 1');
    $existingStmt->execute([':id' => $productId]);
    $existingProduct = $existingStmt->fetch();

    if (!$existingProduct) {
      if ($pdo->inTransaction()) {
        $pdo->rollBack();
      }
      send_error('Product not found.', 404);
    }

    $pdo->prepare(
      'DELETE FROM product_price_tiers
       WHERE product_id = :product_id'
    )->execute([':product_id' => $productId]);

    $pdo->prepare(
      'DELETE FROM products
       WHERE id = :id'
    )->execute([':id' => $productId]);

    $pdo->commit();
  } catch (Throwable $e) {
    if ($pdo->inTransaction()) {
      $pdo->rollBack();
    }
    send_error('Unable to delete product.', 500);
  }

  $productName = $existingProduct['name'] ?? "#{$productId}";
  log_activity($user['user_id'] ?? null, $user['user_role'] ?? 'guest', 'product', 'Product deleted', "Deleted product {$productName}");

  send_json(true, 'Product deleted successfully.');
}

send_error('Method not allowed.', 405);
