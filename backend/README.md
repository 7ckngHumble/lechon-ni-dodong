# Lechon Ni Dodong Backend

PHP + MySQL backend for the Vite/React frontend.

## Setup

1. Copy this `backend/` folder into your `htdocs` folder.
2. Create the database by importing [`database.sql`](./database.sql) in phpMyAdmin.
3. Edit [`config/config.php`](./config/config.php) with your local MySQL and Gmail SMTP settings.
4. Run Composer inside the backend folder:

```bash
composer install
```

5. Open [`setup/create-admin.php`](./setup/create-admin.php) once in the browser to create the first admin account.

## Important backend paths

- Auth register: `api/auth/register.php`
- Verify email: `api/auth/verify-email.php`
- Login: `api/auth/login.php`
- Forgot password: `api/auth/forgot-password.php`
- Reset password page: `auth/reset-password.php`
- Logout: `api/auth/logout.php`
- Current user: `api/auth/me.php`
- Profile update: `api/profile.php`
- Password change: `api/profile-password.php`
- Products CRUD: `api/products.php`
- Orders CRUD: `api/orders.php`
- Customer management: `api/admin/users.php`
- Staff management: `api/admin/staff.php`
- Admin activity logs: `api/admin/activity-logs.php`

## Frontend integration notes

Use Axios from the React app with `Authorization: Bearer <token>` for authenticated requests.

When you wire the frontend later, install it in the React project first:

```bash
npm install axios
```

Example payloads:

### Register

```json
{
  "fullName": "Juan Dela Cruz",
  "email": "juan@example.com",
  "phone": "09123456789",
  "username": "juan123",
  "password": "password123",
  "confirmPassword": "password123"
}
```

### Login

```json
{
  "username": "juan123",
  "password": "password123"
}
```

### Place order

```json
{
  "items": [
    {
      "productId": 1,
      "name": "Lechon Maalat",
      "quantity": 1,
      "weightKg": 5,
      "pricePerKilo": 500
    }
  ],
  "address": "Cebu City, Cebu",
  "phone": "09123456789",
  "specialInstructions": "Extra crispy skin",
  "paymentMethod": "Cash on Delivery"
}
```

## Gmail SMTP

Use a Gmail App Password, not your normal Gmail password.

## Notes

- The login flow only works after email verification.
- Admin-created customer/staff accounts get a password setup email.
- Order statuses are aligned with your frontend views:
  - `Pending`
  - `Confirmed`
  - `Being Prepared`
  - `Out for Delivery`
  - `Delivered`
  - `Cancelled`
