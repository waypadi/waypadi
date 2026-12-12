import { redirect } from 'next/navigation';
import type { SearchParams } from '@/lib/search-params';

export const dynamic = 'force-dynamic';

type TripPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
};

export default async function Page({ params, searchParams }: TripPageProps) {
  const { id } = await params;
  const query = await searchParams;
  const search = new URLSearchParams();

  for (const key of ['posted', 'booked']) {
    const value = query[key];
    const first = Array.isArray(value) ? value[0] : value;
    if (first) search.set(key, first);
  }

  const suffix = search.toString();
  redirect(`/rides/${id}${suffix ? `?${suffix}` : ''}`);
}
