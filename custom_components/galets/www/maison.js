/* Galets : la maison en coupe, une case par pièce de Home Assistant (rangées par étage). Aucune dépendance. */
import { tr, LIEU } from "./langue.js";
import { vide } from "./vide.js";
(() => {
  const OUVRANTS = ["door", "window", "garage_door", "opening"], PRESENCE = ["motion", "occupancy", "presence"], DANGER = ["smoke", "gas", "moisture", "carbon_monoxide"];
  const CSS = `
    ha-card:not(.galets-vide){display:block;padding:12px 12px 14px;border-radius:28px 14px}
    [hidden]{display:none!important}
    .haut{display:flex;justify-content:space-between;gap:12px;align-items:baseline;padding:0 4px}
    .n{font-weight:700;font-size:15px}.e{font-size:13px;color:var(--secondary-text-color)}
    button{font:inherit;color:inherit;border:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
    button:focus-visible{outline:2px solid var(--primary-color)}
    .toit{display:block;width:100%;height:42px;margin-top:6px}
    .toit path{fill:#c05a3c}.toit rect{fill:#8d5a47}
    .murs{border:5px solid #c05a3c;border-top:0;border-radius:0 0 18px 18px;overflow:hidden;background:#c05a3c;display:grid;gap:5px}
    .etage{display:flex;flex-wrap:wrap;gap:5px}
    .piece{position:relative;flex:1 1 96px;min-width:0;height:96px;padding:6px 8px;text-align:left;background:var(--card-background-color,#fff);color:var(--primary-text-color);display:flex;flex-direction:column;justify-content:space-between;transition:background .4s}
    .piece.eclairee{background:#ffe7a3;color:#3d2c00}
    .piece.danger{animation:danger 1s ease-in-out infinite}
    .piece[aria-expanded=true]{box-shadow:inset 0 0 0 3px var(--primary-color)}
    .nom{font-weight:700;font-size:13px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
    .temp{font-size:12px;opacity:.75}
    .signes{display:flex;gap:6px;align-items:flex-end;--mdc-icon-size:18px;min-height:30px}
    .signes .alerte{color:#c62828}.signes .chaud{color:#d85a30;animation:pouls 2s ease-in-out infinite}.signes .allume{color:#b77900}
    .qui{width:22px;height:28px;margin-left:auto;animation:respire 3s ease-in-out infinite;transform-origin:bottom}
    .qui circle,.qui path{fill:#0097b2}
    .detail{margin-top:10px;display:flex;flex-wrap:wrap;gap:8px}
    .detail button{min-height:40px;padding:0 14px;border-radius:20px 12px;background:rgba(127,127,127,.18);display:flex;gap:8px;align-items:center;font-size:13px;font-weight:700;--mdc-icon-size:20px}
    .detail button[aria-pressed=true]{background:var(--primary-color);color:var(--text-primary-color,#fff)}
    .detail button.attente{animation:pouls 1s ease-in-out infinite}
    @keyframes respire{50%{transform:scaleY(.93)}}
    @keyframes pouls{50%{opacity:.45}}
    @keyframes danger{50%{background:#f6b0a8}}
    @media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}`;
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  const icone = (nom, cls) => { const i = el("ha-icon", cls); i.setAttribute("icon", nom); return i; };
  const personne = () => {
    const boite = el("span", "qui");
    boite.innerHTML = `<svg viewBox="0 0 22 28" width="22" height="28" aria-hidden="true"><circle cx="11" cy="7" r="6"/><path d="M2 28c0-9 3-14 9-14s9 5 9 14z"/></svg>`;
    return boite;
  };

  /* les pièces qui contiennent quelque chose à montrer, de l'étage le plus haut au plus bas */
  const lirePieces = (hass, exclure) => {
    const pieces = new Map();
    for (const [id, e] of Object.entries(hass.entities ?? {})) {
      const zone = e.area_id ?? hass.devices?.[e.device_id]?.area_id;
      if (!zone || !hass.areas?.[zone] || exclure.includes(zone) || e.hidden || e.entity_category || !hass.states[id]) continue;
      const domaine = id.split(".")[0], classe = hass.states[id].attributes.device_class;
      const type = domaine === "light" ? "lumiere" : domaine === "climate" ? "chauffage" : domaine === "cover" ? "volet" : domaine === "switch" ? "prise"
        : domaine === "binary_sensor" ? (OUVRANTS.includes(classe) ? "ouvrant" : PRESENCE.includes(classe) ? "presence" : DANGER.includes(classe) ? "danger" : null)
        : domaine === "sensor" && classe === "temperature" ? "temperature" : null;
      if (!type) continue;
      if (!pieces.has(zone)) pieces.set(zone, []);
      pieces.get(zone).push({ id, type });
    }
    const niveau = (zone) => hass.floors?.[hass.areas[zone].floor_id]?.level ?? 0;
    return [...pieces].map(([zone, liste]) => ({ zone, nom: hass.areas[zone].name, niveau: niveau(zone), liste: liste.sort((a, b) => a.id.localeCompare(b.id)) }))
      .sort((a, b) => b.niveau - a.niveau || a.nom.localeCompare(b.nom));
  };

  class GaletsMaison extends HTMLElement {
    static getStubConfig() { return {}; }
    setConfig(config) {
      this.config = config;
      this._cle = null;
      this._ouverte = null;
      const root = this.shadowRoot || this.attachShadow({ mode: "open" });
      root.innerHTML = `<style>${CSS}</style><ha-card><div class="haut"><div class="n"></div><div class="e" aria-live="polite"></div></div>
        <svg class="toit" viewBox="0 0 300 42" preserveAspectRatio="none" aria-hidden="true"><rect x="232" y="4" width="18" height="24"/><path d="M0 42L150 2l150 40z"/></svg>
        <div class="murs"></div><div class="detail"></div></ha-card>`;
      root.querySelector(".n").textContent = config.name || tr("Maison");
      (window.galetsSurfaces ??= new Set()).add(this);
      if (this._hass) this.hass = this._hass;
    }
    set hass(hass) {
      const registres = [hass.entities, hass.devices, hass.areas, hass.floors];
      if (!this._registres || registres.some((r, i) => r !== this._registres[i]) || this._cle === null) {
        this._registres = registres;
        this._pieces = lirePieces(hass, this.config.exclure ?? []);
      }
      this._hass = hass;
      const root = this.shadowRoot, pieces = this._pieces;
      root.querySelector("ha-card:not(.galets-vide)").hidden = !pieces.length;
      vide(this, pieces.length ? "" : tr("Range tes appareils dans des pièces (Paramètres → Pièces) et la maison se dessine toute seule."));
      /* on ne redessine que si un appareil d'une pièce a changé */
      const cle = pieces.map((p) => p.zone + p.nom + p.liste.map((x) => { const s = hass.states[x.id]; return `${s?.state}|${s?.attributes.hvac_action ?? ""}`; }).join()).join(";");
      if (cle === this._cle) return;
      this._cle = cle;
      this.dessiner();
    }
    resumer(piece) {
      const etat = (x) => this._hass.states[x.id], actifs = (type) => piece.liste.filter((x) => x.type === type && etat(x)?.state === "on");
      const capteur = piece.liste.find((x) => x.type === "temperature" && Number.isFinite(parseFloat(etat(x)?.state)));
      const radiateur = piece.liste.find((x) => x.type === "chauffage");
      const temperature = capteur ? parseFloat(etat(capteur).state) : radiateur ? etat(radiateur)?.attributes.current_temperature : undefined;
      return { temperature, lumieres: actifs("lumiere").length, ouverts: actifs("ouvrant").length, presence: actifs("presence").length > 0, danger: actifs("danger").length > 0,
        chauffe: piece.liste.some((x) => x.type === "chauffage" && etat(x)?.attributes.hvac_action === "heating") };
    }
    dessiner() {
      const root = this.shadowRoot, murs = root.querySelector(".murs"), focus = root.activeElement?.dataset.zone;
      const etages = new Map();
      for (const piece of this._pieces) {
        if (!etages.has(piece.niveau)) etages.set(piece.niveau, []);
        etages.get(piece.niveau).push(piece);
      }
      let allumees = 0, presentes = 0;
      murs.replaceChildren(...[...etages.values()].map((liste) => {
        const rang = el("div", "etage");
        rang.append(...liste.map((piece) => {
          const r = this.resumer(piece), b = el("button", `piece${r.lumieres ? " eclairee" : ""}${r.danger ? " danger" : ""}`);
          allumees += r.lumieres;
          presentes += r.presence ? 1 : 0;
          const haut = el("span");
          haut.append(el("span", "nom", piece.nom));
          haut.style.cssText = "display:block;min-width:0";
          if (Number.isFinite(r.temperature)) { const t = el("span", "temp", `${r.temperature.toLocaleString(LIEU, { maximumFractionDigits: 1 })} °`); t.style.display = "block"; haut.append(t); }
          const signes = el("span", "signes");
          if (r.danger) signes.append(icone("mdi:alert", "alerte"));
          if (r.ouverts) signes.append(icone("mdi:window-open-variant", "alerte"));
          if (r.lumieres) signes.append(icone("mdi:lightbulb-on", "allume"));
          if (r.chauffe) signes.append(icone("mdi:radiator", "chaud"));
          if (r.presence) signes.append(personne());
          b.append(haut, signes);
          b.dataset.zone = piece.zone;
          b.setAttribute("aria-expanded", this._ouverte === piece.zone);
          b.setAttribute("aria-label", [piece.nom, r.danger && tr("alerte"), r.ouverts && tr("ouverture ouverte"), r.lumieres && tr("lumière allumée"), r.chauffe && tr("en chauffe"), r.presence && tr("quelqu’un")].filter(Boolean).join(", "));
          b.onclick = () => { this._ouverte = this._ouverte === piece.zone ? null : piece.zone; this.dessiner(); };
          return b;
        }));
        return rang;
      }));
      if (focus) murs.querySelector(`[data-zone="${focus}"]`)?.focus();
      root.querySelector(".e").textContent = [presentes && `${presentes} ${tr("pièce(s) occupée(s)")}`, `${allumees} ${tr("lumière(s) allumée(s)")}`].filter(Boolean).join(" · ");
      this.detailler();
    }
    /* les appareils de la pièce touchée : allumer / éteindre, ou ouvrir la fenêtre de l'appareil */
    detailler() {
      const zone = this.shadowRoot.querySelector(".detail"), piece = this._pieces.find((p) => p.zone === this._ouverte);
      zone.replaceChildren(...(piece?.liste ?? []).filter((x) => x.type !== "presence").map(({ id, type }) => {
        const s = this._hass.states[id], bascule = type === "lumiere" || type === "prise", b = el("button");
        const icones = { lumiere: "mdi:lightbulb", prise: "mdi:power-socket-fr", chauffage: "mdi:radiator", volet: "mdi:window-shutter", ouvrant: "mdi:window-open-variant", danger: "mdi:smoke-detector", temperature: "mdi:thermometer" };
        const nom = String(s.attributes.friendly_name ?? id).replace(new RegExp(`\\s*${piece.nom.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i"), "") || piece.nom;
        b.append(icone(icones[type]), el("span", "", type === "temperature" ? `${nom} · ${s.state} °` : nom));
        if (bascule) b.setAttribute("aria-pressed", s.state === "on");
        b.onclick = () => {
          if (!bascule) return this.dispatchEvent(new CustomEvent("hass-more-info", { bubbles: true, composed: true, detail: { entityId: id } }));
          b.classList.add("attente");
          this._hass.callService("homeassistant", "toggle", { entity_id: id })?.catch?.(() => b.classList.remove("attente"));
        };
        return b;
      }));
    }
    getCardSize() { return 6; }
    getGridOptions() { return { columns: "full", rows: "auto" }; }
  }
  if (!customElements.get("galets-maison")) customElements.define("galets-maison", GaletsMaison);
})();
