import { site } from './site.config';

/**
 * The home page: every marker on the map and the order they connect in.
 * Rendered by `src/pages/index.astro`, laid out by `src/scripts/nav-diagram.ts`.
 * The mini-map at the foot of About and every case study
 * (`src/components/MiniMap.astro`) draws the pages among them in the same order,
 * pulled straight.
 */

/** `side` is a side project: off the chain, its card links out. */
export type NodeKind = 'identity' | 'about' | 'contact' | 'project' | 'side' | 'floating';
export type NodeShape = 'triangle' | 'square' | 'pentagon' | 'hexagon' | 'star';

/** A link on a marker's card. `external` opens it in a new tab. */
export interface NodeLink {
  label: string;
  href: string;
  external?: boolean;
}

/** A marker as the page renders it. */
export interface DiagramNode {
  id: string;
  label: string;
  /** The name `label` is short for, if it is. Screen readers hear it after
   *  the label, and the card and the map's fallback list go by it. */
  fullName?: string;
  kind: NodeKind;
  /** Marker outline. Floating rings don't have one. */
  shape?: NodeShape;
  /** A marker left out of diagramChain only: `label` broken over lines,
   *  which the map falls back to where `label` on one line finds no room,
   *  as on a narrow phone. */
  narrowLabel?: string;
  /** A marker left out of diagramChain only: the id of the chain marker it
   *  grew out of. A dashed line ties the two, and the entrance lands it
   *  right after that marker. */
  tiedTo?: string;
  /** A marker left out of diagramChain only: it may stay hidden where it
   *  finds no room, as on a narrow phone, without taking the decorations
   *  with it. Without this, a stray with no room hides them (all but
   *  `decorAlways`), so none shows in its place. */
  optional?: boolean;
  /** Second line under the label — the identity marker's job title. */
  subLabel?: string;
  /** Card contents: a bold opening line, then a paragraph each. */
  tagline?: string;
  lines?: string[];
  tags?: string[];
  /** Links at the foot of the card, in a row. The first is where the map's
   *  fallback list sends the marker. */
  links?: NodeLink[];
  /**
   * Alt text for the marker's preview: a screen from the project, in
   * `src/assets/previews/` and named after the marker's id. On a desktop it
   * floats beside the marker while the pointer is on it; on a touch screen it
   * heads the card. The build stops if the image and this text don't come as
   * a pair.
   */
  preview?: string;
  /**
   * Where the marker would like to sit, as a fraction (0..1) of the canvas.
   * The layout starts from a random walk and leans back toward these, so they
   * are a preference, not a position.
   */
  portrait: { x: number; y: number };
  landscape: { x: number; y: number };
  /** Floating rings only — initial rotation in degrees (0–360). */
  ringStart?: number;
}

/**
 * A marker as it's written below. A case study's `id` is its file name, and
 * `getDiagramNodes()` (`src/lib/diagram.ts`) fills in its label, tags and link
 * from that project, so only its card copy and placement live here.
 */
export type DiagramEntry =
  | (DiagramNode & { kind: Exclude<NodeKind, 'project'> })
  | (Omit<DiagramNode, 'label' | 'tags' | 'links'> & { kind: 'project' });

/** The link at the bottom of every case study's card. */
export const projectLinkLabel = 'Open case study';

