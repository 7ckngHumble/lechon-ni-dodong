<?php

return [
  "app" => [
    "name" => "Lechon Ni Dodong API",
    "frontend_url" => "https://your-frontend-domain.com",
    "base_url" => "https://your-domain.com/backend",
    "verification_ttl_minutes" => 60,
    "reset_ttl_minutes" => 30,
    "token_ttl_days" => 30
  ],
  "db" => [
    "host" => "127.0.0.1",
    "port" => 3306,
    "name" => "your_database_name",
    "user" => "your_database_user",
    "pass" => "your_database_password",
    "charset" => "utf8mb4"
  ],
  "smtp" => [
    "host" => "smtp.gmail.com",
    "port" => 587,
    "username" => "your_email@example.com",
    "password" => "your_app_password",
    "from_email" => "your_email@example.com",
    "from_name" => "Lechon Ni Dodong",
    "encryption" => "tls"
  ]
];
