import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// One source of truth for the site and the PDF CV (src/pages/cv.astro renders from the same data).

const experience = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/experience' }),
  schema: z.object({
    role: z.string(),
    company: z.string(),
    period: z.string(),
    location: z.string().optional(),
    order: z.number(), // lower comes first
    focus: z.array(z.string()),
    tech: z.array(z.string()).default([]),
    // Content that still has to be replaced with the real thing (shown with a badge).
    placeholder: z.boolean().default(false),
  }),
});

const education = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/education' }),
  schema: z.object({
    school: z.string(),
    degree: z.string(),
    period: z.string(),
    order: z.number(),
    focus: z.array(z.string()).default([]),
  }),
});

const showcases = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/showcases' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    order: z.number(),
    demo: z.string(), // folder under /demos/
    size: z.string().default('1 MB'), // of the demo's download, roughly
    repo: z.string().url(),
    tags: z.array(z.string()),
    poster: z.string().optional(), // /posters/<name>.png, also the no-WebGPU fallback
  }),
});

export const collections = { experience, education, showcases };
