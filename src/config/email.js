
const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 587),
  secure: Number(process.env.SMTP_PORT) === 465,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const escapeHtml = (value = "") =>
  String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);

const formatPrice = (amount) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
  }).format(Number(amount || 0));

const sendAdminGiftOrderEmail = async (order) => {
  if (!process.env.NOTIFICATION_EMAIL) {
    throw new Error("NOTIFICATION_EMAIL is not configured.");
  }

  const items = order.items || [];

  const itemRows = items.map((item) => `
    <tr>
      <td style="padding:12px;border-bottom:1px solid #eee;">
        ${escapeHtml(item.name)}
      </td>

      <td style="padding:12px;text-align:center;border-bottom:1px solid #eee;">
        ${Number(item.quantity || 1)}
      </td>

      <td style="padding:12px;text-align:right;border-bottom:1px solid #eee;">
        ${formatPrice(
          item.lineTotal ??
          Number(item.price || 0) * Number(item.quantity || 1)
        )}
      </td>
    </tr>
  `).join("");

  const html = `
    <div style="font-family:Arial,sans-serif;color:#222;max-width:700px;margin:auto;">

      <div style="background:#0052ff;padding:25px;text-align:center;">
        <h1 style="color:white;margin:0;">PH Logs</h1>
        <p style="color:white;">New Gift Order Notification</p>
      </div>

      <div style="padding:25px;">

        <h2>New Gift Order Received</h2>

        <p>
          A customer has successfully placed a gift order.
          Please review the order details below.
        </p>

        <div style="background:#f4f6fa;padding:18px;border-radius:8px;">

          <p>
            <strong>Order ID:</strong>
            ${escapeHtml(order.orderId)}
          </p>

          <p>
            <strong>Order Date:</strong>
            ${
              order.createdAt
                ? new Date(order.createdAt).toLocaleString("en-NG")
                : "Just now"
            }
          </p>

          <p>
            <strong>Payment Status:</strong>
            ${escapeHtml(order.paymentStatus)}
          </p>

          <p>
            <strong>Delivery Status:</strong>
            ${escapeHtml(order.deliveryStatus)}
          </p>

        </div>

        <h3 style="margin-top:30px;">Purchased Gifts</h3>

        <table style="width:100%;border-collapse:collapse;">

          <thead>
            <tr style="background:#f4f6fa;">
              <th style="padding:12px;text-align:left;">Gift</th>
              <th style="padding:12px;">Quantity</th>
              <th style="padding:12px;text-align:right;">Amount</th>
            </tr>
          </thead>

          <tbody>
            ${itemRows}
          </tbody>

        </table>

        <h2 style="text-align:right;margin-top:20px;">
          Total Paid: ${formatPrice(order.total)}
        </h2>

        <h3 style="margin-top:30px;">Sender Information</h3>

        <p>
          <strong>Name:</strong>
          ${escapeHtml(order.senderName)}
        </p>

        <p>
          <strong>WhatsApp:</strong>
          ${escapeHtml(order.senderWhatsApp)}
        </p>

        <p>
          <strong>Email:</strong>
          ${escapeHtml(order.senderEmail)}
        </p>

        <h3 style="margin-top:30px;">Client / Recipient Information</h3>

        <p>
          <strong>Name:</strong>
          ${escapeHtml(order.recipientName)}
        </p>

        <p>
          <strong>Email:</strong>
          ${escapeHtml(order.recipientEmail || "Not provided")}
        </p>

        <p>
          <strong>Address:</strong>
          ${escapeHtml(order.recipientAddress)}
        </p>

        ${
          order.message
            ? `
              <h3>Gift Message</h3>
              <p>${escapeHtml(order.message)}</p>
            `
            : ""
        }

        <hr style="border:none;border-top:1px solid #eee;margin:30px 0;">

        <p style="color:#777;font-size:13px;">
          This is an automated notification from the PH Logs gift ordering system.
        </p>

      </div>
    </div>
  `;

  const text = `
NEW GIFT ORDER RECEIVED - PH LOGS

Order ID: ${order.orderId}
Order Date: ${order.createdAt || new Date().toISOString()}
Payment Status: ${order.paymentStatus}
Delivery Status: ${order.deliveryStatus}

PURCHASED GIFTS
${items.map((item) => `
${item.name}
Quantity: ${item.quantity}
Amount: ${formatPrice(item.lineTotal ?? item.price * item.quantity)}
`).join("\n")}

Total Paid: ${formatPrice(order.total)}

SENDER INFORMATION
Name: ${order.senderName}
WhatsApp: ${order.senderWhatsApp}
Email: ${order.senderEmail}

CLIENT INFORMATION
Name: ${order.recipientName}
Email: ${order.recipientEmail || "Not provided"}
Address: ${order.recipientAddress}

Gift Message: ${order.message || "None"}
  `;

  return transporter.sendMail({
    from: process.env.EMAIL_FROM || process.env.SMTP_USER,
    to: process.env.NOTIFICATION_EMAIL,
    subject: `New Gift Order - ${order.orderId}`,
    html,
    text,
  });
};

module.exports = {
  sendAdminGiftOrderEmail,
};
