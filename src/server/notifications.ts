import nodemailer from 'nodemailer';
import { db } from '../db/database.ts';
import type { Order, SiteSettings } from '../types/index.ts';

function escHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getEmailProviderStatus() {
  const resendConfigured = Boolean((process.env.RESEND_API_KEY || '').trim());
  const smtpHost = (process.env.SMTP_HOST || '').trim();
  const smtpUser = (process.env.SMTP_USER || '').trim();
  const smtpPass = (process.env.SMTP_PASS || '').trim();
  const smtpConfigured = Boolean(smtpHost && smtpUser && smtpPass);
  const fromAddress = (process.env.EMAIL_FROM || (smtpUser ? `ZEVRN <${smtpUser}>` : 'ZEVRN <orders@zevrn.in>')).trim();

  return {
    provider: resendConfigured ? 'Resend API' : smtpConfigured ? 'SMTP Transport' : 'Not Configured (Audit Logged Only)',
    configured: resendConfigured || smtpConfigured,
    resendConfigured,
    smtpConfigured,
    fromAddress,
  };
}

export interface EmailSendResult {
  ok: boolean;
  provider: 'resend' | 'smtp' | 'none';
  statusLabel: string;
  error?: string;
}

export async function sendTransactionalEmail(to: string, subject: string, html: string): Promise<EmailSendResult> {
  const resendKey = (process.env.RESEND_API_KEY || '').trim();
  const smtpHost = (process.env.SMTP_HOST || '').trim();
  const smtpPort = Number(process.env.SMTP_PORT || 587);
  const smtpSecure = process.env.SMTP_SECURE === 'true' || smtpPort === 465;
  const smtpUser = (process.env.SMTP_USER || '').trim();
  const smtpPass = (process.env.SMTP_PASS || '').trim();
  const from = (process.env.EMAIL_FROM || (smtpUser ? `ZEVRN <${smtpUser}>` : 'ZEVRN <orders@zevrn.in>')).trim();

  if (resendKey) {
    try {
      const resp = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ from, to: [to], subject, html }),
      });
      if (resp.ok) {
        return { ok: true, provider: 'resend', statusLabel: 'Sent via Resend' };
      }
      const errText = await resp.text().catch(() => resp.statusText);
      return { ok: false, provider: 'resend', statusLabel: `Failed (Resend HTTP ${resp.status})`, error: errText };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Resend network error';
      return { ok: false, provider: 'resend', statusLabel: 'Failed (Resend Error)', error: msg };
    }
  }

  if (smtpHost && smtpUser && smtpPass) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: Number.isNaN(smtpPort) ? 587 : smtpPort,
        secure: smtpSecure,
        auth: { user: smtpUser, pass: smtpPass },
      });
      await transporter.sendMail({ from, to, subject, html });
      return { ok: true, provider: 'smtp', statusLabel: 'Sent via SMTP' };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'SMTP dispatch error';
      return { ok: false, provider: 'smtp', statusLabel: 'Failed (SMTP Error)', error: msg };
    }
  }

  return {
    ok: false,
    provider: 'none',
    statusLabel: 'Queued (Add RESEND_API_KEY or SMTP secrets)',
  };
}

export async function recordNotificationAndEmail(params: {
  notificationType: 'order' | 'contact' | 'newsletter' | 'system';
  notificationTitle: string;
  notificationMessage: string;
  orderNumber?: string;
  recipientEmail: string;
  emailSubject: string;
  emailPreview: string;
  emailHtml: string;
  eventType: string;
}): Promise<EmailSendResult> {
  db.prepare(
    `INSERT INTO notifications (type, title, message, order_number) VALUES (?, ?, ?, ?)`
  ).run(
    params.notificationType,
    params.notificationTitle,
    params.notificationMessage,
    params.orderNumber || null
  );

  const delivery = await sendTransactionalEmail(
    params.recipientEmail,
    params.emailSubject,
    params.emailHtml
  );

  db.prepare(
    `INSERT INTO email_logs (recipient, subject, body_preview, event_type, status) VALUES (?, ?, ?, ?, ?)`
  ).run(
    params.recipientEmail,
    params.emailSubject,
    params.emailPreview,
    params.eventType,
    delivery.statusLabel
  );

  return delivery;
}

