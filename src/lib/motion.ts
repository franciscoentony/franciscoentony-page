/*
 * Constantes e funções de animação do redesign v3.
 * Os números vêm do HANDOFF (seção 4). Se o designer mudar algum valor,
 * altere aqui e todos os componentes acompanham.
 */

// ---------- Funções matemáticas pequenas ----------

/** Limita um número entre min e max (por padrão, entre 0 e 1). */
export function clamp(value: number, min = 0, max = 1): number {
  return Math.max(min, Math.min(max, value));
}

/** Interpolação linear: vai de "a" até "b" conforme t (0 a 1). */
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Suaviza o início e o fim de uma transição (t de 0 a 1). */
export function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

/**
 * Progresso de rolagem de um elemento alto com conteúdo "sticky".
 * 0 = topo do elemento chegou no topo da tela; 1 = fim do elemento.
 * Fórmula do HANDOFF: p = clamp(-rect.top / (rect.height - vh))
 */
export function getScrollProgress(element: HTMLElement): number {
  const rect = element.getBoundingClientRect();
  const scrollableHeight = rect.height - window.innerHeight;
  if (scrollableHeight <= 0) return 0;
  return clamp(-rect.top / scrollableHeight);
}

// ---------- Geral ----------

/** Easing padrão, igual ao token --ease-smooth do CSS. */
export const EASE = "cubic-bezier(0.2, 0.7, 0.2, 1)";

/** Densidade de pixels máxima dos canvases (D9). */
export const MAX_DPR = 2;

/** Canvases ASCII redesenham a cerca de 30fps (1000ms / 30 ≈ 33ms). */
export const ASCII_FRAME_INTERVAL = 33;

/** Rampa de caracteres do mais escuro para o mais claro. */
export const ASCII_RAMP = " .,:;-=+*#%@";

// ---------- Revelação ao entrar (.rv) ----------

export const REVEAL = {
  threshold: 0.15,
  stepDelay: 80, // ms entre .d1, .d2, .d3, .d4
};

// ---------- Entrada "doom" (tremor + troca de violeta para verde) ----------

export const DOOM = {
  delay: 0, // ms depois de o planeta chegar (fim da abertura)
  shakeDuration: 2000, // ms
  shakePeak: 0.5, // em que ponto do tremor (0 a 1) a força é máxima
  blinkStart: 800, // ms depois do começo do tremor: pisca no ápice
  // O violeta apaga (cinza), o verde pisca 3 vezes, rápido, e fica. Não passe de 3 piscadas
  // (WCAG 2.3.1: risco para quem tem fotossensibilidade)
  blinks: 3,
  blinkOn: 60, // ms em verde
  blinkOff: 70, // ms apagado, em cinza
  fadeDuration: 900, // ms do fade final, do cinza ao verde
  fadeSteps: 15,
};

/** Força do tremor em t (0 a 1): cresce devagar, chega no ápice e some. */
function shakeEnvelope(t: number): number {
  const peak = DOOM.shakePeak;
  if (t <= peak) return smoothstep(t / peak) ** 1.6;
  return (1 - smoothstep((t - peak) / (1 - peak))) ** 1.3;
}

const between = (min: number, max: number) => min + Math.random() * (max - min);

/**
 * Tremor de UM elemento: uma oscilação que segue o shakeEnvelope, com
 * direção, força e ritmo sorteados. Assim todos balançam ao mesmo tempo, mas cada
 * um do seu jeito. Elementos largos giram menos (a ponta andaria demais).
 */
export function createShake(width: number) {
  const steps = 100;
  const x = between(4, 8) * (Math.random() < 0.5 ? -1 : 1);
  const y = between(2, 5) * (Math.random() < 0.5 ? -1 : 1);
  const tilt =
    Math.min(3.5, 280 / Math.max(width, 1)) * (Math.random() < 0.5 ? -1 : 1);
  // Pulso de tamanho: cresce e encolhe. Peças largas pulsam menos
  const zoom =
    Math.min(0.04, 10 / Math.max(width, 1)) * (Math.random() < 0.5 ? -1 : 1);
  const turnsX = between(10, 14);
  const turnsY = between(10, 15);

  const keyframes = Array.from({ length: steps + 1 }, (_, index) => {
    const t = index / steps;
    const force = shakeEnvelope(t);
    const wave = (turns: number) => Math.sin(t * turns * Math.PI * 2) * force;
    return {
      transform: `translate(${x * wave(turnsX)}px, ${y * wave(turnsY)}px) rotate(${tilt * wave(turnsX * 0.8)}deg) scale(${1 + zoom * wave(turnsY * 0.7)})`,
    };
  });

  return {
    keyframes,
    options: {
      // Quase a mesma duração em todos, para o ápice acontecer junto
      duration: DOOM.shakeDuration + between(-60, 60),
      delay: between(0, 40),
      // Soma com o transform que o elemento já tiver
      composite: "add" as const,
    },
  };
}

