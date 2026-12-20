import { buildMockPosts } from "@/data/mock-posts";
import { MOCK_VENUES } from "@/data/mock-venues";
import { MOCK_DELAY_MS, wait } from "@/services/mock-delay";
import type { Post, Venue } from "@/types/models";

// As telas só conhecem ESTAS funções. Na Etapa 4 trocamos o "miolo"
// (mock → Supabase) sem mexer nas telas. Por isso já são async.

export async function fetchVenues(): Promise<Venue[]> {
  await wait(MOCK_DELAY_MS);
  return MOCK_VENUES;
}

export async function fetchVenueById(id: string): Promise<Venue | null> {
  await wait(MOCK_DELAY_MS);
  return MOCK_VENUES.find((venue) => venue.id === id) ?? null;
}

export async function fetchPosts(): Promise<Post[]> {
  await wait(MOCK_DELAY_MS);
  return buildMockPosts(new Date());
}

export async function fetchPostsByVenue(venueId: string): Promise<Post[]> {
  const posts = await fetchPosts();
  return posts.filter((post) => post.venueId === venueId);
}
