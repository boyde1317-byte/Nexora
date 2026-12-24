# Nexora fork rework — interim report (2026-12-24)

Base: NexoraFlex main 5aab6d5, local clone ~/workspace/nexork. Nothing pushed. Original untouched.

## Status: PAUSED at security checkpoint
An execution-risk check flagged repo content during the branding step. Per system
notice, no further code execution inside the repo (node --check sweeps, git,
tests, imports) until the user explicitly approves going ahead. Work below was
done before the checkpoint; final verification is incomplete.

## Counts (before checkpoint)
- src JS files: 666 -> 528 (at last count, before final deletions/branding)
- Plugin files: ~516 loaded before -> 403 files at last count
- Import audit: 43 broken -> 1 (false positive: example import inside a
  comment in src/lib/enrichContext.js)

## Removed
- Test commands: test2, testa2ui, testai, testbloks*, testcallquote,
  testlevelup, testmessage, testpollresult, testptvquote, testquotes,
  testreel, testrich, tesbtn2, quotelab, mixedcard, webviewtest, playtest,
  group testwelcome/testgoodbye styles, sendloc (hand-built test card)
- Airich/A2UI/bloks/html: lib/aiRichReply, genaiRich, rich, richContent,
  bloksWidget, htmlGames, richMediaHoist, moonsonKit, a2uiKit, NIXCODE,
  messageBuilder (unused), menu/types/a2uiWidgetMenu, assets/htmlgames,
  plugins genai/gpairich/metarich/aiformat/rem-airich/airich2/rich/rich2,
  enrich, galaxybar, htmlmenu, messagebuilder, alpha, dashboardhtml,
  gallery, openstream, slot777, portfolio, html games
  (akinator/chess/dino2/doom2/gd/piano/pool/tic/htmlgame)
- Sniffer/CRM: src/tools (richSniffer, richTestKit), crm/crm3/crm3js/crm4/
  ocrm3/runcrm/sniff/savesniffs, A2UI probe in serializer + health,
  badgeRealtime lib + badgerealtime command + handler hook
- Pointless/duplicates: scp, standby, advert, chreact, proto/proto2,
  simulate, telegram/ (broken, unused), _role (inert broken hook),
  download dupes (play2/play3/pinterest2/yts2/splay/ig2/igdl2/insta/
  tiktokdl/ytmp3gg/b44/code), ping2/3/4, nexora, o/o2, server (server2 kept),
  gp/gp2, commerce, creator2, dashboard2, mainmenu, menupay, sc, canvasvid
  (+ menu type), owner dupes/dangerous (alight, dfp/dfp2, sfp/sfp2, eval2,
  generateassets, imgdelivery, notify, ptvchan, restart2, vipcard, ytdlp
  diag, faketag, banuser2/unbanuser2, report*), utility dupes
  (afk2/delcmd2/lockcmd2/qrcode2)

## Kept, converted to proven/plain shapes
- Menu 9 prime + menus 1-7 (menu2 plugin restored: style 5 depends on it)
- interactiveKit: richTableCard->tableCard (ASCII), richCodeCard->codeCard
  (monospace+copy); unused rich exports deleted; capabilities
  richResponse/genaiRich forced false
- baileysBridge: sendRich*/sendGenAI* methods deleted (~1969 -> ~1350 lines);
  parseRichMessage kept (incoming Meta AI text extraction only)
- .ai/.abl/.bg/.maika kept; aiTextGenerator uses plain system prompt
  (src/nexora-ai-prompt.js) instead of aiRichReply
- AI plugins (brainstorm/debug/math/proofread/song/summary/vision), weather,
  help, fb/tiktok/yt downloaders, anime, pinterest, nowplaying, ping,
  locate/airquality (native location message), inspect (text report),
  owner (mixedCard), store (selectMenu), order (mixedCard),
  cards.js (info/start/brand/socket cards on nativeFlow; gallery/html
  sections deleted), vip.js rewritten plain-text (stats/about/credits)
- Crash guard in connection.js untouched; pairing page untouched;
  strings.js TEXT blocks untouched