export async function dispatchNewOrderNotifications(
  order: Order,
  emailConfig?: SiteSettings['emailNotifications']
) {
  const adminEmail = (emailConfig?.adminEmail || 'zevrn74@gmail.com').trim() || 'zevrn74@gmail.com';
  const sendCustomer = emailConfig?.sendCustomerOrderConfirmation !== false;
  const notifyAdmin = emailConfig?.notifyAdminOnOrder !== false;

  const itemsRowsHtml = order.items
    .map(
      (item) => `
        <tr>
          <td style="padding:10px 8px;border-bottom:1px solid #e5dfd3;">
            <strong>${escHtml(item.name)}</strong><br/>
            <span style="font-size:12px;color:#555;">SKU: ${escHtml(item.sku)} · Size: ${escHtml(item.size)} · Colour: ${escHtml(item.color)}</span>
          </td>
          <td style="padding:10px 8px;border-bottom:1px solid #e5dfd3;text-align:center;">${item.quantity}</td>
          <td style="padding:10px 8px;border-bottom:1px solid #e5dfd3;text-align:right;font-family:monospace;">₹${(item.price * item.quantity).toLocaleString('en-IN')}</td>
        </tr>
      `
    )
    .join('');

  const orderDate = order.createdAt.slice(0, 19).replace('T', ' ');
  const fullAddress = `${escHtml(order.addressLine)}, ${escHtml(order.city)}, ${escHtml(order.state)} — ${escHtml(order.pinCode)}`;

  let customerDelivery: EmailSendResult = { ok: false, provider: 'none', statusLabel: 'Disabled by Admin' };
  let adminDelivery: EmailSendResult = { ok: false, provider: 'none', statusLabel: 'Disabled by Admin' };

  // Always add admin dashboard bell notification
  db.prepare(
    `INSERT INTO notifications (type, title, message, order_number) VALUES ('order', ?, ?, ?)`
  ).run(
    `New COD Order ${order.orderNumber}`,
    `${order.customerName} placed a ₹${order.totalAmount.toLocaleString('en-IN')} Cash on Delivery order (${order.city}, ${order.state}).`,
    order.orderNumber
  );

  // 1. Customer Order Confirmation Email
  if (sendCustomer) {
    const custHtml = `
      <div style="font-family:'Helvetica Neue',Arial,sans-serif;color:#101010;max-width:620px;margin:0 auto;background:#F5F1E8;border:1px solid #101010;">
        <div style="background:#101010;color:#F5F1E8;padding:24px 28px;">
          <p style="margin:0;letter-spacing:0.28em;font-size:22px;font-weight:600;">ZEVRN</p>
          <p style="margin:6px 0 0;font-size:11px;letter-spacing:0.16em;color:#B49A68;text-transform:uppercase;">Wear Your Identity · Define Your Era</p>
        </div>
        <div style="padding:28px;background:#FFFFFF;">
          <h2 style="margin:0 0 8px;font-size:20px;">Order Confirmation — ${escHtml(order.orderNumber)}</h2>
          <p style="margin:0 0 18px;font-size:14px;color:#292929;">Dear ${escHtml(order.customerName)}, your Cash on Delivery order has been confirmed and queued at the ZEVRN Atelier.</p>
          <div style="background:#F5F1E8;padding:14px 16px;margin-bottom:18px;font-size:13px;">
            <p style="margin:0 0 6px;"><strong>Order ID:</strong> ${escHtml(order.orderNumber)}</p>
            <p style="margin:0 0 6px;"><strong>Order Date:</strong> ${escHtml(orderDate)}</p>
            <p style="margin:0 0 6px;"><strong>Payment Method:</strong> Cash on Delivery (Pay cash on arrival)</p>
            <p style="margin:0;"><strong>COD Amount Payable:</strong> ₹${order.totalAmount.toLocaleString('en-IN')}</p>
          </div>
          <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:16px;">
            <thead>
              <tr style="background:#101010;color:#F5F1E8;text-align:left;">
                <th style="padding:8px;">Garment</th>
                <th style="padding:8px;text-align:center;">Qty</th>
                <th style="padding:8px;text-align:right;">Total</th>
              </tr>
            </thead>
            <tbody>${itemsRowsHtml}</tbody>
          </table>
          <p style="font-size:13px;margin:0 0 6px;"><strong>Shipping To:</strong> ${fullAddress}</p>
          <p style="font-size:13px;margin:0 0 18px;"><strong>Contact Phone:</strong> ${escHtml(order.customerPhone)}</p>
          <p style="font-size:12px;color:#555;margin:0;">Track your parcel anytime at <a href="https://zevrn.in/track-order" style="color:#101010;">https://zevrn.in/track-order</a> or reach us on WhatsApp at +91 7838990698.</p>
        </div>
      </div>
    `;
    const subject = `ZEVRN Order Confirmed — ${order.orderNumber} (Cash on Delivery)`;
    customerDelivery = await sendTransactionalEmail(order.customerEmail, subject, custHtml);
    db.prepare(
      `INSERT INTO email_logs (recipient, subject, body_preview, event_type, status) VALUES (?, ?, ?, ?, ?)`
    ).run(
      order.customerEmail,
      subject,
      `Order ${order.orderNumber} confirmed for ₹${order.totalAmount.toLocaleString('en-IN')} COD.`,
      'ORDER_PLACED_CUSTOMER',
      customerDelivery.statusLabel
    );
  }

  // 2. Admin New Order Notification Email (zevrn74@gmail.com)
  if (notifyAdmin) {
    const adminHtml = `
      <div style="font-family:'Helvetica Neue',Arial,sans-serif;color:#101010;max-width:640px;margin:0 auto;border:1px solid #101010;background:#FFFFFF;">
        <div style="background:#101010;color:#F5F1E8;padding:20px 24px;">
          <p style="margin:0;font-size:11px;letter-spacing:0.18em;color:#B49A68;text-transform:uppercase;">ZEVRN Admin Order Alert</p>
          <h2 style="margin:6px 0 0;font-size:20px;">New COD Order: ${escHtml(order.orderNumber)} — ₹${order.totalAmount.toLocaleString('en-IN')}</h2>
        </div>
        <div style="padding:24px;font-size:13px;">
          <p style="margin:0 0 6px;"><strong>Order ID:</strong> ${escHtml(order.orderNumber)}</p>
          <p style="margin:0 0 6px;"><strong>Order Date:</strong> ${escHtml(orderDate)}</p>
          <p style="margin:0 0 6px;"><strong>Customer Name:</strong> ${escHtml(order.customerName)}</p>
          <p style="margin:0 0 6px;"><strong>Phone Number:</strong> ${escHtml(order.customerPhone)}</p>
          <p style="margin:0 0 6px;"><strong>Email:</strong> ${escHtml(order.customerEmail)}</p>
          <p style="margin:0 0 14px;"><strong>Delivery Address:</strong> ${fullAddress}</p>
          <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:16px;">
            <thead>
              <tr style="background:#F5F1E8;text-align:left;border-bottom:1px solid #101010;">
                <th style="padding:8px;">Item / Size / Color</th>
                <th style="padding:8px;text-align:center;">Qty</th>
                <th style="padding:8px;text-align:right;">Amount</th>
              </tr>
            </thead>
            <tbody>${itemsRowsHtml}</tbody>
          </table>
          <p style="margin:0 0 4px;"><strong>Subtotal:</strong> ₹${order.subtotal.toLocaleString('en-IN')}</p>
          ${order.discountAmount > 0 ? `<p style="margin:0 0 4px;"><strong>Discount (${escHtml(order.couponCode)}):</strong> -₹${order.discountAmount.toLocaleString('en-IN')}</p>` : ''}
          <p style="margin:0 0 4px;"><strong>Shipping:</strong> ₹${order.shippingCharge.toLocaleString('en-IN')}</p>
          <p style="margin:0 0 4px;font-size:15px;"><strong>Total COD Collectible:</strong> ₹${order.totalAmount.toLocaleString('en-IN')}</p>
          <p style="margin:0;"><strong>Payment Method:</strong> Cash on Delivery</p>
        </div>
      </div>
    `;
    const adminSubject = `[ZEVRN Admin] New COD Order ${order.orderNumber} — ₹${order.totalAmount.toLocaleString('en-IN')}`;
    adminDelivery = await sendTransactionalEmail(adminEmail, adminSubject, adminHtml);
    db.prepare(
      `INSERT INTO email_logs (recipient, subject, body_preview, event_type, status) VALUES (?, ?, ?, ?, ?)`
    ).run(
      adminEmail,
      adminSubject,
      `${order.customerName} (${order.customerPhone}) · ${order.items.length} item(s) · ₹${order.totalAmount} COD`,
      'ORDER_PLACED_ADMIN',
      adminDelivery.statusLabel
    );
  }

  return { customerDelivery, adminDelivery };
}

