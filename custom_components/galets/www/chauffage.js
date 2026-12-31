/* Galets : radiateur connecté (entité climate), six dessins animés, réglage en glissant sur le curseur ou sur le dessin. Aucune dépendance. */
import { tr, LIEU } from "./langue.js";
import { vide, premier } from "./vide.js";
import { vague, LECTEUR } from "./galets.js";
(() => {
  const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
  const DESSINS = {
    fonte: rep(7, (i) => `<rect class="c" x="${24 + i * 20}" y="40" width="16" height="80" rx="8"/>`) + `<path class="t" d="M24 56h136M24 104h136" stroke-width="8"/><path class="pied" d="M36 120v10M148 120v10"/>`,
    panneau: `<rect class="c" x="20" y="40" width="140" height="82" rx="6"/>` + rep(8, (i) => `<path class="rainure" d="M${36 + i * 16} 50v62"/>`) + `<circle cx="168" cy="108" r="8" fill="#5f5e5a"/>`,
    serviettes: `<path class="t" d="M48 36v94M132 36v94" stroke-width="8"/>` + rep(7, (i) => `<path class="t" d="M48 ${44 + i * 13}h84" stroke-width="6"/>`) + `<g class="serviette"><rect x="62" y="56" width="56" height="52" rx="4" fill="#378add"/><path d="M62 94h56" stroke="#e6f1fb" stroke-width="4"/></g>`,
    verre: `<rect x="18" y="44" width="144" height="76" rx="14" fill="#444441"/><path class="t pouls" d="M34 100q12-30 24 0t24 0t24 0t24 0t16-8" stroke-width="5"/><circle class="c pouls" cx="146" cy="60" r="5"/>`,
    convecteur: `<rect x="22" y="40" width="136" height="84" rx="10" fill="#888780"/>` + rep(4, (i) => `<path class="t pouls" d="M38 ${56 + i * 12}h104" stroke-width="5" style="animation-delay:${i * .2}s"/>`) + `<path class="pied" d="M40 124v8M140 124v8"/>`,
    galets: rep(5, (i) => `<rect class="c galet" x="${22 + i * 28}" y="${[44, 38, 46, 40, 44][i]}" width="24" height="${[80, 88, 76, 84, 80][i]}" rx="12" style="animation-delay:${i * .35}s"/>`),
  };
  const NOMS = { off: tr("Arrêt"), heat: tr("Chauffe"), auto: tr("Auto"), cool: tr("Froid"), heat_cool: tr("Chaud / froid"), dry: tr("Sec"), fan_only: tr("Ventilation"),
    none: tr("Aucun"), comfort: tr("Confort"), eco: tr("Éco"), away: tr("Absent"), boost: tr("Boost"), sleep: tr("Nuit"), home: tr("Présent"), activity: tr("Activité"), frost_protection: tr("Hors gel") };
  const ICONES = { off: "mdi:power", heat: "mdi:fire", auto: "mdi:calendar-sync", cool: "mdi:snowflake", heat_cool: "mdi:sun-snowflake-variant", dry: "mdi:water-percent", fan_only: "mdi:fan",
    comfort: "mdi:sofa", eco: "mdi:leaf", away: "mdi:home-export-outline", boost: "mdi:rocket-launch", sleep: "mdi:sleep", home: "mdi:home", activity: "mdi:run", frost_protection: "mdi:snowflake-thermometer" };
  const CSS = `
    ha-card:not(.galets-vide){display:block;padding:10px 14px 12px;border-radius:28px 14px;overflow:hidden}
    [hidden]{display:none!important}
    .haut{display:flex;justify-content:space-between;gap:12px;align-items:baseline}
    .n{font-weight:700;font-size:15px}.e{font-size:13px;color:var(--secondary-text-color)}
    .scene{position:relative;cursor:ew-resize;touch-action:pan-y;user-select:none;-webkit-user-select:none;border-radius:16px}
    .scene:focus-visible{outline:2px solid var(--primary-color)}
    .fixe .scene{cursor:default}
    .scene svg{display:block;width:100%;max-height:112px}
    .r{color:#b4b2a9}.chauffe .r{color:#d85a30}.repos .r{color:#ba7517}
    .c{fill:currentColor}.t{fill:none;stroke:currentColor;stroke-linecap:round}.pied{stroke:#5f5e5a;stroke-width:6}
    .rainure{stroke:#fff;stroke-opacity:.35;stroke-width:4;stroke-linecap:round}
    .w{opacity:0}.chauffe .w{opacity:1}
    .w path{fill:none;stroke:#ef9f27;stroke-width:3;stroke-linecap:round}
    .chauffe .w path{animation:monte 2.4s linear infinite}.chauffe .w path:nth-child(2){animation-delay:.8s}.chauffe .w path:nth-child(3){animation-delay:1.6s}
    .chauffe .pouls{animation:pouls 2.4s ease-in-out infinite}
    .chauffe .galet{animation:galet 3s ease-in-out infinite;transform-box:fill-box;transform-origin:center}
    .chauffe .serviette{animation:balance 4s ease-in-out infinite;transform-box:fill-box;transform-origin:top}
    .vise{position:absolute;inset:0;display:grid;place-content:center;font-size:38px;font-weight:700;pointer-events:none;text-shadow:0 0 8px var(--card-background-color,#fff),0 0 18px var(--card-background-color,#fff)}
    .lg{margin-top:4px;background:rgba(127,127,127,.22);justify-content:center;cursor:ew-resize;touch-action:pan-y;--primary-color:#b4b2a9}
    .chauffe .lg{--primary-color:#d85a30}.repos .lg{--primary-color:#ba7517}
    .lg:focus-visible{outline:2px solid var(--primary-text-color)}
    .cible{position:relative;pointer-events:none;font-size:22px;font-weight:700;font-variant-numeric:tabular-nums;text-shadow:0 1px 4px rgba(0,0,0,.7)}
    button{font:inherit;font-weight:700;border:0;cursor:pointer;color:inherit;background:rgba(127,127,127,.18);-webkit-tap-highlight-color:transparent}
    button:focus-visible{outline:2px solid var(--primary-color)}
    .modes{display:flex;gap:6px;margin-top:8px;justify-content:center}
    .modes button{flex:1 1 0;min-width:0;max-width:52px;height:40px;padding:0;display:grid;place-items:center;border-radius:20px 12px}
    .modes ha-icon{--mdc-icon-size:20px}
    .modes .debut{margin-left:8px}
    .modes button[aria-pressed=true]{background:var(--primary-color);color:var(--text-primary-color,#fff)}
    .attente .cible,.attente .e{animation:attente 1.2s ease-in-out infinite}
    :host([compact]) ha-card:not(.galets-vide){display:grid;grid-template-columns:76px minmax(0,1fr) 40px;column-gap:8px;align-items:center;padding:6px 0;background:none;border:0;box-shadow:none;border-radius:0;backdrop-filter:none;-webkit-backdrop-filter:none}
    :host([compact]) .scene{grid-column:1;grid-row:1 / span 2}
    :host([compact]) .haut{grid-column:2 / 4;flex-wrap:wrap;gap:0 8px}
    :host([compact]) .lg{grid-column:2;height:36px}
    :host([compact]) .modes,:host([compact]) .vise{display:none}
    :host([compact]) .cible{font-size:18px}
    .marche{display:none}
    :host([compact]) .marche{display:grid;place-items:center;grid-column:3;width:40px;height:36px;padding:0;border-radius:18px 10px;--mdc-icon-size:20px}
    :host([compact]) .marche[aria-pressed=true]{background:var(--primary-color);color:var(--text-primary-color,#fff)}
    @keyframes monte{0%{transform:translateY(12px);opacity:0}40%{opacity:1}100%{transform:translateY(-14px);opacity:0}}
    @keyframes pouls{50%{opacity:.55}}
    @keyframes galet{50%{transform:scale(1.04,.97)}}
    @keyframes balance{50%{transform:skewX(3deg)}}
    @keyframes attente{50%{opacity:.35}}
    @media (prefers-reduced-motion:reduce){*{animation:none!important}}`;
  const degres = (n) => Number.isFinite(n) ? `${n.toLocaleString(LIEU, { maximumFractionDigits: 1 })} °` : "–";

  class GaletsChauffage extends HTMLElement {
    static getStubConfig() { return { design: "fonte" }; }
    setConfig(config) {
      if (config.entity && !config.entity.startsWith("climate.")) throw new Error(tr("Choisir un radiateur (entité climate)"));
      this.config = config;
      this._vise = null;
      this._vu = this._modes = undefined;
      this.toggleAttribute("compact", Boolean(config.compact));
      const root = this.shadowRoot || this.attachShadow({ mode: "open" });
      const dessin = DESSINS[config.design] ?? DESSINS.fonte;
      root.innerHTML = `<style>${LECTEUR}${CSS}</style><ha-card>
        <div class="haut"><div class="n"></div><div class="e" aria-live="polite"></div></div>
        <div class="scene" role="slider" tabindex="0" aria-label="${tr("Température voulue : glisser vers la droite pour chauffer plus")}">
          <svg viewBox="0 0 180 136" aria-hidden="true"><g class="r">${dessin}</g><g class="w"><path d="M50 30q-7-6 0-12t0-12"/><path d="M90 30q-7-6 0-12t0-12"/><path d="M130 30q-7-6 0-12t0-12"/></g></svg>
          <div class="vise" hidden></div></div>
        <div class="lg" role="slider" tabindex="0" aria-label="${tr("Température voulue")}"><div class="eau"><div class="corps"></div></div><div class="cible"></div></div>
        <button class="marche" hidden><ha-icon icon="mdi:power" aria-hidden="true"></ha-icon></button><div class="modes"></div></ha-card>`;
      (window.galetsSurfaces ??= new Set()).add(this);
      const $ = (q) => root.querySelector(q), scene = $(".scene");
      /* sur le dessin, la température suit le doigt depuis la consigne ; sur le curseur, la position la donne.
         Dans les deux cas un simple toucher ne change rien, et l'ordre part au lâcher. */
      const barre = $(".lg");
      $(".eau").append(vague(7), vague(9));
      const glisser = (zone, calculer) => {
        let depart = null;
        zone.addEventListener("pointerdown", (e) => {
          if (!this.reglable()) return;
          depart = { x: e.clientX, t: this.cible(), glisse: false };
          zone.setPointerCapture?.(e.pointerId);
        });
        zone.addEventListener("pointermove", (e) => {
          if (!depart) return;
          if (!depart.glisse && Math.abs(e.clientX - depart.x) < 8) return;
          depart.glisse = true;
          this.viser(calculer(e, depart), null);
        });
        const fin = (envoyer) => {
          if (!depart) return;
          const { glisse } = depart;
          depart = null;
          if (glisse) envoyer ? this.envoyer() : this.oublier();
        };
        zone.addEventListener("pointerup", () => fin(true));
        zone.addEventListener("pointercancel", () => fin(false));
        zone.addEventListener("keydown", (e) => {
          const sens = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
          if (!sens || !this.reglable()) return;
          e.preventDefault();
          this.viser(this.cible() + sens * this.pas(), 700);
        });
      };
      glisser(scene, (e, depart) => depart.t + Math.round((e.clientX - depart.x) / 22) * this.pas());
      glisser(barre, (e) => {
        const r = barre.getBoundingClientRect(), [bas, haut] = this.bornes(), pas = this.pas();
        return bas + Math.round(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * (haut - bas) / pas) * pas;
      });
      $(".marche").addEventListener("click", () => {
        const s = this.etat(), modes = s?.attributes.hvac_modes ?? [];
        const hvac_mode = s?.state === "off" ? ["heat", "auto", "heat_cool"].find((m) => modes.includes(m)) : "off";
        if (hvac_mode) this._hass.callService("climate", "set_hvac_mode", { entity_id: this.config.entity, hvac_mode });
      });
      $(".n").addEventListener("click", () => this.dispatchEvent(new CustomEvent("hass-more-info", { bubbles: true, composed: true, detail: { entityId: this.config.entity } })));
      if (this._hass) this.hass = this._hass;
    }
    etat() { return this._hass?.states[this.config.entity]; }
    pas() { return this.etat()?.attributes.target_temp_step || .5; }
    bornes() { const a = this.etat()?.attributes ?? {}; return [a.min_temp ?? 7, a.max_temp ?? 30]; }
    reglable() { const s = this.etat(); return Boolean(s) && s.state !== "off" && s.state !== "unavailable" && Number.isFinite(s.attributes.temperature); }
    cible() { return this._vise ?? this.etat()?.attributes.temperature; }
    /* attente : null pendant le glissement, sinon le délai avant l'envoi (plusieurs appuis = un seul ordre) */
    viser(t, attente) {
      if (!this.reglable()) return;
      const [bas, haut] = this.bornes();
      this._vise = Math.round(Math.min(haut, Math.max(bas, t)) * 10) / 10;
      clearTimeout(this._envoi);
      clearTimeout(this._abandon);
      if (attente) this._envoi = setTimeout(() => this.envoyer(), attente);
      this.dessiner(attente === null);
    }
    envoyer() {
      clearTimeout(this._envoi);
      if (this._vise === null) return;
      this._hass.callService("climate", "set_temperature", { entity_id: this.config.entity, temperature: this._vise })?.catch?.(() => this.oublier());
      /* sans réponse de l'appareil, on revient à ce qu'il annonce */
      this._abandon = setTimeout(() => this.oublier(), 10000);
      this.dessiner();
    }
    oublier() { this._vise = null; clearTimeout(this._envoi); clearTimeout(this._abandon); this.dessiner(); }
    set hass(hass) {
      this._hass = hass;
      if (!this.config.entity) {
        const entity = premier(hass, "climate");
        if (entity) this.config = { ...this.config, entity };
      }
      const la = Boolean(this.config.entity);
      this.shadowRoot.querySelector("ha-card:not(.galets-vide)").hidden = !la;
      vide(this, la ? "" : tr("Aucun radiateur connecté dans la maison pour l’instant."));
      if (!la) return;
      const s = this.etat();
      if (s === this._vu) return;
      this._vu = s;
      /* l'appareil a confirmé la consigne : fin de l'attente */
      if (this._vise !== null && s?.attributes.temperature === this._vise) { this._vise = null; clearTimeout(this._envoi); clearTimeout(this._abandon); }
      this.dessiner();
    }
    disconnectedCallback() { if (this._envoi && this._vise !== null) this.envoyer(); clearTimeout(this._abandon); }
    dessiner(glisse = false) {
      const root = this.shadowRoot, $ = (q) => root.querySelector(q), s = this.etat(), a = s?.attributes ?? {};
      const carte = $("ha-card:not(.galets-vide)");
      const absent = !s || s.state === "unavailable" || s.state === "unknown";
      const action = a.hvac_action ?? (s?.state === "heat" && a.current_temperature < a.temperature ? "heating" : "idle");
      const classe = absent || s.state === "off" ? "eteint" : action === "heating" || action === "preheating" ? "chauffe" : "repos";
      const fixe = !this.reglable(), cible = this.cible();
      carte.className = `${classe}${fixe ? " fixe" : ""}${absent || (this._vise !== null && !glisse) ? " attente" : ""}`;
      $(".n").textContent = this.config.name || a.friendly_name || tr("Radiateur");
      $(".e").textContent = absent ? (s ? tr("Indisponible") : tr("Radiateur introuvable")) : [a.current_temperature != null && `${degres(a.current_temperature)} ${tr("dans la pièce")}`,
        classe === "chauffe" ? tr("en chauffe") : classe === "repos" ? tr("au repos") : tr("éteint")].filter(Boolean).join(" · ");
      const barre = $(".lg"), [bas, haut] = this.bornes();
      barre.hidden = fixe;
      barre.classList.toggle("joue", classe === "chauffe");
      $(".eau").style.width = `${Math.min(100, Math.max(6, ((cible - bas) / (haut - bas)) * 100))}%`;
      $(".cible").textContent = degres(cible);
      $(".vise").hidden = !glisse;
      $(".vise").textContent = degres(cible);
      for (const zone of [$(".scene"), barre]) {
        zone.setAttribute("aria-disabled", fixe);
        for (const [cle, v] of [["aria-valuemin", bas], ["aria-valuemax", haut], ["aria-valuenow", cible ?? 0]]) zone.setAttribute(cle, v);
      }
      const marche = $(".marche");
      marche.hidden = absent || !a.hvac_modes?.includes("off");
      marche.setAttribute("aria-pressed", s?.state !== "off");
      marche.setAttribute("aria-label", s?.state === "off" ? tr("Allumer") : tr("Éteindre"));
      this.boutons(absent ? {} : a, s?.state);
    }
    boutons(a, etat) {
      const zone = this.shadowRoot.querySelector(".modes");
      const liste = [...(a.hvac_modes?.length > 1 ? a.hvac_modes.map((m) => ["hvac_mode", m, m === etat]) : []),
        ...(etat !== "off" ? (a.preset_modes ?? []).filter((m) => m !== "none").map((m) => ["preset_mode", m, m === a.preset_mode]) : [])];
      const cle = JSON.stringify(liste);
      if (cle === this._modes) return;
      this._modes = cle;
      zone.replaceChildren(...liste.map(([type, mode, actif]) => {
        const b = document.createElement("button");
        const nom = NOMS[mode] ?? mode, ico = document.createElement("ha-icon");
        ico.setAttribute("icon", ICONES[mode] ?? "mdi:tune-variant");
        ico.setAttribute("aria-hidden", "true");
        b.append(ico);
        /* le nom reste lisible au survol et par les lecteurs d'écran */
        b.title = nom;
        b.setAttribute("aria-label", nom);
        b.setAttribute("aria-pressed", actif);
        b.onclick = () => {
          this.oublier();
          b.parentElement.closest("ha-card").classList.add("attente");
          /* toucher le préréglage actif le retire */
          this._hass.callService("climate", `set_${type}`, { entity_id: this.config.entity, [type]: type === "preset_mode" && actif && a.preset_modes.includes("none") ? "none" : mode });
        };
        return b;
      }));
      const i = liste.findIndex(([t]) => t === "preset_mode");
      if (i > 0) zone.children[i].classList.add("debut");
    }
    getCardSize() { return 5; }
    getGridOptions() { return { columns: "full", rows: "auto" }; }
  }

  if (!customElements.get("galets-chauffage")) customElements.define("galets-chauffage", GaletsChauffage);

  /* --- Tous les radiateurs : une ligne par radiateur, et des ordres pour toute la maison --- */
  const TOUS = [["off", "Tout éteindre"], ["heat", "Tout allumer"], ["comfort", "Tout en confort"], ["eco", "Tout en éco"], ["frost_protection", "Tout en hors gel"]];
  const CSS_GROUPE = `
    ha-card:not(.galets-vide){display:block;padding:10px 14px 8px;border-radius:28px 14px}
    [hidden]{display:none!important}
    .haut{display:flex;justify-content:space-between;gap:12px;align-items:baseline}
    .n{font-weight:700;font-size:15px}.e{font-size:13px;color:var(--secondary-text-color)}
    .tous{display:flex;gap:6px;margin:8px 0 2px}
    button{flex:1 1 0;min-width:0;height:40px;padding:0;display:grid;place-items:center;border:0;cursor:pointer;color:inherit;font:700 13px inherit;border-radius:20px 12px;background:rgba(127,127,127,.18);-webkit-tap-highlight-color:transparent}
    button:focus-visible{outline:2px solid var(--primary-color)}
    button.confirmer{flex:3 1 0;background:var(--primary-color);color:var(--text-primary-color,#fff)}
    ha-icon{--mdc-icon-size:20px}
    .liste>*{display:block;border-top:1px solid var(--divider-color,rgba(127,127,127,.2))}`;

  class GaletsChauffageGroupe extends HTMLElement {
    static getStubConfig() { return { design: "fonte" }; }
    setConfig(config) {
      this.config = config;
      this._cle = null;
      const root = this.shadowRoot || this.attachShadow({ mode: "open" });
      root.innerHTML = `<style>${CSS_GROUPE}</style><ha-card><div class="haut"><div class="n"></div><div class="e" aria-live="polite"></div></div><div class="tous"></div><div class="liste"></div></ha-card>`;
      root.querySelector(".n").textContent = config.name || tr("Chauffage");
      (window.galetsSurfaces ??= new Set()).add(this);
      if (this._hass) this.hass = this._hass;
    }
    /* sans choix : tous les radiateurs de la maison */
    radiateurs(hass) {
      const choisis = this.config.entities?.length ? this.config.entities : Object.keys(hass.states).filter((id) => id.startsWith("climate.") && !hass.entities?.[id]?.hidden).sort();
      return choisis.filter((id) => id.startsWith("climate.") && hass.states[id]);
    }
    set hass(hass) {
      this._hass = hass;
      const root = this.shadowRoot, ids = this.radiateurs(hass), cle = ids.join();
      root.querySelector("ha-card:not(.galets-vide)").hidden = !ids.length;
      vide(this, ids.length ? "" : tr("Aucun radiateur connecté dans la maison pour l’instant."));
      const liste = root.querySelector(".liste");
      if (cle !== this._cle) {
        this._cle = cle;
        liste.replaceChildren(...ids.map((entity) => {
          const ligne = document.createElement("galets-chauffage");
          ligne.setConfig({ entity, design: this.config.design, compact: true });
          return ligne;
        }));
        this.boutons(ids);
      }
      [...liste.children].forEach((l) => { l.hass = hass; });
      const chauffent = ids.filter((id) => hass.states[id].attributes.hvac_action === "heating").length;
      root.querySelector(".e").textContent = chauffent ? `${chauffent} / ${ids.length} ${tr("en chauffe")}` : `${ids.length} ${tr("au repos")}`;
    }
    /* un radiateur sait-il exécuter cet ordre ? */
    concernes(mode) {
      return this.radiateurs(this._hass).filter((id) => {
        const s = this._hass.states[id];
        if (s.state === "unavailable") return false;
        return mode === "off" || mode === "heat" ? s.attributes.hvac_modes?.includes(mode) : s.attributes.preset_modes?.includes(mode);
      });
    }
    boutons() {
      const zone = this.shadowRoot.querySelector(".tous");
      zone.replaceChildren(...TOUS.filter(([mode]) => this.concernes(mode).length).map(([mode, texte]) => {
        const b = document.createElement("button"), nom = tr(texte);
        const icone = () => {
          clearTimeout(b.minuterie);
          b.classList.remove("confirmer");
          const i = document.createElement("ha-icon");
          i.setAttribute("icon", ICONES[mode]);
          b.replaceChildren(i);
          b.setAttribute("aria-label", nom);
          b.title = nom;
        };
        icone();
        /* toute la maison d'un coup : un deuxième toucher confirme */
        b.onclick = () => {
          if (!b.classList.contains("confirmer")) {
            b.classList.add("confirmer");
            b.textContent = `${nom} ?`;
            b.setAttribute("aria-label", `${nom} ?`);
            b.minuterie = setTimeout(icone, 4000);
            return;
          }
          icone();
          const entity_id = this.concernes(mode), type = mode === "off" || mode === "heat" ? "hvac_mode" : "preset_mode";
          if (entity_id.length) this._hass.callService("climate", `set_${type}`, { entity_id, [type]: mode });
        };
        return b;
      }));
    }
    getCardSize() { return 2 + (this._cle ? this._cle.split(",").length : 1) * 2; }
    getGridOptions() { return { columns: "full", rows: "auto" }; }
  }
  if (!customElements.get("galets-chauffage-groupe")) customElements.define("galets-chauffage-groupe", GaletsChauffageGroupe);
})();
