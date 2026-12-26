const nodemailer = require('nodemailer');

function createTransport() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (SMTP_HOST && SMTP_USER && SMTP_PASS) {
    const port = Number(SMTP_PORT) || 587;
    return nodemailer.createTransport({
      host: SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
    });
  }
  // No SMTP settings: nothing is sent, the message is only printed in the server console
  return nodemailer.createTransport({ jsonTransport: true });
}

function buildMessage(event, proposal, detail = {}) {
  const title = proposal.title;
  if (event === 'accepted') {
    return {
      subject: `Proposal accepted: ${title}`,
      text: `${detail.name} accepted the proposal "${title}".\n\nThis is an acknowledgement, not a legal e-signature.`,
    };
  }
  if (event === 'declined') {
    return {
      subject: `Proposal declined: ${title}`,
      text: `${detail.name} declined the proposal "${title}".`,
    };
  }
  if (event === 'comment') {
    return {
      subject: `New comment on: ${title}`,
      text: `${detail.name} wrote a comment on "${title}":\n\n${detail.text}`,
    };
  }
  throw new Error(`Unknown event: ${event}`);
}

// Never throws. A mail problem must not break the request of the client.
async function notifyTeam(subject, text, transport) {
  const to = process.env.TEAM_EMAIL || process.env.ADMIN_EMAIL;
  if (!to) return { sent: false, reason: 'No team email address' };
  try {
    const mailer = transport || createTransport();
    const info = await mailer.sendMail({
      from: process.env.MAIL_FROM || 'Zalvantic Proposals <proposals@zalvantic.test>',
      to,
      subject,
      text,
    });
    const printedOnly = Boolean(info && info.message);
    if (printedOnly) {
      console.log(`[email not sent, no SMTP settings] To: ${to} | ${subject}`);
    }
    return { sent: !printedOnly };
  } catch (err) {
    console.error('Could not send the email:', err.message);
    return { sent: false, reason: err.message };
  }
}

module.exports = { buildMessage, notifyTeam };