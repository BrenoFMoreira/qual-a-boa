import { fireEvent, render, screen } from "@testing-library/react-native";

import { VenueCard } from "@/components/VenueCard";
import type { Venue } from "@/types/models";

const venue: Venue = {
  id: "v-test",
  name: "Bar do Teste",
  category: "bar",
  neighborhood: "Savassi",
  address: "Rua Teste, 1",
  latitude: 0,
  longitude: 0,
};

describe("VenueCard", () => {
  it("mostra nome, categoria, bairro, posts ativos e animação", async () => {
    await render(<VenueCard venue={venue} activePostCount={3} averageVibe={2.6} />);
    expect(screen.getByText("BAR DO TESTE")).toBeOnTheScreen();
    expect(screen.getByText("Bar · Savassi")).toBeOnTheScreen();
    expect(screen.getByText("BOMBANDO · 3 POSTS")).toBeOnTheScreen();
    expect(screen.getByLabelText("Bombando")).toBeOnTheScreen();
  });

  it("mostra 'Parado por enquanto' quando não há posts ativos", async () => {
    await render(<VenueCard venue={venue} activePostCount={0} averageVibe={null} />);
    expect(screen.getByText("PARADO POR ENQUANTO")).toBeOnTheScreen();
  });

  it("avisa o pai quando é tocado", async () => {
    const handlePress = jest.fn();
    await render(<VenueCard venue={venue} activePostCount={1} averageVibe={1} onPress={handlePress} />);
    await fireEvent.press(screen.getByRole("button", { name: "Ver detalhes de Bar do Teste" }));
    expect(handlePress).toHaveBeenCalledTimes(1);
  });

  it("mostra o aviso de horário quando o local tem horário cadastrado", async () => {
    jest.useFakeTimers({ now: new Date("2026-12-18T23:35:00-03:00") }); // sexta 23h35 em BH
    const withHours: Venue = {
      ...venue,
      hours: [{ weekday: 5, opensAt: "17:00", closesAt: "00:00" }],
    };
    await render(<VenueCard venue={withHours} activePostCount={2} averageVibe={3} />);
    expect(screen.getByText("Fecha em 25 min (às 00:00)")).toBeOnTheScreen();
    jest.useRealTimers();
  });

  it("mostra a posição com dois dígitos, como num pôster", async () => {
    await render(<VenueCard venue={venue} position={1} activePostCount={2} averageVibe={2} />);
    expect(screen.getByText("01")).toBeOnTheScreen();
  });

  it("sem horário cadastrado não mostra aviso", async () => {
    await render(<VenueCard venue={venue} activePostCount={0} averageVibe={null} />);
    expect(screen.queryByText(/Aberto|Fechado|Fecha em/)).toBeNull();
  });
});
