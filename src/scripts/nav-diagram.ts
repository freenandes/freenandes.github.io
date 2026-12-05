/* =============================================================================
   The home page's map: a small force layout that scatters the markers, keeps
   them from colliding, and routes the connectors between them without crossings.
   Outside the simulation, it finds free spots for the markers left out of the
   chain (the side project), for the map's decorations and for each card as it
   opens, and keeps all of it off the portrait sticker.

   The markers, their copy and the chain they connect in are authored in
   `src/diagram.config.ts` — the same file the page renders from, so the layout
   and the markup can never disagree. This file only decides where things go.
   ============================================================================= */

import { diagramNodes, diagramChain, type DiagramEntry } from '../diagram.config';
import { countEvent } from './count';

/* --- Knobs -------------------------------------------------------------------
   The values worth turning, in one place; everything below them is machinery.
   Distances are CSS pixels and times milliseconds. Where a knob has `base` and
   `narrow`, the value is `base` on a wide canvas and moves by `narrow` as the
   canvas becomes a tall phone (see `narrowness`). Where each marker would like
   to sit is per marker, in src/diagram.config.ts; marker and card sizes are in
   the knobs at the top of index.astro's <style>. */

const KNOBS = {
  /** Margin kept clear around the map, as a share of the canvas width and
   *  height, never more than `max`. The height's is never less than `min`, so
   *  the end labels stay clear of the edge on a short phone. */
  inset: {
    x: { base: 0.12, narrow: 0.1, max: 160 },
    y: { base: 0.08, narrow: 0, min: 56, max: 150 },
    /** On a landscape screen the side margin is at most `min` on a canvas
     *  `from` wide or less, growing to `max` at `to` wide, so a small laptop
     *  or a tablet held sideways spreads the map across more of its width.
     *  From `to` up, `x` alone decides. */
    landscapeX: { from: 1000, min: 36, to: 1440, max: 160 },
    /** How much of the lowest marker's box may hang over the ruler on a tall
     *  phone, as a share of its half-height, scaled by `narrowness()`: 0 keeps
     *  the whole box above the ruler, 1 lets its lower half lie across it, so
     *  the chain spends the height the ruler would otherwise hold back. */
    rulerOverlap: 1,
  },
  /** Space a marker's box (marker plus label, or a ring) keeps from the
   *  canvas's sides, whatever the margin above. */
  markerEdge: 16,
  /** Space kept between two markers' boxes (marker plus label). */
  markerGap: {
    x: { base: 34, narrow: -12 },
    y: { base: 30, narrow: -16 },
  },
  /** How close two connectors that don't share a marker may run. */
  lineGap: { base: 54, narrow: -20 },
  /** A wavy connector's bends (fewest, most) and how far each swings. */
  wave: { bends: [4, 6], swing: [10, 20] },
  /** How far a jagged connector's corners stray from the straight line. */
  jag: { min: 16, max: 60 },
  /** Where a card opens. It never covers its own marker, stays wholly in view
   *  if any spot can, and then keeps `gap` clear of every other marker if any
   *  spot can. It abuts its marker's box on one
   *  side, sliding along it while it still reaches `grip` past the marker's
   *  centre; if no such spot is clear, it may stand off up to `drift` from the
   *  marker instead. Among spots equally clear of markers, each step down the
   *  order of roomiest sides costs as much as sliding `sideStep`, and covering a
   *  whole ring as much as sliding `ring`. */
  cardClear: { gap: 8, grip: 24, drift: 120, sideStep: 64, ring: 120 },
  /** Room a card needs beside its marker, or above or below it, when ranking
   *  the sides from roomiest; on a phone, above and below get up to
   *  `narrowBias` of extra preference. */
  cardRoom: { side: 220, vertical: 80, narrowBias: 80 },
  /** Gap a card keeps from the edge of the viewport. */
  cardEdge: 12,
  /** Screens where a card opens as a popup, as wide as the screen allows and
   *  centred across it, with its preview on top, instead of beside its
   *  marker: those without a pointer that can hover. Everywhere else, a
   *  marker's preview floats beside it while the pointer is on it. Its sizes
   *  are in index.astro. */
  popupQuery: '(hover: none) and (pointer: coarse)',
  /** Space a popup keeps from its marker, when it fits whole just below or
   *  just above it. */
  popupMarkerGap: 12,
  /** Space a floating preview keeps from its marker's button. */
  previewGap: 16,
  /** The sides of its marker a floating preview tries, in order: the first
   *  where it fits wholly in view wins. */
  previewSides: ['right', 'left', 'bottom', 'top'],
  /** The entrance walks the chain as a trail, from its last marker to its
   *  first: delay before the first marker, then `step` to the second. Each
   *  connector starts `lineLag` after the later of its two markers and takes
   *  `draw` to trace, and the next marker lands as it ends. A marker shows lit,
   *  as if hovered (colours and `--marker-lit-scale` in index.astro), until `litHold` after the next one lands (the last, after a connector's
   *  time), then fades.
   *  A stray lands `lineLag` after the chain marker it's tied to (`tiedTo` in
   *  the config), lit like it, with its tie fading in over `draw`, those tied
   *  to one marker `step` apart, and the trail holds `strayPause` there,
   *  and a `step` more for each one after the first, before going on; an
   *  untied stray lands after the trail. The
   *  floating rings land `ringStep` apart. The drawings from src/assets/decor/
   *  run alongside, from `drawingGap` after the entrance starts (or once the
   *  map is at rest, if later), `drawingStep` apart, in `decorOrder`. Every
   *  marker and ring drifts into place as it lands, from `settle` px off
   *  (picked per marker from the range) in a random direction, easing out
   *  over `settleTime` ms, with its connectors and ties held to it. */
  entrance: {
    first: 40,
    step: 150,
    lineLag: 50,
    draw: 220,
    litHold: 250,
    strayPause: 350,
    ringStep: 60,
    settle: [5, 12],
    settleTime: 600,
    drawingGap: 0,
    drawingStep: 200,
  },
  /** The call to attention: after `every` of quiet, the markers light up
   *  again in the entrance's order and timing (`pace` times as slow), with
   *  the connectors left as they are, and again `every` after that. Each
   *  grows and lights up as if hovered, and back, over `fade`. Quiet means the tab in view, no card,
   *  video window or other dialog open, no pointer resting on anything that
   *  can be clicked and no keyboard focus on the map; a press, a key, a focus
   *  or a hover on something clickable puts them out at once and starts the
   *  wait again. */
  call: { every: 15000, pace: 1, fade: 333 },
  /** The drawings on the texture, the post-its and the sketchbook: space
   *  each keeps from markers, rings, connectors and the others, and from the
   *  canvas edge, how many random spots it tries before staying hidden, and
   *  the most of the canvas they and the portrait sticker may cover together,
   *  so a small screen isn't crowded. Their size is in index.astro. */
  decor: { gap: 8, edge: 8, tries: 400, coverage: 0.15 },
  /** How many random free spots each ring and each decoration weighs before
   *  taking the one farthest from everything already on the map, so they
   *  spread over its empty parts instead of bunching up. 1 takes the first
   *  that comes; the higher, the more evenly they spread, and the less it's
   *  left to chance. */
  spread: 10,
  /** The order they claim room in, by file name (`post-it` is the note). Each
   *  shows only while there's room and coverage left, and once one is left
   *  out, so is everything after it, except the `decorAlways` ones, which
   *  show whenever there's room. A drawing not listed comes last. The strays
   *  come before them all: while one is hidden, only `decorAlways` show. A
   *  backdrop (`data-backdrop` in index.astro) takes no coverage, but is
   *  left out like the rest when it finds no spot. */
  decorOrder: [
    'flag',
    'post-it',
    'post-it-yellow',
    'notebook',
    'proposta-de-valor',
    'compass',
    'runner',
    'kraken',
  ],
  decorAlways: ['flag'],
  /** How much of a backdrop, from its top down, the post-its, the
   *  sketchbook and the rings keep off: 0.5 is its top half. The drawings
   *  keep off all of it. */
  backdropTop: 0.5,
  /** A chain at least this many times as tall as it's wide runs up the
   *  screen, and a backdrop keeps clear of its markers and connectors, so it
   *  stands beside it, or stays hidden. A chain that runs across may lie on
   *  it. */
  backdropBesideChain: 1,
  /** Extra space, by name, a decoration would rather keep from the portrait
   *  sticker and the decorations already down. It lands closer only when
   *  nothing that far fits. */
  decorBerth: { notebook: 48 },
  /** Notes glued under another, by name. Each lands only with the note it's
   *  under, which covers one of its top corners, picked at random on each
   *  landing, by `glueOverlap` of the top note's own width and height. */
  glued: { 'post-it-yellow': 'post-it' },
  glueOverlap: { x: 0.3, y: 0.35 },
  /** How far a speech-balloon drawing (`data-balloon` in index.astro) may sit
   *  from the portrait sticker's box. One with no room that close lands
   *  anywhere, like the other drawings. */
  balloonReach: 80,
  /** Space markers and rings keep from the portrait sticker's box. */
  stickerGap: 12,
  /** A marker left out of the chain (a stray: the side project) comes after
   *  the chain and the portrait sticker, and before the decorations. It
   *  lands anywhere on the canvas they leave room, at the free spot on a grid
   *  `step` apart nearest a random one, which leans `lean` of the way toward
   *  the spot it was authored to prefer. Free means its box is `roomy.line`
   *  clear of every connector and the other strays' ties, `roomy.edge` of the canvas's sides, and as
   *  clear of the markers as they keep of each other; failing that, only as
   *  clear as `tight` asks, about what the post-its keep. With no spot even
   *  then, it stays hidden, and so do the decorations, except `decorAlways`,
   *  so none shows in its place; one marked `optional` in the config hides
   *  alone, and lands only once every stray before it in the config has.
   *  Strays land in the config's order. It gives way to the chain's markers, keeping
   *  `tight.marker` from them, and after a drag it glides to the nearest free
   *  spot if it's left on a connector or a marker. The rings land after it,
   *  clear of it (KNOBS.ring). A stray tied
   *  to a chain marker takes a spot where its tie, in its shape, crosses no
   *  connector or other tie and keeps `tie` clear of the other markers, the sticker and
   *  the ruler, if there's any; failing that, any free one. A tied stray
   *  aims for a random spot within `reach` of its chain marker (`share` of
   *  the canvas's shorter side, `least` px at the least), so it stays near
   *  the marker it's tied to, and takes a free spot that far out before one
   *  farther. */
  stray: {
    roomy: { line: 32, edge: 16 },
    tight: { line: 8, edge: 8, marker: 8 },
    tie: 12,
    step: 8,
    lean: 0.25,
    reach: { share: 0.25, least: 220 },
  },
  /** The rings never lie under a marker or a solid connector; they need
   *  only not overlap. Each lands, after the chain and the strays, where its
   *  whole circle keeps `gap` clear of the connectors as drawn, the markers'
   *  boxes, the portrait sticker and the rings before it, and `edge` inside
   *  the canvas, and clear of a backdrop's top (`KNOBS.backdropTop`);
   *  failing that, the backdrop gives way (settleDecor() lands it again, or
   *  leaves it out); failing that, it may lie across a dashed tie. It may
   *  lie across any other drawing, the ruler included, and the rest of a
   *  backdrop. With no such spot, the last `optional` stray still showing
   *  hides to make room, and the rings land again; with none left to hide,
   *  the ring hides. It lands in the middle of the map where it can: `zone`
   *  of the inset area's width and height in from each side, as the
   *  markers' anchors are, or `wideZone` on a canvas `wideFrom` px wide or
   *  more, where the middle is far from the eye; failing that, `zone` in;
   *  and anywhere on the canvas only where nothing there is free. There it weighs `KNOBS.spread` of the free
   *  spots, on a grid `step` apart, and takes one with `roomy` px of room
   *  if any has, the farthest from the rings before it, so the rings spread
   *  over the middle rather than seek the empty edges. Once the map comes
   *  to rest, a ring a drag has left under a marker, a connector or a
   *  backdrop's top moves to the nearest free spot, at most `moves` times
   *  until the next layout or drag, so two can't push each other about for
   *  ever. */
  ring: {
    gap: 4,
    edge: 8,
    step: 8,
    moves: 3,
    zone: 0.1,
    wideZone: 0.2,
    wideFrom: 1400,
    roomy: 24,
  },
  /** The shapes the ties take, one each, shuffled once per page load as the
   *  chain's connectors are: straight, or jagged with two corners (as far
   *  off the line as `jag` allows). More ties than shapes go round again. */
  tieShapes: ['straight', 'jagged'],
  /** Pointer travel before a press on a marker becomes a drag. */
  dragThreshold: 6,
  /** A dragged marker let go while moving carries on a little: as far as
   *  it would go in `carry` ms at the speed of the last `window` ms of the
   *  drag, `max` px at most, and glides to rest there. */
  fling: { carry: 60, max: 40, window: 100 },
  /** Quiet time after a resize before the full re-layout runs. */
  resizeSettle: 220,
} as const;

/** The live physics that settles markers onto their spots and back after a
 *  drag. Per-frame factors, so small changes go a long way. */
const SIM = {
  drag: 0.6,
  anchorPull: 0.085,
  edge: 0.01,
  repel: 0.06,
  calmPull: 0.12,
  settleMotion: 0.04,
  settleFrames: 10,
  /** The longest (ms) the map keeps moving, after it wakes or a drag ends,
   *  before it's brought to rest all the same: markers held in balance can
   *  jitter for good, short of `settleMotion`. */
  settleWithin: 3000,
  initialScatter: 8,
};

type Node = {
  el: HTMLElement;
  cfg: DiagramEntry;
  id: string;
  /** The marker's button, and the card it opens. The name's button opens the
   *  video introduction instead (VideoWindow.astro), and a ring has neither. */
  button: HTMLButtonElement | null;
  panel: HTMLElement | null;
  /** The screen that floats beside the marker on hover, if it has one. */
  preview: HTMLElement | null;

  frac: { x: number; y: number };
  x: number;
  y: number;
  vx: number;
  vy: number;
  fx: number;
  fy: number;
  ax: number;
  ay: number;

  dotDy: number;
  /** How far it's drawn off its spot while it drifts in (`KNOBS.entrance`),
   *  and from when; null once it's in place. */
  drift: { x: number; y: number; from: number } | null;
  /** That offset now, which render() adds to the marker and its lines. */
  ox: number;
  oy: number;

  floating: boolean;
  /** Left out of the chain: placed apart (placeStrays), and hidden while
   *  there's no room for it (`unplaced`). */
  stray: boolean;
  unplaced: boolean;
  /** A stray's label, with the one line it shows where it fits (`wide`)
   *  and the same broken over lines (`narrowLabel` in the config). */
  labels: { el: HTMLElement; wide: string; narrow: string } | null;
  calm: boolean;
  dragging: boolean;
  hover: boolean;
  focus: boolean;
};

type EdgeShape = {
  kind: 'straight' | 'jagged' | 'wave';

  points: { t: number; off: number }[];
};

/** A box by its centre and half-size, in pixels. */
type Box = { x: number; y: number; halfX: number; halfY: number };

/** A box by its edges, in viewport pixels, as `getBoundingClientRect` gives. */
type Rect = { left: number; top: number; right: number; bottom: number };

/** The side of its marker a card opens on, or the middle of the screen for a
 *  popup that fits on neither side of its marker. */
type Side = 'bottom' | 'top' | 'right' | 'left' | 'center';

/** A drawing on the texture, a post-it or the sketchbook, and where its
 *  centre sits once it has landed. */
type Decor = { el: SVGSVGElement | HTMLElement; spot: { x: number; y: number } | null };

const SVG_NS = 'http://www.w3.org/2000/svg';

