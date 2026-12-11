// Outgoing email over SMTP (e.g. an Infomaniak mailbox: mail.infomaniak.com:587).
// send() resolves to true when the message was accepted by the SMTP server.
export async function createMailer(config, log = console) {
  if (!config.SMTP_HOST) {
    const dev = config.NODE_ENV !== 'production';
    return {
      configured: false,
      async send({ to, subject, text }) {
        // In development, print the message so verification/reset links can be followed.
        if (dev) log.info(`[mail] SMTP not configured. Message for ${to}: ${subject}\n${text}`);
        else log.warn('[mail] SMTP is not configured; an email was not sent');
        return false;
      },
    };
  }
  const nodemailer = (await import('nodemailer')).default;
  const port = Number(config.SMTP_PORT || 587);
  const transport = nodemailer.createTransport({
    host: config.SMTP_HOST,
    port,
    secure: port === 465,     // 465 = implicit TLS
    requireTLS: port !== 465, // 587 = STARTTLS, refuse to send in clear text
    auth: { user: config.SMTP_USER, pass: config.SMTP_PASSWORD },
  });
  return {
    configured: true,
    transport,
    async send({ to, subject, text }) {
      try {
        await transport.sendMail({ from: config.MAIL_FROM || config.SMTP_USER, to, subject, text });
        return true;
      } catch (e) {
        log.error('[mail] send failed:', e.message);
        return false;
      }
    },
  };
}