// ---------- Abertura: viagem pelas estrelas ----------

export const INTRO_WARP = {
  titleDuration: 3200, // ms com a frase na tela, antes de partir
  duration: 3200, // ms de viagem até as estrelas pararem
  planetAt: 1300, // ms de viagem em que o planeta aparece lá no fundo
  planetDuration: 3000, // ms até ele chegar ao lugar
  revealAt: 3300, // ms de viagem em que o texto e o menu começam a surgir
  revealDuration: 1800,
  areaPerStar: 3200, // 1 estrela a cada 3200px² de tela
  minSpeed: 0.06, // profundidade por segundo, parado na frase
  maxSpeed: 1.2,
  accelerateUntil: 0.55, // fração da viagem em que chega à velocidade máxima
  brakeFrom: 0.6, // fração em que começa a frear
  trail: 0.09, // segundos de rastro
};

// ---------- Navbar ----------

export const NAVBAR = {
  hideAfter: 200, // px rolados antes de esconder ao descer
};

// ---------- Contadores ----------

export const COUNTER = {
  duration: 1400,
  threshold: 0.6,
};

// ---------- Fundo de estrelas ----------

export const STARS = {
  areaPerStar: 4200, // 1 estrela a cada 4200px² de tela
  wrapScreens: 3, // as estrelas ocupam 3 alturas de tela
  parallax: 0.35, // quanto a rolagem move cada camada
  mouseShift: -12, // deslocamento em x pelo mouse (px)
  approachDepth: 0.55, // força do parallax na chegada ao planeta (0 a 1)
  sizeBase: 0.7,
  sizeDepth: 1.9,
  haloDepth: 0.6, // estrelas mais próximas que isso ganham halo
  sparkChance: 0.02, // 2% das estrelas têm uma cruz
  color: "235, 230, 255", // r, g, b
  haloColor: "200, 185, 255",
  nearColor: "240, 236, 255",
  sparkColor: "220, 210, 255",
};

// ---------- Universe (planeta + capítulos), HANDOFF §4 ----------

export const UNIVERSE = {
  heroFadeEnd: 0.12, // headline e CTAs somem entre p 0 e 0.12
  heroShift: 60, // px que a headline sobe enquanto some
  hintFadeEnd: 0.04, // "Role para explorar" some até p 0.04
  chapterFade: 0.05, // duração do fade de entrada/saída de cada capítulo
  chapterShift: 30, // px de translateY dos capítulos
  /** Janelas [entrada, saída] de cada capítulo, em progresso. */
  chapterWindows: [
    [0.24, 0.44],
    [0.52, 0.7],
    [0.76, 0.92],
  ],
  /**
   * Trajetória do planeta: [progresso, x, y, raio].
   * x e y são relativos à tela; raio é relativo ao menor lado da tela.
   */
  path: [
    [0, 0.5, 0.9, 0.24],
    [0.18, 0.5, 0.52, 0.25],
    [0.3, 0.7, 0.5, 0.24],
    [0.44, 0.7, 0.5, 0.24],
    [0.56, 0.3, 0.5, 0.24],
    [0.68, 0.3, 0.5, 0.24],
    [0.8, 0.5, 0.42, 0.34],
    [1, 0.5, 0.42, 0.4],
  ],
  mobileRadiusScale: 1.25,
  /**
   * Eixo do planeta: [progresso, roll, elevação], em radianos. roll deita o
   * anel para os lados; elevação inclina para a frente (0 = anel de perfil,
   * negativo = visto de baixo, perto de 1 = visto de cima).
   */
  axis: [
    [0, -0.22, 0.3],
    [0.32, 0.5, 0.6],
    [0.6, -0.6, -0.4],
    // No 3º capítulo o texto fica embaixo: anel fino, para não passar por ele
    [0.78, 0.15, 0.3],
    [0.9, 0.2, 0.36],
    [1, 0.45, 1.1],
  ],
  dissolveStart: 0.88, // a partir daqui o planeta se desfaz
  warpStart: 0.9, // a partir daqui as estrelas viram "velocidade da luz"
  warpEnd: 0.995, // warp zera aqui
  warpStrength: 0.5,
};