export function initDiagram(root: HTMLElement) {
  const links = root.querySelector<SVGSVGElement>('.links');
  if (!links) return;
  const svgEl: SVGSVGElement = links;
  const decor: Decor[] = [
    ...root.querySelectorAll<SVGSVGElement | HTMLElement>('.decor, .post-it, .notebook'),
  ].map((el) => ({ el, spot: null }));
  // A tilted one's tilt, within the range index.astro gives it, picked once
  // per page load, before anything measures it.
  for (const { el } of decor) {
    if (el.hasAttribute('data-tilt')) {
      el.style.setProperty('--decor-rt', (Math.random() * 2 - 1).toFixed(3));
    }
  }
  const ruler = root.querySelector<SVGSVGElement>('.ruler');
  const sticker = root.querySelector<HTMLElement>('.sticker');
  // The sticker's spot and tilt within the ranges index.astro gives them, picked
  // once per page load, before anything measures it.
  if (sticker) {
    sticker.style.setProperty('--sticker-rx', Math.random().toFixed(3));
    sticker.style.setProperty('--sticker-ry', Math.random().toFixed(3));
    sticker.style.setProperty('--sticker-rt', (Math.random() * 2 - 1).toFixed(3));
  }

  // Where each thrown picture comes from as it lands (index.astro's throw):
  // any direction, but never close in, so every throw reads as one.
  for (const el of root.querySelectorAll<HTMLElement>('.sticker, .post-it, .notebook')) {
    const angle = Math.random() * 2 * Math.PI;
    const reach = 0.5 + Math.random() * 0.5;
    const turn = (0.5 + Math.random() * 0.5) * (Math.random() < 0.5 ? -1 : 1);
    el.style.setProperty('--throw-x', (Math.cos(angle) * reach).toFixed(3));
    el.style.setProperty('--throw-y', (Math.sin(angle) * reach).toFixed(3));
    el.style.setProperty('--throw-rt', turn.toFixed(3));
  }

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // How cards open here: beside their marker, with a preview on hover, or as
  // a popup with the preview on top. The page's CSS styles both from
  // `data-cards`, so this is the one place that decides.
  const popupMedia = window.matchMedia(KNOBS.popupQuery);
  const isPopup = () => popupMedia.matches;
  root.dataset.cards = isPopup() ? 'popup' : 'flyout';

  const nodes: Node[] = [];
  for (const cfg of diagramNodes) {
    const el = root.querySelector<HTMLElement>(`[data-id="${cfg.id}"]`);
    if (!el) continue;
    const label = el.querySelector<HTMLElement>('[data-narrow]');
    nodes.push({
      el,
      cfg,
      id: cfg.id,
      button: el.querySelector('button'),
      panel: el.querySelector('.panel'),
      preview: root.querySelector(`[data-preview-for="${cfg.id}"]`),
      frac: { x: 0.5, y: 0.5 },
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      fx: 0,
      fy: 0,
      ax: 0,
      ay: 0,
      dotDy: 0,
      drift: null,
      ox: 0,
      oy: 0,
      floating: cfg.kind === 'floating',
      stray: cfg.kind !== 'floating' && !diagramChain.includes(cfg.id),
      unplaced: false,
      labels: label && {
        el: label,
        wide: label.textContent ?? '',
        narrow: label.dataset.narrow ?? '',
      },
      calm: false,
      dragging: false,
      hover: false,
      focus: false,
    });
  }
  if (!nodes.length) return;
  const byId = new Map(nodes.map((n) => [n.id, n]));

  // One connector per link in the authored chain.
  const chain = diagramChain
    .map((id) => byId.get(id))
    .filter((n): n is Node => n !== undefined);

  const edges = chain.slice(0, -1).map((a, i) => {
    const line = document.createElementNS(SVG_NS, 'path');
    line.setAttribute('class', 'link-line');
    line.setAttribute('fill', 'none');
    svgEl.appendChild(line);
    const shape: EdgeShape = { kind: 'straight', points: [] };
    return { a, b: chain[i + 1], line, rest: 0, shape };
  });

  // The chain doubles as the layout order, so the random walk lays the markers
  // out sequentially and the connectors read as one line. The markers left
  // out of it (strays) and the floating rings are laid out separately.
  const strays = nodes.filter((n) => n.stray);

  // A dashed line from each stray to the chain marker it's tied to (`tiedTo`
  // in the config), shaped like a connector (`KNOBS.tieShapes`). It takes no
  // part in the layout's forces: the stray picks a spot it can reach cleanly
  // (`tieClear()`), and the drawings keep off it as off a connector. The
  // rings may lie across it.
  const ties = strays.flatMap((b) => {
    const a = b.cfg.tiedTo ? byId.get(b.cfg.tiedTo) : undefined;
    if (!a || !chain.includes(a)) return [];
    const line = document.createElementNS(SVG_NS, 'path');
    line.setAttribute('class', 'tie-line');
    line.setAttribute('fill', 'none');
    svgEl.appendChild(line);
    const shape: EdgeShape = { kind: 'straight', points: [] };
    return [{ a, b, line, shape }];
  });

  /** Who gives way when two markers meet: a stray to the chain's markers.
   *  The rings take no part (keepRingsClear()). */
  const rank = (n: Node) => (n.stray ? 1 : 2);

  let W = 0;
  let H = 0;
  let decorDue = false;
  /** When the drawings may start landing (`performance.now()` time), set by
   *  `startEntrance()`. */
  let drawingsFrom = 0;
  /** When each marker lit up and went out in the entrance, from its start,
   *  which the call to attention replays (`startCalls()`). */
  const calls: { n: Node; on: number; off: number }[] = [];

  function safeWidth(rect: DOMRect) {
    return rect.width > 1 ? rect.width : window.innerWidth;
  }
  function safeHeight(rect: DOMRect) {
    // A not-yet-laid-out element can report a bogus short height; anything
    // under half the viewport is treated as unreliable and replaced.
    const vh = window.innerHeight;
    return rect.height >= vh * 0.5 ? rect.height : vh;
  }
  function viewportLandscape() {
    return window.innerWidth > window.innerHeight * 1.1;
  }

  function narrowness() {
    const aspect = W / Math.max(1, H);
    // aspect 1.0 → 0 (square), aspect 0.5 → 1 (very tall phone)
    return Math.max(0, Math.min(1, (1 - aspect) / 0.5));
  }

  /** How far up from the canvas's bottom edge the ruler's drawing reaches. */
  function rulerReach() {
    if (!ruler) return 0;
    const ink = measureDecor(ruler);
    const top = ruler.getBoundingClientRect().top + ink.y - ink.halfY;
    return root.getBoundingClientRect().bottom - top;
  }

  /** The portrait sticker's box on the canvas, cut to the canvas, as it stands
   *  in its corner. It never moves, so the map works around it. Read from
   *  layout, not `getBoundingClientRect()`, which would catch it mid-throw. */
  function stickerBox(): Box | null {
    if (!sticker) return null;
    const { halfX, halfY } = tiltedHalf(sticker);
    const cx = sticker.offsetLeft + sticker.offsetWidth / 2;
    const cy = sticker.offsetTop + sticker.offsetHeight / 2;
    const left = Math.max(0, cx - halfX);
    const top = Math.max(0, cy - halfY);
    const right = Math.min(W, cx + halfX);
    const bottom = Math.min(H, cy + halfY);
    if (right <= left || bottom <= top) return null;
    return {
      x: (left + right) / 2,
      y: (top + bottom) / 2,
      halfX: (right - left) / 2,
      halfY: (bottom - top) / 2,
    };
  }

  /** How far to move a box of half-size `half` at (x, y) so it clears the
   *  sticker: out past its right edge or its bottom one, whichever is nearer,
   *  since the sticker keeps to the top left corner. */
  function stickerPush(
    box: Box | null,
    x: number,
    y: number,
    half: { x: number; y: number },
  ): { x: number; y: number } | null {
    if (!box) return null;
    const gap = KNOBS.stickerGap;
    const reachX = box.halfX + half.x + gap;
    const reachY = box.halfY + half.y + gap;
    if (Math.abs(x - box.x) >= reachX || Math.abs(y - box.y) >= reachY) return null;
    const ox = box.x + reachX - x;
    const oy = box.y + reachY - y;
    return ox < oy ? { x: ox, y: 0 } : { x: 0, y: oy };
  }

  function inset() {
    const narrow = narrowness();
    // Labels are centered under the dot and extend to each side, so the
    // horizontal margin grows a little on narrow viewports.
    const { x, y, landscapeX: lx } = KNOBS.inset;
    let mx = Math.min((x.base + x.narrow * narrow) * W, x.max);
    if (viewportLandscape()) {
      const t = Math.max(0, Math.min(1, (W - lx.from) / (lx.to - lx.from)));
      mx = Math.min(mx, lx.min + t * (lx.max - lx.min));
    }
    const my = Math.max(y.min, Math.min((y.base + y.narrow * narrow) * H, y.max));
    // The bottom margin holds the lowest marker's box clear of the ruler: any
    // marker's sideways, where the chain's bends can bring any one down, but
    // only the chain's ends' upright, where they're the lowest. A tall phone
    // lets part of that box lie across the ruler (`rulerOverlap`), so the map
    // isn't held higher at the foot than at the head.
    const lowest = viewportLandscape()
      ? nodes.filter((n) => !n.floating)
      : [chain[0], chain[chain.length - 1]].filter(Boolean);
    const tallest = Math.max(0, ...lowest.map((n) => nodeHalf(n).y));
    const hang = tallest * KNOBS.inset.rulerOverlap * narrow;
    const bottom = Math.max(my, rulerReach() + tallest - hang + KNOBS.decor.gap);
    return { mx, my, iw: Math.max(1, W - 2 * mx), ih: Math.max(1, H - my - bottom) };
  }

  /** The spot this marker was authored to prefer, for this orientation. */
  function configFrac(n: Node, landscape: boolean) {
    return landscape ? n.cfg.landscape : n.cfg.portrait;
  }

  function clampFrac(x: number, y: number) {
    // A tall phone spends all its height, so only the inset holds the ends back.
    const yEdge = 0.08 * (1 - narrowness());
    return {
      x: Math.max(0.08, Math.min(0.92, x)),
      y: Math.max(yEdge, Math.min(1 - yEdge, y)),
    };
  }

  /** Blend spine sample with authored map coords so the graph can breathe. */
  function blendWithConfig(n: Node, landscape: boolean, spine: { x: number; y: number }, mix: number) {
    const cfg = configFrac(n, landscape);
    return clampFrac(spine.x * (1 - mix) + cfg.x * mix, spine.y * (1 - mix) + cfg.y * mix);
  }

  function layoutSpine(landscape: boolean, configMix: number) {
    const n = chain.length;
    const narrow = narrowness();
    const { iw, ih } = inset();
    const alongPx = landscape ? iw : ih;
    const crossPx = landscape ? ih : iw;
    // A small, random breathing margin at each end varies where the chain
    // starts/stops without ever bunching the nodes together. A tall phone
    // skips it, along with the authored spots: those assume one direction, so
    // a flipped chain would be dragged inward and lose height.
    const endPad = (0.03 + Math.random() * 0.05) * (1 - narrow);
    const mix = configMix * (1 - narrow);
    const flip = Math.random() < 0.5; // run the chain either direction
    const lobes = 0.5 + Math.random(); // 0.5..1.5 — one gentle bend, no S-folds
    // Meander as a fraction of the along axis. Landscape gets a touch more
    // swing for life; narrow portrait stays almost ruler-straight (its labels
    // already fill the width). Kept small enough that worst-case corners stay
    // comfortably obtuse.
    const mAlong = landscape
      ? 0.08 + Math.random() * 0.05 // 0.08..0.13 of the width
      : 0.035 + 0.045 * (1 - narrow) * Math.random(); // ~0.035..0.08, very straight
    const perpAmp = Math.min(0.4, (mAlong * alongPx) / Math.max(1, crossPx));
    const phase = Math.random() * Math.PI * 2;
    const bias = (Math.random() * 2 - 1) * perpAmp * 0.5;
    for (let i = 0; i < n; i++) {
      let t = n === 1 ? 0.5 : i / (n - 1);
      if (flip) t = 1 - t;
      const along = endPad + t * (1 - 2 * endPad);
      const perp = 0.5 + bias + Math.sin(t * Math.PI * lobes + phase) * perpAmp;
      const spine = landscape ? { x: along, y: perp } : { x: perp, y: along };
      chain[i].frac = blendWithConfig(chain[i], landscape, spine, mix);
    }
  }

  function generateLayout() {
    const rect = root.getBoundingClientRect();
    // narrowness()/inset() read the W/H globals, which computeAnchors sets
    // after this on first load — prime them so the spine uses the real aspect.
    // Guard against a not-yet-laid-out element: a bogus near-zero/short height
    // read here would flip the chain to a horizontal spine inside a portrait
    // canvas and collapse it once mapped to the true size. Fall back to the
    // viewport (always valid) and take orientation from it.
    W = safeWidth(rect);
    H = safeHeight(rect);
    layoutSpine(viewportLandscape(), 0.1);
    // The rings aren't part of the spine: placeRings() lands them once the
    // chain and the strays have their spots.
  }

  // Connectors are straight, jagged, or (1 in 5) a tight wavy line.
  function generateEdgeShapes() {
    const kinds = pickKindDistribution(edges.length);
    shuffleInPlace(kinds);
    for (let i = 0; i < edges.length; i++) {
      if (kinds[i] === 'jagged') edges[i].shape = { kind: 'jagged', points: makeJaggedPoints() };
      else if (kinds[i] === 'wave') edges[i].shape = { kind: 'wave', points: makeWavePoints() };
      else edges[i].shape = { kind: 'straight', points: [] };
    }
  }

  /** Deals the ties their shapes (`KNOBS.tieShapes`). */
  function generateTieShapes() {
    const kinds = [...KNOBS.tieShapes];
    shuffleInPlace(kinds);
    ties.forEach((tie, i) => {
      const kind = kinds[i % kinds.length];
      tie.shape = kind === 'jagged' ? { kind, points: makeJaggedPoints(2) } : { kind, points: [] };
    });
  }

  function shuffleInPlace<T>(arr: T[]) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
  }

  function pickKindDistribution(n: number): Array<'straight' | 'jagged' | 'wave'> {
    if (n === 5) {
      const options: Array<[number, number, number]> = [
        [2, 2, 1], // 2 straight, 2 jagged, 1 wave
        [1, 3, 1], // 1 straight, 3 jagged, 1 wave
      ];
      const [s, j, w] = options[Math.floor(Math.random() * options.length)];
      return [
        ...Array(s).fill('straight' as const),
        ...Array(j).fill('jagged' as const),
        ...Array(w).fill('wave' as const),
      ];
    }
    // Generic fallback: ~1-in-5 wave, roughly half jagged, rest straight.
    const w = Math.max(0, Math.round(n / 5));
    const j = Math.max(1, Math.min(n - w, Math.round(n * 0.4)));
    const s = Math.max(0, n - j - w);
    return [
      ...Array(s).fill('straight' as const),
      ...Array(j).fill('jagged' as const),
      ...Array(w).fill('wave' as const),
    ];
  }

  function makeWavePoints(): { t: number; off: number }[] {
    const { bends, swing } = KNOBS.wave;
    const count = bends[0] + Math.floor(Math.random() * (bends[1] - bends[0] + 1));
    const amp = swing[0] + Math.random() * (swing[1] - swing[0]);
    const sign = Math.random() < 0.5 ? 1 : -1;
    const pts: { t: number; off: number }[] = [];
    for (let k = 0; k < count; k++) {
      const t = (k + 0.5) / count;
      const dir = k % 2 === 0 ? sign : -sign;
      pts.push({ t, off: dir * amp });
    }
    return pts;
  }

  /** A jagged connector's corners: `count` of them, two or three at random
   *  unless it's given. */
  function makeJaggedPoints(count = 2 + Math.floor(Math.random() * 2)): { t: number; off: number }[] {
    const baseAmp = 0.05 + Math.random() * 0.03;
    const SPREAD = 0.5;
    const centers: number[] = [];
    for (let k = 0; k < count; k++) {
      const even = count === 1 ? 0.5 : (k + 1) / (count + 1);
      centers.push(0.5 + (even - 0.5) * SPREAD);
    }
    const gap = count > 1 ? centers[1] - centers[0] : 1;
    const jitMax = Math.min(0.035, gap * 0.25);
    const ts = centers
      .map((c) => Math.max(0.3, Math.min(0.7, c + (Math.random() * 2 - 1) * jitMax)))
      .sort((a, b) => a - b);
    const MIN_GAP = Math.min(gap * 0.6, 0.12);
    for (let k = 1; k < ts.length; k++) {
      if (ts[k] - ts[k - 1] < MIN_GAP) ts[k] = Math.min(0.7, ts[k - 1] + MIN_GAP);
    }
    let sign = Math.random() < 0.5 ? 1 : -1;
    const pts = ts.map((t) => {
      const ampScale = 0.9 + Math.random() * 0.2;
      const p = { t, off: sign * baseAmp * ampScale };
      sign = -sign;
      return p;
    });
    return pts;
  }

  /** How far each marker's dot sits below its box's centre, where the
   *  connectors and ties meet it. Measured in layout pixels, whatever scale
   *  the marker is drawn at just then, and again whenever its label changes
   *  (a stray's broken over lines is taller, so its dot sits higher). */
  function measureDotOffsets(which: Node[] = nodes) {
    for (const n of which) {
      const dot = n.el.querySelector('button svg');
      if (!dot) continue;
      const nr = n.el.getBoundingClientRect();
      const dr = dot.getBoundingClientRect();
      const scale = nr.height ? n.el.offsetHeight / nr.height : 1;
      n.dotDy = (dr.top + dr.height / 2 - (nr.top + nr.height / 2)) * scale;
    }
  }

  /** Footprint half-extents (px) of a node's visible box — marker + label. */
  function nodeHalf(n: Node) {
    const r = n.el.getBoundingClientRect();
    return { x: Math.max(r.width, 48) / 2, y: Math.max(r.height, 40) / 2 };
  }

  /** A marker's x held inside the side margins, and its whole box, label or
   *  ring included, `KNOBS.markerEdge` clear of the canvas's sides. */
  function clampX(n: Node, x: number, mx: number, iw: number) {
    const reach = nodeHalf(n).x + KNOBS.markerEdge;
    const lo = Math.max(mx + 6, reach);
    const hi = Math.min(mx + iw - 6, W - reach);
    return lo <= hi ? Math.max(lo, Math.min(hi, x)) : W / 2;
  }

  /** Holds marker `n`'s box inside the canvas while it's dragged or pushed,
   *  so none can be shoved out of reach, as a wall would: it stops there,
   *  losing its speed into the wall. The wall stands `KNOBS.stray.tight.edge`
   *  in, the least any spot the layout picks keeps from the edge, so it never
   *  holds a marker off its spot. Too big to fit, a marker is held at the
   *  middle. The rings keep clear by where they land (placeRings()). */
  function wall(n: Node) {
    if (n.floating) return;
    const { x, y } = walled(n, n.x, n.y);
    if (x !== n.x) {
      n.x = x;
      n.vx = 0;
    }
    if (y !== n.y) {
      n.y = y;
      n.vy = 0;
    }
  }

  /** (x, y) held where marker `n` stays inside the walls (wall()). */
  function walled(n: Node, x: number, y: number) {
    const half = nodeHalf(n);
    const edge = KNOBS.stray.tight.edge;
    const hold = (v: number, reach: number, size: number) =>
      size - reach < reach ? size / 2 : Math.max(reach, Math.min(size - reach, v));
    return { x: hold(x, half.x + edge, W), y: hold(y, half.y + edge, H) };
  }

  /** Space kept between two markers' boxes: `KNOBS.markerGap`, or for a
   *  stray, `KNOBS.stray.tight.marker`, so the simulation never pushes one
   *  out of the tight spot it may have been given. */
  function sepPad(a?: Node, b?: Node) {
    if (a?.stray || b?.stray) {
      const gap = KNOBS.stray.tight.marker;
      return { x: gap, y: gap };
    }
    const narrow = narrowness();
    const { x, y } = KNOBS.markerGap;
    return {
      x: x.base + x.narrow * narrow,
      y: y.base + y.narrow * narrow,
    };
  }

  function separationPush(
    a: Node, b: Node,
    ax: number, ay: number, bx: number, by: number,
  ): { x: number; y: number; hit: boolean } {
    const ha = nodeHalf(a);
    const hb = nodeHalf(b);
    const pad = sepPad(a, b);
    const needX = ha.x + hb.x + pad.x;
    const needY = ha.y + hb.y + pad.y;
    const dx = bx - ax;
    const dy = by - ay;
    const ox = needX - Math.abs(dx);
    const oy = needY - Math.abs(dy);
    if (ox <= 0 || oy <= 0) return { x: 0, y: 0, hit: false };
    if (ox < oy) return { x: dx < 0 ? -ox : ox, y: 0, hit: true };
    return { x: 0, y: dy < 0 ? -oy : oy, hit: true };
  }

  function relaxAnchors(iterations = 80) {
    const { mx, my, iw, ih } = inset();
    if (iw < 2 || ih < 2) return;
    const px = nodes.map((n) => mx + n.frac.x * iw);
    const py = nodes.map((n) => my + n.frac.y * ih);
    const portrait = stickerBox();
    for (let it = 0; it < iterations; it++) {
      let moved = 0;
      // Strays have no spot yet: they're placed once the chain has its own.
      for (let i = 0; i < nodes.length; i++) {
        if (nodes[i].floating || nodes[i].stray) continue;
        for (let j = i + 1; j < nodes.length; j++) {
          if (nodes[j].floating || nodes[j].stray) continue;
          const s = separationPush(nodes[i], nodes[j], px[i], py[i], px[j], py[j]);
          if (!s.hit) continue;
          const hx = s.x * 0.5;
          const hy = s.y * 0.5;
          px[i] -= hx;
          py[i] -= hy;
          px[j] += hx;
          py[j] += hy;
          moved = Math.max(moved, Math.hypot(hx, hy));
        }
      }
      for (let i = 0; i < nodes.length; i++) {
        if (nodes[i].floating || nodes[i].stray) continue;
        const off = stickerPush(portrait, px[i], py[i], nodeHalf(nodes[i]));
        if (off) {
          px[i] += off.x;
          py[i] += off.y;
          moved = Math.max(moved, Math.hypot(off.x, off.y));
        }
        px[i] = clampX(nodes[i], px[i], mx, iw);
        py[i] = Math.max(my + 6, Math.min(my + ih - 6, py[i]));
      }
      if (moved < 0.3) break;
    }
    for (let i = 0; i < nodes.length; i++) {
      nodes[i].frac = clampFrac((px[i] - mx) / iw, (py[i] - my) / ih);
    }
  }

  function straightenAngles(iterations = 20, cosLimit = -0.15) {
    const { mx, my, iw, ih } = inset();
    if (iw < 2 || ih < 2) return;
    const order = chain;
    if (order.length < 3) return;
    for (let it = 0; it < iterations; it++) {
      let maxAdj = 0;
      for (let i = 1; i < order.length - 1; i++) {
        const p = order[i - 1];
        const c = order[i];
        const nx = order[i + 1];
        const v1x = p.ax - c.ax;
        const v1y = p.ay - c.ay;
        const v2x = nx.ax - c.ax;
        const v2y = nx.ay - c.ay;
        const len1 = Math.hypot(v1x, v1y) || 1;
        const len2 = Math.hypot(v2x, v2y) || 1;
        const cos = (v1x * v2x + v1y * v2y) / (len1 * len2);
        if (cos <= cosLimit) continue;
        const midX = (p.ax + nx.ax) / 2;
        const midY = (p.ay + nx.ay) / 2;
        const urgency = Math.min(1, (cos - cosLimit) / (1 - cosLimit));
        const k = 0.12 + 0.18 * urgency;
        const newX = clampX(c, c.ax + (midX - c.ax) * k, mx, iw);
        const newY = Math.max(my + 6, Math.min(my + ih - 6, c.ay + (midY - c.ay) * k));
        const adj = Math.hypot(newX - c.ax, newY - c.ay);
        c.ax = newX;
        c.ay = newY;
        c.frac = clampFrac((newX - mx) / iw, (newY - my) / ih);
        maxAdj = Math.max(maxAdj, adj);
      }
      if (maxAdj < 0.5) break;
    }
  }

  function isLandscape() {
    return W > H * 1.1;
  }

  function layoutIsCrowded() {
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i];
        const b = nodes[j];
        if (!chain.includes(a) || !chain.includes(b)) continue;
        const s = separationPush(a, b, a.ax, a.ay, b.ax, b.ay);
        if (s.hit && Math.hypot(s.x, s.y) > 10) return true;
      }
    }
    return false;
  }

  function orientationMismatched() {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const n of chain) {
      minX = Math.min(minX, n.ax); maxX = Math.max(maxX, n.ax);
      minY = Math.min(minY, n.ay); maxY = Math.max(maxY, n.ay);
    }
    const spanX = maxX - minX;
    const spanY = maxY - minY;
    return viewportLandscape() ? spanY > spanX * 1.1 : spanX > spanY * 1.1;
  }

  function syncAnchorsFromSim() {
    const { mx, my, iw, ih } = inset();
    for (const n of nodes) {
      // A ring keeps the spot it was given (placeRings(), keepRingsClear()).
      if (n.dragging || n.floating) continue;
      n.ax = n.x;
      n.ay = n.y;
      n.frac = {
        x: Math.max(0, Math.min(1, (n.x - mx) / iw)),
        y: Math.max(0, Math.min(1, (n.y - my) / ih)),
      };
    }
    recomputeRests();
  }

  function jaggedOffPx(off: number, len: number): number {
    if (off === 0) return 0;
    const px = off * len;
    const mag = Math.min(KNOBS.jag.max, Math.max(KNOBS.jag.min, Math.abs(px)));
    return px < 0 ? -mag : mag;
  }

  /** A wavy connector from (ax, ay) to (bx, by), as the points it's drawn
   *  through. */
  function wavePoints(ax: number, ay: number, bx: number, by: number, s: EdgeShape) {
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const waves = s.points.length;
    const amp = Math.abs(s.points[0].off);
    const phase = s.points[0].off >= 0 ? 0 : Math.PI;
    const segs = Math.max(48, waves * 18);
    return Array.from({ length: segs + 1 }, (_, i) => {
      const t = i / segs;
      const off = Math.sin(t * Math.PI * waves + phase) * amp;
      return { x: ax + dx * t + nx * off, y: ay + dy * t + ny * off };
    });
  }

  function edgePath(e: { a: Node; b: Node; shape: EdgeShape }): string {
    const ax = e.a.x + e.a.ox;
    const ay = e.a.y + e.a.oy + e.a.dotDy;
    const bx = e.b.x + e.b.ox;
    const by = e.b.y + e.b.oy + e.b.dotDy;
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy) || 1;
    const s = e.shape;
    if (s.kind === 'straight' || len < 4) return `M ${ax} ${ay} L ${bx} ${by}`;

    const nx = -dy / len;
    const ny = dx / len;
    const sorted = s.points.slice().sort((p, q) => p.t - q.t);
    const wp = [{ t: 0, off: 0 }, ...sorted, { t: 1, off: 0 }];

    if (s.kind === 'wave') {
      return wavePoints(ax, ay, bx, by, s)
        .map((p, i) => `${i ? 'L' : 'M'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
        .join(' ');
    }

    let d = `M ${ax.toFixed(1)} ${ay.toFixed(1)}`;
    for (let i = 1; i < wp.length - 1; i++) {
      const off = jaggedOffPx(wp[i].off, len);
      const x = ax + dx * wp[i].t + nx * off;
      const y = ay + dy * wp[i].t + ny * off;
      d += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    d += ` L ${bx.toFixed(1)} ${by.toFixed(1)}`;
    return d;
  }

  function recomputeRests() {
    for (const e of edges) {
      e.rest = Math.hypot(e.a.ax - e.b.ax, e.a.ay - e.b.ay);
    }
  }

  function closestPointOnSeg(
    px: number, py: number,
    a: { x: number; y: number }, b: { x: number; y: number },
  ) {
    const vx = b.x - a.x;
    const vy = b.y - a.y;
    const wx = px - a.x;
    const wy = py - a.y;
    const c1 = vx * wx + vy * wy;
    if (c1 <= 0) return { x: a.x, y: a.y, d: Math.hypot(px - a.x, py - a.y) };
    const c2 = vx * vx + vy * vy;
    if (c2 <= c1) return { x: b.x, y: b.y, d: Math.hypot(px - b.x, py - b.y) };
    const t = c1 / c2;
    const x = a.x + t * vx;
    const y = a.y + t * vy;
    return { x, y, d: Math.hypot(px - x, py - y) };
  }

  function segmentsCross(
    ax: number, ay: number, bx: number, by: number,
    cx: number, cy: number, dx: number, dy: number,
  ): boolean {
    const r1 = bx - ax;
    const r2 = by - ay;
    const s1 = dx - cx;
    const s2 = dy - cy;
    const den = r1 * s2 - r2 * s1;
    if (Math.abs(den) < 1e-6) return false;
    const t = ((cx - ax) * s2 - (cy - ay) * s1) / den;
    const u = ((cx - ax) * r2 - (cy - ay) * r1) / den;
    return t > 0 && t < 1 && u > 0 && u < 1;
  }

  function swapNodeAnchors(a: Node, b: Node) {
    const tAx = a.ax, tAy = a.ay, tFx = a.frac.x, tFy = a.frac.y;
    a.ax = b.ax; a.ay = b.ay; a.frac = { x: b.frac.x, y: b.frac.y };
    b.ax = tAx; b.ay = tAy; b.frac = { x: tFx, y: tFy };
  }

  function edgePolyline(e: { a: Node; b: Node; shape: EdgeShape }): { x: number; y: number }[] {
    return shapePolyline(e.a.ax, e.a.ay + e.a.dotDy, e.b.ax, e.b.ay + e.b.dotDy, e.shape);
  }

  /** A connector shaped `shape` from (ax, ay) to (bx, by), as a polyline
   *  (a wave by its crests alone). */
  function shapePolyline(
    ax: number, ay: number, bx: number, by: number, shape: EdgeShape,
  ): { x: number; y: number }[] {
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const sorted = shape.points.slice().sort((p, q) => p.t - q.t);
    const wp = [{ t: 0, off: 0 }, ...sorted, { t: 1, off: 0 }];
    const pts: { x: number; y: number }[] = [];
    if (shape.kind === 'straight' || wp.length === 2) {
      pts.push({ x: ax, y: ay }, { x: bx, y: by });
      return pts;
    }
    const jagged = shape.kind === 'jagged';
    for (const p of wp) {
      const off = jagged ? jaggedOffPx(p.off, len) : p.off;
      pts.push({ x: ax + dx * p.t + nx * off, y: ay + dy * p.t + ny * off });
    }
    return pts;
  }

  function countPolylineCrossings(a: { x: number; y: number }[], b: { x: number; y: number }[]) {
    let n = 0;
    for (let i = 0; i < a.length - 1; i++) {
      for (let j = 0; j < b.length - 1; j++) {
        if (segmentsCross(
          a[i].x, a[i].y, a[i + 1].x, a[i + 1].y,
          b[j].x, b[j].y, b[j + 1].x, b[j + 1].y,
        )) n++;
      }
    }
    return n;
  }

  function totalCurveCrossings(): number {
    const polys = edges.map(edgePolyline);
    let n = 0;
    for (let i = 0; i < edges.length; i++) {
      for (let j = i + 1; j < edges.length; j++) {
        const ei = edges[i];
        const ej = edges[j];
        if (ei.a === ej.a || ei.a === ej.b || ei.b === ej.a || ei.b === ej.b) continue;
        n += countPolylineCrossings(polys[i], polys[j]);
      }
    }
    return n;
  }

  function refineCurveCrossings() {
    for (let pass = 0; pass < 3; pass++) {
      let improved = false;
      let best = totalCurveCrossings();
      if (best === 0) return;
      for (const e of edges) {
        if (e.shape.points.length === 0) continue;
        for (const p of e.shape.points) p.off = -p.off;
        const candidate = totalCurveCrossings();
        if (candidate < best) {
          best = candidate;
          improved = true;
        } else {
          for (const p of e.shape.points) p.off = -p.off;
        }
        if (best === 0) return;
      }
      if (!improved) break;
    }
  }

  function decrossEdges() {
    const order = chain;
    const safety = 12;
    for (let pass = 0; pass < safety; pass++) {
      let improved = false;
      for (let i = 0; i < order.length - 1; i++) {
        for (let j = i + 2; j < order.length - 1; j++) {
          const a1 = order[i];
          const a2 = order[i + 1];
          const b1 = order[j];
          const b2 = order[j + 1];
          if (a1 === b1 || a1 === b2 || a2 === b1) continue;
          if (!segmentsCross(
            a1.ax, a1.ay, a2.ax, a2.ay,
            b1.ax, b1.ay, b2.ax, b2.ay,
          )) continue;
          let lo = i + 1;
          let hi = j;
          while (lo < hi) {
            swapNodeAnchors(order[lo], order[hi]);
            lo++;
            hi--;
          }
          improved = true;
        }
      }
      if (!improved) break;
    }
    recomputeRests();
  }

  function polylineMinDist(
    A: { x: number; y: number }[],
    B: { x: number; y: number }[],
  ) {
    let d = Infinity;
    let ax = 0, ay = 0, bx = 0, by = 0;
    for (const p of A) {
      for (let k = 0; k < B.length - 1; k++) {
        const c = closestPointOnSeg(p.x, p.y, B[k], B[k + 1]);
        if (c.d < d) { d = c.d; ax = p.x; ay = p.y; bx = c.x; by = c.y; }
      }
    }
    for (const p of B) {
      for (let k = 0; k < A.length - 1; k++) {
        const c = closestPointOnSeg(p.x, p.y, A[k], A[k + 1]);
        if (c.d < d) { d = c.d; ax = c.x; ay = c.y; bx = p.x; by = p.y; }
      }
    }
    return { d, ax, ay, bx, by };
  }

  function nudgeEdge(e: { a: Node; b: Node }, dx: number, dy: number) {
    e.a.ax += dx; e.a.ay += dy;
    e.b.ax += dx; e.b.ay += dy;
  }

  function openNearMisses(iterations = 32) {
    const { mx, my, iw, ih } = inset();
    if (iw < 2 || ih < 2 || edges.length < 2) return;
    const CLEAR = KNOBS.lineGap.base + KNOBS.lineGap.narrow * narrowness();
    for (let it = 0; it < iterations; it++) {
      let maxPush = 0;
      const polys = edges.map(edgePolyline);
      for (let i = 0; i < edges.length; i++) {
        for (let j = i + 1; j < edges.length; j++) {
          const ei = edges[i];
          const ej = edges[j];
          if (ei.a === ej.a || ei.a === ej.b || ei.b === ej.a || ei.b === ej.b) continue;
          const m = polylineMinDist(polys[i], polys[j]);
          if (m.d >= CLEAR) continue;
          let ux = m.ax - m.bx;
          let uy = m.ay - m.by;
          let dd = Math.hypot(ux, uy);
          if (dd < 0.01) {
            const cdx = ei.b.ax - ei.a.ax;
            const cdy = ei.b.ay - ei.a.ay;
            const cl = Math.hypot(cdx, cdy) || 1;
            ux = -cdy / cl; uy = cdx / cl; dd = 1;
          }
          ux /= dd; uy /= dd;
          const push = (CLEAR - m.d) * 0.25;
          nudgeEdge(ei, ux * push, uy * push);
          nudgeEdge(ej, -ux * push, -uy * push);
          maxPush = Math.max(maxPush, push);
        }
      }
      for (const n of nodes) {
        n.ax = clampX(n, n.ax, mx, iw);
        n.ay = Math.max(my + 6, Math.min(my + ih - 6, n.ay));
      }
      if (maxPush < 0.4) break;
    }
    for (const n of nodes) {
      n.frac = clampFrac((n.ax - mx) / iw, (n.ay - my) / ih);
    }
    recomputeRests();
  }

  function routeEdges() {
    decrossEdges();
    refineCurveCrossings();
    openNearMisses();
    relaxAnchors();
    computeAnchors();
    decrossEdges();
    refineCurveCrossings();
  }

  /** Whether a box of half-size `half` at (x, y) comes within `gap` of a
   *  connector in `polys`. Each segment is measured along the way from its
   *  nearest point to the box's centre, against how far the box reaches that
   *  way, so a box whose corner a line only passes counts too. */
  function nearLine(
    half: { x: number; y: number },
    x: number,
    y: number,
    polys: { x: number; y: number }[][],
    gap: number,
  ) {
    for (const poly of polys) {
      for (let i = 0; i < poly.length - 1; i++) {
        const c = closestPointOnSeg(x, y, poly[i], poly[i + 1]);
        if (c.d < 0.01) return true;
        const reach = (half.x * Math.abs(x - c.x) + half.y * Math.abs(y - c.y)) / c.d;
        if (c.d < reach + gap) return true;
      }
    }
    return false;
  }

  /** How clear a stray keeps of everything: `roomy` where it can,
   *  `tight` where it has to (KNOBS.stray). */
  type StrayRoom = { line: number; edge: number; marker: { x: number; y: number } };
  function strayRoom(tight: boolean): StrayRoom {
    const { roomy, tight: least } = KNOBS.stray;
    return tight
      ? { ...least, marker: { x: least.marker, y: least.marker } }
      : { ...roomy, marker: sepPad() };
  }

  /** The ruler's drawing as a box on the canvas. */
  function rulerBox(): Box | null {
    if (!ruler) return null;
    const canvas = root.getBoundingClientRect();
    const frame = ruler.getBoundingClientRect();
    const ink = measureDecor(ruler);
    return { ...ink, x: frame.left - canvas.left + ink.x, y: frame.top - canvas.top + ink.y };
  }

  /** Whether stray `n` at (x, y) can be tied to its chain marker by a
   *  tie in its shape that crosses no connector or other tie (`traces`) and
   *  keeps `KNOBS.stray.tie` clear of every other marker that's showing, the
   *  sticker and the ruler. An untied stray always can. */
  function tieClear(
    n: Node,
    x: number,
    y: number,
    traces: ReturnType<typeof edgeTraces>,
    fixed: ReturnType<typeof strayObstacles>['fixed'],
  ) {
    const tie = ties.find((t) => t.b === n);
    if (!tie) return true;
    const { a } = tie;
    const line = shapePolyline(a.ax, a.ay + a.dotDy, x, y + n.dotDy, tie.shape);
    if (traces.some((poly) => countPolylineCrossings(line, poly) > 0)) return false;
    const gap = KNOBS.stray.tie;
    for (const o of nodes) {
      if (o === n || o === a || o.floating || o.unplaced) continue;
      if (nearLine(nodeHalf(o), o.ax, o.ay, [line], gap)) return false;
    }
    return fixed.every((b) => !b || !nearLine({ x: b.halfX, y: b.halfY }, b.x, b.y, [line], gap));
  }

  /** The ties of the strays other than `n` that are showing, as lines. */
  function otherTies(n: Node) {
    return ties
      .filter((t) => t.b !== n && !t.b.unplaced)
      .map(edgePolyline);
  }

  /** What stray `n`'s spot is checked against: the connectors, the other
   *  strays' ties, and the sticker and the ruler, which never move. */
  function strayObstacles(n: Node) {
    return {
      polys: [...edges.map(edgePolyline), ...otherTies(n)],
      fixed: [stickerBox(), rulerBox()],
    };
  }

  /** The connectors as drawn, at their anchors (edgePolyline() takes a wave
   *  by its crests alone, which a line across it can slip between), and the
   *  other strays' ties: what stray `n`'s tie may not cross. */
  function edgeTraces(n: Node) {
    return [
      ...edges.map((e) =>
        e.shape.kind === 'wave' && e.shape.points.length
          ? wavePoints(e.a.ax, e.a.ay + e.a.dotDy, e.b.ax, e.b.ay + e.b.dotDy, e.shape)
          : edgePolyline(e),
      ),
      ...otherTies(n),
    ];
  }

  /** Whether stray `n` at (x, y) is clear, by `room`, of the lines, the
   *  other markers that are showing, the sticker and the ruler, with `slack`
   *  to spare. */
  function strayFits(
    n: Node,
    x: number,
    y: number,
    room: StrayRoom,
    { polys, fixed }: ReturnType<typeof strayObstacles>,
    slack = 0,
  ) {
    const half = nodeHalf(n);
    for (const o of nodes) {
      if (o === n || o.floating || o.unplaced) continue;
      const h = nodeHalf(o);
      if (
        Math.abs(x - o.ax) < half.x + h.x + room.marker.x + slack &&
        Math.abs(y - o.ay) < half.y + h.y + room.marker.y + slack
      ) {
        return false;
      }
    }
    const gap = KNOBS.stickerGap + slack;
    for (const b of fixed) {
      if (b && Math.abs(x - b.x) < half.x + b.halfX + gap && Math.abs(y - b.y) < half.y + b.halfY + gap) {
        return false;
      }
    }
    return !nearLine(half, x, y, polys, room.line + slack);
  }

  /** The free spot for stray `n` nearest (tx, ty): a roomy one with a clear
   *  tie if there's any, else a tight one with a clear tie, else the same
   *  with any tie, else null; with `near`, one within its reach first, at
   *  each step. It keeps a couple of pixels to spare, so a stray that comes
   *  to rest a hair off it still counts as clear. */
  function clearSpot(n: Node, tx: number, ty: number, near?: { x: number; y: number; r: number }) {
    const half = nodeHalf(n);
    const obstacles = strayObstacles(n);
    const step = KNOBS.stray.step;
    const tied = ties.some((t) => t.b === n);
    const traces = tied ? edgeTraces(n) : [];
    const passes = (tied ? [true, false] : [false]).flatMap((tie) =>
      (near ? [true, false] : [false]).flatMap((within) =>
        [false, true].map((tight) => ({ tie, within, tight })),
      ),
    );
    for (const { tie, within, tight } of passes) {
      const room = strayRoom(tight);
      let best: { x: number; y: number } | null = null;
      let bestD = Infinity;
      for (let y = half.y + room.edge; y <= H - half.y - room.edge; y += step) {
        for (let x = half.x + room.edge; x <= W - half.x - room.edge; x += step) {
          const d = (x - tx) ** 2 + (y - ty) ** 2;
          if (d >= bestD) continue;
          if (within && near && Math.hypot(x - near.x, y - near.y) > near.r) continue;
          if (!strayFits(n, x, y, room, obstacles, 2)) continue;
          if (tie && !tieClear(n, x, y, traces, obstacles.fixed)) continue;
          best = { x, y };
          bestD = d;
        }
      }
      if (best) return best;
    }
    return null;
  }

  function anchorAt(n: Node, spot: { x: number; y: number }) {
    const { mx, my, iw, ih } = inset();
    n.ax = spot.x;
    n.ay = spot.y;
    n.frac = {
      x: Math.max(0, Math.min(1, (spot.x - mx) / iw)),
      y: Math.max(0, Math.min(1, (spot.y - my) / ih)),
    };
  }

  /** Lands each stray in the room the chain and the sticker leave, after a
   *  new layout (KNOBS.stray), with its label on one line if that finds
   *  room, else broken over lines (`labels`). One with no room either way is
   *  hidden, its card closed. */
  function placeStrays() {
    const landscape = viewportLandscape();
    const { mx, my, iw, ih } = inset();
    for (const n of strays) n.unplaced = true;
    for (const [i, n] of strays.entries()) {
      // An optional stray waits on every stray before it.
      if (n.cfg.optional && strays.slice(0, i).some((o) => o.unplaced)) {
        n.el.toggleAttribute('data-unplaced', true);
        if (isOpen(n)) setOpen(n, false);
        continue;
      }
      // A tied stray aims within reach of its marker, anywhere in it alike.
      const tie = ties.find((t) => t.b === n);
      const { share, least } = KNOBS.stray.reach;
      const near = tie
        ? { x: tie.a.ax, y: tie.a.ay, r: Math.max(least, share * Math.min(W, H)) }
        : undefined;
      let rnd = clampFrac(0.1 + Math.random() * 0.8, 0.1 + Math.random() * 0.8);
      if (near) {
        const turn = Math.random() * 2 * Math.PI;
        const far = near.r * Math.sqrt(Math.random());
        rnd = clampFrac(
          (near.x + Math.cos(turn) * far - mx) / iw,
          (near.y + Math.sin(turn) * far - my) / ih,
        );
      }
      const aim = blendWithConfig(n, landscape, rnd, KNOBS.stray.lean);
      let tx = mx + aim.x * iw;
      let ty = my + aim.y * ih;
      // The lean toward its authored spot doesn't take it out of reach.
      if (near && Math.hypot(tx - near.x, ty - near.y) > near.r) {
        const k = near.r / Math.hypot(tx - near.x, ty - near.y);
        tx = near.x + (tx - near.x) * k;
        ty = near.y + (ty - near.y) * k;
      }
      if (n.labels) {
        n.labels.el.textContent = n.labels.wide;
        measureDotOffsets([n]);
      }
      let spot = clearSpot(n, tx, ty, near);
      if (!spot && n.labels) {
        n.labels.el.textContent = n.labels.narrow;
        measureDotOffsets([n]);
        spot = clearSpot(n, tx, ty, near);
      }
      n.unplaced = !spot;
      n.el.toggleAttribute('data-unplaced', n.unplaced);
      if (spot) anchorAt(n, spot);
      else if (isOpen(n)) setOpen(n, false);
    }
  }

  /** Times each ring has been moved since the last layout or drag
   *  (`KNOBS.ring.moves`). */
  const ringMoves = new Map<Node, number>();

  /** Markers and rings on their way to a spot the map sent them to as it
   *  came to rest (resolveOverlaps(), keepStraysClear(), keepRingsClear()).
   *  They glide straight there, as a hovered marker does, since the markers
   *  in the way would otherwise hold them in balance short of it, to be sent
   *  back at every rest, and they rejoin the simulation once they arrive. */
  const gliding = new Set<Node>();

  /** The tops (`KNOBS.backdropTop`) of the backdrops showing, as
   *  settleDecor() last landed them: the rings keep off them. */
  let backdropTops: Box[] = [];

  /** A ring's radius, to the top of its capitals, set on a circle round the
   *  outside of its path: the path's radius, which its spin doesn't
   *  change, and three quarters of its font size. Measured once. */
  const ringRadii = new Map<Node, number>();
  function ringRadius(n: Node) {
    let r = ringRadii.get(n);
    if (r === undefined) {
      const path = n.el.querySelector<SVGPathElement>('svg path');
      const text = n.el.querySelector('svg text');
      r = path && text
        ? path.getTotalLength() / (2 * Math.PI) + 0.75 * parseFloat(getComputedStyle(text).fontSize)
        : nodeHalf(n).x;
      if (path && text) ringRadii.set(n, r);
    }
    return r;
  }

  /** Marker `n`'s box at (x, y) as drawn, without its button's padding:
   *  what a ring keeps clear of. */
  const pads = new Map<Node, { x: number; y: number }>();
  function inkBox(n: Node, x: number, y: number): Box {
    let pad = pads.get(n);
    if (!pad) {
      const style = n.button ? getComputedStyle(n.button) : null;
      pad = { x: style ? parseFloat(style.paddingLeft) : 0, y: style ? parseFloat(style.paddingTop) : 0 };
      pads.set(n, pad);
    }
    const h = nodeHalf(n);
    return { x, y, halfX: Math.max(1, h.x - pad.x), halfY: Math.max(1, h.y - pad.y) };
  }

  /** How far (x, y) is from box `b`: 0 inside it. */
  function boxDistance(x: number, y: number, b: Box) {
    const dx = Math.max(0, Math.abs(x - b.x) - b.halfX);
    const dy = Math.max(0, Math.abs(y - b.y) - b.halfY);
    return Math.hypot(dx, dy);
  }

  /** How far (x, y) is from the nearest of `polys`. */
  function lineDistance(x: number, y: number, polys: { x: number; y: number }[][]) {
    let least = Infinity;
    for (const poly of polys) {
      for (let i = 0; i < poly.length - 1; i++) {
        least = Math.min(least, closestPointOnSeg(x, y, poly[i], poly[i + 1]).d);
      }
    }
    return least;
  }

  /** What a ring keeps clear of, where the markers are headed: the
   *  connectors as drawn (edgePolyline() takes a wave by its crests alone),
   *  the ties of the strays showing, the boxes of the markers showing and
   *  the sticker, and the backdrops' tops. Not the other drawings, the ruler
   *  included: a ring may lie across them. */
  function ringObstacles() {
    const boxes: Box[] = [];
    for (const o of nodes) {
      if (o.floating || o.unplaced) continue;
      boxes.push(inkBox(o, o.ax, o.ay));
    }
    const portrait = stickerBox();
    if (portrait) boxes.push(portrait);
    return {
      solid: edges.map((e) =>
        e.shape.kind === 'wave' && e.shape.points.length
          ? wavePoints(e.a.ax, e.a.ay + e.a.dotDy, e.b.ax, e.b.ay + e.b.dotDy, e.shape)
          : edgePolyline(e),
      ),
      dashed: ties.filter((t) => !t.b.unplaced).map(edgePolyline),
      boxes,
      backdrops: backdropTops,
    };
  }

  type RingDisc = { x: number; y: number; r: number };

  /** What a ring may lie across, in the order it gives in: nothing; a
   *  backdrop's top, which then gives way; a tie; both. */
  type RingPass = { overBackdrops: boolean; overTies: boolean };
  const ringPasses: RingPass[] = [
    { overBackdrops: false, overTies: false },
    { overBackdrops: true, overTies: false },
    { overBackdrops: false, overTies: true },
    { overBackdrops: true, overTies: true },
  ];

  /** How much room a ring of radius `r` at (x, y) has: the least distance
   *  from its circle to a marker's box, the sticker, a connector, a
   *  backdrop's top and a tie unless `pass` lets it lie across them, or one
   *  of the `others` rings. Negative when something lies on it. */
  function ringRoom(
    x: number,
    y: number,
    r: number,
    obstacles: ReturnType<typeof ringObstacles>,
    others: RingDisc[],
    pass: RingPass,
  ) {
    let room = Infinity;
    for (const b of obstacles.boxes) room = Math.min(room, boxDistance(x, y, b) - r);
    if (!pass.overBackdrops) {
      for (const b of obstacles.backdrops) room = Math.min(room, boxDistance(x, y, b) - r);
    }
    room = Math.min(room, lineDistance(x, y, obstacles.solid) - r);
    if (!pass.overTies) room = Math.min(room, lineDistance(x, y, obstacles.dashed) - r);
    for (const o of others) room = Math.min(room, Math.hypot(x - o.x, y - o.y) - r - o.r);
    return room;
  }

  /** A spot for `ring`, as clear as KNOBS.ring asks, in its order
   *  (`ringPasses`), with the index of the pass it took, or null. With
   *  `near`, the free spot nearest it; else, of `KNOBS.spread` free spots
   *  picked at random in the middle (`zone`, `wideZone`), or anywhere where
   *  none is free there, one with `roomy` room, the farthest from the `others`. */
  function ringSpot(
    ring: Node,
    obstacles: ReturnType<typeof ringObstacles>,
    others: RingDisc[],
    near?: { x: number; y: number },
  ) {
    const { gap, edge, step, zone, wideZone, wideFrom, roomy } = KNOBS.ring;
    const r = ringRadius(ring);
    const { mx, my, iw, ih } = inset();
    // The middles it tries, smallest first.
    const zones = W >= wideFrom ? [wideZone, zone] : [zone];
    const within = (z: number) => (p: { x: number; y: number }) =>
      p.x >= mx + z * iw &&
      p.x <= mx + (1 - z) * iw &&
      p.y >= my + z * ih &&
      p.y <= my + (1 - z) * ih;
    /** How far a spot's circle lies from the nearest of the `others`. */
    const apart = (p: { x: number; y: number }) =>
      Math.min(Infinity, ...others.map((o) => Math.hypot(p.x - o.x, p.y - o.y) - r - o.r));
    type Free = { x: number; y: number; room: number };
    const better = (a: Free, b: Free) => {
      const ra = Math.min(a.room, roomy);
      const rb = Math.min(b.room, roomy);
      return ra !== rb ? ra > rb : apart(a) > apart(b);
    };
    for (const [pass, lenience] of ringPasses.entries()) {
      // A pass that lets it lie across nothing more than the last has no
      // new spot to offer.
      if (lenience.overBackdrops && !obstacles.backdrops.length) continue;
      const free: { x: number; y: number; room: number; pass: number }[] = [];
      for (let y = r + edge; y <= H - r - edge; y += step) {
        for (let x = r + edge; x <= W - r - edge; x += step) {
          const room = ringRoom(x, y, r, obstacles, others, lenience);
          if (room >= gap) free.push({ x, y, room, pass });
        }
      }
      if (!free.length) continue;
      if (near) {
        const d = (p: { x: number; y: number }) => (p.x - near.x) ** 2 + (p.y - near.y) ** 2;
        return free.reduce((a, b) => (d(b) < d(a) ? b : a));
      }
      const pool =
        zones.map((z) => free.filter(within(z))).find((spots) => spots.length) ?? free;
      let best = pool[Math.floor(Math.random() * pool.length)];
      for (let i = 1; i < KNOBS.spread; i++) {
        const pick = pool[Math.floor(Math.random() * pool.length)];
        if (better(pick, best)) best = pick;
      }
      return best;
    }
    return null;
  }

  /** Whether a ring of radius `r` at (x, y) is as clear as it must be: of
   *  the markers, the sticker, the connectors and the other rings,
   *  `KNOBS.ring.gap` clear, and of the backdrops' tops and the ties too
   *  unless `pass` lets it lie across them. */
  function ringClear(
    x: number,
    y: number,
    r: number,
    obstacles: ReturnType<typeof ringObstacles>,
    others: RingDisc[],
    pass: RingPass,
  ) {
    const { gap, edge } = KNOBS.ring;
    const inside = x - r >= edge - 1 && x + r <= W - edge + 1 && y - r >= edge - 1 && y + r <= H - edge + 1;
    // A pixel or two of slack, so a ring that comes to rest a hair off its
    // spot still counts as clear.
    return inside && ringRoom(x, y, r, obstacles, others, pass) >= gap - 2;
  }

  /** Hides stray `n`, its tie and its card. */
  function hideStray(n: Node) {
    n.unplaced = true;
    n.el.toggleAttribute('data-unplaced', true);
    if (isOpen(n)) setOpen(n, false);
  }

  /** The last `optional` stray still showing, the first to give way. */
  function spareStray() {
    return [...strays].reverse().find((n) => n.cfg.optional && !n.unplaced) ?? null;
  }

  /** Lands each ring after a new layout (KNOBS.ring), hiding the optional
   *  strays one by one while a ring has no room, and as a last resort the
   *  ring itself. A backdrop it lies on gives way when settleDecor() runs
   *  next, as it does after every layout. */
  function placeRings() {
    const rings = nodes.filter((n) => n.floating);
    for (;;) {
      const obstacles = ringObstacles();
      const placed: RingDisc[] = [];
      let missing = false;
      for (const ring of rings) {
        const spot = ringSpot(ring, obstacles, placed);
        ring.unplaced = !spot;
        if (!spot) {
          missing = true;
          continue;
        }
        anchorAt(ring, spot);
        placed.push({ x: spot.x, y: spot.y, r: ringRadius(ring) });
      }
      const spare = missing ? spareStray() : null;
      if (!spare) break;
      hideStray(spare);
    }
    for (const ring of rings) ring.el.toggleAttribute('data-unplaced', ring.unplaced);
  }

  /** Once the map is at rest, moves each ring a drag has left under a marker,
   *  a connector, a backdrop's top or another ring (or under a tie, where a
   *  spot clear of the ties is free) to the nearest spot clearer than its
   *  own, with placeRings()'s fallbacks; returns the farthest one has to go.
   *  A ring left on a backdrop's top for want of a clearer spot calls for
   *  settleDecor(), which moves the backdrop or leaves it out. */
  function keepRingsClear() {
    let far = 0;
    const rings = nodes.filter((n) => n.floating && !n.unplaced);
    for (const ring of rings) {
      if ((ringMoves.get(ring) ?? 0) >= KNOBS.ring.moves) continue;
      const r = ringRadius(ring);
      const others = rings
        .filter((o) => o !== ring && !o.unplaced)
        .map((o) => ({ x: o.ax, y: o.ay, r: ringRadius(o) }));
      let obstacles = ringObstacles();
      // The first pass it's clear in where it is, or -1 for none.
      const now = ringPasses.findIndex((pass) => ringClear(ring.x, ring.y, r, obstacles, others, pass));
      if (now === 0) continue;
      const from = { x: ring.x, y: ring.y };
      let spot = ringSpot(ring, obstacles, others, from);
      // It moves only to a clearer spot than its own.
      if (now > 0 && (!spot || spot.pass >= now)) continue;
      while (!spot) {
        const spare = spareStray();
        if (!spare) break;
        hideStray(spare);
        obstacles = ringObstacles();
        spot = ringSpot(ring, obstacles, others, from);
      }
      ringMoves.set(ring, (ringMoves.get(ring) ?? 0) + 1);
      if (!spot) {
        ring.unplaced = true;
        ring.el.toggleAttribute('data-unplaced', true);
        continue;
      }
      far = Math.max(far, Math.hypot(spot.x - from.x, spot.y - from.y));
      anchorAt(ring, spot);
    }
    if (ringsOnBackdrops()) decorDue = true;
    return far;
  }

  /** Whether a ring showing lies on a backdrop's top, where it's headed. */
  function ringsOnBackdrops() {
    const { gap } = KNOBS.ring;
    return nodes.some(
      (n) =>
        n.floating &&
        !n.unplaced &&
        backdropTops.some((b) => boxDistance(n.ax, n.ay, b) - ringRadius(n) < gap - 2),
    );
  }

  /** Sends a stray left on a connector, a marker or the sticker, as a drag
   *  can leave one, to the nearest free spot, and returns how far it has to
   *  go. One with nowhere free to go stays put. */
  function keepStraysClear() {
    let far = 0;
    const room = strayRoom(true);
    for (const n of strays) {
      if (n.unplaced || n.dragging) continue;
      if (strayFits(n, n.ax, n.ay, room, strayObstacles(n))) continue;
      const spot = clearSpot(n, n.ax, n.ay);
      if (!spot) continue;
      far = Math.max(far, Math.hypot(spot.x - n.ax, spot.y - n.ay));
      anchorAt(n, spot);
    }
    return far;
  }

  /** The sides a card could open on, roomiest first. This only breaks ties:
   *  placePanel takes a side where the card is clear of the other markers over
   *  a roomier one where it isn't. */
  function sideOrder(own: DOMRect): Side[] {
    const cx = (own.left + own.right) / 2;
    const cy = (own.top + own.bottom) / 2;
    const needH = KNOBS.cardRoom.side;
    const needV = KNOBS.cardRoom.vertical;
    const narrow = narrowness();
    const vBoost = KNOBS.cardRoom.narrowBias * narrow;
    const opts: [Side, number][] = [
      ['right', window.innerWidth - cx - needH],
      ['left', cx - needH],
      ['bottom', window.innerHeight - cy - needV + vBoost],
      ['top', cy - needV + vBoost],
    ];
    opts.sort((p, q) => q[1] - p[1]);
    return opts.map(([side]) => side);
  }

  function computeAnchors(first = false) {
    const rect = root.getBoundingClientRect();
    // Same guard as generateLayout: never let a bogus early rect (zero/short)
    // squash the canvas — fall back to the viewport.
    W = safeWidth(rect);
    H = safeHeight(rect);
    svgEl.setAttribute('width', String(W));
    svgEl.setAttribute('height', String(H));
    const { mx, my, iw, ih } = inset();
    for (const n of nodes) {
      n.ax = mx + n.frac.x * iw;
      n.ay = my + n.frac.y * ih;
      if (first) {
        n.x = n.ax + (Math.random() - 0.5) * SIM.initialScatter;
        n.y = n.ay + (Math.random() - 0.5) * SIM.initialScatter;
      }
    }
    recomputeRests();
  }

  function seedFromAnchors() {
    for (const n of nodes) {
      n.x = n.ax + (Math.random() - 0.5) * SIM.initialScatter;
      n.y = n.ay + (Math.random() - 0.5) * SIM.initialScatter;
      n.vx = 0;
      n.vy = 0;
    }
  }

  /** Half the size of a picture's box as its `rotate` tilts it, about its
   *  middle. Taken from layout, so it leaves out the throw it lands with
   *  (index.astro), whose `transform` and `scale` last only the entrance. */
  function tiltedHalf(el: HTMLElement): { halfX: number; halfY: number } {
    const turn = getComputedStyle(el).rotate.match(/(-?[\d.]+)(deg|rad|grad|turn)/);
    const perUnit = { deg: Math.PI / 180, rad: 1, grad: Math.PI / 200, turn: 2 * Math.PI };
    const angle = turn ? Number(turn[1]) * perUnit[turn[2] as keyof typeof perUnit] : 0;
    const cos = Math.abs(Math.cos(angle));
    const sin = Math.abs(Math.sin(angle));
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    return { halfX: (w * cos + h * sin) / 2, halfY: (w * sin + h * cos) / 2 };
  }

  /** Where a decoration's drawing sits inside its frame. The drawing is what has
   *  to stay clear, not the empty margins around it. A picture (a post-it, or
   *  the sketchbook, a button wrapped round its picture) fills its frame; a
   *  tilted one's box is the one around it as tilted, about the middle of its
   *  untilted frame. */
  function measureDecor(el: SVGSVGElement | HTMLElement): Box {
    if (el instanceof HTMLElement) {
      return { x: el.offsetWidth / 2, y: el.offsetHeight / 2, ...tiltedHalf(el) };
    }
    const frame = el.getBoundingClientRect();
    const parts = [...el.children]
      .map((part) => part.getBoundingClientRect())
      .filter((r) => r.width > 0 || r.height > 0);
    const left = Math.min(...parts.map((r) => r.left));
    const right = Math.max(...parts.map((r) => r.right));
    const top = Math.min(...parts.map((r) => r.top));
    const bottom = Math.max(...parts.map((r) => r.bottom));
    return {
      x: (left + right) / 2 - frame.left,
      y: (top + bottom) / 2 - frame.top,
      halfX: (right - left) / 2,
      halfY: (bottom - top) / 2,
    };
  }

  /**
   * Runs on a map at rest, after a new layout. The decorations belong to the
   * texture, so the simulation doesn't know about them. They claim room in
   * `KNOBS.decorOrder` while there's room and `KNOBS.decor.coverage` lasts, and
   * once one is left out, so is everything after it, except the `decorAlways`
   * ones. A stray left out for want of room counts as the first one left out,
   * unless it's `optional`.
   * A note in `KNOBS.glued` lands only with the one over it. One stays
   * exactly where it is for as long as the map and those before it leave it
   * clear, and one moving looks for a spot that moves none after it before
   * taking one that does. A backdrop lies under all of it: it lands anywhere
   * on the canvas clear of the sticker and the other drawings (the ruler
   * among them), with its top (`KNOBS.backdropTop`) clear of the post-its,
   * the sketchbook and the rings too, and the markers and connectors may lie on it,
   * unless the chain runs up the screen and there's room beside it.
   */
  function settleDecor() {
    const isBalloon = (d: Decor) => d.el.hasAttribute('data-balloon');
    const isBackdrop = (d: Decor) => d.el.hasAttribute('data-backdrop');
    /** A drawing from src/assets/decor/, not a picture (a post-it, the
     *  sketchbook). */
    const isDrawing = (d: Decor) => d.el.matches('.decor') && !isBackdrop(d);
    const nameOf = (d: Decor) => d.el.dataset.decor ?? '';
    // The drawings this pass lands, in turn, after the entrance (startEntrance()).
    let drawingTurn = 0;
    const drawingsWait = Math.max(drawingsFrom - performance.now(), 0);
    const rank = (d: Decor) => {
      const i = (KNOBS.decorOrder as readonly string[]).indexOf(nameOf(d));
      return i < 0 ? Infinity : i;
    };
    const area = (b: Box) => 4 * b.halfX * b.halfY;
    decorDue = false;
    if (!decor.length) return;
    backdropTops = [];
    const { gap, edge, tries, coverage } = KNOBS.decor;
    const blocks: Box[] = nodes
      .filter((n) => !n.unplaced)
      .map((n) => {
        const half = nodeHalf(n);
        return { x: n.x, y: n.y, halfX: half.x, halfY: half.y };
      });
    const portrait = stickerBox();
    if (portrait) blocks.push(portrait);
    const rule = rulerBox();
    if (rule) blocks.push(rule);
    // Closer together than the gap, so no connector slips between two of them.
    const step = gap / 2;
    const lines = [...edges, ...ties.filter((t) => !t.b.unplaced)];
    const points = lines.flatMap(({ line }) =>
      Array.from({ length: Math.ceil(line.getTotalLength() / step) + 1 }, (_, i) =>
        line.getPointAtLength(i * step),
      ),
    );
    const apart = (x: number, y: number, ink: Box, b: Box) =>
      Math.abs(x - b.x) >= ink.halfX + b.halfX + gap ||
      Math.abs(y - b.y) >= ink.halfY + b.halfY + gap;
    const onCanvas = (x: number, y: number, ink: Box) =>
      x - ink.halfX >= edge &&
      x + ink.halfX <= W - edge &&
      y - ink.halfY >= edge &&
      y + ink.halfY <= H - edge;
    const fits = (d: Decor, x: number, y: number, ink: Box, avoid: Box[] = []) =>
      onCanvas(x, y, ink) &&
      blocks.every((b) => apart(x, y, ink, b)) &&
      (isDrawing(d) ? under : underTops).every((b) => apart(x, y, ink, b)) &&
      avoid.every((b) => apart(x, y, ink, b)) &&
      points.every(
        (p) => Math.abs(x - p.x) >= ink.halfX + gap || Math.abs(y - p.y) >= ink.halfY + gap,
      );
    /** How far a box at x, y lies from the nearest thing on the map (a
     *  marker, a ring, the sticker, the ruler, a decoration, a connector);
     *  below zero, how far into it. The backdrops count for a drawing. */
    const clearance = (d: Decor, x: number, y: number, ink: Box) => {
      let least = Infinity;
      for (const b of isDrawing(d) ? [...blocks, ...under] : blocks) {
        least = Math.min(
          least,
          Math.max(Math.abs(x - b.x) - ink.halfX - b.halfX, Math.abs(y - b.y) - ink.halfY - b.halfY),
        );
      }
      for (const p of points) {
        least = Math.min(least, Math.max(Math.abs(x - p.x) - ink.halfX, Math.abs(y - p.y) - ink.halfY));
      }
      return least;
    };

    // In order; unlisted ones last, the biggest of them first.
    const items = decor
      .map((d) => ({ d, ink: measureDecor(d.el) }))
      .sort((a, b) => rank(a.d) - rank(b.d) || area(b.ink) - area(a.ink));

    type Spot = { x: number; y: number };
    type Item = (typeof items)[number];
    const glued = KNOBS.glued as Record<string, string>;

    /** The note glued under `items[at]`, if any. */
    const stuckUnder = (at: number) => items.find((o) => glued[nameOf(o.d)] === nameOf(items[at].d));

    /** Where a note glued under one at `base` sits, so that one covers its top
     *  corner on `side` (-1 left, 1 right) by `KNOBS.glueOverlap` of its own
     *  box. */
    function glueSpot(base: Spot, baseInk: Box, stuckInk: Box, side: -1 | 1): Spot {
      const { x, y } = KNOBS.glueOverlap;
      return {
        x: base.x - side * (baseInk.halfX * (1 - 2 * x) + stuckInk.halfX),
        y: base.y + baseInk.halfY * (1 - 2 * y) + stuckInk.halfY,
      };
    }

    /** Where the drawing at `items[at]` can go, with the note glued under it
     *  when `stuck` is given: first clear of the spots held by those after
     *  it, of the room a balloon after it wants beside the sticker, and of
     *  its `KNOBS.decorBerth`; failing that, anywhere clear. A balloon tries beside the sticker before
     *  anywhere else. */
    function findSpot(at: number, stuck?: Item) {
      const { d, ink } = items[at];
      const later = items.slice(at + 1).filter((o) => o !== stuck);
      const soft: Box[] = later.flatMap((o) => (o.d.spot ? [{ ...o.ink, ...o.d.spot }] : []));
      const berth = (KNOBS.decorBerth as Record<string, number>)[nameOf(d)] ?? 0;
      if (berth) {
        for (const b of portrait ? [portrait, ...down] : down) {
          soft.push({ ...b, halfX: b.halfX + berth, halfY: b.halfY + berth });
        }
      }
      const balloon = later.find((o) => isBalloon(o.d) && !o.d.spot);
      if (portrait && balloon) {
        soft.push({
          ...portrait,
          halfX: portrait.halfX + KNOBS.balloonReach + 2 * balloon.ink.halfX,
          halfY: portrait.halfY + KNOBS.balloonReach + 2 * balloon.ink.halfY,
        });
      }
      // The roomiest of the first `KNOBS.spread` spots that fit.
      const search = (pick: () => Spot, avoid: Box[]) => {
        let best: { spot: Spot; glued: Spot | null } | null = null;
        let most = -Infinity;
        for (let i = 0, found = 0; i < tries && found < KNOBS.spread; i++) {
          const spot = pick();
          if (!fits(d, spot.x, spot.y, ink, avoid)) continue;
          let glued: Spot | null = null;
          if (stuck) {
            glued = glueSpot(spot, ink, stuck.ink, Math.random() < 0.5 ? -1 : 1);
            if (!fits(stuck.d, glued.x, glued.y, stuck.ink, avoid)) continue;
          }
          found++;
          const room = clearance(d, spot.x, spot.y, ink);
          if (room > most) {
            most = room;
            best = { spot, glued };
          }
        }
        return best;
      };
      const anywhere = () => ({ x: Math.random() * W, y: Math.random() * H });
      const picks = [anywhere];
      if (portrait && isBalloon(d)) {
        // Anywhere its box comes within reach of the sticker's.
        const spanX = portrait.halfX + ink.halfX + KNOBS.balloonReach;
        const spanY = portrait.halfY + ink.halfY + KNOBS.balloonReach;
        picks.unshift(() => ({
          x: portrait.x + (Math.random() * 2 - 1) * spanX,
          y: portrait.y + (Math.random() * 2 - 1) * spanY,
        }));
      }
      for (const pick of picks) {
        const found = search(pick, soft) ?? search(pick, []);
        if (found) return found;
      }
      return null;
    }

    // The sticker counts against the coverage too.
    let room = coverage * W * H - (portrait ? area(portrait) : 0);
    let open = !strays.some((n) => n.unplaced && !n.cfg.optional);
    /** Glued notes already landed with the note over them. */
    const landed = new Set<Decor>();
    /** The boxes of the decorations down so far. */
    const down: Box[] = [];
    /** The drawings down so far, and the ruler: a backdrop keeps off them. */
    const drawn: Box[] = rule ? [rule] : [];
    /** The post-its and the sketchbook down so far: a backdrop keeps its top
     *  off them. */
    const pictures: Box[] = [];
    /** The backdrops down so far, whole and their tops: the drawings after
     *  them keep off the first, the pictures after them off the second. */
    const under: Box[] = [];
    const underTops: Box[] = [];
    const held = ({ d, ink }: Item) => (d.spot && fits(d, d.spot.x, d.spot.y, ink) ? d.spot : null);

    /** The top of a backdrop's box, `KNOBS.backdropTop` of its height. */
    const topOf = (b: Box): Box => ({
      ...b,
      y: b.y - b.halfY * (1 - KNOBS.backdropTop),
      halfY: b.halfY * KNOBS.backdropTop,
    });

    /** The rings showing, where they're headed: a backdrop keeps its top
     *  off them (KNOBS.ring). */
    const rings = nodes
      .filter((n) => n.floating && !n.unplaced)
      .map((n) => ({ x: n.ax, y: n.ay, r: ringRadius(n) }));
    /** Where a backdrop can go: anywhere it's wholly on the canvas, clear of
     *  the sticker and the drawings, with its top clear of the pictures and
     *  the rings, whatever else is there. */
    const underAll = (x: number, y: number, ink: Box) => {
      const top = topOf({ ...ink, x, y });
      return (
        onCanvas(x, y, ink) &&
        (!portrait || apart(x, y, ink, portrait)) &&
        drawn.every((b) => apart(x, y, ink, b)) &&
        pictures.every((b) => apart(top.x, top.y, top, b)) &&
        rings.every((o) => boxDistance(o.x, o.y, top) - o.r >= KNOBS.ring.gap)
      );
    };
    /** A chain running up the screen (`KNOBS.backdropBesideChain`), which a
     *  backdrop would rather stand beside than under. */
    const xs = chain.map((n) => n.x);
    const ys = chain.map((n) => n.y);
    const upright =
      chain.length > 1 &&
      Math.max(...ys) - Math.min(...ys) >=
        KNOBS.backdropBesideChain * (Math.max(...xs) - Math.min(...xs));
    const markers: Box[] = nodes
      .filter((n) => !n.floating && !n.unplaced)
      .map((n) => {
        const half = nodeHalf(n);
        return { x: n.x, y: n.y, halfX: half.x, halfY: half.y };
      });
    /** Where a backdrop can go: beside an upright chain, as `underAll` and
     *  clear of the markers and connectors as well. */
    const backdropFits = (x: number, y: number, ink: Box) =>
      underAll(x, y, ink) &&
      (!upright ||
        (markers.every((b) => apart(x, y, ink, b)) &&
          points.every(
            (p) => Math.abs(x - p.x) >= ink.halfX + gap || Math.abs(y - p.y) >= ink.halfY + gap,
          )));

    /** The roomiest of the first `KNOBS.spread` spots a backdrop fits: the
     *  one that lies least on the rest, if it must lie on any. */
    function backdropSpot(d: Decor, ink: Box): Spot | null {
      const spanX = W - 2 * (edge + ink.halfX);
      const spanY = H - 2 * (edge + ink.halfY);
      if (spanX < 0 || spanY < 0) return null;
      let best: Spot | null = null;
      let most = -Infinity;
      for (let i = 0, found = 0; i < tries && found < KNOBS.spread; i++) {
        const x = edge + ink.halfX + Math.random() * spanX;
        const y = edge + ink.halfY + Math.random() * spanY;
        if (!backdropFits(x, y, ink)) continue;
        found++;
        const room = clearance(d, x, y, ink);
        if (room > most) {
          most = room;
          best = { x, y };
        }
      }
      return best;
    }

    /** Shows `d` at `spot`, or hides it for `null`, taking room for it. One
     *  whose spot hasn't changed is left as it is. */
    function land(d: Decor, ink: Box, spot: Spot | null) {
      if (spot) {
        room -= area(ink);
        blocks.push({ ...ink, ...spot });
        down.push({ ...ink, ...spot });
        (isDrawing(d) ? drawn : pictures).push({ ...ink, ...spot });
      }
      show(d, ink, spot);
    }

    /** Shows `d` at `spot`, or hides it for `null`, taking no room. */
    function show(d: Decor, ink: Box, spot: Spot | null) {
      if (!spot) {
        d.spot = null;
        d.el.removeAttribute('data-placed');
        return;
      }
      if (spot === d.spot) return;
      d.spot = spot;
      d.el.removeAttribute('data-placed');
      // Whole pixels: a picture moved by a fraction of one is resampled, and
      // a post-it goes soft on a 1x screen.
      d.el.style.setProperty('--decor-x', `${Math.round(spot.x - ink.x)}px`);
      d.el.style.setProperty('--decor-y', `${Math.round(spot.y - ink.y)}px`);
      if (d.el.matches('.decor')) {
        const delay = drawingsWait + drawingTurn++ * KNOBS.entrance.drawingStep;
        d.el.style.setProperty('--enter-delay', `${Math.round(delay)}ms`);
      }
      // Reading layout ends the last fade, so this one starts from nothing.
      void d.el.getBoundingClientRect();
      d.el.setAttribute('data-placed', '');
    }

    items.forEach((item, at) => {
      const { d, ink } = item;
      if (landed.has(d)) return;
      if (isBackdrop(d)) {
        // Its own spot while that still fits, else a new one. One with no
        // room is left out like any other, and so is everything after it.
        const stays = d.spot && backdropFits(d.spot.x, d.spot.y, ink) ? d.spot : null;
        const spot = open ? (stays ?? backdropSpot(d, ink)) : null;
        if (!spot) open = false;
        if (spot) {
          under.push({ ...ink, ...spot });
          underTops.push(topOf({ ...ink, ...spot }));
          backdropTops.push(topOf({ ...ink, ...spot }));
        }
        show(d, ink, spot);
        return;
      }
      const always = (KNOBS.decorAlways as readonly string[]).includes(nameOf(d));
      // A glued note that didn't land with its note doesn't land at all.
      if (!always && (!open || area(ink) > room || nameOf(d) in glued)) {
        open = false;
        land(d, ink, null);
        return;
      }
      const stays = held(item);
      const stuck = stuckUnder(at);
      if (stuck && area(ink) + area(stuck.ink) <= room) {
        const stuckStays = stays && held(stuck);
        const pair =
          stays && stuckStays ? { spot: stays, glued: stuckStays } : findSpot(at, stuck);
        if (pair?.glued) {
          land(d, ink, pair.spot);
          land(stuck.d, stuck.ink, pair.glued);
          landed.add(stuck.d);
          return;
        }
      }
      const spot = stays ?? findSpot(at)?.spot ?? null;
      if (!spot && !always) open = false;
      land(d, ink, spot);
    });
  }

  function relayout() {
    computeAnchors();
    relaxAnchors();
    computeAnchors();
    straightenAngles();
    relaxAnchors();
    computeAnchors();
    routeEdges();
    placeStrays();
    ringMoves.clear();
    gliding.clear();
    placeRings();
    decorDue = true;
  }

  /**
   * Times the one-off entrance and releases it (see the `is-mounted` rules in
   * index.astro). Markers land along the chain from its end, each connector
   * traces from the marker that landed first to the one after it, each stray
   * joins after the marker it's tied to, and the decorative rings come in last. The
   * drawings run alongside (settleDecor() times them from `drawingsFrom`).
   */
  function startEntrance() {
    const {
      first: FIRST,
      step: STEP,
      lineLag: EDGE_LAG,
      draw: DRAW,
      litHold: LIT_HOLD,
      ringStep: RING_STEP,
    } = KNOBS.entrance;
    const delays = new Map<Node, number>();
    const trail = [...chain].reverse();
    const link = EDGE_LAG + DRAW;

    let t = FIRST;
    trail.forEach((n, i) => {
      delays.set(n, t);
      n.el.style.setProperty('--enter-delay', `${t}ms`);
      t += i === 0 ? STEP : link;
      // The trail waits while the strays tied to it land.
      const tied = ties.filter((tie) => tie.a === n).length;
      if (tied) t += KNOBS.entrance.strayPause + (tied - 1) * STEP;
    });
    // Lit until a while after the next marker lands; the last, after a link's time.
    trail.forEach((n, i) => {
      const next = trail[i + 1];
      const end = next ? delays.get(next)! : delays.get(n)! + link;
      n.el.style.setProperty('--lit-end', `${end + LIT_HOLD}ms`);
      calls.push({ n, on: delays.get(n)!, off: end + LIT_HOLD });
    });

    // Each stray after the marker it's tied to, an untied one after the trail.
    const landed = new Map<Node | null, number>();
    let strayEnd: number = t;
    for (const n of strays) {
      const tie = ties.find((tie) => tie.b === n);
      const from = tie?.a ?? null;
      const i = landed.get(from) ?? 0;
      landed.set(from, i + 1);
      const at = (from ? delays.get(from)! + EDGE_LAG : t) + i * STEP;
      n.el.style.setProperty('--enter-delay', `${at}ms`);
      n.el.style.setProperty('--lit-end', `${at + link + LIT_HOLD}ms`);
      calls.push({ n, on: at, off: at + link + LIT_HOLD });
      tie?.line.style.setProperty('--enter-delay', `${at}ms`);
      tie?.line.style.setProperty('--enter-duration', `${DRAW}ms`);
      strayEnd = Math.max(strayEnd, at + STEP);
    }

    const ringBase = Math.max(t, strayEnd);
    let ring = 0;
    for (const n of nodes) {
      if (!n.floating) continue;
      n.el.style.setProperty('--enter-delay', `${ringBase + ring++ * RING_STEP}ms`);
    }
    drawingsFrom = performance.now() + KNOBS.entrance.drawingGap;

    for (const e of edges) {
      const after = Math.max(delays.get(e.a) ?? 0, delays.get(e.b) ?? 0);
      e.line.style.setProperty('--enter-delay', `${after + EDGE_LAG}ms`);
      e.line.style.setProperty('--enter-duration', `${DRAW}ms`);
      // A connector's path runs from `a` to `b`; trace it from whichever landed first.
      if ((delays.get(e.a) ?? 0) > (delays.get(e.b) ?? 0)) e.line.setAttribute('data-from-end', '');
      e.line.setAttribute('pathLength', '1');
    }

    root.classList.add('is-mounted');
    if (!reduce) startDrift();
  }

  /** Sets each marker and ring drifting into place from a few pixels off,
   *  starting as it lands (its `--enter-delay`), and redraws the map every
   *  frame until the last is in, so the connectors and ties move with them
   *  (render()). */
  function startDrift() {
    const start = performance.now();
    const [near, far] = KNOBS.entrance.settle;
    let end = start;
    for (const n of nodes) {
      const angle = Math.random() * 2 * Math.PI;
      const reach = near + Math.random() * (far - near);
      const from = start + (parseFloat(n.el.style.getPropertyValue('--enter-delay')) || 0);
      n.drift = { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach, from };
      n.ox = n.drift.x;
      n.oy = n.drift.y;
      end = Math.max(end, from + KNOBS.entrance.settleTime);
    }
    const tick = () => {
      render();
      if (performance.now() <= end) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /**
   * Replays the entrance's lighting every so often while nobody's using the
   * page (`KNOBS.call`). It sets `data-called` on each marker while it's lit,
   * and `data-calling` on the map while a call runs, which slows the markers'
   * fade to `--call-fade` (the `[data-called]` rules in index.astro). An
   * interruption drops both at once, so the markers go out at hover speed.
   */
  function startCalls() {
    if (!calls.length) return;
    const { every, pace, fade } = KNOBS.call;
    const from = Math.min(...calls.map((c) => c.on));
    const end = Math.max(...calls.map((c) => c.off));
    const length = (end - from) * pace;
    const clickable = 'a, button, dialog, [role="dialog"]';
    root.style.setProperty('--call-fade', `${fade}ms`);

    let timers: number[] = [];
    let wait = 0;
    /** The clickable thing a hovering pointer rests on. Tracked here, not
     *  read from `:hover`, which a touch screen leaves on whatever was last
     *  tapped. */
    let over: Element | null = null;

    const putOut = () => {
      for (const t of timers) clearTimeout(t);
      timers = [];
      delete root.dataset.calling;
      for (const c of calls) c.n.el.removeAttribute('data-called');
    };
    const quiet = () =>
      !document.hidden &&
      !over &&
      !document.querySelector('[aria-expanded="true"], dialog[open]') &&
      !root.querySelector(':focus-visible');
    const arm = () => {
      clearTimeout(wait);
      wait = window.setTimeout(call, every);
    };
    const later = (fn: () => void, at: number) => timers.push(window.setTimeout(fn, at));

    function call() {
      if (!quiet()) return arm();
      root.dataset.calling = '';
      for (const { n, on, off } of calls) {
        later(() => n.el.setAttribute('data-called', ''), (on - from) * pace);
        later(() => n.el.removeAttribute('data-called'), (off - from) * pace);
      }
      later(() => {
        putOut();
        arm();
      }, length + fade);
    }

    const stir = () => {
      putOut();
      arm();
    };
    document.addEventListener('pointerover', (ev) => {
      const next =
        ev.pointerType !== 'touch' && ev.target instanceof Element ? ev.target.closest(clickable) : null;
      if (next || over) stir();
      over = next;
    });
    // Leaving the window lets go of whatever the pointer was on.
    document.addEventListener('pointerout', (ev) => {
      if (ev.relatedTarget || !over) return;
      over = null;
      stir();
    });
    for (const type of ['pointerdown', 'keydown', 'focusin', 'visibilitychange']) {
      document.addEventListener(type, stir);
    }

    // The wait for the first call starts as the entrance ends.
    later(arm, end);
  }

  function render() {
    const now = performance.now();
    const time = KNOBS.entrance.settleTime;
    for (const n of nodes) {
      if (n.drift) {
        const t = Math.max(0, (now - n.drift.from) / time);
        // An ease-out (quadratic), gentle enough that most of the way is
        // still to go once the marker has faded in.
        const left = t >= 1 ? 0 : (1 - t) ** 2;
        n.ox = n.drift.x * left;
        n.oy = n.drift.y * left;
        if (t >= 1) n.drift = null;
      }
      const x = n.x + n.ox;
      const y = n.y + n.oy;
      n.el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
    }
    for (const e of edges) {
      e.line.setAttribute('d', edgePath(e));
    }
    for (const tie of ties) {
      tie.line.toggleAttribute('data-unplaced', tie.b.unplaced);
      tie.line.setAttribute('d', edgePath(tie));
    }
  }

  /** Spreads the anchors of markers left too close, and moves any left on the
   *  sticker off it; returns the biggest step. A stray gives way to the
   *  chain's markers alone. */
  /** Moves `a`'s and `b`'s anchors apart by (sx, sy), `a` taking `wa` of
   *  it, each held inside the walls (walled()); returns how far the one that
   *  moved more really went. */
  function part(a: Node, b: Node, sx: number, sy: number, wa: number) {
    const ta = walled(a, a.ax - sx * wa, a.ay - sy * wa);
    const tb = walled(b, b.ax + sx * (1 - wa), b.ay + sy * (1 - wa));
    const went = Math.max(Math.hypot(ta.x - a.ax, ta.y - a.ay), Math.hypot(tb.x - b.ax, tb.y - b.ay));
    a.ax = ta.x; a.ay = ta.y;
    b.ax = tb.x; b.ay = tb.y;
    return went;
  }

  /** separationPush()'s push for `a` and `b` turned to the other axis: how
   *  far apart they must move that way to part, toward `b`. */
  function crossPush(
    a: Node, b: Node,
    ax: number, ay: number, bx: number, by: number,
    s: { x: number; y: number },
  ) {
    const ha = nodeHalf(a);
    const hb = nodeHalf(b);
    const pad = sepPad(a, b);
    const dx = bx - ax;
    const dy = by - ay;
    return s.x
      ? { x: 0, y: (dy < 0 ? -1 : 1) * (ha.y + hb.y + pad.y - Math.abs(dy)) }
      : { x: (dx < 0 ? -1 : 1) * (ha.x + hb.x + pad.x - Math.abs(dx)), y: 0 };
  }

  function resolveOverlaps(iterations = 50) {
    let biggest = 0;
    const portrait = stickerBox();
    for (let it = 0; it < iterations; it++) {
      let moved = 0;
      for (const n of nodes) {
        if (n.floating || n.dragging || n.unplaced) continue;
        const off = stickerPush(portrait, n.ax, n.ay, nodeHalf(n));
        if (!off) continue;
        const to = walled(n, n.ax + off.x, n.ay + off.y);
        moved = Math.max(moved, Math.hypot(to.x - n.ax, to.y - n.ay));
        n.ax = to.x;
        n.ay = to.y;
      }
      for (let i = 0; i < nodes.length; i++) {
        if (nodes[i].floating) continue;
        for (let j = i + 1; j < nodes.length; j++) {
          if (nodes[j].floating) continue;
          const a = nodes[i];
          const b = nodes[j];
          if (a.dragging || b.dragging || a.unplaced || b.unplaced) continue;
          const s = separationPush(a, b, a.ax, a.ay, b.ax, b.ay);
          if (!s.hit) continue;
          const wa = rank(a) === rank(b) ? 0.5 : rank(a) < rank(b) ? 1 : 0;
          moved = Math.max(moved, part(a, b, s.x, s.y, wa));
          // Held by a wall, they part the other way.
          const still = separationPush(a, b, a.ax, a.ay, b.ax, b.ay);
          if (!still.hit) continue;
          const turn = crossPush(a, b, a.ax, a.ay, b.ax, b.ay, still);
          moved = Math.max(moved, part(a, b, turn.x, turn.y, wa));
        }
      }
      biggest = Math.max(biggest, moved);
      if (moved < 0.3) break;
    }
    return biggest;
  }

  let raf = 0;
  let running = false;
  let settledFrames = 0;
  /** When the map last woke, a drag last moved or a rest last sent things
   *  gliding (`performance.now()`), for `SIM.settleWithin`. */
  let restlessFrom = 0;

  function wake() {
    settledFrames = 0;
    if (!running) {
      restlessFrom = performance.now();
      running = true;
      raf = requestAnimationFrame(frame);
    }
  }

  function frame() {
    for (const n of nodes) {
      n.fx = 0;
      n.fy = 0;
    }
    for (const e of edges) {
      const dx = e.b.x - e.a.x;
      const dy = e.b.y - e.a.y;
      const d = Math.hypot(dx, dy) || 1;
      const f = (d - e.rest) * SIM.edge;
      const ux = (dx / d) * f;
      const uy = (dy / d) * f;
      e.a.fx += ux;
      e.a.fy += uy;
      e.b.fx -= ux;
      e.b.fy -= uy;
    }

    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const a = nodes[i];
        const b = nodes[j];
        // The rings take no part: they keep clear by where they land
        // (placeRings(), keepRingsClear()), and a push would only hold one in
        // balance part of the way off a marker.
        if (a.unplaced || b.unplaced || a.floating || b.floating) continue;
        const s = separationPush(a, b, a.x, a.y, b.x, b.y);
        if (!s.hit) continue;
        // Of two ranks (see `rank`), the lower gives way alone, twice as hard,
        // unless it's the one being dragged: then the other gives way, as
        // from any marker being dragged.
        if (rank(a) !== rank(b)) {
          const low = rank(a) < rank(b) ? a : b;
          const mover = low.dragging ? (low === a ? b : a) : low;
          const push = SIM.repel * (mover === low ? 2 : 1) * (mover === a ? -1 : 1);
          if (!mover.dragging) {
            mover.fx += s.x * push;
            mover.fy += s.y * push;
          }
          continue;
        }
        const fx = s.x * SIM.repel;
        const fy = s.y * SIM.repel;
        if (!a.dragging) {
          a.fx -= fx;
          a.fy -= fy;
        }
        if (!b.dragging) {
          b.fx += fx;
          b.fy += fy;
        }
      }
    }

    let maxMotion = 0;
    let anyDragging = false;
    for (const n of nodes) {
      if (n.dragging) {
        anyDragging = true;
        continue;
      }
      // Motion is how far it really went, not the forces on it: a ring held in
      // balance between its anchor and a marker's push feels both for good
      // without going anywhere.
      const fromX = n.x;
      const fromY = n.y;
      if (n.calm || gliding.has(n)) {
        n.x += (n.ax - n.x) * SIM.calmPull;
        n.y += (n.ay - n.y) * SIM.calmPull;
        n.vx = 0;
        n.vy = 0;
        if (Math.hypot(n.ax - n.x, n.ay - n.y) < 0.5) gliding.delete(n);
      } else {
        n.x += (n.ax - n.x) * SIM.anchorPull;
        n.y += (n.ay - n.y) * SIM.anchorPull;
        n.vx = (n.vx + n.fx) * SIM.drag;
        n.vy = (n.vy + n.fy) * SIM.drag;
        n.x += n.vx;
        n.y += n.vy;
      }
      wall(n);
      maxMotion = Math.max(maxMotion, Math.abs(n.x - fromX) + Math.abs(n.y - fromY));
    }
    render();

    if (anyDragging) {
      settledFrames = 0;
      restlessFrom = performance.now();
      raf = requestAnimationFrame(frame);
      return;
    }
    settledFrames = maxMotion < SIM.settleMotion ? settledFrames + 1 : 0;
    // Overdue, it comes to rest all the same: whatever isn't where it should
    // be then glides there (`gliding`), which no force can stop.
    const overdue = performance.now() - restlessFrom > SIM.settleWithin;
    if (settledFrames >= SIM.settleFrames || overdue) {
      syncAnchorsFromSim();
      const pushed = resolveOverlaps();
      const strayed = Math.max(keepStraysClear(), keepRingsClear());
      for (const n of nodes) {
        if (Math.hypot(n.ax - n.x, n.ay - n.y) > 1) gliding.add(n);
      }
      recomputeRests();
      // Markers left too close, a stray left on the chain, or a ring left
      // under either glide to their new anchors (`gliding`), rather than jump.
      if (pushed > 1 || strayed > 0.5 || gliding.size) {
        settledFrames = 0;
        restlessFrom = performance.now();
        raf = requestAnimationFrame(frame);
        return;
      }
      for (const n of nodes) {
        n.vx = 0;
        n.vy = 0;
      }
      render();
      if (decorDue) settleDecor();
      running = false;
      raf = 0;
      return;
    }
    raf = requestAnimationFrame(frame);
  }

  function setCalm(n: Node) {
    n.calm = n.hover || n.focus || isOpen(n);
  }

  function overlap(a: Rect, b: Rect) {
    const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    return w > 0 && h > 0 ? w * h : 0;
  }

  /**
   * Picks where a card opens, toward free space. A popup (KNOBS.popupQuery)
   * is centred across the screen, and sits just below or just above its
   * marker, on the side with more room, if it fits there whole; one that
   * fits on neither side takes the middle of the screen, over its marker.
   * A flyout tries each side of its marker, with the card centred on it and
   * then slid along it, always inside the visible part of the map. The card
   * abuts its marker's box, so it never
   * covers it. The spot that pokes least out of view wins, since a card cut off
   * at the edge can't be read; then the one that covers least of the other
   * markers; then the roomiest side, the shortest slide and the fewest rings
   * covered (KNOBS.cardClear). Only when every such spot covers a marker or
   * pokes out of view does the card stand off from its own.
   *
   * The spot is written as the card's offset from its marker's box, which
   * isn't transitioned, so it lands at once; `data-place` names the side, so
   * the card arrives from it. Sizes come from layout, not the live rect, so
   * they read the same while the card is hidden or fading.
   */
  /** The part of the map in view, less `KNOBS.cardEdge`, in viewport pixels.
   *  The visual viewport leaves out what a phone's browser bars cover. */
  function viewRect(): Rect {
    const map = root.getBoundingClientRect();
    const M = KNOBS.cardEdge;
    const vv = window.visualViewport;
    return {
      left: Math.max(map.left, 0, vv?.offsetLeft ?? 0) + M,
      top: Math.max(map.top, 0, vv?.offsetTop ?? 0) + M,
      right: Math.min(map.right, window.innerWidth, vv ? vv.offsetLeft + vv.width : Infinity) - M,
      bottom: Math.min(map.bottom, window.innerHeight, vv ? vv.offsetTop + vv.height : Infinity) - M,
    };
  }

  function placePanel(n: Node) {
    const panel = n.panel;
    if (!panel) return;
    const own = n.el.getBoundingClientRect();
    const w = panel.offsetWidth;
    const h = panel.offsetHeight;
    const view = viewRect();
    // A popup is centred across the screen, and as near its marker as it
    // fits whole: just below or just above it, on the side with more room,
    // else in the middle of the screen.
    if (isPopup()) {
      const x = Math.max(view.left, (view.left + view.right - w) / 2);
      const g = KNOBS.popupMarkerGap;
      const below = own.bottom + g;
      const above = own.top - g - h;
      const fitsBelow = below + h <= view.bottom;
      const fitsAbove = above >= view.top;
      const roomier: Side = view.bottom - own.bottom >= own.top - view.top ? 'bottom' : 'top';
      const side: Side =
        fitsBelow && (roomier === 'bottom' || !fitsAbove) ? 'bottom'
        : fitsAbove ? 'top'
        : 'center';
      const y =
        side === 'bottom' ? below
        : side === 'top' ? above
        : Math.max(view.top, (view.top + view.bottom - h) / 2);
      n.el.dataset.place = side;
      panel.style.setProperty('--panel-x', `${Math.round(x - own.left)}px`);
      panel.style.setProperty('--panel-y', `${Math.round(y - own.top)}px`);
      return;
    }
    const { gap, grip, drift, sideStep, ring } = KNOBS.cardClear;
    const markers: Rect[] = [];
    const rings: DOMRect[] = [];
    for (const o of nodes) {
      if (o === n || o.unplaced) continue;
      const r = o.el.getBoundingClientRect();
      if (o.floating) rings.push(r);
      else markers.push({ left: r.left - gap, top: r.top - gap, right: r.right + gap, bottom: r.bottom + gap });
    }
    const cx = (own.left + own.right) / 2;
    const cy = (own.top + own.bottom) / 2;
    const STEPS = 8;
    type Spot = { side: Side; x: number; y: number; out: number; covered: number; soft: number };
    // Compared in order, each within a pixel's worth: out of view, markers
    // covered, then the rest.
    const beats = (a: Spot, b: Spot) =>
      a.out < b.out - 1 ||
      (a.out <= b.out + 1 &&
        (a.covered < b.covered - 1 || (a.covered <= b.covered + 1 && a.soft < b.soft)));
    let best: Spot = { side: 'bottom', x: cx - w / 2, y: own.bottom, out: Infinity, covered: Infinity, soft: Infinity };
    sideOrder(own).forEach((side, rank) => {
      const vertical = side === 'bottom' || side === 'top';
      const reach = Math.max(0, (vertical ? w : h) / 2 - grip);
      for (let i = -STEPS; i <= STEPS; i++) {
        const slide = (reach * i) / STEPS;
        let x: number;
        let y: number;
        if (vertical) {
          x = Math.max(view.left, Math.min(view.right - w, cx - w / 2 + slide));
          y = side === 'bottom' ? own.bottom : own.top - h;
        } else {
          x = side === 'right' ? own.right : own.left - w;
          y = Math.max(view.top, Math.min(view.bottom - h, cy - h / 2 + slide));
        }
        const card: Rect = { left: x, top: y, right: x + w, bottom: y + h };
        const out = w * h - overlap(card, view);
        let covered = 0;
        for (const m of markers) covered += overlap(card, m);
        let soft = rank * sideStep + (vertical ? Math.abs(x + w / 2 - cx) : Math.abs(y + h / 2 - cy));
        for (const r of rings) soft += (ring * overlap(card, r)) / (r.width * r.height || 1);
        const spot = { side, x, y, out, covered, soft };
        if (beats(spot, best)) best = spot;
      }
    });
    // No clear spot touches the marker, so take the clear spot nearest to it,
    // within `drift`. Where there is none either, as on a phone, the card stays
    // against its marker, in view if it fits, covering as little as it can.
    if (best.out > 1 || best.covered > 1) {
      const SCAN = 8;
      let near: Spot | null = null;
      const top = Math.max(view.top, own.top - drift - h);
      const left = Math.max(view.left, own.left - drift - w);
      const bottom = Math.min(view.bottom, own.bottom + drift + h);
      const right = Math.min(view.right, own.right + drift + w);
      for (let y = top; y <= bottom - h; y += SCAN) {
        for (let x = left; x <= right - w; x += SCAN) {
          const card: Rect = { left: x, top: y, right: x + w, bottom: y + h };
          if (overlap(card, own) > 0 || markers.some((m) => overlap(card, m) > 0)) continue;
          const dx = Math.max(0, card.left - own.right, own.left - card.right);
          const dy = Math.max(0, card.top - own.bottom, own.top - card.bottom);
          let soft = Math.hypot(dx, dy);
          if (soft > drift) continue;
          for (const r of rings) soft += (ring * overlap(card, r)) / (r.width * r.height || 1);
          if (near && soft >= near.soft) continue;
          const side: Side =
            card.top >= own.bottom ? 'bottom'
            : card.bottom <= own.top ? 'top'
            : card.left >= own.right ? 'right'
            : 'left';
          near = { side, x, y, out: 0, covered: 0, soft };
        }
      }
      if (near) best = near;
    }
    n.el.dataset.place = best.side;
    panel.style.setProperty('--panel-x', `${Math.round(best.x - own.left)}px`);
    panel.style.setProperty('--panel-y', `${Math.round(best.y - own.top)}px`);
  }

  /** `aria-expanded` is the one record of which card is open; the page's CSS
   *  shows a card from it, and nothing else does. The name's records the
   *  video introduction, which isn't a card, so it never counts here. */
  function isOpen(n: Node) {
    return !!n.panel && n.button?.getAttribute('aria-expanded') === 'true';
  }

  function openNode() {
    return nodes.find(isOpen);
  }

  function setOpen(n: Node, open: boolean) {
    if (!n.button || !n.panel) return;
    if (open) {
      hidePreview(n);
      placePanel(n);
    }
    n.button.setAttribute('aria-expanded', open ? 'true' : 'false');
    setCalm(n);
    wake();
  }

  function closeAll(except?: Node) {
    for (const n of nodes) if (n !== except && isOpen(n)) setOpen(n, false);
  }

  /** Re-places the open card after the map under it has moved. */
  function placeOpenPanel() {
    const n = openNode();
    if (n) placePanel(n);
  }

  /* --- Previews ------------------------------------------------------
     While a desktop pointer is on a marker's button, its preview floats
     beside the button and moves with the pointer: it keeps the pointer's
     offset from the button's near edge, so however the pointer moves over
     the button the preview never covers it. Across that, it centres on the
     pointer, held inside the view. */

  type PreviewSide = 'right' | 'left' | 'bottom' | 'top';
  type Hovered = { n: Node; side: PreviewSide; x: number; y: number };
  let hovered: Hovered | null = null;
  let previewFrame = 0;

  /** Grows from the side that faces the marker. */
  const PREVIEW_ORIGIN: Record<PreviewSide, string> = {
    right: 'left center',
    left: 'right center',
    bottom: 'center top',
    top: 'center bottom',
  };

  function positionPreview() {
    previewFrame = 0;
    const h = hovered;
    const el = h?.n.preview;
    if (!h || !el || !h.n.button) return;
    const own = h.n.button.getBoundingClientRect();
    const map = root.getBoundingClientRect();
    const view = viewRect();
    const pw = el.offsetWidth;
    const ph = el.offsetHeight;
    const gap = KNOBS.previewGap;
    const alongX = Math.max(view.left, Math.min(view.right - pw, h.x - pw / 2));
    const alongY = Math.max(view.top, Math.min(view.bottom - ph, h.y - ph / 2));
    let x = alongX;
    let y = alongY;
    if (h.side === 'right') x = own.right + gap + (h.x - own.left);
    else if (h.side === 'left') x = own.left - gap - (own.right - h.x) - pw;
    else if (h.side === 'bottom') y = own.bottom + gap + (h.y - own.top);
    else y = own.top - gap - (own.bottom - h.y) - ph;
    el.style.setProperty('--preview-x', `${Math.round(x - map.left)}px`);
    el.style.setProperty('--preview-y', `${Math.round(y - map.top)}px`);
  }

  /**
   * The side is picked once, as the pointer arrives, so the preview doesn't
   * jump across the marker while the pointer is on it. The first side in
   * KNOBS.previewSides where it stays wholly in view wherever the pointer goes
   * on the button wins; where none does, the one it overflows least.
   */
  function previewSide(own: DOMRect, pw: number, ph: number): PreviewSide {
    const view = viewRect();
    const gap = KNOBS.previewGap;
    const spare: Record<PreviewSide, number> = {
      right: view.right - own.right - (gap + own.width + pw),
      left: own.left - view.left - (gap + own.width + pw),
      bottom: view.bottom - own.bottom - (gap + own.height + ph),
      top: own.top - view.top - (gap + own.height + ph),
    };
    const sides = KNOBS.previewSides;
    return sides.find((side) => spare[side] >= 0) ?? sides.reduce((a, b) => (spare[b] > spare[a] ? b : a));
  }

  function showPreview(n: Node, ev: PointerEvent) {
    const el = n.preview;
    if (!el || !n.button || isPopup() || ev.pointerType !== 'mouse' || isOpen(n) || n.dragging) return;
    const side = previewSide(n.button.getBoundingClientRect(), el.offsetWidth, el.offsetHeight);
    hovered = { n, side, x: ev.clientX, y: ev.clientY };
    el.style.setProperty('--preview-origin', PREVIEW_ORIGIN[side]);
    positionPreview();
    el.dataset.shown = '';
  }

  function movePreview(n: Node, ev: PointerEvent) {
    if (hovered?.n !== n) return;
    hovered.x = ev.clientX;
    hovered.y = ev.clientY;
    if (!previewFrame) previewFrame = requestAnimationFrame(positionPreview);
  }

  function hidePreview(n: Node) {
    if (hovered?.n === n) hovered = null;
    n.preview?.removeAttribute('data-shown');
  }

  // A card closes on a press anywhere outside its marker and itself, and on
  // Escape wherever focus is. Escape hands focus back to the marker, unless
  // focus has already moved on somewhere else. A press that closes a popup
  // does only that: the click it makes doesn't also open what was under it.
  let swallowClick = false;
  document.addEventListener('pointerdown', (ev) => {
    swallowClick = false;
    const n = openNode();
    if (n && !(ev.target instanceof Element && n.el.contains(ev.target))) {
      swallowClick = isPopup();
      setOpen(n, false);
    }
  });
  document.addEventListener(
    'click',
    (ev) => {
      if (!swallowClick) return;
      swallowClick = false;
      ev.preventDefault();
      ev.stopPropagation();
    },
    true,
  );
  // Switching between a hovering pointer and touch (a tablet docked to a
  // keyboard, a resized emulator) changes how cards open, so any open card
  // closes and is placed afresh next time.
  popupMedia.addEventListener('change', () => {
    root.dataset.cards = isPopup() ? 'popup' : 'flyout';
    for (const n of nodes) hidePreview(n);
    closeAll();
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Escape') return;
    const n = openNode();
    if (!n) return;
    const focused = document.activeElement;
    const reclaim = !focused || focused === document.body || n.el.contains(focused);
    setOpen(n, false);
    if (reclaim) n.button?.focus();
  });

  for (const n of nodes) {
    const hit = n.el.querySelector<HTMLButtonElement>('button');
    if (!hit) continue;

    // Hover and focus only hold a marker still, so it doesn't drift from under
    // the pointer; a card opens on a click, or on Enter or Space.
    n.el.addEventListener('pointerenter', () => {
      n.hover = true;
      setCalm(n);
      wake();
    });
    n.el.addEventListener('pointerleave', () => {
      n.hover = false;
      setCalm(n);
      wake();
    });
    n.el.addEventListener('focusin', () => {
      n.focus = true;
      setCalm(n);
      wake();
    });
    n.el.addEventListener('focusout', () => {
      n.focus = false;
      setCalm(n);
      wake();
    });

    let downX = 0;
    let downY = 0;
    let moved = false;
    let pid: number | null = null;
    /** Where the drag has been lately, for the fling (`KNOBS.fling`). */
    let trail: { x: number; y: number; t: number }[] = [];

    // The preview follows a mouse over the button and goes when it leaves or
    // presses; a click then opens the card.
    hit.addEventListener('pointerenter', (ev) => showPreview(n, ev));
    hit.addEventListener('pointermove', (ev) => movePreview(n, ev));
    hit.addEventListener('pointerleave', () => hidePreview(n));

    hit.addEventListener('pointerdown', (ev) => {
      hidePreview(n);
      if (reduce) return;
      pid = ev.pointerId;
      downX = ev.clientX;
      downY = ev.clientY;
      moved = false;
      trail = [];
      try {
        hit.setPointerCapture(pid);
      } catch {}
      wake();
    });
    hit.addEventListener('pointermove', (ev) => {
      if (pid === null) return;
      const dx = ev.clientX - downX;
      const dy = ev.clientY - downY;
      if (!moved && Math.hypot(dx, dy) > KNOBS.dragThreshold) {
        moved = true;
        n.dragging = true;
        n.el.classList.add('is-dragging');
      }
      if (n.dragging) {
        const r = root.getBoundingClientRect();
        n.x = ev.clientX - r.left;
        n.y = ev.clientY - r.top;
        n.vx = 0;
        n.vy = 0;
        wall(n);
        const now = performance.now();
        trail.push({ x: n.x, y: n.y, t: now });
        trail = trail.filter((p) => now - p.t <= KNOBS.fling.window);
        wake();
      }
    });
    const endDrag = () => {
      if (pid === null) return;
      try {
        hit.releasePointerCapture(pid);
      } catch {}
      pid = null;
      if (n.dragging) {
        n.dragging = false;
        n.el.classList.remove('is-dragging');
        const { mx, my, iw, ih } = inset();
        // Let go while moving, it carries on a little and glides to rest
        // there, its anchor's pull easing it in.
        const { carry, max, window: span } = KNOBS.fling;
        const now = performance.now();
        const recent = trail.filter((p) => now - p.t <= span);
        trail = [];
        let toX = n.x;
        let toY = n.y;
        if (recent.length > 1) {
          const first = recent[0];
          const last = recent[recent.length - 1];
          const dt = Math.max(1, last.t - first.t);
          let gx = ((last.x - first.x) / dt) * carry;
          let gy = ((last.y - first.y) / dt) * carry;
          const far = Math.hypot(gx, gy);
          if (far > max) {
            gx *= max / far;
            gy *= max / far;
          }
          toX = Math.max(mx, Math.min(mx + iw, n.x + gx));
          toY = Math.max(my, Math.min(my + ih, n.y + gy));
        }
        // Its anchor stays inside the walls too, or the wall would hold it
        // short of it for good, and the map would never come to rest.
        ({ x: toX, y: toY } = walled(n, toX, toY));
        n.frac = {
          x: Math.max(0, Math.min(1, (toX - mx) / iw)),
          y: Math.max(0, Math.min(1, (toY - my) / ih)),
        };
        n.ax = toX;
        n.ay = toY;
        recomputeRests();
        ringMoves.clear();
        if (isOpen(n)) placePanel(n);
        decrossEdges();
        refineCurveCrossings();
        wake();
      }
    };
    hit.addEventListener('pointerup', endDrag);
    hit.addEventListener('pointercancel', endDrag);
    // A cancelled press sends no click, so nothing would consume the flag.
    hit.addEventListener('pointercancel', () => {
      moved = false;
    });

    hit.addEventListener('click', (ev) => {
      // Swallow only the click that ends a drag, so Enter and Space, which
      // click without a pointer press, still open the card afterwards. On the
      // name, VideoWindow.astro sees it swallowed and leaves it too.
      if (moved) {
        moved = false;
        ev.preventDefault();
        return;
      }
      // The name at the centre opens the video introduction, not a card:
      // VideoWindow.astro takes that click.
      if (n.cfg.kind === 'identity') return;
      const wasOpen = isOpen(n);
      closeAll(n);
      setOpen(n, !wasOpen);
      // Which cards readers open says what draws them, clicked through or not.
      if (!wasOpen) countEvent(`map/${n.cfg.id}`, n.panel?.getAttribute('aria-label') ?? n.cfg.id);
    });
  }

  // Resize handling is split in two so the diagram doesn't convulse while the
  // user drags the window: during an active resize we only do a cheap anchor
  // remap each frame (nodes glide to track the new size), and the expensive
  // re-spacing / re-routing is debounced to fire once the viewport has been
  // stable for a beat — i.e. after the resize handle is released.
  let resizeScheduled = false;
  let lastLandscape: boolean | null = null;
  let lastObsW = 0;
  let lastObsH = 0;
  let settleTimer: ReturnType<typeof setTimeout> | null = null;

  const remapToViewport = () => {
    if (resizeScheduled) return;
    resizeScheduled = true;
    requestAnimationFrame(() => {
      resizeScheduled = false;
      computeAnchors();
      placeOpenPanel();
      wake();
    });
  };

  // Heavy re-layout once the viewport has settled. Re-derive the spine when
  // the orientation flipped / the chain runs across the wrong axis / boxes are
  // crowded, then RESEED the live positions onto the freshly separated anchors
  // before waking the sim. Seeding is essential: without it the sim would
  // transit from the old positions to the new anchors and could fold the chain
  // into the centre — the exact "collapse" this layout is designed to avoid.
  const settleLayout = () => {
    computeAnchors();
    const landscape = isLandscape();
    const orientChanged = lastLandscape !== null && lastLandscape !== landscape;
    lastLandscape = landscape;
    if (orientChanged || orientationMismatched() || layoutIsCrowded()) {
      layoutSpine(landscape, 0.15);
    }
    measureDotOffsets();
    relayout();
    seedFromAnchors();
    render();
    placeOpenPanel();
    wake();
  };

  // Only react to genuine size changes. A ResizeObserver always fires once on
  // observe, and font swaps / sub-pixel jitter can fire it again — running the
  // heavy settle on those no-op fires needlessly re-randomises (and could
  // disturb) a layout that is already correct, so we ignore them.
  const onResize = () => {
    const rect = root.getBoundingClientRect();
    const w = safeWidth(rect);
    const h = safeHeight(rect);
    if (Math.abs(w - lastObsW) < 1 && Math.abs(h - lastObsH) < 1) return;
    lastObsW = w;
    lastObsH = h;
    remapToViewport();
    if (settleTimer !== null) clearTimeout(settleTimer);
    settleTimer = setTimeout(() => {
      settleTimer = null;
      settleLayout();
    }, KNOBS.resizeSettle);
  };
  const ro = new ResizeObserver(onResize);
  ro.observe(root);

  generateLayout();
  generateEdgeShapes();
  generateTieShapes();
  computeAnchors(true);
  lastLandscape = isLandscape();
  lastObsW = W;
  lastObsH = H;
  measureDotOffsets();
  relayout();
  seedFromAnchors();
  render();
  startEntrance();

  if (reduce) {
    for (const n of nodes) {
      n.x = n.ax;
      n.y = n.ay;
    }
    render();
    settleDecor();
    return;
  }

  wake();
  startCalls();

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      cancelAnimationFrame(raf);
      raf = 0;
      running = false;
    } else {
      wake();
    }
  });
}
