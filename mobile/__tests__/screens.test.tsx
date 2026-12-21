import { fireEvent, render, screen } from "@testing-library/react-native";

import HomeScreen from "@/app/(tabs)/index";
import ProfileScreen from "@/app/(tabs)/perfil";
import PickVenueScreen from "@/app/postar/index";
import VenueScreen from "@/app/venue/[id]";
import type { LevelInfo, Post, Profile, Title, Venue } from "@/types/models";

// Testes de fumaça das telas com login: desenham com dados de exemplo e
// conferem o principal (o login de verdade fica para o teste no iPhone).

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => true) };
let mockParams: Record<string, string> = {};

jest.mock("expo-router", () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
  useFocusEffect: (effect: () => void) => require("react").useEffect(effect, [effect]),
}));
jest.mock("react-native-safe-area-context", () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock("@/components/VenueMap", () => ({ VenueMap: () => null }));

const NOW = new Date();
const minutesAgo = (minutes: number) => new Date(NOW.getTime() - minutes * 60_000).toISOString();
const minutesAhead = (minutes: number) => new Date(NOW.getTime() + minutes * 60_000).toISOString();

const mockLua: Venue = {
  id: "lua",
  name: "Lua Roxa Club",
  category: "balada",
  neighborhood: "Savassi",
  address: "Rua X, 1",
  latitude: -19.9391,
  longitude: -43.9356,
  instagram: null,
  hours: [],
};
const mockEsquina: Venue = { ...mockLua, id: "esquina", name: "Esquina de Lourdes", category: "bar", latitude: -19.95, longitude: -43.95 };

const mockPosts: Post[] = [
  { id: "p1", venueId: "lua", userId: "u", username: "breno", vibe: 3, comment: "Pista cheia", createdAt: minutesAgo(12), expiresAt: minutesAhead(108) },
  { id: "p2", venueId: "lua", userId: "u2", username: "noturno", vibe: 3, comment: null, createdAt: minutesAgo(40), expiresAt: minutesAhead(80) },
];

jest.mock("@/services/venues", () => ({
  fetchVenues: jest.fn(async () => [mockLua, mockEsquina]),
  fetchVenueById: jest.fn(async (id: string) => [mockLua, mockEsquina].find((venue) => venue.id === id) ?? null),
}));
jest.mock("@/services/posts", () => ({
  fetchActivePosts: jest.fn(async (venueId?: string) => mockPosts.filter((post) => !venueId || post.venueId === venueId)),
  createPost: jest.fn(),
}));
jest.mock("@/services/location", () => ({
  getCurrentCoordinates: jest.fn(async () => ({ ok: true, coords: { latitude: -19.9391, longitude: -43.9359 } })),
}));

const mockProfile: Profile = { id: "u", username: "breno", points: 90, level: 2, streakWeeks: 1, selectedTitleId: "rainha", unlockedTitleIds: ["rainha"] };
const mockTitles: Title[] = [
  { id: "rainha", name: "Rainha baladeira", description: "Check-in em 5 lugares diferentes", secret: false },
  { id: "rei", name: "Rei da noite", description: "Chegue ao nível 3", secret: false },
  { id: "x1", name: "Segredo", description: "?", secret: true },
];
const mockLevels: LevelInfo[] = [
  { level: 1, minPoints: 0, name: "Novato da noite" },
  { level: 2, minPoints: 50, name: "Rolezeiro" },
  { level: 3, minPoints: 150, name: "Figurinha carimbada" },
];
jest.mock("@/services/profile", () => ({
  fetchMyProfile: jest.fn(async () => mockProfile),
  fetchTitles: jest.fn(async () => mockTitles),
  fetchLevels: jest.fn(async () => mockLevels),
  selectTitle: jest.fn(async () => ({ ok: true })),
}));
jest.mock("@/services/auth", () => ({ signOut: jest.fn() }));

// Desenhar telas inteiras é mais lento que os outros testes.
jest.setTimeout(30_000);

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = {};
});

describe("tela inicial (mapa + gaveta)", () => {
  it("mostra a marca e o mais quente na gaveta; puxar abre o ranking completo", async () => {
    await render(<HomeScreen />);
    expect(await screen.findByText("BOMBANDO AGORA")).toBeOnTheScreen();
    expect(screen.getByText("LUA ROXA CLUB")).toBeOnTheScreen();
    // A Esquina está parada → não aparece na gaveta fechada.
    expect(screen.queryByText("ESQUINA DE LOURDES")).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Abrir o ranking completo" }));
    expect(screen.getByText("ESQUINA DE LOURDES")).toBeOnTheScreen();
    expect(screen.getByText("BOMBANDO · 2 POSTS")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "BAR" }));
    expect(screen.queryByText("LUA ROXA CLUB")).toBeNull();
  });
});

describe("tela do local", () => {
  it("mostra nome, calor, posts com contagem regressiva e o botão de postar", async () => {
    mockParams = { id: "lua" };
    await render(<VenueScreen />);
    expect(await screen.findByText("LUA ROXA CLUB")).toBeOnTheScreen();
    expect(screen.getAllByText("BOMBANDO").length).toBe(3); // o local + os 2 posts
    expect(screen.getByText("Pista cheia")).toBeOnTheScreen();
    expect(screen.getByText(/^SOME EM 1H4[78]$/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Tá rolando? Posta aí" }));
    expect(mockRouter.push).toHaveBeenCalledWith({ pathname: "/postar/[venueId]", params: { venueId: "lua" } });
  });
});

describe("tela Postar (onde você está?)", () => {
  it("libera o local a menos de 100 m e tranca o que está longe", async () => {
    await render(<PickVenueScreen />);
    const near = await screen.findByRole("button", { name: /Lua Roxa Club, a 30 m/ });
    expect(screen.getByText(/longe demais|chegue a 100 m/)).toBeOnTheScreen();
    await fireEvent.press(near);
    expect(mockRouter.replace).toHaveBeenCalledWith({ pathname: "/postar/[venueId]", params: { venueId: "lua" } });
  });
});

describe("tela do perfil", () => {
  it("mostra o título exibido como carimbo e esconde o nome do título secreto", async () => {
    await render(<ProfileScreen />);
    expect(await screen.findByText("@BRENO")).toBeOnTheScreen();
    expect(screen.getAllByText("RAINHA BALADEIRA").length).toBeGreaterThan(0);
    expect(screen.getByText("1 TÍTULO SECRETO")).toBeOnTheScreen();
    expect(screen.queryByText("SEGREDO")).toBeNull();
    expect(screen.getByText("Faltam 60 pontos para Figurinha carimbada")).toBeOnTheScreen();
  });
});
