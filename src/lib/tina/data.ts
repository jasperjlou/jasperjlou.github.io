import { requestWithMetadata } from '@tinacms/astro/data';
import client from '../../../tina/__generated__/client';

export const getHome = (relativePath = 'home.json') =>
  requestWithMetadata(client.queries.home({ relativePath }), { priority: 'primary' });

export type CmsHome = Awaited<ReturnType<typeof getHome>>['data']['home'];
