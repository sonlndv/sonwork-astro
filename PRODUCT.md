# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

People who come across Son's work: developers, people in the Omarchy and coding-agent tooling world, and possible collaborators. They arrive from a post, a repo or a link, and decide in a few seconds whether the work is real and worth following.

## Product Purpose

Son. (sonwork.org) opens on About & CV: Sơn’s introduction, contribution calendar, text-only projects and six roles. Writing & Reading groups Sơn’s essays and links to other authors, with separate lists for browsing summaries. The bilingual About page and its five tools remain at /profile. Newsletter signup is disabled. Closed newsletter information remains at `/subscribe`, not on the homepage.

## Positioning

Son is learning by trying. Explain the difference between an idea, a local teaching simulation and a verified result; do not imply expert credentials, continuous thinking, live telemetry or completed work from usage. The site shares what worked, what did not and what remains uncertain.

## Operating Context

- Static Astro 7 site, with MDX collections for series and nested notes as well as retained draft posts, work, side-projects and pages. The two homepage destinations share one document. The CV keeps its Projects, Experience and Reading anchors, and the footer links to About & tools. Shared navigation on the bilingual pages is About Me `/profile`, Series `/series`, Study `/study` and native Contact `mailto:son@sonwork.org`. Study says Coming soon; Project remains an explicitly unfinished footer destination.
- Son's final review amendment replaces Writing with Series: the index lists published series, each series lists its notes, and Me contains the approved note The joy of malleable products at `/series/me/the-joy-of-malleable-products`. Other retained Series URLs stay generic Coming soon, never retired topic titles or a curriculum. Compatibility slugs remain separate from tool identities/purposes. All unapproved MDX drafts/history remain untouched; their routes stay noindex in preview and absent from release.
- Old Writing index/article URLs redirect to Series and the nested Me note. `/work`, `/about`, `/subscribe`, RSS and deliberate legacy redirects remain reachable. About has a compact wrapping public contact row: email son@sonwork.org, X @sonldv, GitHub sonlndv and LinkedIn in/sonle2003. Distinct profile spellings are intentional. Contact remains a truthful mailto, never a form or outgoing message.
- Content is written first and flipped from `draft: true` by Son once he approves it. Preview builds use `SHOW_DRAFTS=true`.
- The launch keeps signup disabled with no PUBLIC_SIGNUP configuration. `/subscribe` shows a notice, not an editable form; Home omits the closed-signup section. Retired newsletter links retain truthful contact information at `/subscribe` and never claim an unsubscribe succeeded.
- About, Trivia Hub, Keymarchy and Perfeat are approved for publication. The three original posts remain drafts; the two separately published notes supply the two production RSS items.
- Only published English notes are listed on the CV. The new conceptual note remains `draft: true`, labelled private preview. Design approval and a passing local build do not approve publication. The Project page remains an honest Coming soon surface.
- Static file output uses canonical URLs without trailing slashes. The existing Cloudflare Worker serves current assets, redirects mapped old pages, returns 410 for retired APIs/assets, and keeps ordinary unknown paths at 404. Legacy readings remain preserved in the public Git parent history.

## Capabilities and Constraints

