import type { APIRoute } from 'astro';
import { getDuAnList } from '@/lib/data';
import { toCompareDTO } from '@/lib/project-module';

export const GET: APIRoute = async () => {
  const list = await getDuAnList();
  const payload = list.map(toCompareDTO);
  return new Response(JSON.stringify(payload), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
