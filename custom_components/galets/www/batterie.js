/* Galets : batterie d'un appareil, avec icône animée pendant la charge. Aucune dépendance. */
import { tr } from "./langue.js";
import { vide } from "./vide.js";
(() => {
  const CSS = `
    [hidden]{display:none!important}
    ha-card{display:flex;align-items:center;gap:14px;padding:12px 18px;border-radius:28px 14px;cursor:pointer}
    svg{width:64px;height:34px;flex:none;overflow:visible}
    .coque{fill:none;stroke:var(--primary-text-color);stroke-width:2.5;opacity:.75}
    .bout{fill:var(--primary-text-color);opacity:.75}
    .niveau{fill:var(--c);transform-box:fill-box;transform-origin:left;transition:transform .8s}
    .flux,.eclair{display:none}
    .charge .flux{display:block;fill:#fff;opacity:.35;animation:coule 1.6s linear infinite}
    .charge .eclair{display:block;fill:#ffd54a;stroke:#5a3b00;stroke-width:1;transform-origin:29px 17px;animation:eclair 1.1s ease-in-out infinite}
    .faible svg{animation:alerte 1.2s ease-in-out infinite}
    .t{flex:1;min-width:0}
    .n{font-weight:700;font-size:15px}
    .e{font-size:13px;color:var(--secondary-text-color)}
    .p{font-size:28px;font-weight:700;font-variant-numeric:tabular-nums}
    @keyframes coule{from{transform:translateX(-14px)}to{transform:translateX(52px)}}
    @keyframes eclair{50%{transform:scale(1.25)}}
    @keyframes alerte{50%{opacity:.35}}
    @media (prefers-reduced-motion:reduce){*{animation:none!important}}`;
  const ETATS = { charging: tr("En charge"), discharging: tr("Sur batterie"), full: tr("Chargée, branchée"), not_charging: tr("Branchée, sans charger") };

  /* sans réglage : la batterie d'une tablette ou d'un téléphone (avec son état de charge) en priorité */
  const trouver = (hass) => {
    const toutes = Object.keys(hass.states).filter((id) => id.startsWith("sensor.") && hass.states[id].attributes.device_class === "battery").sort();
    const etatDe = (id) => [id.replace(/_level$/, "_state"), id + "_state"].find((e) => e !== id && hass.states[e]);
    const niveau = toutes.find(etatDe) ?? toutes[0];
    return niveau ? { niveau, etat: etatDe(niveau) } : {};
  };

  class GaletsBatterie extends HTMLElement {
    static getStubConfig() { return {}; }
    static getConfigForm() {
      return {
        schema: [
          { name: "niveau", selector: { entity: { domain: "sensor", device_class: "battery" } } },
          { name: "etat", selector: { entity: { domain: ["sensor", "binary_sensor"] } } },
          { name: "name", selector: { text: {} } },
        ],
        computeLabel: (s) => ({ niveau: tr("Niveau de batterie"), etat: tr("État de charge"), name: tr("Nom") })[s.name],
      };
    }
    setConfig(config) {
      this.config = config;
      this._trouve = null;
      const r = this.shadowRoot || this.attachShadow({ mode: "open" });
      r.innerHTML = `<style>${CSS}</style><ha-card>
        <svg viewBox="0 0 62 34" aria-hidden="true"><defs><clipPath id="c"><rect class="clip" x="5" y="5" width="48" height="24" rx="5"/></clipPath></defs>
          <rect class="niveau" x="5" y="5" width="48" height="24" rx="5"/>
          <g class="dedans" clip-path="url(#c)"><path class="flux" d="M0 5h9l-5 24h-9z"/></g>
          <rect class="coque" x="1.5" y="1.5" width="55" height="31" rx="9"/><rect class="bout" x="58" y="11" width="4" height="12" rx="2"/>
          <path class="eclair" d="M32 4 20 19h8l-3 11 13-16h-8z"/></svg>
        <div class="t"><div class="n"></div><div class="e"></div></div><div class="p"></div></ha-card>`;
      r.querySelector(".n").textContent = config.name || tr("Batterie");
      (window.galetsSurfaces ??= new Set()).add(this); // effets de saison (neige…)
      r.querySelector("ha-card").addEventListener("click", () =>
        this.dispatchEvent(new CustomEvent("hass-more-info", { bubbles: true, composed: true, detail: { entityId: this._trouve?.niveau } })));
    }
    set hass(hass) {
      const r = this.shadowRoot;
      if (!this._trouve?.niveau) this._trouve = this.config.niveau ? { niveau: this.config.niveau, etat: this.config.etat } : trouver(hass);
      const { niveau, etat } = this._trouve;
      r.querySelector("ha-card:not(.galets-vide)").hidden = !niveau;
      vide(this, niveau ? "" : tr("Aucune batterie dans la maison pour l’instant."));
      if (!niveau) return;
      if (!this.config.name) r.querySelector(".n").textContent = hass.states[niveau]?.attributes.friendly_name ?? tr("Batterie");
      const n = Number(hass.states[niveau]?.state), ok = !Number.isNaN(n);
      const s = hass.states[etat]?.state;
      const charge = s === "charging" || s === "on";
      const faible = ok && n <= 20 && !charge;
      const carte = r.querySelector("ha-card");
      carte.classList.toggle("charge", charge);
      carte.classList.toggle("faible", faible);
      carte.style.setProperty("--c", !ok ? "#888" : n <= 20 ? "#e5484d" : n <= 40 ? "#f0a030" : "#2fbf71");
      const part = ok ? Math.max(0, Math.min(100, n)) / 100 : 0;
      r.querySelector(".niveau").style.transform = `scaleX(${part})`;
      r.querySelector(".clip").setAttribute("width", 48 * part);
      r.querySelector(".p").textContent = ok ? `${Math.round(n)} %` : "–";
      r.querySelector(".e").textContent = ETATS[s] || (s === "on" ? tr("En charge") : s === "off" ? tr("Sur batterie") : tr("État inconnu"));
    }
    getCardSize() { return 1; }
  }

  if (!customElements.get("galets-batterie")) {
    customElements.define("galets-batterie", GaletsBatterie);
    (window.customCards ||= []).push({ type: "galets-batterie", name: tr("Galets · Batterie"), description: tr("Niveau et charge d'un appareil, avec icône animée") });
  }
})();

