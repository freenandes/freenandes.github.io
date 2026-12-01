---
# The About page and the CV it prints, in the order the page shows them. Edit
# this file directly. The build checks it against the `cv` schema in
# src/content.config.ts and names any field it rejects.
#
# Wrap a one-line value in double quotes if it contains ": " or " #", or starts
# with a quote, [, {, &, * or !. Example: headline: "Design: systems and code"
#
# The summary is Markdown under `summary: |`. Indent every line by two spaces;
# inside it, colons and quotes need no escaping. Blank lines make paragraphs,
# "- " lines make a bulleted list.

# Shown under your name on one line, dot-separated: location, availability
# (written as you want it read) and "Fluent in Portuguese & English". List only
# languages you're fluent in, by name alone.
location: Leiria, Portugal, UTC+0
availability: "Open to remote: direct hire, contract, or EOR"
languages:
  - Portuguese
  - English

headline: "Product Designer & Design Engineer"

summary: |
  I help product teams build interfaces that technical people (developers, DBAs, SREs) can use with confidence. I link together user research, product design, design systems, and front-end engineering to turn complex workflows into shipped products.

  With nearly 20 years of design experience and 10 in tech, I've built design systems (Storybook, Chromatic) and taken prototypes from Figma into production, with proficiency in HTML, CSS, and AI-assisted React/TypeScript. I also mentor designers and engineers, and apply usability heuristics and WCAG to keep complex tools clear and accessible.
  
  Principles I work by:

  - Research first: learn real problems that affect real people and decide what to build.
  - Review and unblock: UX findings anyone can act on, so quality ships on time.
  - Design+Code = 1 source: design and engineering share the same intent.

# A job, here or in earlierWork, can end with `caseStudies` (file names from
# src/content/projects/, without .mdx) and `images` (`src`, a path from this
# file, and `alt`). Both show under the job on the page only, never on the PDF.
experience:
  - role: Senior Product Designer
    org: Percona
    period: August 2022 — October 2026
    summary: Percona builds open-source database software and services, including PMM (Percona Monitoring and Management), a monitoring and observability platform for MySQL, PostgreSQL, MongoDB, Redis, and more.
    points:
      - Led the design of PMM's native UI, advocating for features-first navigation over Grafana's embedded interface. Shipped in PMM 3.6, the redesign eliminated heavy third-party dependencies and unblocked custom feature development for DBAs and SREs.
      - Built high-fidelity Figma/coded prototypes from research with DBAs, SREs, and developers to resolve core workflow issues, securing executive buy-in and driving product adoption.
      - Built and managed Peak UI, the front-end component and style foundation that streamlined development and enabled extensibility across Percona products.
      - Audited the user journey to PMM adoption, identified documentation as a key gap, and redesigned and coded modular templates across 10+ documentation sites, improving readability and simplifying content creation.
      - Mentored designers and engineers on design system patterns, design critique, and research methods.
    caseStudies:
      - peak-systems-at-percona
      - reading-the-terrain-at-percona

  - role: Senior Product Designer
    org: FARFETCH
    period: June 2021 — July 2022
    summary: FARFETCH is a global marketplace for luxury fashion. I worked on catalog and product discovery, including conscious, or eco-friendly, shopping.
    points:
      - Conducted user research that identified catalog discovery barriers, shaping FARFETCH's conscious shopping roadmap and informing taxonomy redesign.
      - Created a taxonomy framework for sustainable items, resolving catalog inconsistencies, clarifying complex product attributes, and documenting standards shared across departments.
      - Redesigned product listing cards to enable direct purchasing from catalog pages, removing friction in the checkout funnel and improving conversion rate and product discovery.
      - Built modular component patterns that balanced high-end luxury aesthetics with strict functional e-commerce requirements.
    images:
      - src: ../assets/cv/farfetch-menu.webp
        alt: "A minimal, icon-less navigation proposed for FARFETCH, in seven phone screens: the home page, the main menu, the Women menu, scrolling down and back up, and a search for Balenciaga."

  - role: Senior Product Designer
    org: TUI Group
    period: March 2019 — May 2021
    summary: TUI Group is one of the world’s largest leisure travel companies. From the Lisbon hub, I worked on its e-commerce experience across multiple markets.
    points:
      - Designed a modular page-building system that generated 100K+ destination pages, driving 4x organic traffic growth for Portugal and Spain and simplifying multi-market deployment across 5 countries.
      - Created the Tagus design system across 5 global markets, standardizing e-commerce flows from inspiration through checkout.
      - Managed front-end QA with external development teams to keep implementation true to the design.
      - Validated interface patterns using A/B testing and Baymard UX benchmarking before scaling features across distributed European teams.
      - Built vision prototypes to align international product strategy, helping grow the Lisbon hub’s influence within the group.
    caseStudies:
      - 100000-pages-high-at-tui-group

  - role: User Experience Designer
    org: SMARTIDIOM
    period: May 2016 — March 2019
    summary: SMARTIDIOM is a translation services company. I led the design and front-end of its move from a traditional service business to a digital platform.
    points:
      - Designed and coded 4 interconnected web applications, transforming SMARTIDIOM from a traditional service business into a digital platform connecting clients with certified professionals.
      - Built Slayout, a UI component system created from scratch to standardize interface patterns across complex workflows, including calendar scheduling, financial tracking, bidding systems, and onboarding flows.
      - Created high-fidelity product demonstrations and front-end builds showcased at CES 2017 to validate market demand and platform capabilities.
    images:
      - src: ../assets/cv/smartidiom-suppliers.webp
        alt: "The SMARTIDIOM Suppliers dashboard: the time and date, a timecard, tasks, invoices, notifications, today’s schedule and a to-do list."
      - src: ../assets/cv/smartidiom-icons.webp
        alt: "The icon map of Slayout, the SMARTIDIOM design system: about fifty line icons, each with its name, from paper plane to clock."

