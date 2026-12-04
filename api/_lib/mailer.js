const tls = require('tls');

function getMailConfig() {
  const user = process.env.GMAIL_USER || '';
  const pass = (process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
  return { user, pass };
}

function sendSmtpHtmlEmail({ to, subject, html, replyTo }) {
  const { user, pass } = getMailConfig();
  if (!user || !pass) {
    return Promise.reject(new Error('Email service credentials (GMAIL_USER / GMAIL_APP_PASSWORD) are not configured.'));
  }

  return new Promise((resolve, reject) => {
    const client = tls.connect(465, 'smtp.gmail.com', { timeout: 10000 }, () => {});
    let step = 0;
    let settled = false;

    const finish = (err) => {
      if (settled) return;
      settled = true;
      if (err) reject(err);
      else resolve({ success: true });
    };

    const userB64 = Buffer.from(user).toString('base64');
    const passB64 = Buffer.from(pass).toString('base64');

    const headers = [
      `From: "Student Shop" <${user}>`,
      `To: ${to}`,
      replyTo ? `Reply-To: ${replyTo}` : null,
      `Subject: ${subject}`,
      `Content-Type: text/html; charset=utf-8`,
      ``,
      html,
      `.`
    ].filter(line => line !== null).join('\r\n');

    client.on('data', (data) => {
      const msg = data.toString();
      if (step === 0 && msg.startsWith('220')) {
        step = 1;
        client.write('EHLO localhost\r\n');
      } else if (step === 1 && msg.startsWith('250')) {
        step = 2;
        client.write('AUTH LOGIN\r\n');
      } else if (step === 2 && msg.startsWith('334')) {
        step = 3;
        client.write(`${userB64}\r\n`);
      } else if (step === 3 && msg.startsWith('334')) {
        step = 4;
        client.write(`${passB64}\r\n`);
      } else if (step === 4 && msg.startsWith('235')) {
        step = 5;
        client.write(`MAIL FROM:<${user}>\r\n`);
      } else if (step === 5 && msg.startsWith('250')) {
        step = 6;
        client.write(`RCPT TO:<${to}>\r\n`);
      } else if (step === 6 && msg.startsWith('250')) {
        step = 7;
        client.write('DATA\r\n');
      } else if (step === 7 && msg.startsWith('354')) {
        step = 8;
        client.write(`${headers}\r\n`);
      } else if (step === 8 && msg.startsWith('250')) {
        step = 9;
        client.write('QUIT\r\n');
        client.end();
        finish();
      } else if (msg.startsWith('5')) {
        client.end();
        finish(new Error(msg.trim()));
      }
    });

    client.on('error', (err) => finish(err));
    client.on('timeout', () => {
      client.destroy();
      finish(new Error('SMTP connection timed out after 10s'));
    });
  });
}

module.exports = { sendSmtpHtmlEmail };
