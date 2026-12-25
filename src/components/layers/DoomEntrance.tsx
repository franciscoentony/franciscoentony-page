import { useEffect, useSyncExternalStore } from "react";
import { useQuality } from "../../hooks/useQuality";
import { isIntroDone, subscribeIntro } from "../../lib/intro";
import { DOOM, createShake } from "../../lib/motion";
import { findPieces } from "../../lib/pieces";
import { getThemeKey, setTheme, type Theme } from "../../lib/theme";

/**
 * A "tomada de controle": quando a abertura chega ao planeta, a página treme e o violeta
 * apaga em cinza e "liga"
 * em verde, piscando. Acontece uma vez por carregamento. Com
 * reduced motion, a cor muda direto,
 * sem tremer nem piscar.
 */
export default function DoomEntrance() {
  const reducedMotion = useQuality().motion === "reduced";

  // Começa quando o planeta chega ao lugar
  const arrived = useSyncExternalStore(subscribeIntro, isIntroDone);

  useEffect(() => {
    if (!arrived || getThemeKey() === "doom:1") return;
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
      findPieces().forEach(({ element, rect }) => {
        const { keyframes, options } = createShake(rect.width);
        element.animate(keyframes, options);
      });
      powerOn();
    }, DOOM.delay);

    return () => {
      window.clearTimeout(startTimer);
      blinkTimers.forEach((timer) => window.clearTimeout(timer));
      delete document.documentElement.dataset.blinking;
    };
  }, [arrived, reducedMotion]);

  return null;
}
