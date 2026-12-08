declare global {
  interface Window { hideSplash?: () => void }
}

/** Some com a tela de abertura definida no index.html (pode ser chamada mais de uma vez). */
export function hideSplash() {
  window.hideSplash?.();
}
