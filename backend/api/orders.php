<?php

require_once __DIR__ . '/../lib/bootstrap.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$user = current_user();

function orders_products_table_has_base_price_column(): bool
{
  static $hasLegacyBasePriceColumn = null;

  if ($hasLegacyBasePriceColumn !== null) {
    return $hasLegacyBasePriceColumn;
  }

  $stmt = db()->query("SHOW COLUMNS FROM products LIKE 'base_price_per_kg'");
  $hasLegacyBasePriceColumn = (bool)$stmt->fetch();

  return $hasLegacyBasePriceColumn;
}

function map_customer_status(string $status): string
{
  return match ($status) {
    'Delivered' => 'Completed',
    default => $status
  };
}

function order_row_to_api(array $row, bool $forCustomer = false): array
{
  return [
    'id' => (int)$row['id'],
    'orderNumber' => $row['order_number'],
    'customerName' => $row['customer_name'],
    'email' => $row['email'],
    'phone' => $row['contact_phone'],
    'address' => $row['delivery_address'],
    'deliveryDate' => $row['delivery_date'] ?? null,
    'preferredDeliveryTime' => $row['preferred_delivery_time'] ?? null,
    'status' => $forCustomer ? map_customer_status($row['status']) : $row['status'],
    'rawStatus' => $row['status'],
    'paymentMethod' => $row['payment_method'],
    'specialInstructions' => $row['special_instructions'],
    'cancelReason' => $row['cancel_reason'] ?? '',
    'cancelledAt' => $row['cancelled_at'] ?? null,
    'totalAmount' => (float)$row['total_amount'],
    'createdAt' => $row['created_at'],
    'updatedAt' => $row['updated_at']
  ];
}

function resolve_official_product_price(PDO $pdo, int $productId, int $tierId, float $weightKg): ?array
{
  if ($tierId > 0) {
    $stmt = $pdo->prepare(
      'SELECT id, weight_kg, price
       FROM product_price_tiers
       WHERE id = :tier_id AND product_id = :product_id
       LIMIT 1'
    );
    $stmt->execute([
      ':tier_id' => $tierId,
      ':product_id' => $productId
    ]);
    $tier = $stmt->fetch();

    if ($tier) {
      return [
        'weight_kg' => (float)$tier['weight_kg'],
        'price' => (float)$tier['price']
      ];
    }
  }

  if ($weightKg > 0) {
    $stmt = $pdo->prepare(
      'SELECT id, weight_kg, price
       FROM product_price_tiers
       WHERE product_id = :product_id AND weight_kg = :weight_kg
       ORDER BY id ASC
       LIMIT 1'
    );
    $stmt->execute([
      ':product_id' => $productId,
      ':weight_kg' => $weightKg
    ]);
    $tier = $stmt->fetch();

    if ($tier) {
      return [
        'weight_kg' => (float)$tier['weight_kg'],
        'price' => (float)$tier['price']
      ];
    }
  }

  return null;
}

if ($method === 'GET') {
  $user = require_auth();
  $view = strtolower(trim((string)($_GET['view'] ?? '')));
  $status = trim((string)($_GET['status'] ?? ''));
  $search = trim((string)($_GET['search'] ?? ''));

  $isStaffView = $user && in_array($user['user_role'], ['admin', 'staff'], true);

  $where = ['o.deleted_at IS NULL'];
  $params = [];

  if ($view === 'my' || (!$isStaffView && $user)) {
    $where[] = 'o.user_id = :user_id';
    $params[':user_id'] = $user['user_id'];
  }

  if ($status !== '') {
    $where[] = 'o.status = :status';
    $params[':status'] = $status;
  }

  if ($search !== '') {
    $searchValue = '%' . $search . '%';
    $where[] = '(o.order_number LIKE :search_order OR o.customer_name LIKE :search_customer OR o.delivery_address LIKE :search_address OR o.email LIKE :search_email)';
    $params[':search_order'] = $searchValue;
    $params[':search_customer'] = $searchValue;
    $params[':search_address'] = $searchValue;
    $params[':search_email'] = $searchValue;
  }

  $stmt = db()->prepare(
    'SELECT o.*
     FROM orders o
     WHERE ' . implode(' AND ', $where) . '
     ORDER BY o.id DESC'
  );
  $stmt->execute($params);
  $orders = $stmt->fetchAll();

  $output = [];
  foreach ($orders as $order) {
    $itemStmt = db()->prepare(
      'SELECT id, product_id, product_name, weight_kg, quantity, unit_price, line_total, special_instructions
       FROM order_items
       WHERE order_id = :order_id
       ORDER BY id ASC'
    );
    $itemStmt->execute([':order_id' => $order['id']]);
    $items = $itemStmt->fetchAll();

    $output[] = [
      ...order_row_to_api($order, !$isStaffView),
      'items' => $items
    ];
  }

  send_json(true, 'Orders loaded.', ['orders' => $output]);
}

