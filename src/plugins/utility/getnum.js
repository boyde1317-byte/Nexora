import { resolveDisplayIdentity } from '../../lib/identity.js';
import { fill } from '../../../config/strings.js';

// Edit text here
const TEXT = {
  description: 'Reveal the real number behind a username/LID. Reply to or mention a user. Usage: .getnum @user',
  usage: 'Reply to a message or mention a user.\n\nExample: {prefix}getnum @user',
  hidden: 'Number hidden — no mapping for this account yet. They need to message in a shared group first.',
  result: '🔎 *WHOIS*\n\n• Name: {name}\n• Username: {username}\n• Number: +{number}\n• Chat: wa.me/{number}',
};

export default {
  name: 'getnum',
  aliases: ['realnumber', 'lid2pn', 'numcheck'],
  category: 'utility',
  description: TEXT.description,
  cooldown: 5000,
  execute: async ({ sock, m, prefix }) => {
    const target = m.msg?.contextInfo?.mentionedJid?.[0]
      || m.quoted?.sender
      || (m.isGroup ? null : m.from);
    if (!target) return m.reply(fill(TEXT.usage, { prefix: prefix || '.' }));

    const id = await resolveDisplayIdentity(sock, target, m.isGroup ? m.from : null);
    if (!id.number) return m.reply.error(TEXT.hidden);

    return m.reply(fill(TEXT.result, {
      name: id.pushName || 'unknown',
      username: id.username ? `@${id.username}` : 'none',
      number: id.number,
    }));
  },
};
