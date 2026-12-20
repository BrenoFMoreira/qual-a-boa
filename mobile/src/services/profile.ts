import { MOCK_PROFILE, MOCK_TITLES } from "@/data/mock-profile";
import { MOCK_DELAY_MS, wait } from "@/services/mock-delay";
import type { Profile, Title } from "@/types/models";

export async function fetchMyProfile(): Promise<Profile> {
  await wait(MOCK_DELAY_MS);
  return MOCK_PROFILE;
}

export async function fetchTitles(): Promise<Title[]> {
  await wait(MOCK_DELAY_MS);
  return MOCK_TITLES;
}