if ($method === 'POST') {
  $user = require_auth();
  $data = get_request_data();
  $items = $data['items'] ?? [];
  $deliveryAddress = trim((string)($data['address'] ?? $data['deliveryAddress'] ?? ''));
  $contactPhone = trim((string)($data['phone'] ?? $data['contactPhone'] ?? ''));
  $deliveryDate = trim((string)($data['deliveryDate'] ?? $data['delivery_date'] ?? ''));
  $preferredDeliveryTime = trim((string)($data['preferredDeliveryTime'] ?? $data['preferred_delivery_time'] ?? ''));
  $specialInstructions = trim((string)($data['specialInstructions'] ?? ''));
  $paymentMethod = trim((string)($data['paymentMethod'] ?? 'Cash on Delivery')) ?: 'Cash on Delivery';

  if (!is_array($items) || count($items) === 0) {
    send_error('Order items are required.', 422);
  }

  if ($deliveryAddress === '' || $contactPhone === '' || $deliveryDate === '' || $preferredDeliveryTime === '') {
    send_error('Delivery address, contact number, preferred delivery date, and preferred delivery time are required.', 422);
  }

  if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $deliveryDate)) {
    send_error('Delivery date is invalid.', 422);
  }

  if (!preg_match('/^\d{2}:\d{2}$/', $preferredDeliveryTime) && !preg_match('/^\d{2}:\d{2}:\d{2}$/', $preferredDeliveryTime)) {
    send_error('Preferred delivery time is invalid.', 422);
  }

  $customerName = trim((string)($data['customerName'] ?? $data['fullName'] ?? ($user['full_name'] ?? '')));
  $email = normalize_email((string)($data['email'] ?? ($user['email'] ?? '')));
  $userId = $user['user_id'] ?? null;

  $pdo = db();
  $pdo->beginTransaction();

  try {
    $orderTotal = 0.0;
    $normalizedItems = [];

    foreach ($items as $item) {
      $productId = (int)($item['productId'] ?? $item['id'] ?? 0);
      $tierId = (int)($item['tierId'] ?? $item['priceTierId'] ?? 0);
      $productName = trim((string)($item['productName'] ?? $item['name'] ?? ''));
      $quantity = (float)($item['quantity'] ?? 1);
      $weightKg = (float)($item['weightKg'] ?? $item['kilos'] ?? $item['size'] ?? $item['weight_kg'] ?? 1);
      $unitPrice = (float)($item['unitPrice'] ?? $item['price'] ?? 0);

      if ($productId > 0) {
        $productSelect = orders_products_table_has_base_price_column()
          ? 'SELECT id, name, base_price_per_kg FROM products WHERE id = :id LIMIT 1'
          : 'SELECT id, name FROM products WHERE id = :id LIMIT 1';

        $productStmt = $pdo->prepare($productSelect);
        $productStmt->execute([':id' => $productId]);
        $product = $productStmt->fetch();

        if ($product) {
          $productName = $productName !== '' ? $productName : $product['name'];

          $officialTier = resolve_official_product_price($pdo, $productId, $tierId, $weightKg);
          if ($officialTier) {
            $weightKg = $officialTier['weight_kg'];
            $unitPrice = $officialTier['price'];
          } elseif ($unitPrice <= 0 && array_key_exists('base_price_per_kg', $product)) {
            $unitPrice = (float)$product['base_price_per_kg'];
          }
        }
      }

      if ($productName === '' || $unitPrice <= 0) {
        throw new RuntimeException('Invalid order item.');
      }

      $lineTotal = round($unitPrice * $quantity, 2);
      $orderTotal += $lineTotal;

      $normalizedItems[] = [
        'product_id' => $productId ?: null,
        'product_name' => $productName,
        'weight_kg' => $weightKg,
        'quantity' => $quantity,
        'unit_price' => $unitPrice,
        'line_total' => $lineTotal,
        'special_instructions' => trim((string)($item['specialInstructions'] ?? ''))
      ];
    }

    $orderStmt = $pdo->prepare(
      'INSERT INTO orders
       (order_number, user_id, customer_name, email, contact_phone, delivery_address, delivery_date, preferred_delivery_time, special_instructions, payment_method, status, total_amount, created_at, updated_at)
       VALUES
       ("", :user_id, :customer_name, :email, :contact_phone, :delivery_address, :delivery_date, :preferred_delivery_time, :special_instructions, :payment_method, "Pending", :total_amount, NOW(), NOW())'
    );
    $orderStmt->execute([
      ':user_id' => $userId,
      ':customer_name' => $customerName,
      ':email' => $email,
      ':contact_phone' => $contactPhone,
      ':delivery_address' => $deliveryAddress,
      ':delivery_date' => $deliveryDate,
      ':preferred_delivery_time' => strlen($preferredDeliveryTime) === 5 ? $preferredDeliveryTime . ':00' : $preferredDeliveryTime,
      ':special_instructions' => $specialInstructions,
      ':payment_method' => $paymentMethod,
      ':total_amount' => $orderTotal
    ]);

    $orderId = (int)$pdo->lastInsertId();
    $orderNumber = 'ORD-' . str_pad((string)$orderId, 3, '0', STR_PAD_LEFT);

    $pdo->prepare('UPDATE orders SET order_number = :order_number WHERE id = :id')
      ->execute([
        ':order_number' => $orderNumber,
        ':id' => $orderId
      ]);

    $itemStmt = $pdo->prepare(
      'INSERT INTO order_items
       (order_id, product_id, product_name, weight_kg, quantity, unit_price, line_total, special_instructions, created_at)
       VALUES
       (:order_id, :product_id, :product_name, :weight_kg, :quantity, :unit_price, :line_total, :special_instructions, NOW())'
    );

    foreach ($normalizedItems as $item) {
      $itemStmt->execute([
        ':order_id' => $orderId,
        ':product_id' => $item['product_id'],
        ':product_name' => $item['product_name'],
        ':weight_kg' => $item['weight_kg'],
        ':quantity' => $item['quantity'],
        ':unit_price' => $item['unit_price'],
        ':line_total' => $item['line_total'],
        ':special_instructions' => $item['special_instructions']
      ]);
    }

    $pdo->prepare(
      'INSERT INTO order_status_history (order_id, old_status, new_status, changed_by_user_id, remarks, created_at)
       VALUES (:order_id, NULL, "Pending", :changed_by_user_id, "Order created", NOW())'
    )->execute([
      ':order_id' => $orderId,
      ':changed_by_user_id' => $userId
    ]);

    $pdo->commit();

    log_activity($userId ? (int)$userId : null, $user['user_role'] ?? 'customer', 'order', 'Order placed', "Created order {$orderNumber}");

    send_json(true, 'Order placed successfully.', [
      'orderNumber' => $orderNumber,
      'orderId' => $orderId,
      'totalAmount' => $orderTotal
    ], 201);
  } catch (Throwable $e) {
    if ($pdo->inTransaction()) {
      $pdo->rollBack();
    }
    send_error('Unable to place order.', 500);
  }
}

