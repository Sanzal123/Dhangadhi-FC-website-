const nodemailer = require('nodemailer');

function mailConfig() {
  const host = String(process.env.SMTP_HOST || '').trim();
  const port = Number(process.env.SMTP_PORT || 587);
  const user = String(process.env.SMTP_USER || '').trim();
  const password = String(process.env.SMTP_PASSWORD || '').replace(/\s/g, '');
  const from = String(process.env.SMTP_FROM || '').trim();
  const appUrl = new URL(process.env.APP_URL || 'http://localhost:3000');
  const secureSetting = String(process.env.SMTP_SECURE || '').toLowerCase();

  if (!host || !user || !password || !from) {
    throw new Error('Set SMTP_HOST, SMTP_USER, SMTP_PASSWORD and SMTP_FROM to enable email.');
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('SMTP_PORT must be a valid port number.');
  if (secureSetting && !['true', 'false'].includes(secureSetting)) {
    throw new Error('SMTP_SECURE must be true or false.');
  }
  if (!['http:', 'https:'].includes(appUrl.protocol) || appUrl.username || appUrl.password) {
    throw new Error('APP_URL must be an HTTP or HTTPS URL without credentials.');
  }

  return {
    host,
    port,
    user,
    password,
    from,
    appUrl,
    secure: secureSetting ? secureSetting === 'true' : port === 465,
  };
}

function assertEmailConfigured() {
  mailConfig();
}

async function sendVerificationEmail(to, token) {
  const config = mailConfig();
  const verificationUrl = new URL('/api/account/verify', config.appUrl);
  verificationUrl.searchParams.set('token', token);

  const transport = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: { user: config.user, pass: config.password },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });

  await transport.sendMail({
    from: config.from,
    to,
    subject: 'Verify your Dhangadhi FC account',
    text: [
      'Thanks for creating a Dhangadhi FC fan account.',
      '',
      'Verify your email address using this link. It expires in 24 hours:',
      verificationUrl.href,
      '',
      'If you did not create this account, you can ignore this message.',
    ].join('\n'),
  });
}

module.exports = { assertEmailConfigured, sendVerificationEmail };
