# SakuraTV UI research and redesign plan

12 December 2026 · Frontend baseline `0e0a815` · Proposal for review

**Make the artwork feel cinematic and the controls feel immediate.** A viewer choosing a show can enjoy a slow change of scene. A viewer switching episodes should see their selection change on the first available frame. The highest-value first change is to remove competing movement from the home screen.

[Open the interactive motion study](motion.html) in a browser. Try **Calm** first. Switch series twice quickly, save one, open its details, and close with Escape. Repeat with **Quick** and **Reduced**. Notice whether the title and controls are ready before the scenery settles. The study uses fictional series, original vector scenery and temporary saves. It isolates motion choices from network delays and playback.

## 1. What the market examples teach us

These are observations from public web pages, official product descriptions, design guidelines and engineering reports. The last column is a design proposal for SakuraTV. The timings below are our own trial settings. No competitor's private implementation or live frame rate was measured.

| Reference | What the team does | Application to SakuraTV |
| --- | --- | --- |
| [Netflix TV redesign](https://about.netflix.com/en/news/unveiling-our-innovative-new-tv-experience) | Brings discovery shortcuts closer to the top and highlights a reason to consider a title. This reference concerns the TV app. | Keep Search and Watchlist easy to reach. Give the featured title one useful reason to watch, such as a verified new episode. Drop generic promotional labels. |
| [Apple TV web](https://tv.apple.com/us) and [Apple TV navigation](https://www.apple.com/newsroom/2023/12/redesigned-apple-tv-app-elevates-the-viewing-experience/) | Gives a featured title a short description and a clear action. Navigation offers direct access to familiar destinations. | Limit the hero to artwork, a title, a compact metadata line, a short premise and two actions. Give returning viewers a direct path back to their last episode. |
| [Crunchyroll watchlists](https://help.crunchyroll.com/hc/en-us/articles/18184740052628-How-do-I-add-shows-to-my-Watchlist-Crunchylist) and [episode history](https://help.crunchyroll.com/hc/en-us/articles/31320247305748-How-do-I-mark-episodes-seasons-and-shows-as-watched) | Separates saved shows from the viewing status of episodes and seasons. | Distinguish Saved, Last watched and New episode. Show a language or availability badge only when the data confirms it. |
| [Spotify desktop and web](https://newsroom.spotify.com/2023-06-20/spotify-desktop-experience-redesign-your-library-now-playing-views-customize/) | Keeps browsing in a consistent central area and allows secondary panels to collapse. | Anchor the video. Let the episode list and server controls change around it. Send discussion and recommendations below playback. |
| [Linear UI refresh](https://linear.app/changelog/2026-03-12-ui-refresh) and [redesign process](https://linear.app/now/how-we-redesigned-the-linear-ui) | Aligns headers and controls across views, standardizes icons and lowers the visual emphasis of navigation. | Use the same left edge for the header, title, filters and first poster. Let typography distinguish sections. Remove extra borders around every group. |
| [Apple iPhone lineup](https://www.apple.com/iphone/) | Repeats the same product hierarchy and actions, with a separate comparison path. | Make each title easy to compare at a glance. Keep poster, name and metadata in a fixed order. Move the full synopsis and genre list to details. |
| [Vercel web guidelines](https://vercel.com/design/guidelines) | Calls for interruptible animation, stable placeholders, explicit transitioned properties and restored scroll positions. | A second tap always wins. Returning from details restores the same filter, row and focused title. Reserve poster space before the image loads. |
| [IBM Carbon motion](https://carbondesignsystem.com/elements/motion/overview/) and [Apple motion guidance](https://developer.apple.com/design/human-interface-guidelines/motion) | IBM separates routine feedback from expressive moments. Apple emphasizes short, optional, cancelable movement. | Reserve slow fades for rare, large visual changes. Keep every repeated action brief, with a visible state that survives reduced motion. |
| [redBus and Nykaa engineering case studies](https://developer.chrome.com/blog/view-transitions-case-studies) | Both teams explored continuity between listing and destination screens. Nykaa specifically used transitions on the return from product details. | First restore the user's exact place on Back. Then trial a poster-to-detail transition on one route with a normal navigation fallback. Skip video and embedded players. |

### Two decisions that matter more than a visual theme

- **Discovery and playback need different amounts of information.** On Home a compact card makes the next title easy to see. On Search, year, type and score are valuable when comparing similar names. In the player, the active episode and next action deserve the most contrast.
- **Perceived smoothness depends on continuity.** If a grid disappears while a filter loads, the eye has to find its place again. A longer fade cannot fix that. Keep the current grid, mark it as updating, and replace it once the latest response arrives.

## 2. What the current code shows

Static review across 159 JS, JSX and CSS files in `app/` and `components/`. Counts describe source code. Performance impact needs measurement on a running build.

| Priority | Finding | First change and acceptance check |
| --- | --- | --- |
| P0 | [Home](../../app/page.js) schedules a welcome popup after 500 ms for eligible sessions, rotates the hero every 5 seconds and fades four possible slides over 700 ms. Inactive slides use opacity and stacking order. | Present the welcome message inline if needed. Default to manual slide controls. Only one slide owns clickable or focusable elements. Keep a single set of actions while art changes. |
| P0 | The desktop hero combines a rotated, fixed-position Jujutsu Kaisen image with a changing poster. Mobile uses the selected poster. The loading hero sits inside a padded container while the loaded hero spans the page. | Use matching artwork for each title. Without a landscape asset, place the intact poster beside a quiet color field. Share the same frame and gutters in loading, success and error states. |
| P0 | In [Home](../../app/page.js), **Watch Now** routes to details on desktop and opens a popup on narrow screens. [History cards](../../components/my-profile/RecentlyWatchedCard.jsx) already link to a specific episode. | Use **View details** when opening a title. Use **Play episode 7** when the destination is known. A last-viewed episode alone cannot establish a timecode or completion percentage. |
| P0 | [Home cards](../../components/home/AnimeCard.jsx) combine lift, shadow, a 10% image zoom, overlay, play-button scale, episode reveal, title color and a nearby popup after 300 ms. An overlay and a play button can both receive focus. | Give the title one link and place Save beside it as a separate button. Inside a fixed frame use just a 2.5% image zoom and a visible focus outline. Sweeping the pointer across a row should leave the neighboring titles readable. |
| P1 | [Header](../../components/Header.jsx) has both a Search link and a search box on desktop. The mobile link to the same route is called Browse. Its suggestions wait 300 ms. [Search](../../app/Search/page.js) waits 500 ms for typed terms and swaps results for 20 skeletons while loading. | Name the catalogue **Browse** consistently. Give search one obvious entry and an accessible mobile label. Keep text entry instant, preserve results while refreshing and apply latest-request checks to results, errors and busy state. |
| P1 | Seven files named `AnimeCard.jsx` cover several contexts. The source contains 85 uses of `transition-all` across 44 files. The one explicit reduced-motion check covers the [poster shimmer](../../app/globals.css). | Share poster geometry, focus, metadata and save behavior. Keep context-specific layouts. Migrate explicit transition properties as screens are touched and cover sheet movement, hover, pulses and JS-driven effects. |

Keep the existing 2:3 poster ratio, responsive catalogue grid, [near-viewport loading](../../components/home/LazyAnimeCard.jsx), [episode search](../../components/watch/EpisodeList.jsx) and deep links. They give the redesign a useful starting point.

## 3. The proposed interface

### Home, in reading order

1. **Header.** Keep the SakuraTV mark, Home, Browse, Community, Search, Watchlist and profile. On phones show the mark, Search and account/menu shortcuts. Put the remaining destinations in a labeled menu. Make the current page visually distinct.
2. **Featured title.** Give one illustration the full frame. Keep the subject on the right and the text on a stable dark gradient on the left. On phones move the text below the focal point. Use a maximum of two synopsis lines. Omit the synopsis before shrinking the title. Show **View details** and **Save**. Put Favorite on the details page.
3. **Viewing history.** For signed-in users with history, show a compact **Recently watched** row with episode numbers. Example wording is *Last watched · Episode 7* with a direct **Play episode 7** link. If the API supports playback position, upgrade this to **Continue watching**. Omit the row when empty. Avoid late insertion above content someone is already reading.
4. **Discovery.** Keep Trending, Latest, Top Rated and Popular as a single selector over one grid. Keep the selected option visible and preserve it on Back. Start with two columns on phones, four on tablets and five or six on desktop. Prefer natural scrolling and a visible **Show more** control.

### The same title in three contexts

| Surface | Always visible | On demand |
| --- | --- | --- |
| Home | Art, two lines reserved for title, one metadata line such as *TV · 12 episodes*, Save | Synopsis, full genres, Favorite and staff |
| Browse | Same art and title, year, type and score where known | Sort, filters, expanded list view and more detail |
| Watch | Player, title, active episode, episode picker and available sources | Comments, voting, cast and related series |

**Small-screen details.** Use a proper title link for navigation on any input. A separate quick-view button can open a sheet if testing justifies the extra control. Use the same content order on desktop and mobile. Keep the close button visible, trap focus while modal, restore it on dismissal and support Escape. Avoid deciding that a device supports hover from width alone.

### Visual defaults for the first prototype

| Element | Proposed starting values |
| --- | --- |
| Backgrounds | Keep canvas `#0B0B0B` and raised surfaces `#18181B`. Use raised surfaces for overlays and controls. Let most posters sit directly on the canvas. |
| Accent | Keep solid `#E50914` with white for the primary action. Use `#FF5964` for small active labels on dark backgrounds. Pair color with an underline, checkmark or text. |
| Type | Explicitly apply the existing Geist Sans variable with a system fallback. Start at 36–64 px for the hero, 22–28 px for sections, 16 px for body and 14 px for metadata. Use 400, 600 and 700 weights. Test long English titles and Devanagari fallback. |
| Spacing | Start with 16 px mobile gutters and 32–56 px desktop gutters. Use 8 px between related elements, 12–20 px between posters and 32–48 px between sections. Use 10 px corners on posters and 16 px on the hero. |
| Interaction | Aim for 44 × 44 CSS px touch areas. Use a 2–3 px high-contrast focus outline. Keep native scrolling, zoom and trackpad behavior. |

**Color check.** Calculated from solid sRGB colors using the [WCAG contrast formula](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html). White on brand red gives **4.79:1**. Brand red on the canvas gives **4.11:1**, and on the raised surface **3.70:1**. Both fall below the 4.5:1 normal-text threshold. The proposed lighter red gives **6.43:1** and **5.79:1** respectively. Recheck gradients, transparent buttons and hover colors against the actual image underneath.

## 4. How to get a slow, smooth finish

**Calm is the recommended trial.** On Next, update the active title, accessible name, count and action targets immediately. Begin fading the artwork as soon as the incoming image is ready. A second input replaces the first destination. Keep controls usable throughout. Never delay a request to finish an animation.

| Interaction | Quick trial | Calm trial | Behavior |
| --- | ---: | ---: | --- |
| Press, Save, tab feedback | 100 ms | 120 ms | Update state immediately. Settle the button color or tiny press effect. Show a retry if saving fails. |
| Card hover or keyboard focus | 150 ms | 240 ms | Scale only the image from 1 to 1.025 within its frame. Draw focus immediately. |
| Details opening | 200 ms | 360 ms | Fade in and settle from 12 px below. Focus enters immediately. The study closes immediately. |
| Featured artwork | 300 ms | 600 ms | Crossfade only the decorative art. No timer, parallax or automatic zoom. |
| Typing, seeking, episode selection | Immediate | Immediate | Acknowledge input immediately. Data fetching can take longer. |

For buttons, cards and sheets, start with `cubic-bezier(.2,0,0,1)` so most travel happens early and the end feels gentle. For art, try Carbon's expressive `cubic-bezier(.4,.14,.3,1)`. In **Reduced**, remove travel, scaling, shimmering and automatic rotation. Preserve focus, state text and progress information. Honor the operating system preference even when the last selected preset used motion.

### Build it with the existing stack

- Start with shared CSS variables and named properties in [globals.css](../../app/globals.css). Prefer `transform` and `opacity` for movement. Keep tiny color changes local. Avoid animating a whole grid, large blurs, dimensions or constantly changing shadows. Check paint and dropped frames using the [web.dev animation guide](https://web.dev/articles/animations-guide).
- Keep the existing Framer Motion dependency for complex interactions where useful. Current imports are confined to Help. No scroll replacement or new animation library is needed for this pilot.
- Use a single active title and a decorative outgoing image layer, with fixed geometry. Request appropriately sized images. Prioritize only the first visible hero asset. Discard stale image completions after rapid changes. Fall back to a title-specific color if artwork fails.
- Give rails native horizontal overflow only where a row serves a clear purpose. Keep the main catalogue vertical. Restore filters, loaded pages, scroll and focus on Back before considering extra route animation.
- Keep the player mounted when secondary panels open. Keep the player frame stable during source changes. Never crossfade a live video surface. Announce loading and errors independently of animation.

## 5. Rollout and decision criteria

| Order | Scope | Ready to move on when |
| --- | --- | --- |
| 0 · Baseline | Capture current Home, Search, details and Watch using the same titles and session. Include loading, failure, guest and signed-in states. | Desktop and mobile screenshots, keyboard paths and performance traces are available for comparison. |
| 1 · Home pilot | Shared colors, spacing, motion values, header, manual hero, one card and its matching skeleton. | No welcome interruption, invisible slide tab stops or shifting action targets. Long titles, rapid switching and missing artwork remain usable. |
| 2 · Browse and details | Reuse poster parts, preserve results on refresh, restore Back position, unify title and save actions. | Search for a title, filter it, open it and return to the same item with keyboard, touch and mouse. Test slow and out-of-order responses. |
| 3 · Watch and history | Introduce episode links from history, stable player layout and quieter secondary panels. | Change episodes, switch sources and return to a series. Opening a panel never restarts playback. No invented resume times. |
| 4 · Remaining routes | Apply shared patterns to profiles, community, Help, login and recovery one route at a time. | Existing flows still pass. Run the repository tests and lint, then check each changed screen with reduced motion and keyboard navigation. |

### How to choose the winning version

Give five viewers the same three tasks with Quick and Calm in alternating order. Ask them to find a known title, save a new title and return to their last episode. Record task time, wrong turns, repeated taps, lost position and perceived comfort. Ask which felt smoother after they finish. Treat this small test as qualitative. Keep Calm for artwork if people prefer it and complete tasks as easily. Shorten any interaction that causes waiting or repeated taps.

Test widths of 320, 390, 768, 1024 and 1440 CSS px, 200% zoom, iPhone Safari, a modest Android device and desktop Chrome. Record a rapid pointer sweep, repeated Next presses, scroll during poster loading and fast filter changes. At 60 Hz the frame interval is about 16.7 ms, at 120 Hz about 8.3 ms. Look for bursts of missed frames, repeated layout work and full-screen repainting. A single frame-rate average can hide stutters.

Use [Core Web Vitals](https://web.dev/articles/vitals) as field guardrails at the 75th percentile, separately for mobile and desktop. Target LCP ≤ 2.5 s, INP ≤ 200 ms and CLS ≤ 0.1. These are goals. No production performance result is claimed.

**Accessibility references** include the [WAI carousel pattern](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/), [pause and stop controls](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html), [hover and focus behavior](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html) and [motion preferences](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html).

**Review status.** This research pass includes a source audit, contrast calculations and a standalone interaction study. DOM checks simulated the dialog API and motion preference. Visual layout, real device behavior, native dialog focus and animation smoothness still need browser verification. No production routes, dependencies or live settings changed.
