// Plain-text info surfaces (stats/about/credits). No rich-response shapes.
import brand from '../../config/brand.js';

export const CHANNEL_URL = 'https://whatsapp.com/channel/0029Vb7eSHf42Dcmdd3XA326';
export const SUPPORT_URL = CHANNEL_URL;
export const GITHUB_URL = 'https://github.com/boyde1317-byte/NexoraFlex';

const BOT = brand.name || 'Nexora';

export function productItemCard({ title, brand: b, price, salePrice, productUrl } = {}) {
  const lines = [`*${title || BOT}*`];
  if (b) lines.push(b);
  if (price) lines.push(salePrice ? `${price} (${salePrice})` : String(price));
  if (productUrl) lines.push(productUrl);
  return { text: lines.join('\n') };
}
export function markdownText(text) { return { text: String(text || '') }; }
export function followUpPills(items = []) {
  const list = Array.isArray(items) ? items : [items];
  return { text: list.map(i => `• ${typeof i === 'string' ? i : i.text || i.label || ''}`).join('\n') };
}
export function extWidget({ title, subtitle, ctas = [] } = {}) {
  return { text: [title, subtitle, ...ctas.map(c => `• ${c.label || ''}`)].filter(Boolean).join('\n') };
}
export function rawPrimitive(obj) { return obj; }
export function singleSection(primitive) { return primitive; }
export function hScrollSection(primitives = []) { return { text: primitives.map(p => p?.text || '').filter(Boolean).join('\n\n') }; }

function collectText(node, out = []) {
  if (!node) return out;
  if (typeof node === 'string') { out.push(node); return out; }
  if (Array.isArray(node)) { node.forEach(n => collectText(n, out)); return out; }
  if (node.text) out.push(node.text);
  if (node.messageText) out.push(node.messageText);
  for (const k of ['sections', 'submessages', 'primitives']) if (node[k]) collectText(node[k], out);
  return out;
}

export async function sendUnifiedRich(sock, jid, { sections = [], submessages = [], quoted = null } = {}) {
  const text = [...collectText(submessages), ...collectText(sections)].filter(Boolean).join('\n\n');
  return sock.sendMessage(jid, { text: text || BOT }, quoted ? { quoted } : {});
}

export async function sendStatsRich(sock, jid, { markdown, headline = '📊 Live', title = `${BOT} Statistics`, quoted = null } = {}) {
  return sock.sendMessage(jid, { text: `📊 *${title}*\n${headline}\n\n${markdown || ''}\n\n📢 ${CHANNEL_URL}` }, quoted ? { quoted } : {});
}
export async function sendAboutRich(sock, jid, { markdown, body, footer, status = '🟢 Online', quoted = null } = {}) {
  return sock.sendMessage(jid, { text: `ℹ️ *${body || BOT}*\n${status}${footer ? `\n${footer}` : ''}\n\n${markdown || ''}` }, quoted ? { quoted } : {});
}
export async function sendCreditsRich(sock, jid, { markdown, title = 'Credits', quoted = null } = {}) {
  return sock.sendMessage(jid, { text: `💚 *${title}*\n\n${markdown || ''}\n\n⭐ ${GITHUB_URL}` }, quoted ? { quoted } : {});
}
