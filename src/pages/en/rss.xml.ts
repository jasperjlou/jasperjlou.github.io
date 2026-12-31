import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import { postPath, SITE } from '@/data/site';
import { localizedPath } from '@/lib/i18n';

export const GET: APIRoute = async ({ site }) => {
  const english = new Map((await getCollection('postsEn')).map(entry => [entry.id, entry.data]));
  const posts = (await getCollection('posts', ({ data }) => !data.draft))
    .sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
  return rss({
    title: SITE.title,
    description: 'Notes by Jiarui Lou in English.',
    site: site ?? SITE.url,
    items: posts.flatMap(post => {
      const text = english.get(post.id);
      return text ? [{
        title: text.title,
        description: text.description,
        pubDate: post.data.date,
        link: localizedPath(postPath(post), false),
      }] : [];
    }),
  });
};
