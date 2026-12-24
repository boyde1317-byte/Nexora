// Card builders and senders.
import { ALPHA_FULLTEXT_HEADER_JPEG } from '../menu/alphaFulltextHeader.js';
import crypto from 'crypto';
import { generateWAMessageFromContent } from 'baileys';
import { baileysBridge } from '../core/baileysBridge.js';
import { capabilities } from '../core/capabilities.js';
import { buildFakeProductQuote } from './waUtils.js';
import { buildNavigationButton } from '../menu/buttonKit.js';
import { ASSET_URLS } from '../assets/assetUrls.js';
import brand from '../../config/brand.js';
import owner from '../../config/owner.js';
import { brandVcard, buildBrandContactQuote } from './brand.js';
import { tableCard } from './interactiveKit.js';


// --- infoCard ---

export async function sendInfoCard(
  sock,
  jid,
  {
    body,
    footer,
    title,
    subtitle,
    thumbnail,
    buttons,
    mentions = [],
    prefix = '.',
    productQuote = {},
  } = {},
  opts = {}
) {
  const quoteMessage = opts.quoted;
  const thumbUrl = thumbnail || ALPHA_FULLTEXT_HEADER_JPEG;
  const cardTitle = title || brand.name;

  // ── Download thumbnail buffer for product quote ────────────────────────
  let thumbBuf = null;
  try {
    if (Buffer.isBuffer(thumbUrl)) thumbBuf = thumbUrl;
    else { const res = await fetch(thumbUrl, { signal: AbortSignal.timeout(8000) }); if (res.ok) thumbBuf = Buffer.from(await res.arrayBuffer()); }
  } catch (_) {}

  // ── Build product quote (productMessage in reply bar) ──────────────────
  let contextInfo;
  try {
    const catalogQuote = buildFakeProductQuote({
      title:            productQuote.title || cardTitle,
      description:      productQuote.description || brand.description || `${brand.name} by ${brand.creator}`,
      currencyCode:     productQuote.currencyCode || 'USD',
      priceAmount1000:  productQuote.priceAmount1000 ?? 0,
      businessOwnerJid: productQuote.businessOwnerJid || '0@s.whatsapp.net',
      ...(thumbBuf ? { jpegThumbnail: thumbBuf } : {}),
      ...productQuote,
    });
    contextInfo = {
      stanzaId:      catalogQuote.key.id || 'info-card',
      participant:   catalogQuote.key.participant,
      remoteJid:     catalogQuote.key.remoteJid,
      quotedMessage: catalogQuote.message,
      mentionedJid:  mentions,
    };
  } catch (err) {
    console.warn('[infoCard] Product quote build failed:', err.message);
    contextInfo = { mentionedJid: mentions };
  }

  // ── Default buttons: quick-reply + navigation picker ───────────────────
  const effectiveButtons = buttons || [
    { displayText: '\u2630 Menu', id: `${prefix}menu`, type: 1 },
    buildNavigationButton(prefix),
  ];

  // ── Tier 1: sendButtonsCard ────────────────────────────────────────────
  if (capabilities.nativeFlow) {
    try {
      return await baileysBridge.sendButtonsCard(sock, jid, {
        body:      body,
        footer:    footer,
        title:     cardTitle,
        subtitle:  subtitle,
        thumbnail: thumbUrl,
        buttons:   effectiveButtons,
        contextInfo,
      }, { quoted: quoteMessage });
    } catch (err) {
      console.warn('[infoCard] Tier 1 (buttonKit) failed:', err.message);
    }
  }

  // ── Tier 2: nativeFlow fallback ─────────────────────────────────────────
  if (capabilities.nativeFlow) {
    try {
      return await baileysBridge.sendNativeFlow(sock, jid, {
        text:    `${body}\n\n${footer}`,
        footer:  `\u00A9 ${brand.name} by ${brand.creator}`,
        title:   cardTitle,
        image:   { url: thumbUrl },
        buttons: effectiveButtons.map(b => ({
          text: b.displayText || b.text || 'Button',
          id:   b.id || `${prefix}menu`,
        })),
      }, { quoted: quoteMessage });
    } catch (err) {
      console.warn('[infoCard] Tier 2 (nativeFlow) failed:', err.message);
    }
  }

  // ── Tier 3: plain text fallback ─────────────────────────────────────────
  return await sock.sendMessage(jid, {
    text:     `*${cardTitle}*\n\n${body}\n\n${footer}`,
    mentions: mentions,
  }, { quoted: quoteMessage });
}