- Mobile-first. Visitors often arrive on a phone.
- Lighthouse preserves the existing mobile performance floor of 98 and accessibility/SEO floors of 95 on every public page, median of three runs. Intentional draft noindex is asserted instead of public SEO, with the same performance/accessibility floors. Fonts are self-hosted; no render-blocking third-party CSS.
- A simple five-tool row previews a short purpose on hover/focus and selects it on click/tap/keyboard. Below it, the real public GitHub profile contribution calendar uses the approved deterministic snapshot: 365 UTC dates, 16 Nov 2025–15 Nov 2026, 2,165 contributions, captured 15 Nov 2026. These are contributions, not commits-only or completed work. Its outer frame aligns with other sections; natural cells do not stretch. Visible UI is only heading/calendar/legend and contextual selected-date feedback. Preserve source date/count/intensity and capture/coverage/metric provenance nonvisually. Builds remain deterministic and offline. Son approved the fixed-account official GitHub API with a runtime-only dedicated public-read credential, a 15-minute server cache and last-good/snapshot fallback; see docs/GITHUB-CALENDAR-API.md. The browser refreshes the same-origin calendar while visible, with no cron or instant-realtime claim. Missing credentials remain an honest snapshot. The final UTC day may be partial.
- The CV uses a separate checked-in public contribution snapshot (366 dates ending 2026-12-14) with Grid and weekly Ridge views. Valid newer responses from the existing calendar endpoint take precedence. The old conceptual reader/simulation source remains retained for future reuse, but current Series visitor paths do not render it. Its earlier browser contract is preserved as a non-executable historical reference. No account/model/tool requests run from Series.

## Brand Commitments

- Wordmark: Son. Existing domain/repository name: Sonwork. Owner: Son (Lê Sơn).
- Voice: plain, direct, concrete numbers, no hedging, no em dashes, no emojis.
- Never name a client, an employer or a school anywhere public.
- Current approved Doop direction supersedes the old scenery: restrained blue, the existing near-black/white themes, exact open-ridge SVG and hairline rules, with 6px control/figure corners. After desktop review on 2026-11-16, Son selected open editorial rules instead of the previously published section frames, with shared margins and content-driven heights on desktop and mobile. Following a centered-content trial, he requested the previous layout with balanced side alignment: left-aligned content within a centered frame and equal outer gutters. All bilingual routes keep clear ground without particles or scenery. The English homepage uses the separately approved Horizon scene described in DESIGN.md. The font families and approved copy remain intact. No old mascot, mountainscape, planets or decorative dashboard cards. This implementation choice is not a new publication grant.
- Geist is the prose face; Space Mono is for headings, labels, figures, source-like text and tabular numbers. The fonts are self-hosted under their retained licenses. See DESIGN.md and THIRD-PARTY-NOTICES.md.

## Evidence on Hand

- Trivia Hub, live at games.sonwork.org: five daily games, first commit 2026-10-13, 265 commits by 2026-10-17 (`src/content/work/trivia-hub.mdx`).
- Three posts (`src/content/posts/`), two side projects, Keymarchy and Perfeat (`src/content/side-projects/`), and two small upstream contribution examples on About (`src/content/pages/about.mdx`).
- Absent and not to be fabricated: testimonials, subscriber counts, client logos, metrics beyond what the content states.

## Product Principles

1. Prove, don't claim: show the shipped thing and its numbers before any adjective.
2. Bilingual profile: a concise exploratory introduction, compact public contacts, simple tools and one contribution grid. The empty homepage Project section and repeated footer promise are removed. Series leads to published collections and their notes; Study and Project state Coming soon. Project returns to About instead of another unfinished page. Choosing a tool never chooses a future Series destination.
3. Son's words only: copy comes from the content collections, never invented.
4. Honest status: drafts, pre-alpha and disabled states are labelled as what they are.

## Accessibility & Inclusion

On an untouched calendar, initially expose the most recent dates whenever the full year does not fit. Keep chronological order, counts and natural cell dimensions. Async refresh and initial resizing may retain that view; after pointer, touch, wheel or keyboard interaction, preserve the visitor's position and existing selection/focus behavior. No-JavaScript content retains the complete accessible static data.

General touch targets at least 44px, axe with 0 serious or critical violations, `prefers-reduced-motion` respected, both themes meet contrast. Son's chart-only amendment explicitly retains natural compact calendar day squares, with accurate date/count names, native touch selection, one roving keyboard stop/day-week arrows and browser zoom; do not claim a removed full-size picker or universal minimum-size certification. No-JS exposes every date/count in a nonvisual semantic table. Calendar scrolling stays inside its labelled region; hidden data introduces no focusable controls or visible explorer panel.