/**
 * Intensidade do efeito "velocidade da luz" (0 a 1), compartilhada entre
 * a seção Universe (que calcula) e o fundo de estrelas (que desenha).
 * É um objeto simples para não causar re-render a cada scroll.
 */
export const warpState = { value: 0 };

/** Calcula o warp a partir do progresso da seção Universe. */
export function getWarp(progress: number): number {
  if (progress >= UNIVERSE.warpEnd) return 0;
  const t = clamp((progress - UNIVERSE.warpStart) / (1 - UNIVERSE.warpStart));
  return smoothstep(t) * UNIVERSE.warpStrength;
}

// ---------- Card holográfico ----------

export const HOLO = {
  tiltX: 14, // graus máximos de rotação no eixo X
  tiltY: 18, // graus máximos de rotação no eixo Y
};

// ---------- Player 1 ----------

export const PORTRAIT = {
  revealThreshold: 0.55, // moldura 55% visível
  revealDelay: 1100, // ms de espera antes da foto aparecer
};

export const WORDS = {
  startAt: 0.85, // a revelação começa quando o topo do texto passa de 85% da tela
  extra: 0.35, // altura extra (em telas) para terminar a revelação
};

// ---------- Timeline da experiência ----------

export const TIMELINE = {
  activeLine: 0.6, // checkpoint acende quando passa de 60% da tela
};

// ---------- Esfera de skills ----------

export const SPHERE = {
  radius: 0.42, // relativo ao menor lado do container
  baseVelX: 0.0012,
  baseVelY: 0.0035,
  dragSpeed: 0.0009,
};

// ---------- Campo ASCII do contato ----------

export const FIELD = {
  cellWidth: 11,
  cellHeight: 16,
  cursorRadius: 340,
};

// ---------- Cursor custom ----------

/** Cursor foguete (docs/redesign/SPEC-CURSOR-FOGUETE.md). Fatores por quadro de 16ms. */
export const CURSOR = {
  ringFollow: 0.16, // lerp da órbita seguindo o nariz
  /** Hotspot = nariz do foguete, em px dentro do SVG de 24×24. */
  noseX: 12,
  noseY: 1.5,
  /** Distância do nariz até o bocal (de onde sai a exaustão), em px. */
  tailDistance: 18,
  /** Pose parada: nariz para cima e para a esquerda, como a seta do sistema. */
  restAngle: -45,
  velocitySmoothing: 0.25, // EMA da velocidade
  turnMinSpeed: 2, // px/quadro: abaixo disso o foguete não gira
  turnFactor: 0.82, // k = 1 - 0.82^(dt/16) ao virar para o rumo
  restDelay: 250, // ms parado antes de voltar à pose
  restFactor: 0.94, // k = 1 - 0.94^(dt/16) ao voltar à pose (~0,8s)
  flameMinSpeed: 6, // px/quadro: abaixo disso, sem chama
  particleDecay: 0.035, // vida perdida por quadro (~0,5s)
  flameSpread: 18, // ± graus de espalhamento da exaustão
  flameJitter: 1.5, // ± px na origem
  boostCone: 70, // graus do cone da rajada do clique
  linkScale: 1.1, // foguete sobre links e botões
  pressedScale: 0.9, // no pointerdown
  pressedLinkScale: 0.99, // no pointerdown sobre link
  pressedRingScale: 0.82,
  scaleTau: 60, // ms: volta da escala em ~200ms
};

/**
 * Roda `callback` logo depois do próximo paint (PERF-PLAN A10).
 * Útil em cliques: o navegador mostra a resposta visual primeiro (INP menor)
 * e o trabalho extra (toast, partículas, área de transferência) vem depois.
 */
export function afterNextPaint(callback: () => void) {
  requestAnimationFrame(() => setTimeout(callback, 0));
}

// ---------- Suavização do scroll (feedback do Entony, estilo Apple) ----------

export const SCROLL_SMOOTHING = {
  /** Constante de tempo do amortecimento (ms): quanto maior, mais "macio". */
  tau: 140,
  /** O mesmo, em telas de toque. */
  touchTau: 50,
  /** Diferença abaixo da qual o valor exibido é considerado assentado. */
  epsilon: 0.0005,
};

/** Textos disparados (hero e capítulos): duração e atraso entre título e subtítulo. */
export const TEXT_TRIGGER = {
  /** Folga nas bordas das janelas, para o texto não piscar no limite. */
  hysteresis: 0.008,
};
