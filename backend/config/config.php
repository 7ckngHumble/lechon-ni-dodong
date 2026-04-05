<?php

return [
  "app" => [
    "name" => "Lechon Ni Dodong API",
    "frontend_url" => "http://localhost:5173",
    "base_url" => "http://localhost/backend",
    "verification_ttl_minutes" => 60,
    "reset_ttl_minutes" => 30,
    "token_ttl_days" => 30
  ],
  "db" => [
    "host" => "127.0.0.1",
    "port" => 3306,
    "name" => "lechon_ni_dodong",
    "user" => "root",
    "pass" => "",
    "charset" => "utf8mb4"
  ],
  "smtp" => [
    "host" => "smtp.gmail.com",
    "port" => 587,
    "username" => "",
    "password" => "",
    "from_email" => "",
    "from_name" => "Lechon Ni Dodong",
    "encryption" => "tls"
  ]
];
