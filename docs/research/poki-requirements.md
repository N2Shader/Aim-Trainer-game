# Poki requirements: research for Training Day

Researched 2026-10-22. Sources are Poki's official developer docs (`developers.poki.com/guide/*`; the old `sdk.poki.com/*` URLs now 302-redirect there) and Poki's official GitHub org. Quoted text comes from the live pages via a fetch tool. Spot-check the wording before treating it as contractual.

Legend: **[HR]** = listed under "Hard requirements" on the requirements page. **[Expect]** = listed under "What we expect", which Developer Support checks at QA. Untagged = guidance or best practice.

---

## TL;DR for Training Day

- **Size budget:** the initial download should be **≤ 5 MB**, and the total **≤ 8 MB**. This is guidance, not a published hard cap. Three.js alone is about 151 KB compressed. Players leave if loading takes **> 10 s**, so keep the lazy-chunk split. ([web-engine](https://developers.poki.com/guide/web-engine), [requirements](https://developers.poki.com/guide/requirements-quality))
- **SDK loading:** add `<script src="https://game-cdn.poki.com/scripts/v2/poki-sdk.js">` in `<head>`, then call `PokiSDK.init()`. Continue loading the game on **both** resolve and reject. Typed wrapper: `@poki/sdk` (it does not bundle the SDK). Only `platform/poki.ts` should touch it. ([sdk-html5](https://developers.poki.com/guide/sdk-html5), [poki/npm-sdk](https://github.com/poki/npm-sdk))
- **Where the calls go:**
  - `gameLoadingFinished()`: once the game is loaded.
  - `gameplayStart()`: on the player's **first input**, not on load.
  - `gameplayStop()`: on round end, pause, results or menu.
  - `commercialBreak()`: on Restart / Next level / unpause, then `gameplayStart()`.
  - Events must never fire twice in a row, and none may fire while an ad is playing.

  ([requirements](https://developers.poki.com/guide/requirements-quality), [sdk-overview](https://developers.poki.com/guide/sdk-overview))
- **Ads:**
  - Pause the game and **mute audio and disable keyboard input** during breaks.
  - **No internal ad timers.** Poki decides frequency, so call `commercialBreak()` at every natural break.
  - `rewardedBreak()` is optional, chosen by the player, and must never gate core play. Grant the reward only if it resolves `true`.
  - The game must stay playable with an ad blocker.

  ([requirements](https://developers.poki.com/guide/requirements-quality), [sdk-html5](https://developers.poki.com/guide/sdk-html5), [how-monetization-works](https://developers.poki.com/guide/how-monetization-works))
- **Mobile is mandatory [HR]:** desktop, mobile and tablet, full screen in portrait and/or landscape. Poki "strongly advise[s] supporting portrait". The audience is "majority mobile". Use a 16:9 canvas that scales to cover. ([requirements](https://developers.poki.com/guide/requirements-quality), [easy-access](https://developers.poki.com/guide/easy-access), [what-we-look-for](https://developers.poki.com/guide/what-we-look-for))
- **Get into play fast:** for first-time players, Poki advises skipping splash, title and **level-select** screens. Our level-select-first flow should auto-start Level 1 for new players. ([easy-access](https://developers.poki.com/guide/easy-access))
- **Page integration:**
  - `preventDefault` on Space, ArrowUp, ArrowDown and `wheel`, so the parent page doesn't scroll.
  - No external requests: bundle everything.
  - No outgoing links: use `PokiSDK.openExternalLink` if a link is ever needed.
  - Wrap localStorage in try/catch (we already do).

  ([sdk-html5](https://developers.poki.com/guide/sdk-html5), [requirements](https://developers.poki.com/guide/requirements-quality))
- **Pause:** keyboard games need ESC or Space for pause/resume, plus the matching SDK events [Expect]. ([requirements](https://developers.poki.com/guide/requirements-quality))
- **Content:** shooting targets is not prohibited. The only violence rule is no *graphic* violence (wounds, body fluids). The audience includes kids. ([content-player-safety](https://developers.poki.com/guide/content-player-safety))
- **Session-length bar:** to pass the Player Fit test, average playtime must be over 3 min, with at least 25% of plays lasting over 3 min. Poki says loops of about 3 min work best. A single 60 s round won't get there unless players replay. ([player-fit-test](https://developers.poki.com/guide/player-fit-test), [engagement](https://developers.poki.com/guide/engagement))

---

## 1. Download / bundle size

- "for a good web game the initial download should not exceed 5MB and 8MB in total." The page lists Three.js at about 151 KB compressed (122 KB with Brotli). ([web-engine](https://developers.poki.com/guide/web-engine))
- [Expect] "Players tend to move to another game if loading takes more than 10 seconds, and they load from everywhere in the world." "Keep the initial download even smaller with progressive loading." ([requirements](https://developers.poki.com/guide/requirements-quality))
- "keep your build as small as possible". "A loading bar gives players a sense of progress." Download only the essentials first, such as the menu, tutorial and first stage. ([easy-access](https://developers.poki.com/guide/easy-access))
- The Inspector shows "the loading time and file size" and warns about images that could be compressed further. ([inspector](https://developers.poki.com/guide/inspector))
- **What counts** as "initial" vs "total" (gzip or raw, whether lazy chunks count): **unconfirmed**. No published **hard cap**: **unconfirmed**. The requirements page gives no MB number.

## 2. SDK lifecycle (HTML5)

**Loading and init** ([sdk-html5](https://developers.poki.com/guide/sdk-html5))
- Put `<script src="https://game-cdn.poki.com/scripts/v2/poki-sdk.js"></script>` in `<head>`.
- `PokiSDK.init()` returns a promise. Its `.catch` example says: "Initialized, something went wrong, load your game anyway". The game must load either way.
- npm package `@poki/sdk` is a typed wrapper. It "does not bundle the Poki SDK" and throws "PokiSDK not loaded" if the script is missing. API: `init`, `setDebug`, `gameLoadingFinished`, `gameplayStart/Stop`, `commercialBreak`, `rewardedBreak`, `getLanguage`, `openExternalLink`, `getURLParam`, `shareableURL`, `movePill`, `measure`, `captureError`, `getUser`/`getToken`/`login`, `displayAd`/`destroyAd`. ([poki/npm-sdk](https://github.com/poki/npm-sdk))

**Events**
- `gameLoadingFinished()`: "fire when loading completes. Required to track loading and show your conversion to play." ([sdk-overview](https://developers.poki.com/guide/sdk-overview))
- [Expect] "`gameplayStart()` must fire on the player's first input (not on load)." ([requirements](https://developers.poki.com/guide/requirements-quality))
- [Expect] "`gameplayStop()` must fire on any gameplay interruption (pause, menu open, level end, cutscene)." ([requirements](https://developers.poki.com/guide/requirements-quality))
- [Expect] "SDK events should not fire twice in succession" (e.g. Stop after Stop). "It should not be possible to fire any SDK events during midrolls or rewarded videos." ([requirements](https://developers.poki.com/guide/requirements-quality))
- Event order ([sdk-overview](https://developers.poki.com/guide/sdk-overview)):
  - Startup: `gameLoadingFinished` → `gameplayStart`
  - Restart and next level: `gameplayStop` → `commercialBreak` → `gameplayStart`
  - Revive: `gameplayStop` → `rewardedBreak` → `gameplayStart`
  - Pause/unpause: `gameplayStop` → `commercialBreak` → `gameplayStart`
- The Web Fit test requires `gameplayStart()`, because conversion to play (C2P) is measured up to the first `gameplayStart()`. ([web-fit-test](https://developers.poki.com/guide/web-fit-test))

**commercialBreak (midroll)**
- [Expect] "`commercialBreak()` must fire only when exiting a pause and heading back into gameplay." ([requirements](https://developers.poki.com/guide/requirements-quality))
- "we recommend calling `commercialBreak()` before every `gameplayStart()`". "Make sure that audio and keyboard input are disabled during commercial breaks". The start callback "might not always get called", so resume audio in `.then()`. ([sdk-html5](https://developers.poki.com/guide/sdk-html5))
- "Not every call triggers an ad; our system decides when a player is ready, so signal as many opportunities as possible." ([sdk-overview](https://developers.poki.com/guide/sdk-overview))

**rewardedBreak**
- It fires only "on the player's explicit choice". Tell the player beforehand that an ad is coming. It "resets the ad timer". ([sdk-overview](https://developers.poki.com/guide/sdk-overview))
- The promise resolves to `success`. Grant the reward only if it is true. ([sdk-html5](https://developers.poki.com/guide/sdk-html5))
- [Expect] Reward-button rules:
  - Always offer a standard option, equal or larger, placed beside or above the reward button.
  - The reward button can't be green and needs a 🎬 icon.
  - No multiple consecutive videos for one reward.
  - No double rewards.
  - No reward when an ad blocker is detected.

  ([requirements](https://developers.poki.com/guide/requirements-quality))
- Rewarded content "is always an optional extra and never blocks core gameplay." ([how-monetization-works](https://developers.poki.com/guide/how-monetization-works))

**Frequency**
- [Expect] "do not implement internal ad timers, rely on Poki's system to manage ad frequency." ([requirements](https://developers.poki.com/guide/requirements-quality))
- No minimum interval and no first-ad timing are published: **unconfirmed**. Soft-release target: "at least 1 ad per daily active user". ([release-process](https://developers.poki.com/guide/release-process))
- Ads aren't required for the Web Fit test. If implemented there, they show placeholders. ([web-fit-test](https://developers.poki.com/guide/web-fit-test))

## 3. Mobile

- [HR] "Desktop, mobile, and tablet support." "On mobile, cover the full screen in portrait or landscape, or both for the best experience." Force mobile control schemes on tablets. ([requirements](https://developers.poki.com/guide/requirements-quality))
- [HR] 16:9: "Your game must scale to cover the full canvas." "Scale proportionally to 640x360, 836x470, or 1031x580." ([requirements](https://developers.poki.com/guide/requirements-quality))
- "we strongly advise supporting portrait". "portrait-playable games see more players enter gameplay on average". ([easy-access](https://developers.poki.com/guide/easy-access)) Portrait support also makes the game eligible for Gamebar Display ads. ([how-monetization-works](https://developers.poki.com/guide/how-monetization-works))
- "Our audience is majority mobile, so a desktop-only game is at a disadvantage." Poki checks "how well it is optimized for mobile and desktop web" and expects "stable frame rates". ([what-we-look-for](https://developers.poki.com/guide/what-we-look-for))
- [Expect] "Show controls appropriate to the device." ([requirements](https://developers.poki.com/guide/requirements-quality)) "Support touch and keyboard." ([engagement](https://developers.poki.com/guide/engagement))
- On mobile, the "Poki Pill" overlays the game. Its default position is `movePill(0, 24)`. It is 46×62 px below 1211 px wide and 92×64 px at 1211 px or wider. Keep the HUD clear of it. ([sdk-html5](https://developers.poki.com/guide/sdk-html5))
- A Player Device Report exists, but its data loads client-side and the fetch tool couldn't read it. **Device mix, low-end specs and FPS targets: unconfirmed.** Check it in a browser. ([player-device-report](https://developers.poki.com/guide/player-device-report))

## 4. Content and quality

- "Poki is a playground for everyone, including kids."
- Out of scope:
  - "Graphic violence, including open or infected wounds and visible body fluids"
  - "Sustained scary themes"
  - bullying, abuse, stereotypes or sexism
  - sexual content or inappropriate clothing
  - cheating, gambling, alcohol, tobacco
- Mild violence "can often be removed or reframed".

([content-player-safety](https://developers.poki.com/guide/content-player-safety))

- **Weapons and shooting:** the page doesn't mention them. Formal age-rating systems (PEGI/ESRB) aren't mentioned either. **Unconfirmed**, but the targets-only design fits the published rules.
- [HR] "Remove splash screens and outgoing links; your studio logo is welcome on the loading screen." Only Poki's SDK may serve ads. ([requirements](https://developers.poki.com/guide/requirements-quality))
- External links must use `PokiSDK.openExternalLink('URL')`. There must be no IAP, no ad-removal purchases, and no third-party ad systems. ([requirements](https://developers.poki.com/guide/requirements-quality))
- **Analytics:** external requests are blocked by default. Analytics providers (GameAnalytics, ByteBrew, in-house) can be approved case by case through Settings → CSP. "Google products, including Google Analytics, cannot be approved." Any approved external service needs an in-game link to a hosted privacy policy. No chat, and no external accounts or PII collection. ([external-resources-policy](https://developers.poki.com/guide/external-resources-policy))
- Built-in alternative: `PokiSDK.measure()`. Ad impressions are tracked automatically, so don't duplicate them. ([game-events](https://developers.poki.com/guide/game-events))
- **Cookies:** not addressed: **unconfirmed**. localStorage is allowed (see §5).
- **Localization:** "recommended for text-heavy games" ([requirements](https://developers.poki.com/guide/requirements-quality)). Suggested order: EFIGS + Turkish, then CJK, then pt-BR and Russian. Detect the language with `PokiSDK.getLanguage()` (e.g. `en`). ([localization](https://developers.poki.com/guide/localization))
- **Originality:** "Clones of existing hits don't stand out to players and won't be promoted." ([what-we-look-for](https://developers.poki.com/guide/what-we-look-for))
- **Exclusivity:** the game can't go on other web portals. Steam, app stores and consoles are unaffected. ([working-with-poki](https://developers.poki.com/guide/working-with-poki))

## 5. Technical requirements

- **External requests [HR]:** "Poki blocks all external requests by default." "Bundle fonts, assets, and libraries into your build." ([requirements](https://developers.poki.com/guide/requirements-quality))
- **Scroll prevention [Expect]:** Poki's snippet calls `preventDefault()` on keydown for `ArrowDown`, `ArrowUp` and `' '`, and on `wheel` with `{ passive: false }`. ([sdk-html5](https://developers.poki.com/guide/sdk-html5), [requirements](https://developers.poki.com/guide/requirements-quality))
- **Pause [Expect]:** "for keyboard-controlled games, implement ESC or spacebar for pause/resume". ([requirements](https://developers.poki.com/guide/requirements-quality))
- **Audio [Expect]:** "automatically mute game audio during advertisement playback". ([requirements](https://developers.poki.com/guide/requirements-quality))
- **Save data:**
  - [HR] "Incognito mode restricts localStorage, so wrap localStorage operations in a try/catch." "Your game must stay playable." ([requirements](https://developers.poki.com/guide/requirements-quality))
  - [Expect] Save progress where appropriate, or clearly tell players it won't be saved. ([requirements](https://developers.poki.com/guide/requirements-quality))
  - **Cloud save:** "When a user is logged in, the Poki SDK automatically syncs their game saves to the cloud". It watches `localStorage`/`IndexedDB` with no extra calls needed. Keys prefixed `poki_ignore` are excluded. The payload must be ≤ 1 MB gzipped, otherwise sync is disabled for that player. ([accounts](https://developers.poki.com/guide/accounts)) Our `trainingday:v1` key would sync as-is.
- **Ad blockers [HR]:** the game must stay playable. Poki handles the messaging. ([requirements](https://developers.poki.com/guide/requirements-quality))
- **Fullscreen:** decided case by case by Poki, mostly for multiplayer, open-world and hidden-object games. "No action needed on your side". Whether the game may add its own fullscreen button: **unconfirmed**. ([your-game-page](https://developers.poki.com/guide/your-game-page))
- **Loading screen:** a loading bar is recommended, not required. A studio logo is allowed there. ([easy-access](https://developers.poki.com/guide/easy-access), [requirements](https://developers.poki.com/guide/requirements-quality))
- **Mute button:** not listed as required: **unconfirmed**.
- **Clean build [Expect]:** remove debug code and test artifacts. ([requirements](https://developers.poki.com/guide/requirements-quality))
- **Not documented, all unconfirmed:** relative paths, zip layout, `index.html` at root, iframe sandbox attributes, and audio autoplay policy. Vite `base: './'` is the safe default.

## 6. Submission process

- **Flow:** add the game (any web build, even early) → Playtesting → Player Fit test → Web Fit test → Final Review. ([how-testing-works](https://developers.poki.com/guide/how-testing-works))
- **Content moderation:** new games pass "an initial content moderation check before they can be tested". Poki advises running the build through the Inspector first. ([adding-your-game](https://developers.poki.com/guide/adding-your-game))
- **Upload:** builds are uploaded as versions in Poki for Developers (`app.poki.dev`) via "Upload New Version". From there they can be opened in the Inspector or a live-like Preview. ([p4d-platform](https://developers.poki.com/guide/p4d-platform))
- **Poki Inspector** ([inspector.poki.dev](https://inspector.poki.dev)) offers:
  - a QA checklist
  - an SDK event log
  - load time and file size
  - warnings for external resources, image optimisation and SDK-disrupting behaviour
  - Desktop/Mobile modes (QR code for a real device)
  - scaling tests
  - a language selector

  ([inspector](https://developers.poki.com/guide/inspector), [localization](https://developers.poki.com/guide/localization))
- **Playtesting:** each playtest returns 10 recordings. Watch 10 recordings to unlock the Player Fit test. ([how-testing-works](https://developers.poki.com/guide/how-testing-works))
- **Player Fit test:** 500 players, playtime only, thumbnail required. To advance: average > 3 min and ≥ 25% of plays > 3 min. ([player-fit-test](https://developers.poki.com/guide/player-fit-test))
- **Web Fit test:** about 10,000 players on real category pages. It scores CTR, time on page and C2P, each 0–5 against the category average (3 = at average). `gameplayStart()` is required. ([web-fit-test](https://developers.poki.com/guide/web-fit-test)) The targets are 65%+ C2P and 5+ min playtime. ([how-testing-works](https://developers.poki.com/guide/how-testing-works))
- **Final Review (1–2 weeks):** checks quality, originality and category fit. ([final-review](https://developers.poki.com/guide/final-review))
- **Release:** Agreement → QA against the requirements page (with QA reports until the game passes) → Soft Release (2–3 weeks, can't be skipped) → Global Release. ([release-process](https://developers.poki.com/guide/release-process))

---

## Open / unconfirmed points

1. Whether 5 MB / 8 MB is a hard cap or guidance, and how it is measured (compressed or raw; whether lazy-loaded chunks count toward "initial").
2. Web Fit test duration: one page says about 3–5 days ([web-fit-test](https://developers.poki.com/guide/web-fit-test)), another says about 7 days ([how-testing-works](https://developers.poki.com/guide/how-testing-works)).
3. Weapon or shooting themes and any formal age rating: not addressed in the docs.
4. Cookie rules: not addressed.
5. Upload packaging (zip structure, `index.html` at root, relative paths), iframe sandbox and audio autoplay: not documented on the pages reviewed.
6. Whether a game may ship its own fullscreen toggle, and whether an in-game mute button is required.
7. Player Device Report data (device split, low-end specs): renders client-side, so it couldn't be read.
8. Whether User Accounts / cloud save is opt-in per game, and how a developer enables it.
9. `setDebug()` exists in `@poki/sdk` but its behaviour isn't described on the HTML5 docs page.
10. The [Developer T&C PDF](https://app.poki.dev/2024.03.13_Terms_and_Conditions_Poki_for_Developers.pdf) was not reviewed.
