import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";

import HomeScreen from "@/app/(tabs)/index";
import ProfileScreen from "@/app/(tabs)/perfil";
import SignUpScreen from "@/app/cadastro";
import VenueHoursScreen from "@/app/estabelecimento/horario/[venueId]";
import PickVenueScreen from "@/app/postar/index";
import VenueScreen from "@/app/venue/[id]";
import type { LevelInfo, Post, Profile, Title, Venue } from "@/types/models";

// Testes de fumaça das telas com login: desenham com dados de exemplo e
// conferem o principal (o login de verdade fica para o teste no iPhone).

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => true) };
let mockParams: Record<string, string> = {};

jest.mock("expo-router", () => ({
  Link: ({ children }: { children: React.ReactNode }) => require("react").createElement(require("react-native").Text, null, children),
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
  { id: "p1", venueId: "lua", userId: "u", username: "breno", vibe: 3, comment: "Pista cheia", photoPath: null, createdAt: minutesAgo(12), expiresAt: minutesAhead(108) },
  { id: "p2", venueId: "lua", userId: "u2", username: "noturno", vibe: 3, comment: null, photoPath: null, createdAt: minutesAgo(40), expiresAt: minutesAhead(80) },
];

jest.mock("@/services/venues", () => ({
  fetchVenues: jest.fn(async () => [mockLua, mockEsquina]),
  fetchVenueById: jest.fn(async (id: string) => [mockLua, mockEsquina].find((venue) => venue.id === id) ?? null),
}));
jest.mock("@/services/posts", () => ({
  fetchActivePosts: jest.fn(async (venueId?: string) => mockPosts.filter((post) => !venueId || post.venueId === venueId)),
  createPost: jest.fn(),
}));
const mockFetchRole = jest.fn(async () => false);
const mockSavePhoto = jest.fn(async (..._args: unknown[]) => ({ ok: true }));
const mockIsVenueAccount = jest.fn(async () => false);
const mockSaveHours = jest.fn(async (..._args: unknown[]) => ({ ok: true }));
const mockFetchMyVenues = jest.fn(async (): Promise<unknown[]> => []);
jest.mock("@/services/venue-admin", () => ({
  managesVenue: () => mockFetchRole(),
  isVenueAccount: () => mockIsVenueAccount(),
  pickVenuePhoto: jest.fn(async () => "Zm90bw=="),
  saveVenuePhoto: (...args: unknown[]) => mockSavePhoto(...args),
  removeVenuePhoto: jest.fn(async () => ({ ok: true })),
  fetchMyVenues: () => mockFetchMyVenues(),
  saveVenueHours: (...args: unknown[]) => mockSaveHours(...args),
}));
const mockStories = jest.fn(async (): Promise<unknown[]> => []);
jest.mock("@/services/stories", () => ({
  fetchStories: () => mockStories(),
  fetchVenuesWithHouseStory: jest.fn(async () => new Set(["esquina"])),
}));
jest.mock("@/services/location", () => ({
  getCurrentCoordinates: jest.fn(async () => ({ ok: true, coords: { latitude: -19.9391, longitude: -43.9359 } })),
}));

const mockProfile: Profile = { id: "u", accountType: "person", username: "breno", points: 90, level: 2, streakWeeks: 1, selectedTitleId: "rainha", unlockedTitleIds: ["rainha"] };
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
const mockUpdateUsername = jest.fn(async (..._args: unknown[]) => ({ ok: true }));
jest.mock("@/services/profile", () => ({
  fetchMyProfile: jest.fn(async () => mockProfile),
  fetchTitles: jest.fn(async () => mockTitles),
  fetchLevels: jest.fn(async () => mockLevels),
  selectTitle: jest.fn(async () => ({ ok: true })),
  updateUsername: (...args: unknown[]) => mockUpdateUsername(...args),
}));
const mockSignUp = jest.fn(async (..._args: unknown[]) => ({ ok: true }));
jest.mock("@/services/auth", () => ({
  signOut: jest.fn(),
  signUp: (...args: unknown[]) => mockSignUp(...args),
}));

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
    expect(screen.getAllByText("Story do local · Publicidade").length).toBe(1); // só a Esquina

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
    mockFetchRole.mockResolvedValueOnce(true);
    mockParams = { id: "lua" };
    await render(<VenueScreen />);
    await fireEvent.press(await screen.findByRole("button", { name: "Escolher foto" }));
    await waitFor(() => expect(mockSavePhoto).toHaveBeenCalledWith("lua", "Zm90bw=="));
  });

  it("pessoa comum não vê nada de administração", async () => {
    mockParams = { id: "lua" };
    await render(<VenueScreen />);
    expect(await screen.findByText("Lua Roxa Club")).toBeOnTheScreen();
    expect(screen.queryByText(/Este local é seu/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Mudar horário" })).toBeNull();
  });

  it("local em dia posta story; atrasado vai para a mensalidade", async () => {
    mockFetchRole.mockResolvedValueOnce(true);
    mockParams = { id: "lua" };
    const first = await render(<VenueScreen />);
    await fireEvent.press(await screen.findByRole("button", { name: "Postar story" }));
    expect(mockRouter.push).toHaveBeenCalledWith({ pathname: "/estabelecimento/story/[venueId]", params: { venueId: "lua" } });
    await first.unmount();

    mockLua.activeUntil = minutesAgo(5);
    mockFetchRole.mockResolvedValueOnce(true);
    try {
      await render(<VenueScreen />);
      expect(await screen.findByRole("button", { name: "Ver mensalidade" })).toBeOnTheScreen();
      expect(screen.queryByRole("button", { name: "Postar story" })).toBeNull();
    } finally {
      mockLua.activeUntil = null;
    }
  });

  it("página do local mostra os stories e avisa o que é publicidade", async () => {
    const story = { photoUrl: "https://example.test/a.jpg", photoPath: "u/1.jpg", createdAt: minutesAgo(3), isMine: false, text: null };
    mockStories.mockResolvedValueOnce([
      { ...story, id: "casa", kind: "house", author: null, vibe: null },
      { ...story, id: "p1", kind: "person", author: "breno", vibe: 3 },
    ]);
    mockParams = { id: "lua" };
    await render(<VenueScreen />);
    expect(await screen.findByText("Publicidade")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: /Ver story de breno/ }));
    expect(mockRouter.push).toHaveBeenCalledWith({ pathname: "/story/[venueId]", params: { venueId: "lua", start: "p1" } });
  });

  it("cadastro manda o tipo de conta escolhido", async () => {
    await render(<SignUpScreen />);
    await fireEvent.press(screen.getByRole("radio", { name: "Tenho um local" }));
    await fireEvent.changeText(screen.getByLabelText("E-mail"), "bar@example.test");
    await fireEvent.changeText(screen.getByLabelText("Senha"), "senha-de-teste");
    await fireEvent.press(screen.getByRole("button", { name: "Criar conta" }));
    await waitFor(() => expect(mockSignUp).toHaveBeenCalledWith("bar@example.test", "senha-de-teste", "venue"));
  });

  it("muda o horário: abre um dia, digita e salva", async () => {
    mockParams = { venueId: "lua" };
    await render(<VenueHoursScreen />);
    await fireEvent(await screen.findByLabelText("Sexta: aberto"), "valueChange", true);
    await fireEvent.press(screen.getByRole("button", { name: "Salvar horário" }));
    expect(mockSaveHours).not.toHaveBeenCalled(); // faltou a hora
    await fireEvent.changeText(screen.getByLabelText("Sexta: abre às"), "2200");
    await fireEvent.changeText(screen.getByLabelText("Sexta: fecha às"), "0430");
    expect(screen.getByText("do dia seguinte")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Salvar horário" }));
    await waitFor(() => expect(mockSaveHours).toHaveBeenCalledWith("lua", [{ weekday: 5, opensAt: "22:00", closesAt: "04:30" }]));
    expect(mockRouter.back).toHaveBeenCalled();
  });

  it("perfil do estabelecimento: sem local não mostra títulos; com local, mostra o atalho", async () => {
    mockProfile.accountType = "venue";
    try {
      const first = await render(<ProfileScreen />);
      expect(await screen.findByText("Seu estabelecimento")).toBeOnTheScreen();
      expect(screen.queryByText("Seus títulos")).toBeNull();
      await first.unmount();
      mockFetchMyVenues.mockResolvedValueOnce([{ id: "lua", name: "Lua Roxa Club", isActive: true }]);
      await render(<ProfileScreen />);
      await fireEvent.press(await screen.findByRole("button", { name: "Abrir Lua Roxa Club" }));
      expect(mockRouter.push).toHaveBeenCalledWith({ pathname: "/venue/[id]", params: { id: "lua" } });
    } finally {
      mockProfile.accountType = "person";
    }
  });

  it("conta de estabelecimento não posta como pessoa", async () => {
    mockIsVenueAccount.mockResolvedValue(true);
    try {
      mockParams = { id: "lua" };
      const first = await render(<VenueScreen />);
      expect(await screen.findByText("Lua Roxa Club")).toBeOnTheScreen();
      expect(screen.queryByRole("button", { name: "Tá rolando? Posta aí" })).toBeNull();
      await first.unmount();
      await render(<PickVenueScreen />);
      expect(await screen.findByText("Só pessoas postam aqui")).toBeOnTheScreen();
    } finally {
      mockIsVenueAccount.mockResolvedValue(false);
    }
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
  it("troca o nome, conferindo o formato antes", async () => {
    await render(<ProfileScreen />);
    await fireEvent.press(await screen.findByRole("button", { name: "Trocar nome" }));
    await fireEvent.changeText(screen.getByLabelText("Seu nome no app"), "nome com espaço");
    await fireEvent.press(screen.getByRole("button", { name: "Salvar" }));
    expect(mockUpdateUsername).not.toHaveBeenCalled();
    await fireEvent.changeText(screen.getByLabelText("Seu nome no app"), "Breno.BH");
    await fireEvent.press(screen.getByRole("button", { name: "Salvar" }));
    expect(await screen.findByText("@breno.bh")).toBeOnTheScreen();
    expect(mockUpdateUsername).toHaveBeenCalledWith("Breno.BH");
  });

  it("mostra o título exibido como carimbo e esconde o nome do título secreto", async () => {
    await render(<ProfileScreen />);
    expect(await screen.findByText("@breno")).toBeOnTheScreen();
    expect(screen.getAllByText("Rainha baladeira").length).toBeGreaterThan(0);
    expect(screen.getByText("1 título secreto")).toBeOnTheScreen();
    expect(screen.queryByText("Segredo")).toBeNull();
    expect(screen.getByText("Faltam 60 pontos para Figurinha carimbada")).toBeOnTheScreen();
  });
});
