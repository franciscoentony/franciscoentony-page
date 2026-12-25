/*
 * Tema do site: começa violeta e, 1s depois da entrada, vira o verde "doom"
 * (components/layers/DoomEntrance.tsx).
 *
 * O CSS troca pelos tokens (html[data-theme="doom"] em index.css). Os canvases
 * calculam a cor no JavaScript, então usam as funções daqui. O módulo não
 * depende do DOM: o Web Worker tem a sua própria cópia do estado.
 */
/** "off" é o cinza escuro das piscadas, antes de o verde "ligar". */
export type Theme = "violet" | "off" | "doom";

/** Matiz de #33a37e, a cor do tema doom. */
const DOOM_HUE = 160;
/** Matiz central do violeta original. */
const VIOLET_HUE = 250;

let current: Theme = "violet";
/** Só no doom: 0 = ainda cinza, 1 = verde cheio (o fade final). */
let power = 1;
const listeners = new Set<(theme: Theme, power: number) => void>();

export function getTheme(): Theme {
  return current;
}

/** Muda a cada passo do fade: use para saber quando redesenhar. */
export function getThemeKey() {
  return `${current}:${power}`;
}

export function setTheme(theme: Theme, level = 1) {
  if (theme === current && level === power) return;
  current = theme;
  power = level;
  if (typeof document !== "undefined") {
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.style.setProperty("--power", String(level));
  }
  listeners.forEach((listener) => listener(theme, level));
}

export function subscribeTheme(
  listener: (theme: Theme, power: number) => void,
) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Converte um matiz do tema violeta. No doom, a faixa violeta → rosa é
 * comprimida em volta do verde, para nenhuma borda continuar roxa.
 */
export function themeHue(hue: number): number {
  return current === "doom" ? DOOM_HUE + (hue - VIOLET_HUE) * 0.25 : hue;
}

/** #33a37e é bem menos saturado que o violeta. */
export function themeSaturation(saturation: number): number {
  if (current === "off") return 0;
  return current === "doom" ? saturation * 0.55 * power : saturation;
}

/** Desligado, tudo que era colorido escurece. */
export function themeLightness(lightness: number): number {
  if (current === "off") return lightness * 0.4;
  return current === "doom" ? lightness * (0.4 + 0.6 * power) : lightness;
}

const OFF_RGB = [70, 70, 74];

/** Cor "r, g, b" do violeta, ou a equivalente no tema atual. */
export function themeRgb(violet: string, doom: string): string {
  if (current === "violet") return violet;
  const level = current === "off" ? 0 : power;
  return doom
    .split(",")
    .map((value, i) =>
      Math.round(OFF_RGB[i] + (Number(value) - OFF_RGB[i]) * level),
    )
    .join(", ");
}
