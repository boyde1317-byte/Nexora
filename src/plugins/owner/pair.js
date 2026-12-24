import { mixedCard } from '../../lib/interactiveKit.js';
import { pairPageUrl } from '../../lib/brand.js';
import { MAX_EXTRA_SESSIONS } from '../../core/sessionManager.js';
import { listAndSend } from './sessions.js';
import { fill } from '../../../config/strings.js';

// Edit text here
const TEXT = {
  description: "Link your number as a bot session from the web pairing page. Usage: .pair",
  body: "*LINK YOUR WHATSAPP NUMBER*\n\nPairing is web-only: open the pairing page, enter your number with country code, and type the code WhatsApp shows you.\n\nA linked number runs as its own NEXORA bot (max {max}).\n\n`{prefix}sessions` — list linked sessions",
  noWebUrl: "*LINK YOUR WHATSAPP NUMBER*\n\nPairing is web-only — open the `/pair` page on this bot's website to link your number.\n\n`{prefix}sessions` — list linked sessions",
  footer: "NEXORA Pairing",
  pairFromBrowser: "🌐 Pair from the browser",
  pairNumber: "Pair a number",
  linkedSessions: "📱 Linked sessions",
};

export default {
  name: 'pair',
  aliases: ['addsession', 'linksession'],
  category: 'owner',
  description: TEXT.description,
  cooldown: 10000,
  permissions: { owner: false },
  requestable: true,
  execute: async ({ sock, m, args, prefix }) => {
    const p = prefix || '.';
    const sub = (args[0] || '').toLowerCase();
    if (sub === 'list' || sub === 'sessions') {
      return await listAndSend(sock, m, p);
    }
    const webPair = pairPageUrl();
    const body = fill(webPair ? TEXT.body : TEXT.noWebUrl, { prefix: p, max: MAX_EXTRA_SESSIONS });
    return await mixedCard(sock, m.from, { text: body, footer: TEXT.footer }, [
      ...(webPair ? [{ kind: 'webview', label: TEXT.pairFromBrowser, url: webPair, title: TEXT.pairNumber }] : []),
      { kind: 'action', label: TEXT.linkedSessions, cmd: `${p}sessions` },
    ], { quoted: m });
  },
};
