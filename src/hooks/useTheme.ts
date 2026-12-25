import { useSyncExternalStore } from "react";
import { getThemeKey, subscribeTheme } from "../lib/theme";

/** Tema atual (muda também a cada passo do fade). Use nas dependências de quem desenha um canvas uma vez só. */
export function useTheme() {
  return useSyncExternalStore(subscribeTheme, getThemeKey);
}
