/* Cartes sur lesquelles la neige, les pétales ou les feuilles se posent.
   Références faibles : une carte retirée de la page peut être libérée de la mémoire. */
class Surfaces {
  #liens = new Map();
  #n = 0;
  add(carte) {
    for (const vue of this) if (vue === carte) return this;
    this.#liens.set(this.#n++, new WeakRef(carte));
    return this;
  }
  delete(carte) {
    for (const [k, lien] of this.#liens) if (lien.deref() === carte) return this.#liens.delete(k);
    return false;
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
