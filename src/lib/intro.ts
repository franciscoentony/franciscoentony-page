/* Avisa quem espera a abertura (IntroWarp) chegar ao planeta. */
let done = false;
const listeners = new Set<() => void>();

export function isIntroDone() {
  return done;
}

export function finishIntro() {
  if (done) return;
  done = true;
  listeners.forEach((listener) => listener());
}

export function subscribeIntro(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Chegada do planeta: 0 = um ponto lá no fundo, 1 = no lugar. */
export const planetArrival = { value: 1 };
