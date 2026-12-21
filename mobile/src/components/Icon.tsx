import { SymbolView } from "expo-symbols";

import { colors } from "@/constants/theme";

// Um conjunto só de ícones de traço (SF Symbols no iPhone, Material no resto).
// Nada de emoji como ícone: foi o que dava "cara de app feito por IA".
const ICONS = {
  map: { ios: "map", android: "map", web: "map" },
  plus: { ios: "plus", android: "add", web: "add" },
  person: { ios: "person", android: "person", web: "person" },
  back: { ios: "chevron.left", android: "chevron_left", web: "chevron_left" },
  close: { ios: "xmark", android: "close", web: "close" },
  directions: { ios: "location.north.line", android: "near_me", web: "near_me" },
  camera: { ios: "camera", android: "photo_camera", web: "photo_camera" },
  clock: { ios: "clock", android: "schedule", web: "schedule" },
  lock: { ios: "lock", android: "lock", web: "lock" },
  check: { ios: "checkmark", android: "check", web: "check" },
  secret: { ios: "questionmark.circle", android: "help", web: "help" },
  pin: { ios: "mappin.and.ellipse", android: "location_on", web: "location_on" },
  pinFill: { ios: "mappin", android: "location_on", web: "location_on" },
  offline: { ios: "wifi.slash", android: "wifi_off", web: "wifi_off" },
  balada: { ios: "music.note", android: "music_note", web: "music_note" },
  bar: { ios: "wineglass", android: "wine_bar", web: "wine_bar" },
  boteco: { ios: "fork.knife", android: "restaurant", web: "restaurant" },
  pub: { ios: "mug", android: "sports_bar", web: "sports_bar" },
  show: { ios: "music.mic", android: "mic", web: "mic" },
  forward: { ios: "chevron.right", android: "chevron_right", web: "chevron_right" },
  more: { ios: "ellipsis", android: "more_horiz", web: "more_horiz" },
  edit: { ios: "pencil", android: "edit", web: "edit" },
  photo: { ios: "photo", android: "image", web: "image" },
  moon: { ios: "moon", android: "bedtime", web: "bedtime" },
} as const;

export type IconName = keyof typeof ICONS;

type IconProps = { name: IconName; size?: number; color?: string };

export function Icon({ name, size = 22, color = colors.text }: IconProps) {
  return <SymbolView name={ICONS[name]} size={size} tintColor={color} weight="medium" />;
}
