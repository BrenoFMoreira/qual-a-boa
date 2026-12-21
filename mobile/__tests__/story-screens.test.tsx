import { act, fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { Alert } from "react-native";

import RegisterVenueScreen from "@/app/estabelecimento/cadastro";
import SubscriptionScreen from "@/app/estabelecimento/mensalidade/[venueId]";
import HouseStoryScreen from "@/app/estabelecimento/story/[venueId]";
import CreatePostScreen from "@/app/postar/[venueId]";
import StoryScreen from "@/app/story/[venueId]";

const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn(), canGoBack: jest.fn(() => true) };
let mockParams: Record<string, string> = { venueId: "lua" };
jest.mock("expo-router", () => ({ useRouter: () => mockRouter, useLocalSearchParams: () => mockParams }));
jest.mock("react-native-safe-area-context", () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));

let mockMovePin: (coords: { latitude: number; longitude: number }) => void = () => undefined;
jest.mock("@/components/PinMap", () => ({
  PinMap: ({ onChange }: { onChange: typeof mockMovePin }) => {
    mockMovePin = onChange;
    return null;
  },
}));

const mockPhoto = { uri: "file:///foto.jpg", base64: "Zm90bw==" };
const mockTake = jest.fn(async (): Promise<unknown> => ({ status: "ok", photo: mockPhoto }));
jest.mock("@/services/photos", () => ({ takeStoryPhoto: () => mockTake(), pickStoryPhoto: jest.fn(async () => ({ status: "ok", photo: mockPhoto })) }));

const mockCreatePost = jest.fn(async (..._args: unknown[]) => ({ ok: true }));
jest.mock("@/services/posts", () => ({ createPost: (...args: unknown[]) => mockCreatePost(...args) }));

const mockCoords = { latitude: -19.93, longitude: -43.93 };
const mockGeocode = jest.fn(async (..._args: unknown[]): Promise<unknown> => mockCoords);
jest.mock("@/services/location", () => ({
  getCurrentCoordinates: jest.fn(async () => ({ ok: true, coords: mockCoords })),
  geocodeAddress: (...args: unknown[]) => mockGeocode(...args),
}));

const mockRegister = jest.fn(async (..._args: unknown[]) => ({ ok: true, venueId: "novo" }));
jest.mock("@/services/venue-admin", () => ({ registerVenue: (...args: unknown[]) => mockRegister(...args) }));

const mockVenue = { id: "lua", name: "Lua Roxa Club", activeUntil: null as string | null };
jest.mock("@/services/venues", () => ({ fetchVenueById: jest.fn(async () => mockVenue) }));

const base = { photoUrl: "https://example.test/a.jpg", photoPath: "u/1.jpg", createdAt: new Date().toISOString() };
const mockStories = [
  { ...base, id: "casa", kind: "house", author: null, vibe: null, text: "Banda às 21h", isMine: false },
  { ...base, id: "p1", kind: "person", author: "breno", vibe: 3, text: "Pista cheia", isMine: true },
];
const mockPublish = jest.fn(async (..._args: unknown[]) => ({ ok: true }));
const mockDelete = jest.fn(async (..._args: unknown[]) => ({ ok: true }));
const mockReport = jest.fn(async (..._args: unknown[]) => ({ ok: true }));
jest.mock("@/services/stories", () => ({
  fetchStories: jest.fn(async () => mockStories),
  publishHouseStory: (...args: unknown[]) => mockPublish(...args),
  deleteStory: (...args: unknown[]) => mockDelete(...args),
  reportStory: (...args: unknown[]) => mockReport(...args),
}));

jest.setTimeout(30_000);

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = { venueId: "lua" };
  mockVenue.activeUntil = null;
});

describe("ver stories", () => {
  it("marca publicidade, avança e fecha no fim", async () => {
    await render(<StoryScreen />);
    expect(await screen.findByText("Banda às 21h")).toBeOnTheScreen();
    expect(screen.getByText("Publicidade")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Próximo story" }));
    expect(screen.getByText("Pista cheia")).toBeOnTheScreen();
    expect(screen.queryByText("Publicidade")).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: "Próximo story" }));
    expect(mockRouter.back).toHaveBeenCalled();
  });

  it("abre no story tocado; o meu dá para apagar, o dos outros só denunciar", async () => {
    const alert = jest.spyOn(Alert, "alert").mockImplementation((_title, _message, buttons) => {
      buttons?.[1]?.onPress?.();
    });
    mockParams = { venueId: "lua", start: "p1" };
    await render(<StoryScreen />);
    await fireEvent.press(await screen.findByRole("button", { name: "Apagar story" }));
    await waitFor(() => expect(mockDelete).toHaveBeenCalledWith(mockStories[1]));
    await fireEvent.press(await screen.findByRole("button", { name: "Denunciar story" }));
    await waitFor(() => expect(mockReport).toHaveBeenCalledWith(mockStories[0]));
    alert.mockRestore();
  });
});

