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
    expect(screen.getByText("Bar do Teste")).toBeOnTheScreen();
    expect(screen.getByText("Bar · Savassi")).toBeOnTheScreen();
    expect(screen.getByText("3 posts nas últimas 2h")).toBeOnTheScreen();
    expect(screen.getByText("Bombando")).toBeOnTheScreen();
  });

  it("mostra 'Parado por enquanto' quando não há posts ativos", async () => {
    await render(<VenueCard venue={venue} activePostCount={0} averageVibe={null} />);
    expect(screen.getByText("Parado por enquanto")).toBeOnTheScreen();
  });

  it("avisa o pai quando é tocado", async () => {
    const handlePress = jest.fn();
    await render(<VenueCard venue={venue} activePostCount={1} averageVibe={1} onPress={handlePress} />);
    await fireEvent.press(screen.getByRole("button", { name: "Ver detalhes de Bar do Teste" }));
    expect(handlePress).toHaveBeenCalledTimes(1);
  });
});
