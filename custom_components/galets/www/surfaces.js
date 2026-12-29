/* Cartes sur lesquelles la neige, les pétales ou les feuilles se posent.
   Références faibles : une carte retirée de la page peut être libérée de la mémoire. */
class Surfaces {
  #liens = new Map();
  #cles = new WeakMap();
  #n = 0;
  add(carte) {
    if (this.#liens.has(this.#cles.get(carte))) return this;
    this.#cles.set(carte, ++this.#n);
    this.#liens.set(this.#n, new WeakRef(carte));
    return this;
  }
  delete(carte) {
    return this.#liens.delete(this.#cles.get(carte));
  }
  *[Symbol.iterator]() {
    for (const [k, lien] of this.#liens) {
      const carte = lien.deref();
      if (carte) yield carte;
      else this.#liens.delete(k);
    }
  }
}
window.galetsSurfaces ??= new Surfaces();