export async function dispatchOrderStatusEmail(
  order: Order,
  emailConfig?: SiteSettings['emailNotifications']
) {
  if (emailConfig?.sendStatusUpdates === false) return;
  const statusMap: Record<string, string> = {
    Confirmed: 'Your ZEVRN order has been confirmed and queued for tailoring inspection.',
    Packed: 'Your ZEVRN pieces have been packed in archival packaging and await courier handoff.',
    Shipped: `Your ZEVRN order has shipped${order.trackingNumber ? ` (Tracking: ${order.trackingNumber})` : ''}.`,
    'Out for Delivery': `Your ZEVRN order is out for delivery today. Keep ₹${order.totalAmount.toLocaleString('en-IN')} cash ready for COD collection.`,
    Delivered: 'Your ZEVRN order has been delivered. Thank you for wearing your identity.',
    Cancelled: 'Your ZEVRN order has been cancelled as requested.',
  };

  const summary = statusMap[order.orderStatus];
  if (!summary) return;

  const subject = `ZEVRN Order ${order.orderNumber} — ${order.orderStatus}`;
  const statusResult = await sendTransactionalEmail(
    order.customerEmail,
    subject,
    `<div style="font-family:sans-serif;padding:24px;background:#F5F1E8;"><div style="background:#FFFFFF;padding:24px;border:1px solid #101010;"><h2>ZEVRN Order Update: ${escHtml(order.orderStatus)}</h2><p>${escHtml(summary)}</p><p><strong>Order ID:</strong> ${escHtml(order.orderNumber)}<br/><strong>COD Total:</strong> ₹${order.totalAmount.toLocaleString('en-IN')}</p></div></div>`
  );

  db.prepare(
    `INSERT INTO email_logs (recipient, subject, body_preview, event_type, status) VALUES (?, ?, ?, ?, ?)`
  ).run(
    order.customerEmail,
    subject,
    summary,
    `ORDER_STATUS_${order.orderStatus.toUpperCase().replace(/\s+/g, '_')}`,
    statusResult.statusLabel
  );
}
