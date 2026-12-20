import { getCurrentCoordinates } from "@/services/location";

const mockRequest = jest.fn();
const mockGetPosition = jest.fn();
const mockGetLast = jest.fn();
jest.mock("expo-location", () => ({
  Accuracy: { High: 4 },
  requestForegroundPermissionsAsync: () => mockRequest(),
  getLastKnownPositionAsync: (...args: unknown[]) => mockGetLast(...args),
  getCurrentPositionAsync: (...args: unknown[]) => mockGetPosition(...args),
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockGetLast.mockResolvedValue(null);
});

describe("getCurrentCoordinates", () => {
  it("devolve as coordenadas quando o usuário permite", async () => {
    mockRequest.mockResolvedValue({ status: "granted" });
    mockGetPosition.mockResolvedValue({ coords: { latitude: -19.9, longitude: -43.9, accuracy: 5 } });
    expect(await getCurrentCoordinates()).toEqual({ ok: true, coords: { latitude: -19.9, longitude: -43.9 } });
  });

  it("usa na hora a posição recente e precisa, sem esperar o GPS", async () => {
    mockRequest.mockResolvedValue({ status: "granted" });
    mockGetLast.mockResolvedValue({ coords: { latitude: -19.8, longitude: -43.8, accuracy: 10 } });
    expect(await getCurrentCoordinates()).toEqual({ ok: true, coords: { latitude: -19.8, longitude: -43.8 } });
    expect(mockGetLast).toHaveBeenCalledWith({ maxAge: 30_000, requiredAccuracy: 50 });
    expect(mockGetPosition).not.toHaveBeenCalled();
  });

  it("se a posição guardada falhar, lê o GPS", async () => {
    mockRequest.mockResolvedValue({ status: "granted" });
    mockGetLast.mockRejectedValue(new Error("sem cache"));
    mockGetPosition.mockResolvedValue({ coords: { latitude: -19.9, longitude: -43.9, accuracy: 5 } });
    expect((await getCurrentCoordinates()).ok).toBe(true);
  });

  it("não tenta ler o GPS quando o usuário nega", async () => {
    mockRequest.mockResolvedValue({ status: "denied" });
    expect(await getCurrentCoordinates()).toEqual({ ok: false, reason: "denied" });
    expect(mockGetPosition).not.toHaveBeenCalled();
    expect(mockGetLast).not.toHaveBeenCalled();
  });

  it("GPS falhou → unavailable", async () => {
    mockRequest.mockResolvedValue({ status: "granted" });
    mockGetPosition.mockRejectedValue(new Error("timeout"));
    expect(await getCurrentCoordinates()).toEqual({ ok: false, reason: "unavailable" });
  });
});