if (in_array($method, ['PUT', 'PATCH'], true)) {
  require_role(['admin', 'staff']);
  $data = get_request_data();
  $orderId = (int)($data['orderId'] ?? $data['id'] ?? 0);
  $requestedStatus = trim((string)($data['status'] ?? ''));
  $newStatus = $requestedStatus === 'Confirmed' ? 'Being Prepared' : $requestedStatus;
  $remarks = trim((string)($data['remarks'] ?? $data['reason'] ?? ''));

  if ($orderId <= 0 || $newStatus === '') {
    send_error('Order id and status are required.', 422);
  }

  $stmt = db()->prepare('SELECT * FROM orders WHERE id = :id AND deleted_at IS NULL LIMIT 1');
  $stmt->execute([':id' => $orderId]);
  $order = $stmt->fetch();

  if (!$order) {
    send_error('Order not found.', 404);
  }

  $pdo = db();
  $pdo->beginTransaction();

  try {
    if ($newStatus === 'Cancelled') {
      $pdo->prepare(
        'UPDATE orders
         SET status = :status,
             cancel_reason = :cancel_reason,
             cancelled_at = NOW(),
             updated_at = NOW()
         WHERE id = :id'
      )->execute([
        ':status' => $newStatus,
        ':cancel_reason' => $remarks !== '' ? $remarks : null,
        ':id' => $orderId
      ]);
    } else {
      $pdo->prepare(
        'UPDATE orders
         SET status = :status,
             updated_at = NOW()
         WHERE id = :id'
      )->execute([
        ':status' => $newStatus,
        ':id' => $orderId
      ]);
    }

    $pdo->prepare(
      'INSERT INTO order_status_history
       (order_id, old_status, new_status, changed_by_user_id, remarks, created_at)
       VALUES (:order_id, :old_status, :new_status, :changed_by_user_id, :remarks, NOW())'
    )->execute([
      ':order_id' => $orderId,
      ':old_status' => $order['status'],
      ':new_status' => $newStatus,
      ':changed_by_user_id' => $user['user_id'],
      ':remarks' => $remarks
    ]);

    $pdo->commit();

    log_activity((int)$user['user_id'], $user['user_role'], 'order', 'Order status updated', "Order {$order['order_number']} changed to {$newStatus}");

    send_json(true, 'Order status updated successfully.');
  } catch (Throwable $e) {
    if ($pdo->inTransaction()) {
      $pdo->rollBack();
    }
    send_error('Unable to update order status.', 500);
  }
}

send_error('Method not allowed.', 405);
