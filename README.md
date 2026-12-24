# Nexora

Stable, lightweight WhatsApp multi-device bot by Moonson. One menu, proven
message shapes (native-flow cards, pickers, plain-text fallbacks), no test
commands and no experimental rich-message surfaces.

- ~399 commands across 15 categories (ai, anime, channel, download, economy,
  fun, games, general, group, logomaker, media, owner, rpg, utility, web)
- `.menu` — the one menu: dashboard + category picker with descriptions
- `.fulltext` / `.menucat` — full command list / per-category list
- Downloaders (YouTube, TikTok, Instagram, Facebook, X, Spotify, Pinterest,
  MovieBox), group management with welcome/goodbye styles, economy + RPG,
  games (including HTML games), AI chat (`.ai`, `.abl`, `.bg`, `.maika`)
- Web pairing page at `/pair` for extra linked sessions
- Crash guard: transient WhatsApp 500/bad-session closes retry in-process
  instead of killing the bot

## Deploy

Needs Node 20+ and a persistent volume for `data/` (sessions + database).
Never run two instances of the same number at once.

### Railway
1. New project → deploy from this repo (Dockerfile included).
2. Add a volume mounted at `/app/data`.
3. Set the env vars below, deploy, then pair (see Pairing).

### Fly.io
1. `fly launch` (a `fly.toml` is included — rename the app).
2. `fly volumes create nexora_data --size 1` and mount it at `/app/data`.
3. `fly secrets set ...` with the env vars below, then `fly deploy`.

## Required env

| Variable | What |
|---|---|
| `OWNER_NUMBERS` | Comma-separated owner numbers, country code, no `+`/spaces. Without it owner commands are locked out. |
| `PAIRING_PHONE` | Main bot number; must be one of `OWNER_NUMBERS`. |
| `GROQ_API_KEY` | AI key for `.ai` (or `GEMINI_API_KEY` / `NEXORA_AI_KEY` / `POLLINATIONS_TOKEN`). Without one, AI commands are disabled. |

Optional keys enable extra commands (e.g. `ABLITERATOR_API_KEY` for `.abl`,
`BANSOS_API_KEY` for `.bg`). See `.env.example`.

## Pairing

On first boot the bot requests a pairing code for `PAIRING_PHONE` and prints
it in the host logs. In WhatsApp: Settings → Linked devices → Link a device
→ Link with phone number instead → enter the code. Codes expire in minutes;
redeploy for a fresh one. Extra numbers can link later via `/pair` on your
deployment URL.

## Editing bot text

Every command file starts with a `// Edit text here` TEXT block — change the
plain-English strings there, keep `{placeholders}` intact. Shared strings
live in `config/strings.js`. Styling is applied by code at send time, so
source text stays readable.

## License

MIT
