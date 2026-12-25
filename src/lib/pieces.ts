/* As peças da tela que se mexem uma a uma (usadas no tremor). */
const PIECES = [
  "[data-shake]",
  "header :is(a, button)",
  "main :is(h1, h2, h3, p, li, a, button, img, canvas)",
  "footer :is(p, a)",
].join(",");

/**
 * Só as peças mais internas (um bloco com peças dentro viraria um bloco só)
 * e só as que estão na tela.
 */
export function findPieces() {
  return Array.from(document.querySelectorAll(PIECES)).flatMap((element) => {
    if (element.querySelector(PIECES)) return [];
    const rect = element.getBoundingClientRect();
    const onScreen =
      rect.width > 0 && rect.bottom > 0 && rect.top < window.innerHeight;
    return onScreen ? [{ element, rect }] : [];
  });
}
