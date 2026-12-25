import { useEffect } from "react";
import { useQuality } from "../../hooks/useQuality";
import { DOOM, createShake } from "../../lib/motion";
import { getThemeKey, setTheme, type Theme } from "../../lib/theme";

/** As peças que balançam, cada uma por si. */
const SHAKABLE = [
  "[data-shake]",
  "header :is(a, button)",
  "main :is(h1, h2, h3, p, li, a, button, img, canvas)",
  "footer :is(p, a)",
].join(",");

/**
 * Só as peças mais internas (um bloco com peças dentro não treme junto, senão
 * viraria um bloco só) e só as que estão na tela.
 */
function findShakable() {
  return Array.from(document.querySelectorAll(SHAKABLE)).flatMap((element) => {
    if (element.querySelector(SHAKABLE)) return [];
    const rect = element.getBoundingClientRect();
    const onScreen =
      rect.width > 0 && rect.bottom > 0 && rect.top < window.innerHeight;
    return onScreen ? [{ element, width: rect.width }] : [];
  });
}

/**
 * A "tomada de controle": 1s depois da entrada, a página treme e o violeta
 * apaga em cinza e "liga"
 * em verde, piscando. Acontece uma vez por carregamento. Com
 * reduced motion, a cor muda direto,
 * sem tremer nem piscar.
 */
export default function DoomEntrance() {
  const reducedMotion = useQuality().motion === "reduced";

  useEffect(() => {
    if (getThemeKey() === "doom:1") return;
    const blinkTimers: number[] = [];

    /** Apaga, falha em verde algumas vezes e, na última, liga em fade. */
    function powerOn() {
      const { blinkStart, blinks, blinkOn, blinkOff } = DOOM;
      const { fadeDuration, fadeSteps } = DOOM;
      const at = (time: number, theme: Theme, level?: number) =>
        blinkTimers.push(window.setTimeout(() => setTheme(theme, level), time));
      // Enquanto pisca, o começo do título acompanha o verde (index.css)
      const root = document.documentElement;
      blinkTimers.push(
        window.setTimeout(() => (root.dataset.blinking = ""), blinkStart),
      );
      for (let i = 0; i < blinks; i++) {
        const start = blinkStart + i * (blinkOn + blinkOff);
        at(start, "off");
        at(start + blinkOff, "doom");
      }
      const end = blinkStart + blinks * (blinkOn + blinkOff);
      at(end, "off");
      // Acabaram as piscadas: no fade, o título volta para o branco
      blinkTimers.push(
        window.setTimeout(() => delete root.dataset.blinking, end),
      );
      for (let step = 0; step <= fadeSteps; step++) {
        const time = end + blinkOff + (step * fadeDuration) / fadeSteps;
        at(time, "doom", step / fadeSteps);
      }
    }

    const startTimer = window.setTimeout(() => {
      if (reducedMotion) {
        setTheme("doom");
        return;
      }
      // Web Animations: não briga com o fade de entrada (animation do CSS)
      findShakable().forEach(({ element, width }) => {
        const { keyframes, options } = createShake(width);
        element.animate(keyframes, options);
      });
      powerOn();
    }, DOOM.delay);

    return () => {
      window.clearTimeout(startTimer);
      blinkTimers.forEach((timer) => window.clearTimeout(timer));
      delete document.documentElement.dataset.blinking;
    };
  }, [reducedMotion]);

  return null;
}