// --- startCard ---

function resolveNumber(sock, phone) {
  const explicit = (phone || '').replace(/[^0-9]/g, '');
  if (explicit && !/^0+$/.test(explicit)) return explicit;
  const session = (sock?.user?.id || '').split(':')[0].split('@')[0].replace(/\D/g, '');
  if (session) return session;
  const cfg = (owner.ownerNumber || '').replace(/[^0-9]/g, '');
  return /^0+$/.test(cfg) ? '' : cfg;
}

export async function sendStartCard(sock, jid, {
  body,
  footer,
  title,
  label = '💬 Start chatting',
  kind = 'cta_url',
  phone,
  url,
  image = ASSET_URLS.menuBanner,
  replyId = 'start',
  quoted,
} = {}) {
  const number = resolveNumber(sock, phone);
  const name = brand.display?.name || brand.name;
  const target = url || (number ? `https://wa.me/${number}` : '');

  if (kind === 'legacy') {
    const { baileysBridge } = await import('../core/baileysBridge.js');
    return baileysBridge.sendButtonsCard(sock, jid, {
      body: body || `» *${name}*\n  › Nice to meet you.`,
      footer: footer || `© ${name}`,
      title: title || name,
      subtitle: brand.display?.tagline || brand.tagline,
      buttons: [{ displayText: label, id: 'start', type: 1 }],
      thumbnail: image,
    }, quoted ? { quoted } : {});
  }

  const buttons = kind === 'quick_reply'
    ? [{ text: label, id: replyId }]
    : [{ text: label, url: target }];
  if (kind !== 'quick_reply' && !target) throw new Error('startCard: no number or url for the CTA');
  return baileysBridge.sendNativeFlow(sock, jid, {
    text: body || `» *${name}*\n  › Nice to meet you.`,
    footer: footer || `© ${name}`,
    title: title || name,
    ...(image ? { image: typeof image === 'string' ? { url: image } : image } : {}),
    buttons,
  }, quoted ? { quoted } : {});
}

export async function sendStartContact(sock, jid, {
  displayName,
  phone,
  quoted,
} = {}) {
  const number = resolveNumber(sock, phone);
  const name = displayName || brand.display?.name || brand.name;
  const vcard = brandVcard({ botName: name, phone: number });
  return sock.sendMessage(jid, {
    contacts: {
      displayName: name,
      contacts: [{ vcard }],
    },
  }, quoted ? { quoted } : {});
}


// --- brandSheet ---

export const CTA_PRESETS = {
  brand: {
    display_text: '📊 View Brand Details',
    sheetType: 'Brand Information',
    addToCalendar: 'BRAND',
    viewOnMaps: 'View Website',
    manage: '📱 Contact',
    manageUnsupported: 'Brand Info',
    readMore: 'View Details',
  },
  credits: {
    display_text: '📊 View Credits',
    sheetType: 'Credits',
    addToCalendar: 'CREDITS',
    viewOnMaps: 'View Source',
    manage: '📱 Contact Dev',
    manageUnsupported: 'Credits',
    readMore: 'View Details',
  },
  info: {
    display_text: '📊 View Details',
    sheetType: 'Information',
    addToCalendar: 'INFO',
    viewOnMaps: 'Open Link',
    manage: '📱 Contact',
    manageUnsupported: 'Info',
    readMore: 'View Details',
  },
};

