import { defineCollection } from 'astro:content';
import { z } from 'astro/zod';
import { glob } from 'astro/loaders';

const projects = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    // A real date shows as its year. Anything else shows as written ("2022–2026")
    // and must hold a year, the first of which sorts it and dates its JSON-LD.
    date: z.union([z.date(), z.number(), z.string()]).transform((date, ctx) => {
      if (date instanceof Date) {
        return { label: String(date.getUTCFullYear()), iso: date.toISOString() };
      }
      const year = String(date).match(/\d{4}/)?.[0];
      if (!year) {
        ctx.addIssue({ code: 'custom', message: 'Needs a year, such as 2022 or 2022–2026.' });
        return z.NEVER;
      }
      return { label: String(date), iso: year };
    }),
    order: z.number().optional(),
    tags: z.array(z.string()).default([]),
    role: z.string().optional(),
    client: z.string().optional(),
    locked: z.boolean().default(false),
    draft: z.boolean().default(false),
    links: z
      .array(z.object({ label: z.string(), href: z.string() }))
      .default([]),
  }),
});

// One entry: src/content/cv.md, all frontmatter, in the order the About page
// shows it. `summary` is Markdown, rendered by the page; a recommendation's
// `text` is plain paragraphs. `.strict()` turns a
// misspelled field into a build error instead of silently dropping it.
const cv = defineCollection({
  loader: glob({ pattern: 'cv.md', base: './src/content' }),
  schema: ({ image }) => {
    // Under a job on the page, never on the PDF: links to its case studies,
    // by file name (the page checks each is published), and thumbnails that
    // open in the enlarged view, by path from cv.md.
    const extras = {
      caseStudies: z.array(z.string()).default([]),
      images: z.array(z.object({ src: image(), alt: z.string() }).strict()).default([]),
    };
    return z.object({
      headline: z.string(),
      location: z.string().optional(),
      availability: z.string().optional(),
      summary: z.string(),
      experience: z.array(
        z.object({
          role: z.string(),
          org: z.string(),
          period: z.string(),
          summary: z.string().optional(),
          points: z.array(z.string()).default([]),
          ...extras,
        }).strict()
      ),
      earlierWork: z
        .array(
          z.object({
            role: z.string(),
            org: z.string(),
            period: z.string(),
            summary: z.string().optional(),
            ...extras,
          }).strict()
        )
        .default([]),
      education: z.array(
        z.object({
          title: z.string(),
          org: z.string().optional(),
          period: z.string().optional(),
          note: z.string().optional(),
        }).strict()
      ),
      // Quoted as written; the page adds the quotation marks. `text` is plain
      // text, with blank lines between paragraphs. `print: false` keeps one on
      // the page but off the PDF.
      recommendations: z
        .array(
          z.object({
            name: z.string(),
            role: z.string(),
            org: z.string().optional(),
            date: z.string(),
            text: z.string(),
            print: z.boolean().default(true),
          }).strict()
        )
        .default([]),
      skills: z.array(z.string()).default([]),
      languages: z.array(z.string()).default([]),
    }).strict();
  },
});

// One entry: src/content/ux-audit.mdx, the UX audit page's words. Its body is
// the page's text; the frontmatter holds what the page frames it with (title,
// top bar, heading, contact box) and the packages, which draw both the
// table in the body and the page's structured data. `.strict()` turns a
// misspelled field into a build error.
const uxAudit = defineCollection({
  loader: glob({ pattern: 'ux-audit.mdx', base: './src/content' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    service: z.string(),
    heading: z.string(),
    // Fixed-price audits, `price` in euros excluding VAT.
    audits: z.array(
      z.object({ name: z.string(), scope: z.string(), delivery: z.string(), price: z.number() }).strict()
    ),
    // The add-on with no fixed price: `price` is shown as written.
    fixes: z.object({ name: z.string(), scope: z.string(), delivery: z.string(), price: z.string() }).strict(),
    contact: z.object({ text: z.string(), button: z.string() }).strict(),
  }).strict(),
});

export const collections = { projects, cv, uxAudit };
