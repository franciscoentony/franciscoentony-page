import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { intro } from "../../content/ui";
import { useQuality } from "../../hooks/useQuality";
import { finishIntro, planetArrival } from "../../lib/intro";
import { INTRO_WARP, MAX_DPR, clamp, smoothstep } from "../../lib/motion";

interface Star {
  /** Posição no espaço, com o centro da tela em (0, 0). */
  x: number;
  y: number;
  /** Distância: 1 = longe, perto de 0 = passando pela câmera. */
  z: number;
}

function createStar(z = Math.random()): Star {
  return { x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z };
}

/** Velocidade (unidades de z por segundo): arranca, dispara e freia. */
function getSpeed(t: number): number {
  const { minSpeed, maxSpeed, accelerateUntil, brakeFrom } = INTRO_WARP;
  const up = smoothstep(clamp(t / accelerateUntil));
  const down = smoothstep(clamp((t - brakeFrom) / (1 - brakeFrom)));
  return minSpeed + (maxSpeed - minSpeed) * up * (1 - down);
}

/** O texto, o menu e o resto do site surgem juntos, num fade só. */
function revealSite() {
  document
    .querySelectorAll(
      "header, footer, #universe .text-trigger, [data-intro-late], main > :not(#universe)",
    )
    .forEach((element) =>
      element.animate([{ opacity: 0 }, {}], {
        duration: INTRO_WARP.revealDuration,
        easing: "cubic-bezier(0.4, 0, 0.2, 1)",
      }),
    );
}

type Phase = "title" | "travel" | "reveal" | "done";

/**
 * Abertura em um plano só: a frase, a viagem pelas estrelas, o planeta que
 * vem lá do fundo até o seu lugar e, com ele quase parado, o resto do site.
 * Uma vez por carregamento. Clique ou tecla pula. Com reduced motion, não há.
 */
export default function IntroWarp() {
  const reducedMotion = useQuality().motion === "reduced";
  const [phase, setPhase] = useState<Phase>("title");
  const [planetStarted, setPlanetStarted] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const active = !reducedMotion && phase !== "done";

  useEffect(() => {
    if (!active) finishIntro();
  }, [active]);

  // O que fica escondido em cada momento (index.css, data-intro). Antes do
  // paint, para o site não piscar
  const hidden = active && phase !== "reveal";
  useLayoutEffect(() => {
    if (!hidden) return;
    const root = document.documentElement;
    root.dataset.intro = planetStarted ? "" : "hold";
    if (!planetStarted) planetArrival.value = 0;
    return () => {
      delete root.dataset.intro;
    };
  }, [hidden, planetStarted]);

  useLayoutEffect(() => {
    if (active && phase === "reveal") revealSite();
  }, [active, phase]);

  // Fases: frase → viagem → o site surge → fim
  useEffect(() => {
    if (!active) return;
    const { titleDuration, revealAt, revealDuration } = INTRO_WARP;
    const next: Phase =
      phase === "title" ? "travel" : phase === "travel" ? "reveal" : "done";
    const wait = {
      title: titleDuration,
      travel: revealAt,
      reveal: revealDuration,
      done: 0,
    }[phase];
    const timer = window.setTimeout(() => setPhase(next), wait);
    function skip() {
      setPlanetStarted(true);
      planetArrival.value = 1;
      finishIntro();
      setPhase("reveal");
    }
    if (phase !== "reveal") {
      window.addEventListener("pointerdown", skip);
      window.addEventListener("keydown", skip);
    }
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pointerdown", skip);
      window.removeEventListener("keydown", skip);
    };
  }, [active, phase]);

  // A página não rola por baixo da viagem
  useEffect(() => {
    if (!active) return;
    const root = document.documentElement;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = "";
    };
  }, [active]);

  // Estrelas e planeta: um relógio só, do começo da viagem ao fim
  const travelStart = useRef(0);
  const skipped = useRef(false);
  useEffect(() => {
    if (phase === "travel") travelStart.current = performance.now();
    if (phase === "reveal" && planetArrival.value === 1) skipped.current = true;
  }, [phase]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!active || !canvas || !ctx) return;

    let width = 0;
    let height = 0;
    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas!.width = Math.round(width * dpr);
      canvas!.height = Math.round(height * dpr);
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);

    const tokens = getComputedStyle(document.documentElement);
    const colors = [
      tokens.getPropertyValue("--color-paper"),
      tokens.getPropertyValue("--color-accent-soft"),
    ];
    const count = Math.round(
      (window.innerWidth * window.innerHeight) / INTRO_WARP.areaPerStar,
    );
    const stars = Array.from({ length: count }, () => createStar());

    let started = false;
    let last = performance.now();
    let frame = requestAnimationFrame(function draw(now) {
      const { duration, planetAt, planetDuration, brakeFrom } = INTRO_WARP;
      const elapsedTravel = travelStart.current ? now - travelStart.current : 0;
      const t = clamp(elapsedTravel / duration);
      const speed = getSpeed(t);
      const elapsed = Math.min(now - last, 50) / 1000;
      last = now;

      if (elapsedTravel >= planetAt && !skipped.current) {
        if (!started) {
          started = true;
          setPlanetStarted(true);
        }
        const arrival = clamp((elapsedTravel - planetAt) / planetDuration);
        planetArrival.value = smoothstep(arrival);
        // Chegou: começa a troca de tema (DoomEntrance)
        if (arrival === 1) finishIntro();
      }

      // Os rastros somem enquanto a viagem freia
      const fade = skipped.current
        ? 0
        : 1 - smoothstep(clamp((t - brakeFrom) / (1 - brakeFrom)));
      ctx.clearRect(0, 0, width, height);
      ctx.lineCap = "round";
      const focal = Math.max(width, height) * 0.25;

      stars.forEach((star, index) => {
        star.z -= speed * elapsed;
        if (star.z <= 0.02) Object.assign(star, createStar(1));
        // O rastro vai de onde a estrela estava até onde está
        const tail = star.z + speed * INTRO_WARP.trail;
        const near = 1 - Math.min(star.z, 1);
        ctx.globalAlpha = clamp(near * 1.4) * fade;
        ctx.strokeStyle = colors[index % 4 === 0 ? 1 : 0];
        ctx.lineWidth = 0.4 + near * 1.6;
        ctx.beginPath();
        ctx.moveTo(
          width / 2 + (star.x / star.z) * focal,
          height / 2 + (star.y / star.z) * focal,
        );
        ctx.lineTo(
          width / 2 + (star.x / tail) * focal,
          height / 2 + (star.y / tail) * focal,
        );
        ctx.stroke();
      });

      frame = requestAnimationFrame(draw);
    });

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      planetArrival.value = 1;
    };
  }, [active]);

  if (!active) return null;

  return (
    <div aria-hidden="true">
      {/* Atrás do conteúdo (como o fundo de estrelas): o planeta tapa os rastros */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none fixed inset-0 -z-10 size-full"
      />
      {phase === "title" && (
        <p
          className="pointer-events-none fixed inset-0 z-90 grid animate-intro-title place-items-center pr-6 pl-[calc(1.5rem+var(--text-warp-title--letter-spacing))] text-center text-warp-title text-balance text-paper uppercase"
          style={{ animationDuration: `${INTRO_WARP.titleDuration}ms` }}
        >
          {intro.title}
        </p>
      )}
    </div>
  );
}
