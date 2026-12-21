import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";

import HomeScreen from "@/app/(tabs)/index";
import ProfileScreen from "@/app/(tabs)/perfil";
import ClaimVenueScreen from "@/app/estabelecimento/[venueId]";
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
const mockFetchRole = jest.fn(async () => "none");
const mockSavePhoto = jest.fn(async (..._args: unknown[]) => ({ ok: true }));
const mockRequestVenue = jest.fn(async (..._args: unknown[]) => ({ ok: true }));
jest.mock("@/services/venue-admin", () => ({
  fetchVenueRole: () => mockFetchRole(),
  pickVenuePhoto: jest.fn(async () => "Zm90bw=="),
  saveVenuePhoto: (...args: unknown[]) => mockSavePhoto(...args),
  removeVenuePhoto: jest.fn(async () => ({ ok: true })),
  requestVenue: (...args: unknown[]) => mockRequestVenue(...args),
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
    expect(await screen.findByText("Rolando agora")).toBeOnTheScreen();
    expect(screen.getByText("Lua Roxa Club")).toBeOnTheScreen();
    // A Esquina está parada → não aparece na gaveta fechada.
    expect(screen.queryByText("Esquina de Lourdes")).toBeNull();

    await fireEvent.press(screen.getByRole("button", { name: "Abrir a lista completa" }));
    expect(screen.getByText("Esquina de Lourdes")).toBeOnTheScreen();
    expect(screen.getByText("Bombando · 2 posts")).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole("button", { name: "Bar" }));
    expect(screen.queryByText("Lua Roxa Club")).toBeNull();
  });
});

describe("tela do local", () => {
  it("mostra nome, calor, posts com contagem regressiva e o botão de postar", async () => {
    mockParams = { id: "lua" };
    await render(<VenueScreen />);
    expect(await screen.findByText("Lua Roxa Club")).toBeOnTheScreen();
    expect(screen.getAllByText("Bombando").length).toBe(3); // o local + os 2 posts
    expect(screen.getByText("Pista cheia")).toBeOnTheScreen();
    expect(screen.getByText(/^some em 1h4[78]$/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Tá rolando? Posta aí" }));
    expect(mockRouter.push).toHaveBeenCalledWith({ pathname: "/postar/[venueId]", params: { venueId: "lua" } });
  });
});

/** Um local que só abre daqui a 3 dias (fechado agora, em qualquer hora do teste). */
function closedHours() {
  const weekday = (new Date(Date.now() - 3 * 3_600_000).getUTCDay() + 3) % 7;
  return [{ weekday, opensAt: "10:00", closesAt: "11:00" }];
}

describe("local fechado", () => {
  afterEach(() => {
    mockLua.hours = [];
  });

  it("página do local: botão de postar travado", async () => {
    mockLua.hours = closedHours();
    mockParams = { id: "lua" };
    await render(<VenueScreen />);
    expect(await screen.findByRole("button", { name: "Posts só com o local aberto" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "Tá rolando? Posta aí" })).toBeNull();
  });

  it("lista de postar: trancado mesmo estando perto", async () => {
    mockLua.hours = closedHours();
    await render(<PickVenueScreen />);
    expect(await screen.findByRole("button", { name: /Lua Roxa Club.*fechado agora/ })).toBeDisabled();
    expect(screen.getByText(/^Fechado · abre/)).toBeOnTheScreen();
  });
});

describe("conta de estabelecimento", () => {
  it("quem administra troca a foto", async () => {
    mockFetchRole.mockResolvedValueOnce("manager");
    mockParams = { id: "lua" };
    await render(<VenueScreen />);
    await fireEvent.press(await screen.findByRole("button", { name: "Escolher foto" }));
    await waitFor(() => expect(mockSavePhoto).toHaveBeenCalledWith("lua", "Zm90bw=="));
  });

  it("pessoa comum não vê os botões de foto e pode pedir o local", async () => {
    mockParams = { id: "lua" };
    await render(<VenueScreen />);
    await fireEvent.press(await screen.findByRole("link", { name: /Este local é seu/ }));
    expect(screen.queryByRole("button", { name: "Escolher foto" })).toBeNull();
    expect(mockRouter.push).toHaveBeenCalledWith({ pathname: "/estabelecimento/[venueId]", params: { venueId: "lua" } });
  });

  it("o pedido exige uma mensagem e confirma o envio", async () => {
    mockParams = { venueId: "lua" };
    await render(<ClaimVenueScreen />);
    await fireEvent.press(await screen.findByRole("button", { name: "Enviar pedido" }));
    expect(mockRequestVenue).not.toHaveBeenCalled();
    await fireEvent.changeText(screen.getByLabelText("Quem é você e como falar com o local"), "Ana, gerente, 31 0000-0000");
    await fireEvent.press(screen.getByRole("button", { name: "Enviar pedido" }));
    expect(await screen.findByText("Pedido enviado")).toBeOnTheScreen();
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
    expect(await screen.findByText("@breno")).toBeOnTheScreen();
    expect(screen.getAllByText("Rainha baladeira").length).toBeGreaterThan(0);
    expect(screen.getByText("1 título secreto")).toBeOnTheScreen();
    expect(screen.queryByText("Segredo")).toBeNull();
    expect(screen.getByText("Faltam 60 pontos para Figurinha carimbada")).toBeOnTheScreen();
  });
});
