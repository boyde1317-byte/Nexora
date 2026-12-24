// Edit text here
const TEXT = {
  description: 'Mass react to a channel post (owner only). Usage: .chreact <link> <emojis> [count]',
  usage: 'Usage: `.chreact <channel post link> <emojis> [count]`\nExample: `.chreact https://whatsapp.com/channel/xxxxx/123 🔥 100`',
  sent: '{emojis} Reactions sent: {ok}/{total}\n\n📢 {channel}',
  failed: '⨯ All reaction engines failed: {error}',
};

const ENGINES = [
  (url, emoji) => `https://api.omegatech.app/api/Fun/Rch?action=react&url=${encodeURIComponent(url)}&emoji=${encodeURIComponent(emoji)}`,
  (url, emoji) => `https://api.omegatech.app/api/fun/ReactCH?action=react&url=${encodeURIComponent(url)}&reaction=${encodeURIComponent(emoji)}`,
  (url, emoji) => `https://api.omegatech.app/api/tools/react-channel?action=react&url=${encodeURIComponent(url)}&emojis=${encodeURIComponent(emoji)}`,
];

async function reactJaky(url, emojis, count) {
  const key = process.env.JAKY_API_KEY;
  if (!key) return { ok: 0, error: 'no JAKY_API_KEY' };
  let ok = 0; let lastError = '';
  for (let sent = 0; sent < count; sent += 10) {
    const n = Math.min(10, count - sent);
    try {
      const u = `https://api.jaky.dev/v1/smm/whatsapp?action=react-ch&url=${encodeURIComponent(url)}&reactions=${encodeURIComponent(emojis.join(','))}&count=${n}&apikey=${key}`;
      const res = await fetch(u, { signal: AbortSignal.timeout(60000) });
      const json = await res.json().catch(() => null);
      if (json?.status) ok += n;
      else { lastError = json?.msg || json?.message || `HTTP ${res.status}`; break; }
    } catch (e) { lastError = e.message; break; }
  }
  return { ok, error: lastError };
}

async function reactOne(url, emoji) {
  let lastError = 'unknown';
  for (const engine of ENGINES) {
    try {
      const res = await fetch(engine(url, emoji), { signal: AbortSignal.timeout(45000) });
      const json = await res.json().catch(() => null);
      if (json?.success) return { ok: true, channel: json.data?.channel?.name };
      lastError = json?.error || json?.message || `HTTP ${res.status}`;
    } catch (e) {
      lastError = e.message;
    }
  }
  return { ok: false, error: lastError };
}

export default {
  name: 'chreact',
  aliases: ['omegareact'],
  category: 'owner',
  description: TEXT.description,
  permissions: { owner: true },
  cooldown: 5000,
  execute: async ({ m, args }) => {
    const url = args.find(a => a.includes('whatsapp.com/channel/'));
    const countArg = args.find(a => /^\d+$/.test(a));
    const count = Math.min(parseInt(countArg || '1', 10) || 1, 1000);
    let raw = args.filter(a => a !== url && a !== countArg).join('').replace(/,/g, '') || '❤️';
    if (/^random$/i.test(raw)) raw = '❤️🔥😂👍😮🙏🤩💯👏😍';
    if (!url) return m.reply(TEXT.usage);
    const emojis = [...new Intl.Segmenter().segment(raw)].map(s => s.segment).slice(0, 20);
    let ok = 0;
    let channel = 'Channel';
    let lastError = '';
    const jaky = await reactJaky(url, emojis, count);
    ok += jaky.ok;
    if (jaky.error) lastError = jaky.error;
    if (ok >= count) {
      return m.reply(TEXT.sent.replace('{emojis}', emojis.join('')).replace('{ok}', ok).replace('{total}', count).replace('{channel}', channel));
    }
    for (const emoji of emojis) {
      const r = await reactOne(url, emoji);
      if (r.ok) { ok++; if (r.channel) channel = r.channel; }
      else lastError = r.error;
    }
    if (!ok) return m.reply(TEXT.failed.replace('{error}', lastError));
    await m.reply(TEXT.sent
      .replace('{emojis}', emojis.join(''))
      .replace('{ok}', ok)
      .replace('{total}', count)
      .replace('{channel}', channel));
  },
};