describe("foto no post da pessoa", () => {
  it("tira a foto e manda junto; não oferece a galeria", async () => {
    await render(<CreatePostScreen />);
    expect(screen.queryByRole("button", { name: "Da galeria" })).toBeNull();
    await fireEvent.press(await screen.findByRole("button", { name: "Tirar foto" }));
    expect(await screen.findByLabelText("Sua foto")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("radio", { name: "Bombando" }));
    await fireEvent.press(screen.getByRole("button", { name: "Postar" }));
    await waitFor(() => expect(mockCreatePost).toHaveBeenCalledWith("lua", 3, "", mockCoords, mockPhoto));
  });

  it("câmera negada: explica e deixa postar sem foto", async () => {
    mockTake.mockResolvedValueOnce({ status: "denied" });
    await render(<CreatePostScreen />);
    await fireEvent.press(await screen.findByRole("button", { name: "Tirar foto" }));
    expect(await screen.findByText(/Abrir os Ajustes/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("radio", { name: "De boa" }));
    await fireEvent.press(screen.getByRole("button", { name: "Postar" }));
    await waitFor(() => expect(mockCreatePost).toHaveBeenCalledWith("lua", 1, "", mockCoords, null));
  });
});

describe("story do estabelecimento", () => {
  it("exige foto e publica com a legenda", async () => {
    await render(<HouseStoryScreen />);
    await fireEvent.press(screen.getByRole("button", { name: "Publicar story" }));
    expect(mockPublish).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole("button", { name: "Da galeria" }));
    await screen.findByLabelText("Sua foto");
    await fireEvent.changeText(screen.getByLabelText("Legenda"), "Banda às 21h");
    await fireEvent.press(screen.getByRole("button", { name: "Publicar story" }));
    await waitFor(() => expect(mockPublish).toHaveBeenCalledWith("lua", mockPhoto, "Banda às 21h"));
    expect(mockRouter.back).toHaveBeenCalled();
  });
});

describe("cadastro do estabelecimento", () => {
  async function fillForm() {
    await fireEvent.changeText(screen.getByLabelText("Nome do local"), "Bar X");
    await fireEvent.press(screen.getByRole("radio", { name: "Bar" }));
    await fireEvent.changeText(screen.getByLabelText("Rua e número"), "Rua A, 10");
    await fireEvent.changeText(screen.getByLabelText("Bairro"), "Centro");
    await fireEvent.changeText(screen.getByLabelText("CNPJ"), "11222333000181");
    await fireEvent.press(screen.getByRole("button", { name: "Continuar" }));
  }

  it("não sai do primeiro passo com campos errados", async () => {
    await render(<RegisterVenueScreen />);
    await fireEvent.press(screen.getByRole("button", { name: "Continuar" }));
    expect(screen.getByText("Confira o CNPJ.")).toBeOnTheScreen();
    expect(mockGeocode).not.toHaveBeenCalled();
  });

  it("confirma o ponto no mapa, cadastra e vai para a mensalidade", async () => {
    await render(<RegisterVenueScreen />);
    await fillForm();
    await fireEvent.press(await screen.findByRole("button", { name: "Cadastrar meu local" }));
    await waitFor(() =>
      expect(mockRegister).toHaveBeenCalledWith(expect.objectContaining({ name: "Bar X", category: "bar", cnpj: "11222333000181" }), mockCoords),
    );
    expect(mockRouter.replace).toHaveBeenCalledWith({ pathname: "/estabelecimento/mensalidade/[venueId]", params: { venueId: "novo" } });
  });

  it("endereço não achado: só cadastra depois de mexer no mapa", async () => {
    mockGeocode.mockResolvedValueOnce(null);
    await render(<RegisterVenueScreen />);
    await fillForm();
    const register = await screen.findByRole("button", { name: "Cadastrar meu local" });
    await act(async () => mockMovePin({ latitude: -19.9191, longitude: -43.9386 })); // aviso da posição inicial
    await fireEvent.press(register);
    expect(mockRegister).not.toHaveBeenCalled();
    await act(async () => mockMovePin({ latitude: -19.95, longitude: -43.95 }));
    await fireEvent.press(register);
    await waitFor(() => expect(mockRegister).toHaveBeenCalledWith(expect.anything(), { latitude: -19.95, longitude: -43.95 }));
  });
});

describe("mensalidade", () => {
  it("atrasada: explica que o pagamento ainda não existe", async () => {
    mockVenue.activeUntil = "2020-01-01T00:00:00Z";
    await render(<SubscriptionScreen />);
    expect(await screen.findByText("Falta pouco para entrar no mapa")).toBeOnTheScreen();
    expect(screen.getByText(/pagamento pelo app ainda não está disponível/)).toBeOnTheScreen();
  });

  it("em dia: mostra até quando, na data de BH", async () => {
    mockVenue.activeUntil = "2099-01-21T01:00:00Z";
    await render(<SubscriptionScreen />);
    expect(await screen.findByText("Mensalidade em dia até 20/01/2099.")).toBeOnTheScreen();
  });
});
