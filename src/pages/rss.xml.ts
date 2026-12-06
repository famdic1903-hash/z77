import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import { site } from '../config';

const SITE = 'https://famdic1903-hash.github.io';
const BASE = '/z77/';

export async function GET() {
  const items = (await getCollection('research'))
    .slice()
    .sort((a, b) => b.data.updated.localeCompare(a.data.updated));

  return rss({
    title: site.title,
    description: site.tagline,
    site: `${SITE}${BASE}`,
    items: items.map((item) => ({
      title: item.data.title,
      pubDate: new Date(item.data.updated),
      description: item.data.summary,
      link: `${SITE}${BASE}research/${item.id}/`,
    })),
    customData: '<language>zh-cn</language>',
  });
}