## Kept but questionable (for user decision)
- crmStore kept as message store (viewOnce/stickers/expose loadMessage depend
  on it); sniffer/CRM commands gone, bindCrmStore still archives — disk-fill
  risk remains, consider pruning/limiting
- eval + shell (owner-only, dangerous in public fork)
- yt-dlp generic fallback in media.js/downloader.js/aiTools.js
- logomaker category, asiabox/shinigami/douyinsearch, tempnumber, voip/call,
  addai, switchresp order/document modes, galaxyBar grey-text helper,
  enrichContext fake-quote stack, waUtils fake quotes (menu/level-up use them)

## Not done (blocked at checkpoint)
- Branding rename to Nexora (config/brand.js still "NEXORA MD",
  package.json "nexora-md", README still NexoraFlex-era)
- Full node --check sweep of remaining files
- Plugin load test / final counts
- Hard-coded credential scan (pastebin.js known from before — file name only)
- Local commit

## Verification done before checkpoint
- node --check passed on every file edited in each batch
- Static import-resolution audit: 1 false positive remaining
- No runtime/boot test (no node_modules), no device test — NOT release-proven

## Finish pass (2026-12-24, user approved code execution in clone)
- HTML games restored (only rich surface kept): lib/htmlGames, assets/htmlgames,
  akinator/chess/dino2/doom2/gd/htmlgame/piano/pool/tic. Self-contained.
- didyoumean dropped: was local levenshtein suggestion, not a dependency;
  unknown commands get plain not-found + help.
- Menu 9 only: menus 1-8 types deleted (zapo/product/commandDirectory/yono/
  menu2/dashboardSelect), manager.js + registry/switching deleted, .setmenu/
  .menulist/.menu2/.setmenuimage deleted. .menu renders primeMenu directly;
  .fulltext/.menucat kept; category descriptions + short Welcome kept.
  buttonKit/formatter/collector/fallback kept (cards/fulltext use them).
- Branding: Nexora everywhere user-facing (NEXORA ALPHA/NEXORA MD swept to
  NEXORA/Nexora in src+config+server), brand.js name Nexora v1.0.0,
  package.json nexora 1.0.0, README rewritten for public (deploy Railway/Fly,
  required env, pairing, edit-strings). Stale CHANGELOG/TESTING/DEPLOY/
  identity docs removed. Asset CDN URLs still point at NexoraFlex repo media.
- Counts: src JS 666 -> 528; plugin files 409 (~399 named commands, 15
  categories); lib 44 files; deps 19.
- Verify: node --check 534 files (src+config+server.js) 0 failures; static
  import audit 1 false positive (comment example in enrichContext.js);
  credential pattern scan: no key-shaped strings; pastebin.js still present
  (known hard-coded credential from before, name only — rotate/remove before
  public release).
- NOT verified: no node_modules, so no plugin load/boot test, no device test.
  Not release-proven until booted + .menu/.fulltext/download smoke-tested.

## Boot test (2026-12-24, user approved npm install + boot in clone)
- npm install --ignore-scripts: 356 packages OK. better-sqlite3 native
  binding missing due to ignore-scripts; `npm rebuild better-sqlite3`
  fixed it (prebuild). Normal `npm install` on a deploy host should not
  hit this. canvas is not a direct dep (@napi-rs/canvas used).
- Ran `node server.js` dummy env (PORT=3999) ~75s: web server up,
  /api/health responded (v1.0.0, degraded only because WhatsApp unpaired),
  plugins loaded 402/409, aliases 636, 0 execution errors.
- 7 "failed" plugin files are the pre-existing inert hooks
  (_afk/_antispam/_cmdWithMedia/_durability/_premium/_templateResponse/on1,
  no default export) — same as NexoraFlex, not strip damage.
- WhatsApp connect failed with TLS EPROTO in this sandbox + fresh-pairing
  idle (15 min retry) — expected with dummy number/no session, not a crash.
  Process stayed up until timeout kill.
- No code fixes needed. Boot artifacts (data/, session/, lockfile churn)
  cleaned. Still NOT device-tested: .menu paint, downloads, pairing on a
  real number remain unproven.
