/**
 * Square 予約通知 Webhook サーバー
 *
 * Square で予約（booking.created）が入ると、このサーバーがイベントを受け取り
 * オーナーへメール通知を送信します。
 *
 * セットアップ手順は .env.example を参照してください。
 */

import express from 'express';
import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { config } from 'dotenv';

config();

const app  = express();
const PORT = process.env.PORT || 3000;

// Square は raw body でシグネチャを検証するため raw ミドルウェアを先に適用
app.use('/webhook/square', express.raw({ type: 'application/json' }));
app.use(express.json());

// ── Square Webhook シグネチャ検証 ──────────────────────────────────────────
function verifySquareSignature(rawBody, signature, signingKey, requestUrl) {
  const hmac = crypto.createHmac('sha256', signingKey);
  hmac.update(requestUrl + rawBody);
  const expected = hmac.digest('base64');
  try {
    return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
  } catch {
    return false;
  }
}

// ── メール送信 ──────────────────────────────────────────────────────────────
function createTransporter() {
  return nodemailer.createTransport({
    host:   process.env.SMTP_HOST,
    port:   parseInt(process.env.SMTP_PORT || '587', 10),
    secure: process.env.SMTP_PORT === '465',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

async function sendBookingNotification(booking) {
  const transporter = createTransporter();

  const startAt  = new Date(booking.start_at);
  const dateStr  = startAt.toLocaleString('ja-JP', {
    timeZone:    'Asia/Tokyo',
    year:        'numeric',
    month:       'long',
    day:         'numeric',
    weekday:     'short',
    hour:        '2-digit',
    minute:      '2-digit',
  });

  const subject = `【新規予約】${dateStr} — Kumako Aroma Salon`;

  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #3a3530;">
      <div style="background: #8b7355; color: #fff; padding: 24px 32px; border-radius: 8px 8px 0 0;">
        <h1 style="margin: 0; font-size: 1.2rem; font-weight: 400; letter-spacing: .05em;">
          新しい予約が入りました
        </h1>
      </div>
      <div style="background: #faf8f4; padding: 32px; border: 1px solid #e8e0d5; border-top: none; border-radius: 0 0 8px 8px;">
        <table style="width: 100%; border-collapse: collapse; font-size: .95rem;">
          <tr>
            <th style="text-align: left; padding: 10px 0; width: 130px; color: #7a736c; font-weight: 400; border-bottom: 1px solid #e8e0d5;">予約ID</th>
            <td style="padding: 10px 0; border-bottom: 1px solid #e8e0d5;">${booking.id}</td>
          </tr>
          <tr>
            <th style="text-align: left; padding: 10px 0; color: #7a736c; font-weight: 400; border-bottom: 1px solid #e8e0d5;">予約日時</th>
            <td style="padding: 10px 0; border-bottom: 1px solid #e8e0d5; font-weight: 600;">${dateStr}</td>
          </tr>
          <tr>
            <th style="text-align: left; padding: 10px 0; color: #7a736c; font-weight: 400; border-bottom: 1px solid #e8e0d5;">ステータス</th>
            <td style="padding: 10px 0; border-bottom: 1px solid #e8e0d5;">${booking.status}</td>
          </tr>
          ${booking.customer_note ? `
          <tr>
            <th style="text-align: left; padding: 10px 0; color: #7a736c; font-weight: 400; border-bottom: 1px solid #e8e0d5;">メモ</th>
            <td style="padding: 10px 0; border-bottom: 1px solid #e8e0d5;">${booking.customer_note}</td>
          </tr>` : ''}
          ${booking.location_id ? `
          <tr>
            <th style="text-align: left; padding: 10px 0; color: #7a736c; font-weight: 400;">場所ID</th>
            <td style="padding: 10px 0;">${booking.location_id}</td>
          </tr>` : ''}
        </table>
        <div style="margin-top: 28px; text-align: center;">
          <a href="https://squareup.com/dashboard/appointments/overview"
             style="background: #8b7355; color: #fff; padding: 12px 28px; border-radius: 6px; text-decoration: none; font-size: .95rem;">
            Square ダッシュボードで確認する
          </a>
        </div>
      </div>
      <p style="text-align: center; font-size: .78rem; color: #7a736c; margin-top: 16px;">
        Kumako Aroma Salon — 予約通知システム
      </p>
    </div>
  `;

  await transporter.sendMail({
    from:    `"Kumako Aroma Salon 予約通知" <${process.env.SMTP_USER}>`,
    to:      process.env.NOTIFY_EMAIL,
    subject,
    html,
  });

  console.log(`[通知送信完了] ${subject}`);
}

// ── Webhook エンドポイント ───────────────────────────────────────────────────
app.post('/webhook/square', async (req, res) => {
  const signature  = req.headers['x-square-hmacsha256-signature'];
  const signingKey = process.env.SQUARE_WEBHOOK_SIGNATURE_KEY;
  const webhookUrl = `${process.env.WEBHOOK_BASE_URL}/webhook/square`;
  const rawBody    = req.body.toString('utf8');

  // シグネチャ検証
  if (!signature || !signingKey || !verifySquareSignature(rawBody, signature, signingKey, webhookUrl)) {
    console.warn('[警告] Webhook シグネチャ検証失敗');
    return res.status(401).json({ error: 'Invalid signature' });
  }

  let event;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return res.status(400).json({ error: 'Invalid JSON' });
  }

  console.log(`[Webhook受信] type=${event.type}`);

  // 予約作成イベントのみ通知
  if (event.type === 'booking.created') {
    const booking = event.data?.object?.booking;
    if (booking) {
      try {
        await sendBookingNotification(booking);
      } catch (err) {
        console.error('[メール送信エラー]', err.message);
        // Square には 200 を返しリトライさせない
      }
    }
  }

  res.status(200).json({ received: true });
});

// ── ヘルスチェック ──────────────────────────────────────────────────────────
app.get('/health', (_req, res) => res.json({ status: 'ok' }));

app.listen(PORT, () => {
  console.log(`Square Webhook サーバー起動中 — ポート ${PORT}`);
  console.log(`エンドポイント: POST /webhook/square`);
});
