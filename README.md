# pmcf.xyz

Pedro MC Fernandes's portfolio. The home page is an interactive map that leads to an About page, which doubles as the printable CV, and to the case studies.

The repo also serves a page the portfolio keeps apart: the UX audit service, for freelance clients ([The UX audit page](#the-ux-audit-page)).

- Live at https://www.pmcf.xyz/, built from `main` of this repo. Every push to `main` deploys.
- A static site: Astro 7, MDX, TypeScript and plain CSS, on GitHub Pages.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Local site at http://localhost:4321/, with live reload |
| `npm run build` | Encrypts locked case studies, then builds the site into `dist/` |
| `npm run preview` | Serves the last build |
| `npm run check` | Type and template errors |
| `npm run lint:css` | CSS lint (`npm run lint:css:fix` fixes what it can) |
| `npm run check:docs` | Fails if the docs or code comments name a file, command, knob or heading that no longer exists |
| `npm run check:site` | After `build`: fails on a broken link inside the site, anything the CSP would block, or a portfolio page pointing to the UX audit |
| `npm run visual` | Compares how this working tree looks with `origin/main` ([more](#check-you-havent-changed-the-look)) |
| `npm run browsers` | Checks the site works in Chrome, Firefox and WebKit, at desktop and phone sizes ([more](#check-it-works-in-other-browsers)) |
| `npm run encrypt` | Re-encrypts locked case studies (part of `build`) |
| `npm run email -- you@example.com` | Changes the contact email |
| `npm run icons` | Redraws the PNG and `.ico` icons from `public/favicon.svg` |
| `npm run og` | Redraws the link-preview images, `public/og.png` and `public/og-ux-audit.png` |
| `npm run texture -- <file>` | Turns an export of the paper texture into `src/assets/paper-texture.webp` ([more](#change-the-paper-texture)) |
| `npm run frames -- <folder> <name>` | Traces a folder of PNG frames into one drawing in frames, `src/assets/decor/<name>.svg` ([more](#add-a-drawing-in-frames-to-the-map)) |

CI runs `lint:css`, `check:docs`, `check`, `build` and `check:site` on every pull request, and a push to `main` only deploys if all of them pass. Run them before you push.

## Setup

1. Install Node 22 (`.nvmrc` has the exact version CI uses). With Homebrew: `brew install node@22`, then add `/opt/homebrew/opt/node@22/bin` to your PATH.
2. In the project folder, run `npm install`, then `npm run dev`.

`npm run visual`, `npm run browsers` and `npm run og` also need Google Chrome, or `CHROME_PATH` pointing at a Chrome binary. `npm run browsers` also needs Playwright's Firefox and WebKit, installed once with `npx playwright install firefox webkit`, and `openssl`, which macOS and Linux already have. `npm run frames` needs potrace (`brew install potrace`).

### Claude Code cloud sessions

The cloud image has Node 22 and a Chromium the scripts find by themselves. In the cloud environment's settings (not in the repo):

- Setup script, which runs in the folder above the repo: `cd freenandes.github.io && npm ci --no-audit --no-fund`
- Environment variables, for shorter output: `ASTRO_TELEMETRY_DISABLED=1` and `NPM_CONFIG_UPDATE_NOTIFIER=false`
- Network: the default level is enough. Allow `www.pmcf.xyz` if sessions should check the live site, and `cdn.playwright.dev` and `playwright.download.prss.microsoft.com` for `npm run browsers`, which then needs `npx playwright install --with-deps firefox webkit` once per session.

No secrets are needed.

## How it works

- **Home map.** Markers for About, Contact and each case study, joined in one chain, among spinning rings and drawings on a contour texture. A physics simulation places them, so the layout changes on every load. Each side project's marker stands off the chain, tied to the name by a faint dashed line, straight or with two corners (`tiedTo` in `src/diagram.config.ts`, styled by `--tie-width`, `--tie-dash` and `--tie-ink` in `index.astro`), and lands right after the name in the entrance: it comes after the chain and the portrait sticker and before the post-its and drawings, so it lands where the first two leave room, and on a screen too small for the first, the post-its, the sketchbook and most drawings don't show either. The others (`optional`) show only after the first, in the config's order, and where there's no room for one, it and those after it stay out. A click opens a marker's card; on a desktop, pointing at a case study or a side project also shows a preview of it. Touch screens open cards as popups. If the script fails, a plain list of the links takes the map's place.
- **The runner.** A big drawing of a man jogging lies under the whole map, anywhere clear of the portrait and the other drawings, and beside the chain of markers when that runs up the screen, on screens with room for it. It runs only while the mouse moves, as fast as the mouse moves, and stops when it stops; on a touch screen, it runs slowly while a finger presses anywhere that does nothing else.
- **Videos on the map.** The name at the centre of the map, and the portrait sticker, open a short video introduction of Pedro in a window; the sketchbook opens a second video, on knowing what to build. On a desktop each is a small window that drags aside, so the map stays usable: by the video until it plays, and by the grip on its top left corner whether it's playing or paused; on a touch screen it's a popup, closed by a tap outside it. One opens at a time. A video never plays by itself, closing its window (or pressing Escape) stops it, and each has captions. Pointing at the portrait or the sketchbook turns it a little and shows a play mark on it; the portrait also lights up the drawing beside it.
- **Paper texture.** Every page lies on a scan of pencil marks, drawn in a pale grey, that scrolls with the page. It's laid in square tiles, each turned, mirrored and cut from the scan at random on every visit, so it repeats without a pattern; without scripting it repeats as it is. On the map it sits under the contour texture; it stays off the printed CV.
- **About and CV.** Rendered from `src/content/cv.md`. "Download PDF" prints it with its own print styles.
- **Case studies.** One MDX file each, served at `/<file name>/`. Screenshots sit in galleries and open in an enlarged view that zooms and steps through every screenshot and video on the page.
- **Mini-map.** About and every case study end with the map's pages in one straight line, the current page filled in. Where the line runs across (windows from 33rem wide), it stays pinned to the bottom of the window, on paper under a rule, until the reader scrolls down to its place above the footer.
- **Locked case studies.** A case study can be locked: its text is encrypted at build time and decrypted in the reader's browser with a passphrase. None is locked right now.
- **Fonts.** Atkinson Hyperlegible Next and Mono, served from the site itself, not from Google Fonts.
- **Privacy and security.** A strict Content Security Policy allows no third-party scripts. The email address is obfuscated, so it never appears in the HTML or the repo. GoatCounter counts visits, in deploy builds only, with no cookie and nothing stored in the browser: the site's own script sends the page, the referring site (never the page on it), a source or campaign tag and the screen width, and counts clicks on contact and outbound links, CV prints, map cards opened, and the videos opened, played or failing to play ([Track where visits come from](#track-where-visits-come-from)). Without scripting, a hidden image counts the page alone.
- **Metadata.** Open Graph link previews (one image for every page but the UX audit's, which has its own), JSON-LD, a sitemap dating each page by its last commit, `/robots.txt` and `/llms.txt`.
- **Old addresses.** Pages that moved still answer at their old addresses ([Old links](#old-links)).
- **Standards.** Audited against [The Website Specification](https://specification.website); `SPEC-COMPLIANCE.md` lists what's done and what's pending.

## Where things live

Each page owns its markup and styles. Values worth tuning are named knobs at the top of the file that uses them: shared ones in `tokens.css`, a page's own at the top of its `<style>`, and the map's layout in `KNOBS` at the top of its script.

| To change… | Open |
| --- | --- |
| Colours, type scale, spacing, motion | `src/styles/tokens.css` |
| The paper texture: its colour, tile size and whether it stays pixelated (`--texture-*`) | `src/styles/tokens.css`; the image is `src/assets/paper-texture.webp`, and `src/scripts/paper.ts` lays the tiles |
| How plain elements look everywhere (links, buttons, headings, lists, prose), shared print styles | `src/styles/global.css` |
| Name, role, links, availability, link-preview image, theme colour, extra contacts on the printed CV, visit counter | `src/site.config.ts` |
| `<head>`, metadata, CSP, page shell | `src/layouts/Base.astro` |
| Site URL, base path, fonts, redirects from old addresses | `astro.config.mjs` |
| Home: markers, card copy, preview alt text, the chain they connect in | `src/diagram.config.ts` |
| Home: look, and knobs for the contour texture, markers, cards, rings, previews, popups, drawings, sticker (and how it turns under the pointer), post-its, sketchbook and ruler, and how the sticker, post-its and sketchbook are thrown onto the map as they land (`--throw-*`) | the top of the `<style>` in `src/pages/index.astro` |
| Home: the videos' window, its size, shadow, play button, grip and close button, and the captions' size | `src/components/VideoWindow.astro` |
| Home: which videos the map opens, their labels, and the names their visits are counted under | `videos` at the top of `src/pages/index.astro` |
| Home: each video, its poster frame and its captions | `src/assets/intro-video.mp4`, `.jpg` and `.vtt`; `src/assets/sketchbook-video.mp4`, `.jpg` and `.vtt` |
| Home: marker spacing, connector shapes, where cards open, where the side project lands, how near the name it stays and how clear its tie keeps, entrance timing and how far markers drift in as they land, how far a marker carries on after a drag, how often the markers light up again to call attention, physics, which drawings show first, how crowded the map may get, how much room the rings keep from the markers and connectors and how near the middle they land, and how evenly the rings and drawings spread | `KNOBS` and `SIM` at the top of `src/scripts/nav-diagram.ts` |
| Home: how fast the runner runs for the mouse, or under a finger | `KNOBS` at the top of `src/scripts/flipbook.ts` |
| Home: the runner's size on small screens, laptops and widescreen monitors (`--decor-runner`, `-wide`, `-widest`) | the top of the `<style>` in `src/pages/index.astro` |
| Home: the drawings, the ruler, the portrait sticker, the post-its, the sketchbook, the case-study previews | `src/assets/decor/`, `src/assets/ruler.svg`, `src/assets/sticker.png`, `src/assets/post-it.webp`, `src/assets/post-it-yellow.webp`, `src/assets/notebook.webp`, `src/assets/previews/<marker id>.png` |
| About: look, print rules, and the `--cv-*` spacing knobs | `src/pages/about.astro` |
| About: content, and which fields it takes | `src/content/cv.md`, `src/content.config.ts` |
| Case study: text, images and videos | `src/content/projects/<slug>.mdx`, `src/assets/projects/<slug>/` |
| Case study: look, and which frontmatter fields it takes | `src/pages/[slug].astro`, `src/content.config.ts` |
| Galleries, the enlarged view, the passphrase gate (knobs at the top of each `<style>`) | `src/components/Gallery.astro`, `Lightbox.astro`, `PasswordGate.astro` |
| Case study: a video's poster width and how it loads | `src/components/Video.astro` |
| Mini-map, page nav, footer | `src/components/MiniMap.astro`, `PageNav.astro`, `Footer.astro` |
| Fonts | `src/assets/fonts/`, and `fonts` in `astro.config.mjs` |
| Favicon and app icons | `public/favicon.svg`, then `npm run icons` |
| Link-preview images | `scripts/og/card.html`, then `npm run og` |
| The UX audit page: text, packages and prices, contact box and footer wording | `src/content/ux-audit.mdx` |
| The UX audit page: look, and its packages table | `src/pages/services/ux-audit.astro`, `src/components/AuditPackages.astro` |
| 404, `/llms.txt`, `/robots.txt`, manifest | `src/pages/` |
| CI and deploy | `.github/workflows/deploy.yml` |

## Common tasks

### Add a case study

1. Create `src/content/projects/<slug>.mdx`. The file name is the address, `/<slug>/`, so name it after the work. The build stops if it clashes with another page.

   ```mdx
   ---
   title: Project name
   description: One sentence, used on the page and in search results.
   date: 2024-06-01    # shows as 2024; or text shown as written, such as 2022–2026
   order: 1            # lower comes first; optional
   role: Lead Product Designer
   client: Company
   tags: ['Design Systems', 'Growth']
   draft: true         # hidden on the live site, shown in dev
   ---

   The write-up, in Markdown.
   ```

2. To put it on the map, add a node with `kind: 'project'` to `src/diagram.config.ts`, with the file name as its `id`, and add that `id` to `diagramChain`. The node holds the card copy and placement; the label, tags and link come from the frontmatter. Once it's on the map, it's on the mini-map too. The build stops if a node has no published case study or `diagramChain` names a missing node.
3. Remove `draft: true` to publish it.

Renaming the file moves the page: add the old name to `MOVED_PROJECTS` in `astro.config.mjs` so its old address keeps working.

### Add screenshots or a video

Put the files in `src/assets/projects/<slug>/` and import them in the MDX. Screenshots go in a `Gallery`; the text between its tags is the caption:

```mdx
import Gallery from '../../components/Gallery.astro';
import results from '../../assets/projects/<slug>/results.png';

<Gallery images={[{ src: results, alt: 'What the screenshot shows, numbers included' }]}>
  The caption.
</Gallery>
```

- Export every screenshot in a gallery at the same zoom, and pass it: `density={2}` for 2× exports (the default is 1).
- `scale={0.17}` shrinks the thumbnails of large screenshots, so a few still fit side by side.
- `narrow` keeps a gallery to the text's width.
- `fill` lays the images out as one row at the same height, in place of `scale`.

A video is a `<Video src={…} poster={…} />` (`src/components/Video.astro`) in a `<figure>`, with a poster frame taken from the same moment of the master and imported like the video (`peak-systems-at-percona.mdx` has examples). It serves the poster as a smaller WebP, fetches the video's length as the reader nears it, and loads the video itself only once it's played. A portrait video goes in `<figure class="inset">`, and one only sharp up to a size also takes `style="--inset-max: 28rem"`. Encode for a fixed quality, not a fixed bitrate, and keep each file well under GitHub's 100 MB limit; every committed version stays in the repo:

```bash
ffmpeg -i master.mp4 -vf "scale=out_range=tv:flags=lanczos,format=yuv420p" -c:v libx264 -preset slow -tune animation -crf 22 -level:v 5.2 -x264-params aq-mode=3 -an -movflags +faststart out.mp4
```

A lower `-crf` is sharper and bigger: 22 suits a short video, and a long, busy one can go to about 29 before text softens.

### Add or replace a video on the map

The map opens two videos, each in a window of its own (`src/components/VideoWindow.astro`): the introduction, from the name at the centre and the portrait sticker, and the sketchbook's, from the sketchbook. A video is three files in `src/assets/` named after it: the `.mp4`, a `.jpg` frame of it that sits over it until it plays, and its `.vtt` captions, such as `src/assets/intro-video.vtt`. Keep portrait 9:16 masters, since the window is drawn in that shape; another shape needs the knobs in `src/components/VideoWindow.astro` looked at. Below, `<name>` is the video's file name without its extension, such as `intro-video`.

1. Encode the master. This keeps every frame at its own time, strips the phone's metadata (it records where the video was shot), halves a 4K frame to 1080×1920, and makes the sound mono, 3 dB quieter so it doesn't clip:

   ```bash
   ffmpeg -i master.mp4 -map 0:v:0 -map 0:a:0 -map_metadata -1 -map_chapters -1 -fps_mode passthrough -vf "scale=1080:1920:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv420p" -c:v libx264 -preset veryslow -tune film -crf 26 -profile:v high -level:v 4.1 -g 120 -x264-params aq-mode=3 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -af "pan=mono|c0=0.5*c0+0.5*c1,volume=-3dB" -c:a aac -b:a 128k -movflags +faststart src/assets/<name>.mp4
   ```

   Camera footage costs far more than a screen recording: at `-crf 26` these come out at about 2.5 Mbit/s, and look like their masters at the size the window shows them. Drop `pan=…,` if the two channels of the master differ, and `volume=-3dB` if it isn't loud.
2. Take the poster from a frame where the face is at rest and the hands are down (frame 975 of the introduction, 3036 of the sketchbook's); it sits over the video until it plays:

   ```bash
   ffmpeg -i master.mp4 -vf "select='eq(n\,975)',scale=1080:1920:flags=lanczos:in_color_matrix=bt709:in_range=tv,format=rgb24" -fps_mode passthrough -frames:v 1 -q:v 2 src/assets/<name>.jpg
   ```

3. Check `ffprobe -show_entries format_tags src/assets/<name>.mp4` lists no `location`.
4. A new video goes in `videos` at the top of `src/pages/index.astro`: its window's id, its label for screen readers, the name its visits are counted under, and its three files (the captions imported with `?url&no-inline`). Its trigger is a `<button>` with `aria-controls` set to that id, `aria-expanded="false"` and `aria-haspopup="dialog"`, like the sketchbook. Open it from the map with `npm run dev`.
5. Redo the captions, `src/assets/<name>.vtt`, if the words changed. A machine draft comes from [whisper.cpp](https://github.com/ggml-org/whisper.cpp) (`brew install whisper.cpp`) and its `ggml-large-v3-turbo.bin` model from [Hugging Face](https://huggingface.co/ggerganov/whisper.cpp), about 1.6 GB:

   ```bash
   ffmpeg -i master.mp4 -map 0:a:0 -ac 1 -ar 16000 audio.wav
   ```

   ```bash
   whisper-cli -m ggml-large-v3-turbo.bin -f audio.wav -l en -ml 36 -sow -ovtt -of draft
   ```

   Then go through the draft by hand before it becomes `src/assets/<name>.vtt`: fix the words it misheard, and the cues it cut mid-phrase, keeping each to two lines of about 36 characters. Each captions file's opening note says the same.

### Add a drawing to the map

1. Drop the SVG in `src/assets/decor/`; nothing else needs wiring. In the file, replace its colour with `fill="currentColor"` and turn `style` attributes into plain ones.
2. Give it a width at the top of the `<style>` in `src/pages/index.astro`, named after the file: `kraken.svg` takes `--decor-kraken`, and `--decor-kraken-wide` from 64rem (add that one to the wide media query below the knobs too). Without one, it takes its viewBox width times `--decor-scale`.
3. Optionally give it a colour in the same place: `--decor-kraken-color`. Without one, it takes `--ink-decor`.

4. Give it a place in `decorOrder` at the top of `src/scripts/nav-diagram.ts`, which says which drawings show first when room is short. Without one, it comes last.

Each drawing, each post-it and the sketchbook gets a random free spot once the map settles, the emptiest of a few it weighs (`spread` in `KNOBS`), so they fill the map's empty parts rather than bunch up; the yellow post-it is glued under the blue one, which covers one of its top corners (`glued` in `KNOBS`), and the sketchbook keeps its distance from the post-its and the portrait where it can (`decorBerth`). They claim room in `decorOrder` until the canvas is covered as far as `KNOBS.decor.coverage` allows; once one is left out, so is everything after it, except those in `decorAlways`. One with no room stays hidden, which for a big drawing can mean never on a phone. The first side project's marker comes before all of them: while it has no room, only those in `decorAlways` show.

### Add a drawing in frames to the map

The running figure is a drawing in frames: it stands still until the mouse moves, then steps a frame on for every bit of the mouse's travel, looping, so a fast mouse runs it fast, and it stops on whatever frame it reached when the mouse stops. On a touch screen it runs, slowly, while a finger presses anywhere on the screen that a press does nothing else (not a marker, a card, a link, the portrait, the sketchbook or a video), and stops when it lifts. With reduced motion asked for, it keeps to its first frame.

1. Export the frames as PNGs of the same size, dark lines on white or on transparency, named so they sort in order (`Layer 1_001.png`, `Layer 1_002.png`…), into one folder.
2. Run `npm run frames -- <folder> <name>`. It traces each frame with potrace (`brew install potrace`) and writes `src/assets/decor/<name>.svg`: every frame in one drawing, in `currentColor`, cut to the box that holds them all. `THRESHOLD`, `TURD`, `ALPHAMAX` and `OPT` at the top of `scripts/frames.mjs` tune the trace.
3. Wire it like any drawing (above): a width, a colour and a place in `decorOrder`.
4. To have it lie under the whole map like the runner, add its name to `backdrops` at the top of `src/pages/index.astro`. A backdrop lands anywhere clear of the portrait sticker and the other drawings (the ruler too), with its top half clear of the post-its, the sketchbook and the rings (`backdropTop` in `KNOBS`), under the markers and the connectors, which may lie on it while the chain runs across the screen; when it runs up the screen (`backdropBesideChain`), the backdrop stands beside it instead. The drawings after it keep off it. It doesn't count against `coverage`, but otherwise it follows `decorOrder` like the rest: it shows only while everything before it does, and when it finds no spot, it's left out, and so is everything after it.

How far the mouse travels per frame, the most frames it steps per screen refresh, and how long one loop takes under a finger, are `KNOBS` at the top of `src/scripts/flipbook.ts`.

### Lock a case study

1. Set `locked: true` in its MDX. The MDX body becomes the public teaser.
2. Put the full write-up in `src/protected/<slug>.md` (git-ignored).
3. Add `"<slug>": "the-passphrase"` to `src/protected/passwords.json` (copied from `passwords.example.json`), or set `LOCK_PASSWORD_<SLUG>`.
4. Run `npm run encrypt` and commit `public/locked/<slug>.json`.
5. Send the passphrase to whoever should read it.

The build fails if a published locked case study has no encrypted file, so a forgotten step can't ship a gate that never opens. What the encryption does and doesn't protect against: `src/protected/README.md`.

### Update the About page / CV

Edit `src/content/cv.md`, then check `/about/` with `npm run dev` and its Download PDF button.

- Jobs and recommendations go newest first. A job is `role`, `org`, `period`, an optional one-line `summary` and a list of `points`; `earlierWork` takes the same fields minus `points`.
- A job, in `experience` or `earlierWork`, can also take `caseStudies`, a list of case-study file names without `.mdx`, shown as links titled like the case study, and `images`, each a `src` (the file's path from `cv.md`; they live in `src/assets/cv/`) and its `alt` text, shown as small thumbnails that open in the enlarged view. Both appear on the page only, never on the PDF. A case study that isn't published fails the build.
- A recommendation is `name`, `role`, an optional `org`, a `date` shown as written, and the quote under `text: |`, without quotation marks. `print: false` keeps it off the PDF.
- `summary` is Markdown under `summary: |`, every line indented two spaces.
- Elsewhere, wrap a value that contains `: ` in double quotes, or the build fails.
- `skills` isn't shown on the page; search engines read it.

The site is the original: change the wording here, then paste it into LinkedIn.

### Change the contact email

Run `npm run email -- you@example.com`. It stores the address as an obfuscated token in `src/site.config.ts`; don't edit the token by hand.

### Change the link-preview image

Every page shares one image when its link is posted: `public/og.png`, drawn from `scripts/og/card.html` with the name and role from `src/site.config.ts`. The UX audit page has its own, `public/og-ux-audit.png`, drawn from the same card with the words in `uxAuditOgImage`.

1. Change the words in `src/site.config.ts`, or the look in `scripts/og/card.html` (open it in a browser to see it; its knobs are at the top of its `<style>`).
2. Run `npm run og` and commit the PNGs it changed (Chrome versions draw text a little differently, so a card whose words didn't change may come out a few pixels off: leave that one as it was). It refuses to write if the font didn't load or text leaves the centre square, which some apps crop to. If the picture changes beyond its words, update `alt` in `ogImage` and `uxAuditOgImage` too.
3. Platforms cache previews for days. To refresh one sooner, re-scrape the page in [LinkedIn's Post Inspector](https://www.linkedin.com/post-inspector/) or [Facebook's Sharing Debugger](https://developers.facebook.com/tools/debug/).

### Change the paper texture

1. Export the scan at full size, dark marks on white or on transparency, in WebP, PNG or TIFF. The script compresses it itself, without loss, so a lossy export only adds its own blur: export lossless, or at the highest quality.
2. Run `npm run texture -- <exported file>`. It writes `src/assets/paper-texture.webp`: the marks alone, as transparency over black, lossless, without the colour profile, dropping marks too faint to show and rounding the rest to fewer shades (`FAINTEST` and `SHADES` at the top of `scripts/texture.mjs`).
3. Tune `--texture-color`, `--texture-size` and `--texture-rendering` in `src/styles/tokens.css`. The marks take that colour whatever the export's own. The size is a square tile's width, which the scan's height fills: the image's height in px over 16, in `rem`, shows it pixel for pixel.

### Change the favicon

1. Replace `public/favicon.svg` with a square 512×512 SVG with a `viewBox`, its background inside the drawing.
2. Run `npm run icons` and commit what it redraws. If the drawing reaches further out than before, check `public/icon-maskable-512.png`: Android may crop it to a circle, and `MASKABLE_SCALE` in `scripts/icons.mjs` shrinks the drawing to fit.

Browsers cache icons for a long time; check in a private window.

### Update or change the fonts

The files are in `src/assets/fonts/`, one variable WOFF2 per style holding the Latin set, with their licences.

1. To update them, replace the four files under the same names. Google Fonts lists the current ones: open [Next's](https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Next:ital,wght@0,200..800;1,200..800) and [Mono's](https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Mono:ital,wght@0,200..800;1,200..800) stylesheets in a desktop browser and download the upright and italic files under `/* latin */`.
2. For a different font, change `name` and the file names under `fonts` in `astro.config.mjs`, and the `@font-face` in `scripts/og/card.html`.
3. Run `npm run visual` to see what moved, and `npm run og` if the preview image should follow.

A character outside the Latin set (such as ł or ș) shows in the fallback font. To cover those, add Google's `/* latin-ext */` files as more variants under `fonts`, each with its `unicodeRange`.

### Track where visits come from

Visits show up on the [GoatCounter dashboard](https://freenandes.goatcounter.com). A visit from another site lists that site under Top referrers. A link with no referrer, such as one in the PDF of the CV, an email or a job application, can name its own source with `ref` (or `utm_source`), which Top referrers lists in place of the site. To group links under a name in the Campaigns panel, add `utm_campaign` too:

```
https://www.pmcf.xyz/?ref=cv-pdf
https://www.pmcf.xyz/peak-systems-at-percona/?ref=acme&utm_campaign=job-applications
```

Every other parameter in the address stays on the reader's side. Screen widths show in the dashboard's Size stats widget. Events are listed with the pages, under these names:

| Event | Counted when a reader |
| --- | --- |
| `email` | clicks the email address |
| `out/<site>` | follows a link to another site, such as `out/linkedin.com` |
| `print/<page>` | prints a page, such as `print/about/` for the CV |
| `map/<marker id>` | opens a card on the home map |
| `<video>/open` | opens a video on the map: `intro/open` the introduction, from the name or the portrait, and `sketchbook/open` the sketchbook's |
| `<video>/play` | plays it, once per visit to the page |
| `<video>/error/<kind>` | presses play and the browser can't play it, once per kind per visit: `<kind>` is the browser's reason for refusing to play (`NotAllowedError`, `NotSupportedError`) or `media-<cause>` when the file fails to load or decode (`media-network`, `media-decode`, `media-unsupported`), with the browser's message as the title. The dashboard's browser and system stats for the event tell which devices fail |

A page that doesn't exist is counted at the address that was asked for, with the title "Page not found", so broken links show up by name. All of this is in `src/scripts/count.ts`; the map's cards are counted from `src/scripts/nav-diagram.ts`.

### Check you haven't changed the look

```bash
npm run visual                    # this working tree vs origin/main
npm run visual -- --base HEAD~1   # against another commit
npm run visual -- --only about    # only scenarios with "about" in the name
npm run visual -- --keep          # keep both builds in .visual/
```

It builds both versions, screenshots the same pages and states at desktop and phone sizes, and compares the pixels and the computed styles. Differences are saved as images in `.visual/` and the run exits `1`: something to review, not necessarily broken. The home map always varies a little; small differences there are reported as `drift`. The pages and states are in `scripts/visual/scenarios.mjs`.

### Check it works in other browsers

```bash
npm run browsers                    # Chrome, Firefox and WebKit
npm run browsers -- --only webkit   # one engine
```

It builds the working tree, serves it over HTTPS on this machine and loads every page in each engine, at desktop and phone sizes. It checks that nothing breaks: no script errors, failed requests or CSP violations, no sideways scrolling (on screen or printed), the map mounts and opens a card in view, each video window opens in view from its triggers, drags, plays and closes, one at a time, the lightbox opens and closes, and once scrolled to the end, no block is left invisible waiting for its entrance, also in a window as tall as a portrait 1440p screen. It exits `1` if a check fails and `2` if a browser couldn't start. Screenshots of each engine go to `.browsers/` to compare by eye; they're never identical, because each engine renders fonts its own way.

Run it after changing the map script, the video windows (`src/components/VideoWindow.astro`), the lightbox, `src/scripts/site.ts`, `Base.astro` (its CSP above all) or `global.css`. The phone sizes are emulated in desktop engines, so they don't stand in for Safari on an iPhone or Firefox on Android: check those on a real phone, or in Xcode's iOS Simulator, which runs the real Mobile Safari.

## The UX audit page

`/services/ux-audit/` sells UX audits to software teams. It's kept apart from the portfolio in one direction only:

- It links to the portfolio: a line in its intro and "About Pedro" in its footer, both to About.
- The portfolio never links to it, except "Hands-on UX audit" in About's footer, beside the contact links, which opens in a new tab and which the printed CV leaves out. No nav, map marker, case study or `/llms.txt` entry points to it. People arrive from a link sent to them, from search (it's in the sitemap, with its own description, preview image and `Service` structured data) or from About.
- `/services/`, `/service/`, `/servicos/` and `/ux-audit/` forward to it (`redirects` in `astro.config.mjs`). `/services/` may become a list of services one day; until then it forwards too.
- A missing address that looks like it (lowercased, it starts with `/service` or `/servicos`, or contains `ux-audit`, `uxaudit` or `ux_audit`) is forwarded by the 404 page's script, since GitHub Pages paths are case-sensitive and `/Services/` would otherwise miss. Any other miss gets the portfolio's 404, which leads back to the map.

Its words are in `src/content/ux-audit.mdx`: the body is the page's text, in Markdown like a case study, and the frontmatter holds the title, the service's name in the top bar, the heading, the packages (which draw the pricing table, placed in the text by `<Packages />`, and the prices search engines see) and the contact box. `src/pages/services/ux-audit.astro` is only the frame and the look.

It reads like the rest of the site until it asks for something: the packages table is its first new shape, and the closing contact box, framed, with the site's only filled button, is where it breaks the pattern on purpose. The top bar's "Email me" and the button use the same obfuscated address as every email link. Its footer drops the rule and the availability line, and adds a link to About. The sample report under "What you get" is a plain figure, not a Gallery, so it doesn't invite enlarging; its image, drawn at 2×, is in `src/assets/ux-audit/`.

## Old links

The site used to live at `www.pmcf.xyz/portfolio/`, and the case studies at `/projects/<old name>/`. GitHub Pages can't send redirects, so the build writes a small page at each old address that forwards to the new one (a meta refresh plus a canonical link, which search engines treat as a permanent move):

| Old | New |
| --- | --- |
| `/portfolio/`, `/portfolio/about/` | `/`, `/about/` |
| `/projects/percona-case-1/`, `/portfolio/projects/percona-case-1/` | `/peak-systems-at-percona/` |
| `/projects/percona-case-2/`, `/portfolio/projects/percona-case-2/` | `/reading-the-terrain-at-percona/` |
| `/projects/tui-case/`, `/portfolio/projects/tui-case/` | `/100000-pages-high-at-tui-group/` |

Two pages of the site this one replaced forward too: `/cv/` to `/about/` and `/whiteboard/` to `/`. Its other pages (`/experience/…`, `/notes/`, `/topo-da-mente/…`) were removed and stay 404s on purpose.

Renaming a page adds its old address to `redirects` in `astro.config.mjs`; renaming a case study's file adds its old name to `MOVED_PROJECTS` there.
