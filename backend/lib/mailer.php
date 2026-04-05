<?php

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;

function send_mail(string $to, string $subject, string $htmlBody, string $textBody = ''): bool
{
  $cfg = app_config()['smtp'];

  if (!$cfg['host'] || !$cfg['username'] || !$cfg['password'] || !$cfg['from_email']) {
    return false;
  }

  try {
    $mail = new PHPMailer(true);
    $mail->isSMTP();
    $mail->Host = $cfg['host'];
    $mail->SMTPAuth = true;
    $mail->Username = $cfg['username'];
    $mail->Password = $cfg['password'];
    $mail->SMTPSecure = $cfg['encryption'];
    $mail->Port = (int) $cfg['port'];
    $mail->CharSet = 'UTF-8';

    $mail->setFrom($cfg['from_email'], $cfg['from_name']);
    $mail->addAddress($to);
    $mail->isHTML(true);
    $mail->Subject = $subject;
    $mail->Body = $htmlBody;
    $mail->AltBody = $textBody ?: strip_tags($htmlBody);

    return $mail->send();
  } catch (Exception $e) {
    return false;
  }
}

function send_verification_email(array $user, string $rawToken): bool
{
  $cfg = app_config();
  $link = rtrim($cfg['app']['base_url'], '/') . '/api/auth/verify-email.php?token=' . urlencode($rawToken);
  $subject = 'Verify your Lechon Ni Dodong account';

  $html = '<p>Hello ' . htmlspecialchars($user['full_name']) . ',</p>'
    . '<p>Thanks for creating your account. Please verify your email by clicking the button below:</p>'
    . '<p><a href="' . htmlspecialchars($link) . '" style="display:inline-block;padding:12px 18px;background:#f97316;color:#fff;text-decoration:none;border-radius:8px;">Verify Email</a></p>'
    . '<p>If the button does not work, copy and paste this link into your browser:</p>'
    . '<p>' . htmlspecialchars($link) . '</p>'
    . '<p>If you did not create this account, you can ignore this message.</p>';

  $text = "Hello {$user['full_name']}, verify your email: {$link}";

  return send_mail($user['email'], $subject, $html, $text);
}

function send_password_reset_email(array $user, string $rawToken): bool
{
  $cfg = app_config();
  $link = rtrim($cfg['app']['base_url'], '/') . '/auth/reset-password.php?token=' . urlencode($rawToken);
  $subject = 'Reset your Lechon Ni Dodong password';

  $html = '<p>Hello ' . htmlspecialchars($user['full_name']) . ',</p>'
    . '<p>We received a request to reset your password. Click the button below to continue:</p>'
    . '<p><a href="' . htmlspecialchars($link) . '" style="display:inline-block;padding:12px 18px;background:#f97316;color:#fff;text-decoration:none;border-radius:8px;">Reset Password</a></p>'
    . '<p>If the button does not work, copy and paste this link into your browser:</p>'
    . '<p>' . htmlspecialchars($link) . '</p>'
    . '<p>This link will expire soon for your security.</p>';

  $text = "Hello {$user['full_name']}, reset your password: {$link}";

  return send_mail($user['email'], $subject, $html, $text);
}
