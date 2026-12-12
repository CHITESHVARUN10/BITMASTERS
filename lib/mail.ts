import nodemailer from 'nodemailer'
import { ImapFlow } from 'imapflow'
import { simpleParser } from 'mailparser'
import type { Db } from 'mongodb'
const e = process.env
export const mailReady = () => Boolean(e.SMTP_HOST && e.MAIL_USER && e.MAIL_PASSWORD)
export const inboxReady = () => Boolean(e.IMAP_HOST && e.MAIL_USER && e.MAIL_PASSWORD)
export async function send(
  to: string,
  subject: string,
  text: string,
  reply: string,
  files: { filename: string; content: Buffer }[],
) {
  const port = Number(e.SMTP_PORT || 465)
  const transport = nodemailer.createTransport({
    host: e.SMTP_HOST,
    port,
    secure: port === 465,
    requireTLS: true,
    auth: { user: e.MAIL_USER, pass: e.MAIL_PASSWORD },
  })
  return (
    await transport.sendMail({
      from: { name: 'BitMasters', address: e.MAIL_USER! },
      to,
      subject,
      text,
      inReplyTo: reply || undefined,
      attachments: files,
    })
  ).messageId
}
export async function sync(d: Db) {
  const imap = new ImapFlow({
    host: e.IMAP_HOST!,
    port: Number(e.IMAP_PORT || 993),
    secure: true,
    auth: { user: e.MAIL_USER!, pass: e.MAIL_PASSWORD! },
    logger: false,
  })
  await imap.connect()
  try {
    for (const folder of ['INBOX', e.SENT_FOLDER].filter(Boolean) as string[]) {
      const box = await imap.mailboxOpen(folder, { readOnly: true })
      if (!box.exists) continue
      const batch = await imap.fetchAll(Math.max(1, box.exists - 49) + ':*', {
        source: { start: 0, maxLength: 1048576 },
        size: true,
      })
      for (const m of batch) {
        if (!m.source || (m.size || 0) > 1048576) continue
        const mail = await simpleParser(m.source, { skipHtmlToText: true, skipTextToHtml: true })
        const sent = folder !== 'INBOX'
        const address = sent ? (Array.isArray(mail.to) ? mail.to[0] : mail.to) : mail.from
        if (!mail.messageId) continue
        await d.collection('records').updateOne(
          { kind: 'mail', messageId: mail.messageId },
          {
            $setOnInsert: {
              email: address?.value[0]?.address || '',
              subject: mail.subject || '(No subject)',
              body: mail.text?.slice(0, 20000) || 'View HTML in the original mailbox.',
              status: sent ? 'Sent' : 'Received',
              created: (mail.date || new Date()).toISOString(),
              author: 'Mailbox',
              reply: mail.inReplyTo || '',
            },
          },
          { upsert: true },
        )
      }
    }
  } finally {
    await imap.logout()
  }
}
