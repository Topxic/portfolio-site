import { defineCollection } from 'astro:content';
import { glob, file } from 'astro/loaders';
import { z } from 'astro/zod';

// One source of truth for the site and the PDF CV (src/pages/cv.astro renders from the same data).

const experience = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/experience' }),
  schema: z.object({
    role: z.string(),
    company: z.string(),
    period: z.string(),
    order: z.number(), // lower comes first
    focus: z.array(z.string()),
    tech: z.array(z.string()),
    // Content that still has to be replaced with the real thing (shown with a badge).
    placeholder: z.boolean().default(false),
  }),
});

const showcases = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/showcases' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    order: z.number(),
    demo: z.string(), // folder under /demos/
    repo: z.string().url(),
    tags: z.array(z.string()),
    poster: z.string().optional(), // /posters/<name>.webp, also the no-WebGPU fallback
  }),
});

const hobby = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/hobby' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    order: z.number(),
    repo: z.string().url().optional(),
    tags: z.array(z.string()),
  }),
});

// Skills are grouped and each one points at the showcases that demonstrate it.
const skills = defineCollection({
  loader: file('./src/content/skills.json'),
  schema: z.object({
    group: z.string(),
    order: z.number(),
    items: z.array(z.object({ name: z.string(), shows: z.array(z.string()).default([]) })),
  }),
});

export const collections = { experience, showcases, hobby, skills };
