import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const categories = z.union([z.string(), z.array(z.string())]).default([]);

const posts = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './source/_posts' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    slug: z.string(),
    description: z.string(),
    categories,
    tags: z.array(z.string()).default([]),
    project: z.string().optional(),
    stage: z.string().optional(),
    order: z.number().default(0),
    featured: z.boolean().default(false),
    draft: z.boolean().default(false),
  }),
});

const projects = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    englishTitle: z.string(),
    category: z.enum(['games', 'agent-world', 'holistic-assistant', 'ai-tools']).default('holistic-assistant'),
    repositoryVisibility: z.enum(['public', 'private']).default('private'),
    visual: z.enum(['campus', 'pipeline']).default('campus'),
    technicalTitle: z.string().default('Implementation'),
    engineering: z.array(z.object({ title: z.string(), detail: z.string() })).default([]),
    pipeline: z.array(z.object({ title: z.string(), detail: z.string() })).default([]),
    evidence: z.array(z.object({ label: z.string(), url: z.url() })).default([]),
    order: z.number().default(0),
    status: z.string(),
    statusDetail: z.string(),
    description: z.string(),
    summary: z.string(),
    liveUrl: z.preprocess((value) => value === '' ? undefined : value, z.url().optional()),
    githubUrl: z.preprocess((value) => value === '' ? undefined : value, z.url().optional()),
    launched: z.string(),
    lastVerified: z.coerce.date(),
    heroImage: z.string().optional(),
    heroAlt: z.string().optional(),
    screenshots: z.array(z.object({
      image: z.string(),
      alt: z.string(),
      caption: z.string(),
    })).default([]),
    metrics: z.array(z.object({
      value: z.string(),
      label: z.string(),
      note: z.string().optional(),
    })),
    features: z.array(z.object({
      index: z.string(),
      title: z.string(),
      description: z.string(),
    })),
    principles: z.array(z.string()),
    stack: z.array(z.string()),
  }).refine(project => project.repositoryVisibility !== 'public' || !!project.githubUrl, {
    message: 'A public repository needs a GitHub URL.',
    path: ['githubUrl'],
  }),
});

// The originals own dates, routes, external links and media. Translations supply prose.
const postsEn = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './source/_posts-en' }),
  schema: z.object({ title: z.string(), description: z.string(), stage: z.string().optional() }),
});

const detail = z.object({ title: z.string(), detail: z.string() });
const projectsZh = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects-zh' }),
  schema: z.object({
    title: z.string(), subtitle: z.string(), status: z.string(), launched: z.string(),
    summary: z.string(), description: z.string(), statusDetail: z.string(), technicalTitle: z.string(),
    heroAlt: z.string().optional(),
    screenshots: z.array(z.object({ alt: z.string(), caption: z.string() })).default([]),
    features: z.array(z.object({ title: z.string(), description: z.string() })).default([]),
    metrics: z.array(z.object({ label: z.string(), note: z.string().optional() })).default([]),
    pipeline: z.array(detail).default([]), engineering: z.array(detail).default([]),
    principles: z.array(z.string()).default([]), evidence: z.array(z.string()).default([]),
  }),
});

export const collections = { posts, projects, postsEn, projectsZh };
