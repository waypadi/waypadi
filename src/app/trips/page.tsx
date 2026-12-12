import { redirect } from 'next/navigation';
import type { SearchParams } from '@/lib/search-params';

export const dynamic = 'force-dynamic';

function toQuery(params: SearchParams): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === 'string' && value) query.set(key, value);
    else if (Array.isArray(value) && value[0]) query.set(key, value[0]);
  }
  const result = query.toString();
  return result ? `?${result}` : '';
}

export default async function Page({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  redirect(`/rides${toQuery(params)}`);
}