# Older or side jobs, one short line each: no bullet points.
earlierWork:
  - role: Founder & Designer
    org: Noise Goods
    period: 2013 — 2019
    summary: "Founded and ran a bag brand end to end, from product design and manufacturing to a self-coded online store selling to 50+ countries."

  - role: Product Designer
    org: Stricker
    period: 2010 — 2013
    summary: "Designed modular systems for 50+ B2B products and structured their digital catalogs, with extensive field research at trade shows."

  - role: Illustrator & Graphic Designer
    org: Freelance
    period: 2009 — 2011
    summary: "Editorial illustration for Visão, DIFF and Lux Woman, brand identities with systematic guidelines, and my first web layouts in code."
    images:
      - src: ../assets/cv/illustration-demi-moore.webp
        alt: "A fashion illustration of Demi Moore, hands on hips, with long black hair, a green dress, a moss-green shrug and a black sash bearing the Scorpio sign, her name lettered beside her."
      - src: ../assets/cv/illustration-fiction.webp
        alt: "An illustration on grey: an upside-down figure with dark red hair, in a harlequin top, spills white dots between arms reaching out of black holes, above the word Fiction in white splashes."
      - src: ../assets/cv/illustration-mask.webp
        alt: "A collage on a black harlequin pattern: a pale mask of a face looped in strings of rhinestones, among floating pencil sharpeners and orange pencil shavings."

  - role: Industrial Designer
    org: COMOPI
    period: 2007 — 2009
    summary: "Designed modular kitchen systems from concept to production, scripting CAD workflows to automate the handoff to manufacturing."

education:
  - title: Master’s Degree, Industrial and Product Design
    org: Escola Universitária das Artes de Coimbra
    period: 2002 — 2007

# What colleagues wrote about working with you, newest first, quoted exactly.
# `date` is shown as written. The quote goes under `text: |`, every line
# indented by six spaces; blank lines make paragraphs. Leave out the quotation
# marks: the page adds them. Every one prints on the PDF CV too, unless it has
# `print: false`, which keeps it on the page only.
recommendations:
  - name: Peter Farkas
    role: CEO
    org: Percona
    date: October 2026
    text: |
      Pedro’s impact at Percona extended far beyond product design. Instead of settling for one-off fixes, he spearheaded initiatives that created scalable systems and frameworks. Thanks to his forward thinking approach, our team will continue to benefit from the foundation he built for years to come. Pedro is a kind, inspiring colleague, and I would jump at the opportunity to work with him again.

  - name: Blair Rampling
    role: VP of Product Management
    org: Percona
    date: October 2026
    text: |
      What drives Pedro is bringing real value to users. He talks about it constantly, and it shapes how he works. He starts with research with DBAs, SREs, and developers, and turns it into prototypes convincing enough to get leadership behind a direction. When he audited how people adopt PMM and found the documentation was a key gap, he redesigned and coded the templates for more than ten documentation sites.

  - name: Edith Puclla
    role: Technical Educator
    org: Percona
    date: October 2026
    print: false
    text: |
      He offers constructive feedback with thoughtful attention to detail and takes the initiative to help turn suggestions into improvements. I also saw his enthusiasm for sharing ideas, inviting colleagues’ perspectives, and offering guidance to help others move forward. He connects design ideas with practical next steps and communicates with kindness and a clear intention to help. These are qualities I truly value in a colleague.

  - name: Sedanur Yıldız
    role: Senior Software Developer
    org: Percona
    date: March 2025
    print: false
    text: |
      He tackles complex problems with ease and creates outstanding designs that truly serve the user. He always goes the extra mile—doing the right research, making informed decisions, and helping whenever needed. His deep understanding of the target user sets him apart.

# Not shown on the page. Search engines read it from the page's structured data.
skills:
  - Design Systems
  - User Research
  - Front-end Development
  - User Interface Design
  - Enterprise UX
---