export const diagramNodes: DiagramEntry[] = [
  {
    id: 'pedro',
    label: site.name,
    // Two lines under the name, breaking before the "&".
    subLabel: site.role.replace(' & ', '\n& '),
    kind: 'identity',
    shape: 'star',
    portrait: { x: 0.5, y: 0.28 },
    landscape: { x: 0.26, y: 0.5 },
  },
  {
    id: 'about',
    label: 'About/CV',
    kind: 'about',
    shape: 'pentagon',
    tagline: 'I design interfaces for technical software.',
    lines: [
      'I help teams decide what’s worth building, then take it all the way: from user research and information architecture to prototypes, design systems, and the front-end code that ships them.',
    ],
    links: [{ label: 'Read the full story', href: '/about' }],
    portrait: { x: 0.24, y: 0.08 },
    landscape: { x: 0.12, y: 0.26 },
  },
  {
    id: 'contact',
    // Two lines, breaking before "Contact".
    label: 'Open to work\nContact me',
    kind: 'contact',
    shape: 'square',
    tagline: site.availability,
    portrait: { x: 0.76, y: 0.16 },
    landscape: { x: 0.12, y: 0.74 },
  },
  {
    id: 'peak-systems-at-percona',
    kind: 'project',
    shape: 'triangle',
    tagline:
      "The systems case: giving PMM its own UI and a foundation for extensions.",
    lines: [
      "I designed the native PMM UI and helped build Peak UI DS. As a result, upgrade rework dropped from 30 days to 1–2, and two teams shipped 6 extensions.",
    ],
    preview:
      'PMM’s Updates page while an update runs: step 1 of 2, updating PMM Server to 3.0.2, with its progress bar and a Cancel Update link.',
    portrait: { x: 0.44, y: 0.5 },
    landscape: { x: 0.47, y: 0.4 },
  },
  {
    id: 'reading-the-terrain-at-percona',
    kind: 'project',
    shape: 'triangle',
    tagline: 'The fluency case: build workflows from domain expertise.',
    lines: [
      'I worked with database experts and enterprise customers to build a real-time query analysis tool that made monitoring live operations a breeze.',
    ],
    preview:
      'Query Analytics on its Real-Time tab, watching the mc-global-analytics cluster: the live queries running right now, each with its service, elapsed time and state, such as Sorting result, Running, Waiting or Blocked, with fetching paused beside controls to resume it or stop the agents.',
    portrait: { x: 0.56, y: 0.71 },
    landscape: { x: 0.68, y: 0.58 },
  },
  {
    id: '100000-pages-high-at-tui-group',
    kind: 'project',
    shape: 'triangle',
    tagline:
      'The scale case: one destination template, 100,000 generated pages.',
    lines: [
      'I built the template, generation rules, and design system for the first launch, with 175 master destinations across Portugal and Spain, delivering 4x organic traffic growth.',
    ],
    preview:
      'The All destinations homepage on stay.tui.com: a hero of four destinations, with Santorini opened wide beside Venice, Dubrovnik and Moscow, a search for destinations, dates and guests, and Featured destinations below.',
    portrait: { x: 0.5, y: 0.92 },
    landscape: { x: 0.88, y: 0.46 },
  },
  {
    // Left out of diagramChain, so it lands on its own wherever the chain
    // and the portrait leave room, and hides where they leave none. A side
    // project of my own, so it's tied to my name. The first side project:
    // the others land only once it has, and give way where there's no room.
    id: 'amainar',
    label: 'Amainar',
    tiedTo: 'pedro',
    kind: 'side',
    shape: 'hexagon',
    tagline: 'Amainar',
    lines: [
      'Open-source side project: a macOS menu bar app, built in Swift, that shows all your open windows at once, so you can take a break and pick up where you left off.',
    ],
    links: [
      { label: 'GitHub', href: 'https://github.com/freenandes/amainar/', external: true },
    ],
    preview:
      'Amainar’s sailboat icon and the line Take a moment. Breathe., above a laptop showing its view of 13 windows you were working in, sorted by last used: a card for each with a thumbnail, the app, the window’s title and its minutes of focus, such as Firefox on the Amainar repository for 15 minutes, with the last window on each desktop at full strength and the rest dimmed.',
    portrait: { x: 0.78, y: 0.52 },
    landscape: { x: 0.36, y: 0.74 },
  },
  {
    // The second side project: it lands only once Amainar has, and gives way
    // where there's no room for both.
    id: 'actuallyexplain',
    label: 'actuallyEXPLAIN',
    narrowLabel: 'actually\nEXPLAIN',
    tiedTo: 'pedro',
    optional: true,
    fullName: 'actuallyEXPLAIN',
    kind: 'side',
    shape: 'hexagon',
    tagline: 'actuallyEXPLAIN',
    lines: [
      'Open-source side project: paste a PostgreSQL query and it shows you what it does, step by step, as a diagram with plain-language explanations.',
    ],
    links: [
      { label: 'Try it', href: 'https://actuallyexplain.vercel.app/', external: true },
      { label: 'GitHub', href: 'https://github.com/freenandes/actuallyexplain/', external: true },
    ],
    preview:
      'actuallyEXPLAIN explaining a recursive query: the SQL on the left with its WITH RECURSIVE block highlighted, its steps drawn as a diagram of boxes, and a side panel defining WITH / CTE, with a link to the PostgreSQL docs.',
    portrait: { x: 0.8, y: 0.38 },
    landscape: { x: 0.84, y: 0.8 },
  },
  {
    // The third side project: it lands only once both before it have, and
    // gives way where there's no room for all three.
    id: 'tree-test',
    label: 'Tree Test',
    narrowLabel: 'Tree\nTest',
    fullName: 'Tree Test template',
    tiedTo: 'pedro',
    optional: true,
    kind: 'side',
    shape: 'hexagon',
    tagline: 'Tree Test template',
    lines: [
      'Open-source side project: a free tree test template that is a single, plain, customizable HTML file that just works when you actually need it.',
    ],
    links: [
      { label: 'GitHub', href: 'https://github.com/freenandes/tree-test/', external: true },
    ],
    preview:
      'A tree test for KeepSafe, a made-up backup tool, on task 1 of 4: where would you go to restore yesterday’s backup? The participant is inside Commands, config, retention, choosing between show policy and set policy, with buttons for Not sure where I’d go and I’d find it here.',
    portrait: { x: 0.2, y: 0.38 },
    landscape: { x: 0.2, y: 0.2 },
  },
  {
    // The fourth side project, the least important: it lands only once every
    // one before it has, and is the first to give way where there's no room.
    id: 'db-kind-rewind',
    label: 'db kind rewind',
    narrowLabel: 'db kind\nrewind',
    tiedTo: 'pedro',
    optional: true,
    kind: 'side',
    shape: 'hexagon',
    tagline: 'db kind rewind',
    lines: [
      'Open-source side project: save states for your local Postgres databases.',
    ],
    links: [
      { label: 'GitHub', href: 'https://github.com/freenandes/dbkindrewind/', external: true },
    ],
    preview:
      'The db kind rewind widget, connected to the demo_shop database: a Save Snapshot button above a list of two snapshots, S008 at 16:26:37 and S007 at 16:26:35, each with a delete button and a rewind button.',
    portrait: { x: 0.24, y: 0.64 },
    landscape: { x: 0.38, y: 0.14 },
  },
  {
    id: 'float-1',
    label: 'Fix problems, not screens',
    kind: 'floating',
    ringStart: 0,
    portrait: { x: 0.16, y: 0.5 },
    landscape: { x: 0.2, y: 0.82 },
  },
  {
    id: 'float-2',
    label: 'I push designs to PROD',
    kind: 'floating',
    ringStart: 120,
    portrait: { x: 0.84, y: 0.62 },
    landscape: { x: 0.78, y: 0.18 },
  },
  {
    id: 'float-3',
    label: 'Systems-thinking since 2007',
    kind: 'floating',
    ringStart: 240,
    portrait: { x: 0.7, y: 0.88 },
    landscape: { x: 0.5, y: 0.85 },
  },
];

/**
 * The line the connectors draw, marker to marker. One open chain: reorder the
 * ids to reroute it. A marker left out is a stray, like the side project: it
 * lands off the chain in the room the chain and the portrait sticker leave
 * (tied to a chain marker by a dashed line, if it names one in `tiedTo`), and
 * stays hidden where they leave none. The mini-map follows the same order,
 * skipping the markers that have no page.
 */
export const diagramChain = [
  'contact',
  'about',
  'pedro',
  'peak-systems-at-percona',
  'reading-the-terrain-at-percona',
  '100000-pages-high-at-tui-group',
];
