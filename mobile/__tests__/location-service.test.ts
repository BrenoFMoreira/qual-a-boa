import { getCurrentCoordinates } from "@/services/location";

const mockRequest = jest.fn();
const mockGetPosition = jest.fn();
jest.mock("expo-location", () => ({
  Accuracy: { High: 4 },
  requestForegroundPermissionsAsync: () => mockRequest(),
  getCurrentPositionAsync: (...args: unknown[]) => mockGetPosition(...args),
}));

beforeEach(() => jest.clearAllMocks());

describe("getCurrentCoordinates", () => {
  it("devolve as coordenadas quando o usuário permite", async () => {
    mockRequest.mockResolvedValue({ status: "granted" });
    mockGetPosition.mockResolvedValue({ coords: { latitude: -19.9, longitude: -43.9, accuracy: 5 } });
    expect(await getCurrentCoordinates()).toEqual({ ok: true, coords: { latitude: -19.9, longitude: -43.9 } });
  });

  it("não tenta ler o GPS quando o usuário nega", async () => {
    mockRequest.mockResolvedValue({ status: "denied" });
    expect(await getCurrentCoordinates()).toEqual({ ok: false, reason: "denied" });
    expect(mockGetPosition).not.toHaveBeenCalled();
  });

  it("GPS falhou → unavailable", async () => {
    mockRequest.mockResolvedValue({ status: "granted" });
    mockGetPosition.mockRejectedValue(new Error("timeout"));
    expect(await getCurrentCoordinates()).toEqual({ ok: false, reason: "unavailable" });
  });
});
