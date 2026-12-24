import { pinterestSearch } from '../../lib/downloader.js';
import { withReactionStatus } from '../../lib/cosmetics.js';
import { strings, fill } from '../../../config/strings.js';

// Edit text here
const TEXT = {
  description: 'Search Pinterest with the Rem Airich gallery technique.',
  pinterestSearchReturnedHttp: 'Pinterest search returned HTTP {responseStatus}',
  pinterestImageTitle: 'Pinterest image',
  imageReturnedHttp: 'image returned HTTP {responseStatus}',
  searchFirstWithPinterest: 'Search first with {prefix}pinterest <query>, then send a number.\nExample: {prefix}pinterest anime',
  enterANumberFrom: 'Enter a number from 1 to {count}.\nExample: {prefix}pindl 2',
  pinterest: '*{title}*\n\nNEXORA • Pinterest',
  couldNotDownloadThat: 'Could not download that image: {error}',
  usage: 'Usage: {prefix}pinterest <search query>\nExample: {prefix}pinterest anime aesthetic\nThen send {prefix}pindl 2 to download an image.',
  pinterestSearchTitle: 'PINTEREST SEARCH',
  noPinterestImagesWere: 'No Pinterest images were found. Try a different query.',
  pinterest2: 'Pinterest • {query}',
  pinterestAirichPort: 'NEXORA • Pinterest Airich port',
};

const MAX_IMAGES = 20;
const MAX_BYTES = 500 * 1024;
const CACHE_TTL = 30 * 60 * 1000;
const cache = new Map();
const UA = 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36';
const esc = (value) => String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cacheKey = (m) => `${m.from}:${m.sender || ''}`;

async function searchPinterestDirect(query) {
  const all = [];
  const seen = new Set();
  let bookmark = null;
  for (let page = 0; page < 8 && all.length < 50; page += 1) {
    const options = { query, scope: 'pins', page_size: 50, ...(bookmark ? { bookmarks: [bookmark] } : {}) };
    const params = new URLSearchParams({
      source_url: `/search/pins/?q=${encodeURIComponent(query)}`,
      data: JSON.stringify({ options, context: {} }),
      _: String(Date.now()),
    });
    const response = await fetch(`https://www.pinterest.com/resource/BaseSearchResource/get/?${params}`, {
      headers: { 'User-Agent': UA, Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest', 'X-Pinterest-PWS-Handler': 'www/search/[scope].js' },
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error(fill(TEXT.pinterestSearchReturnedHttp, { responseStatus: response.status }));
    const json = await response.json();
    const resource = json?.resource_response;
    const results = resource?.data?.results || [];
    for (const result of results) {
      const thumb = result.images?.['236x']?.url || result.images?.['474x']?.url || result.images?.orig?.url;
      if (!thumb || seen.has(thumb)) continue;
      seen.add(thumb);
      all.push({
        thumb,
        full: result.images?.orig?.url || result.images?.['736x']?.url || result.images?.['474x']?.url || thumb,
        pin: `https://www.pinterest.com/pin/${result.id}`,
        title: result.grid_title || result.title || TEXT.pinterestImageTitle,
      });
    }
    bookmark = resource?.bookmark || json?.resource?.options?.bookmarks?.[0];
    if (!results.length || !bookmark || bookmark === '-end-') break;
  }
  return all;
}

async function toDataUri(url) {
  const response = await fetch(url, { headers: { 'User-Agent': UA, Referer: 'https://www.pinterest.com/' }, signal: AbortSignal.timeout(10000) });
  if (!response.ok) throw new Error(fill(TEXT.imageReturnedHttp, { responseStatus: response.status }));
  const buffer = Buffer.from(await response.arrayBuffer());
  const mime = (response.headers.get('content-type') || 'image/jpeg').split(';')[0];
  return { uri: `data:${mime};base64,${buffer.toString('base64')}`, size: buffer.length };
}

async function collectImages(items) {
  const candidates = items.slice(0, MAX_IMAGES + 10);
  const settled = await Promise.allSettled(candidates.map((item) => toDataUri(item.thumb)));
  const output = [];
  let total = 0;
  settled.forEach((result, index) => {
    if (result.status !== 'fulfilled' || output.length >= MAX_IMAGES || total + result.value.size > MAX_BYTES) return;
    total += result.value.size;
    output.push({ ...candidates[index], uri: result.value.uri });
  });
  return output;
}

function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}



async function downloadPin({ sock, m, text, prefix }) {
  const entry = cache.get(cacheKey(m));
  const n = Number.parseInt(String(text || '').trim(), 10);
  if (!entry || Date.now() - entry.at > CACHE_TTL) return m.reply(fill(TEXT.searchFirstWithPinterest, { prefix: prefix }));
  if (!n || n < 1 || n > entry.items.length) return m.reply(fill(TEXT.enterANumberFrom, { count: entry.items.length, prefix: prefix }));
  const item = entry.items[n - 1];
  try {
    const response = await fetch(item.full, { headers: { 'User-Agent': UA, Referer: 'https://www.pinterest.com/' }, signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw new Error(fill(TEXT.imageReturnedHttp, { responseStatus: response.status }));
    const buffer = Buffer.from(await response.arrayBuffer());
    await sock.sendMessage(m.from, { image: buffer, caption: fill(TEXT.pinterest, { title: item.title }) }, { quoted: m });
  } catch (error) {
    await m.reply(fill(TEXT.couldNotDownloadThat, { error: error.message }));
  }
}

export default {
  name: 'pinterest',
  aliases: ['pin', 'pindl'],
  category: 'download',
  description: TEXT.description,
  cooldown: 8000,
  execute: async ({ m, sock, args, prefix, commandName }) => {
    const p = prefix || '.';
    const command = String(commandName || 'pinterest').toLowerCase();
    if (['pindl', 'unduh'].includes(command)) return downloadPin({ sock, m, text: args.join(' '), prefix: p });
    const query = args.join(' ').trim();
    if (!query) return m.reply.info(fill(TEXT.usage, { prefix: p }), TEXT.pinterestSearchTitle);
    await withReactionStatus(m, async () => {
      try {
        let found;
        try {
          found = shuffle(await searchPinterestDirect(query));
        } catch (directError) {
          console.warn('[pinterest] direct search failed, using configured backend:', directError.message);
          found = (await pinterestSearch(query)).map((item) => ({
            thumb: item.image || item.url,
            full: item.image || item.url,
            pin: item.pin || item.source || 'https://www.pinterest.com/',
            title: item.title || TEXT.pinterestImageTitle,
          }));
        }
        const items = await collectImages(found);
        if (!items.length) return m.reply(TEXT.noPinterestImagesWere);
        cache.set(cacheKey(m), { at: Date.now(), items: items.map((item) => ({ full: item.full, title: item.title })) });
        for (const [index, item] of items.slice(0, 5).entries()) {
          await sock.sendMessage(m.from, {
            image: { url: item.full },
            caption: `${index + 1}. ${item.title}\n${p}pindl ${index + 1} to download`,
          }, { quoted: m });
        }
      } catch (error) {
        console.error('[pinterest] search failed:', error);
        await m.reply.error(fill(strings.common.failedAction, { action: 'Pinterest search', error: error.message }));
      }
    });
  },
};