export function renderSections(sections = []) {
  return sections
    .filter((s) => s && (s.heading || s.lines?.length))
    .map((s) => {
      const head = s.heading ? `» *${s.heading}*` : '';
      const lines = (s.lines || [])
        .filter((l) => l != null && l !== '')
        .map((l) => `  › ${l}`)
        .join('\n');
      return [head, lines].filter(Boolean).join('\n');
    })
    .join('\n\n');
}

export async function sendBrandSheet(sock, jid, {
  title,
  body,
  footer,
  description,
  sections,
  cta = 'brand',
  websiteUrl,
  phone,
  quoted,
  greenBubble = false,
  startChat = false,
} = {}) {
  const botName = brand.name;
  const d = brand.display || {};
  const displayName = d.name || botName;
  // The bot's own JID is the reliable number: config's PAIRING_PHONE /
  // OWNER_NUMBERS are often unset in production, which used to ship a sheet
  // whose Contact CTA pointed at wa.me/000000000000.
  const sessionNumber = (sock?.user?.id || '').split(':')[0].split('@')[0].replace(/\D/g, '');
  const configNumber = (owner.ownerNumber || '').replace(/[^0-9]/g, '');
  const usableConfig = configNumber && !/^0+$/.test(configNumber) ? configNumber : '';
  const explicit = (phone || '').replace(/[^0-9]/g, '');
  const numbers = (explicit && !/^0+$/.test(explicit) ? explicit : '') || sessionNumber || usableConfig;
  const contactLink = brand.contact?.link || `https://wa.me/${numbers}`;
  const siteUrl = websiteUrl
    || process.env.BRAND_WEBSITE
    || contactLink;

  const preset = typeof cta === 'string' ? (CTA_PRESETS[cta] || CTA_PRESETS.brand) : cta;
  const sheetDescription = description || renderSections(sections);
  const contactQuote = greenBubble ? buildBrandContactQuote({ botName }) : null;

  const buttons = [{ text: preset.display_text || '📊 View Brand Details', url: siteUrl }];
  if (startChat && numbers) {
    const sc = typeof startChat === 'object' ? startChat : {};
    const prefill = sc.text ? `?text=${encodeURIComponent(sc.text)}` : '';
    buttons.push({ text: sc.label || '💬 Start chatting', url: `https://wa.me/${numbers}${prefill}` });
  }
  await baileysBridge.sendNativeFlow(sock, jid, {
    text: body || renderSections(sections) || sheetDescription || displayName,
    footer: footer || d.copyright || brand.copyright || `© ${displayName}`,
    title: `🖥️ ${title || displayName}`,
    buttons,
  }, quoted ? { quoted } : {});
  return true;
}


// --- socketCards ---

const escapeCell = (value) => String(value ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');

export async function sendSocketResult(sock, jid, m, { title, text, rows = [], code, footer = 'NEXORA', tips = [], suggest = [], buttons = [] }) {
  const lines = [`*${title}*`];
  if (text) lines.push('', text);
  if (rows.length) {
    lines.push('', '| Field | Value |', '| --- | --- |', ...rows.map(([k, v]) => `| ${escapeCell(k)} | ${escapeCell(v)} |`));
  }
  if (code) lines.push('', '```', code, '```');
  const markdown = lines.join('\n');
  if (rows.length) {
    await tableCard(sock, jid, { title, headers: ['Field', 'Value'], rows, footer, buttons }, { quoted: m });
  } else {
    await m.reply(markdown);
  }
  return true;
}

export async function sendUsernameTakenCard(sock, jid, m, prefix, username, result, action = 'checkusername') {
  const rows = [
    ['Username', `@${username}`],
    ['Status', '❌ Taken'],
  ];
  if (result?.rejectionReasons?.length) rows.push(['Reason', result.rejectionReasons.join(', ')]);
  const suggestions = (result?.suggestions || []).slice(0, 5);
  for (const suggestion of suggestions) rows.push(['Suggestion', `@${suggestion}`]);
  return await sendSocketResult(sock, jid, m, {
    title: '🔎 USERNAME CHECK',
    rows,
    suggest: suggestions.slice(0, 3).map(s => `${prefix || '.'}${action} ${s}`),
  });
}


