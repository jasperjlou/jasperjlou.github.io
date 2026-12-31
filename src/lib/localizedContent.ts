import { getEntry, type CollectionEntry } from 'astro:content';
import { postPath } from '@/data/site';
import { localizedPath } from './i18n';

export async function noteText(post: CollectionEntry<'posts'>, zh: boolean) {
  const translation = zh ? undefined : await getEntry('postsEn', post.id);
  return {
    ...(translation?.data ?? post.data),
    path: localizedPath(postPath(post), !translation),
    language: translation ? 'en' : 'zh-CN',
  };
}

export async function projectText(project: CollectionEntry<'projects'>, zh: boolean) {
  const base = project.data;
  const translation = zh ? await getEntry('projectsZh', project.id) : undefined;
  if (!translation) return { entry: project, data: base };
  const text = translation.data;
  for (const key of ['screenshots', 'metrics', 'evidence'] as const) {
    if (base[key].length !== text[key].length) {
      throw new Error(`Check the Chinese ${key} for ${project.id}`);
    }
  }
  return {
    entry: translation,
    data: {
      ...base, ...text, englishTitle: text.subtitle,
      screenshots: base.screenshots.map((shot, i) => ({ ...shot, ...text.screenshots[i] })),
      evidence: base.evidence.map((link, i) => ({ ...link, label: text.evidence[i] })),
      metrics: base.metrics.map(({ value }, i) => ({ value, ...text.metrics[i] })),
    },
  };
}
