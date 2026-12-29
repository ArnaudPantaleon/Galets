/** Carte « Galets » : « Mes notifications ». Chaque personne connectée voit toutes les options, sans rien créer pour elle.
 *  Les choix sont gardés par l'intégration, qui vérifie que chacun ne lit et ne change que les siens.
 *  Un administrateur peut aussi régler ceux des autres comptes. */
import { tr, LIEU } from "./langue.js";
const SURFACES = (window.galetsSurfaces ??= new Set());
const ETAT = (window.galetsNotif ??= { prefs: null, choisi: null, cartes: new Set(), arret: null, essai: 0 });
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
const icon = (nom) => { const n = el("ha-icon"); n.setAttribute("icon", nom); return n; };
const simple = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/* valeur d'un choix que personne n'a changé : la même règle que dans preferences.py */
const parDefaut = (cle) => !/\.(absent|humain)$/.test(cle);

/* un seul abonnement pour toutes les cartes de la page */
const quitter = () => { ETAT.arret?.then((stop) => stop?.()).catch(() => {}); ETAT.arret = null; ETAT.prefs = null; };
const abonner = (hass) => {
  if (ETAT.arret || Date.now() - ETAT.essai < 5000) return;
  if (!ETAT.ecoute) { ETAT.ecoute = true; hass.connection.addEventListener("ready", () => { ETAT.arret = null; ETAT.essai = 0; }); }
  const demande = ETAT.arret = hass.connection.subscribeMessage((m) => { if (ETAT.arret === demande) { ETAT.prefs = m; rafraichir(); } },
    { type: "galets/notifications/subscribe", ...(ETAT.choisi ? { user_id: ETAT.choisi } : {}) }, { resubscribe: false });
  demande.catch(() => { if (ETAT.arret === demande) { ETAT.arret = null; ETAT.essai = Date.now(); } });
};

/* caméras et ouvertures trouvées seules : la clé est l'identifiant de l'appareil (un renommage ne perd rien) */
const PALETTE = ["#C2410C", "#1D4ED8", "#3F7D20", "#6D28D9", "#0F766E", "#B45309", "#0369A1", "#BE123C"];
const appareils = (hass, garde, ic) => {
  const vus = new Map();
  for (const [id, e] of Object.entries(hass.entities ?? {})) {
    const st = hass.states[id];
    if (!st || e.hidden || !garde(id.split(".")[0], st.attributes.device_class)) continue;
    const d = hass.devices[e.device_id];
    const label = (d?.name_by_user || d?.name || st.attributes.friendly_name || id).replace(/\s+\d+$/, "");
    const cle = e.device_id || id.replace(".", "_");
    if (!vus.has(cle)) vus.set(cle, { id: cle, label, icon: ic(st.attributes.device_class) });
  }
  return [...vus.values()].sort((a, b) => a.label.localeCompare(b.label, LIEU)).map((r, i) => ({ ...r, accent: PALETTE[i % PALETTE.length] }));
};
/* une ligne par détecteur de mouvement qui a une caméra (même appareil, ou même début d'identifiant) */
const trouverCameras = (hass) => {
  const cameras = Object.keys(hass.states).filter((id) => id.startsWith("camera."));
  return appareils(hass, (d, c) => d === "binary_sensor" && c === "motion", () => "mdi:cctv").filter((r) =>
    Object.entries(hass.entities).some(([id, e]) => {
      if (e.device_id !== r.id || hass.states[id]?.attributes.device_class !== "motion") return false;
      const base = `camera.${id.split(".")[1].replace(/_(motion|mouvement)$/, "")}`;
      return cameras.some((c) => c === base || c.startsWith(`${base}_`) || hass.entities[c]?.device_id === r.id);
    }));
};
const trouverPortes = (hass) => appareils(hass, (d, c) => d === "binary_sensor" && ["door", "window", "garage_door", "opening"].includes(c),
  (c) => (c === "window" ? "mdi:window-closed-variant" : c === "garage_door" ? "mdi:garage" : "mdi:door"));
const ALERTES = [
  ["sonnette", tr("Sonnette"), "mdi:bell-ring"], ["vide", tr("Maison vide, alarme non armée"), "mdi:home-alert"],
  ["batterie", tr("Piles faibles (à 18 h)"), "mdi:battery-alert"], ["sabotage", tr("Sabotage d’un capteur"), "mdi:alert-octagon"],
  ["froid", tr("Pièce froide"), "mdi:snowflake-alert"], ["poubelle", tr("Poubelle, la veille à 19 h"), "mdi:trash-can"],
  ["minuteur", tr("Minuteur terminé"), "mdi:timer-alert-outline"]];

const tableau = (config, hass) => {
  const rangees = (liste, cles) => liste.map((r) => ({ ...r, cles: cles(r.id) }));
  if (config.partie === "cameras") return { titre: tr("Mouvements"), colonnes: [[tr("Mouvement"), "mdi:motion-sensor"], [tr("Si absent"), "mdi:home-export-outline"], [tr("Si humain"), "mdi:account-eye"]],
    rangees: rangees(config.cameras ?? trouverCameras(hass), (id) => [`cam.${id}`, `cam.${id}.absent`, `cam.${id}.humain`]) };
  if (config.partie === "portes") return { titre: tr("Ouvertures"), colonnes: [[tr("Ouvre"), "mdi:door-open"], [tr("Ferme"), "mdi:door-closed"], [tr("Si absent"), "mdi:home-export-outline"], [tr("10 min"), "mdi:timer-alert-outline"]],
    rangees: rangees(config.portes ?? trouverPortes(hass), (id) => [`ouv.${id}.ouvre`, `ouv.${id}.ferme`, `ouv.${id}.absent`, `ouv.${id}.10min`]) };
  if (config.partie === "agenda") return { titre: tr("Mes rendez-vous"), colonnes: [[tr("Alerte"), "mdi:bell"]], rangees: [
    { label: tr("1 heure avant"), icon: "mdi:clock-alert-outline", accent: "#6D28D9", cles: ["rdv"] },
    { label: tr("Journée entière : la veille à 19 h"), icon: "mdi:calendar-today", accent: "#6D28D9", cles: ["rdv.veille"] }] };
  if (config.partie === "securite") return { titre: tr("Maison et capteurs"), colonnes: [[tr("Alerte"), "mdi:bell"]],
    rangees: [...ALERTES.filter(([cle]) => ETAT.prefs?.available[cle]), ...Object.entries(ETAT.prefs?.custom ?? {}).map(([cle, nom]) => [cle, nom, "mdi:bell-outline"])]
      .map(([cle, label, ic]) => ({ label, icon: ic, accent: "#BE123C", cles: [cle] })) };
  return { titre: tr("Mes alertes"), colonnes: [[tr("Actives"), "mdi:bell"]], rangees: [{ label: tr("Toutes les alertes"), icon: "mdi:cellphone", accent: "#BE185D", cles: ["tout"] }] };
};

const CSS = `
  :host{display:block;font-family:Montserrat,var(--paper-font-body1_-_font-family,sans-serif);color:#fff}
  ha-card{display:block;padding:12px 10px 8px;color:#fff;border-radius:30px 18px 28px 20px;
    background:linear-gradient(155deg,rgba(28,28,36,.44),rgba(20,20,28,.28));
    backdrop-filter:blur(16px) saturate(145%);-webkit-backdrop-filter:blur(16px) saturate(145%);
    border:1px solid rgba(255,255,255,.14);border-top-color:rgba(255,255,255,.24);
    box-shadow:0 8px 24px rgba(0,0,0,.26),inset 0 1px 0 rgba(255,255,255,.08)}
  .l{display:grid;grid-template-columns:minmax(0,1fr) repeat(var(--n),54px);align-items:center;min-height:44px}
  .l+.l{border-top:1px solid rgba(255,255,255,.1)}
  .tete{min-height:36px;font-size:9px;line-height:1.2;text-align:center}
  .tete>b{text-align:left;font-size:14px;padding-left:4px}
  .tete div{display:grid;justify-items:center;gap:2px;opacity:.85;--mdc-icon-size:18px}
  .nom{display:flex;align-items:center;gap:8px;min-width:0;font-size:12px;font-weight:700;line-height:1.2;--mdc-icon-size:18px}
  .nom i{flex:none;display:grid;place-items:center;width:30px;height:30px;background:var(--c);border-radius:56% 44% 50% 50%/48% 52% 48% 52%}
  button{font:inherit;color:inherit;border:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
  button:focus-visible{outline:2px solid #fff;outline-offset:-4px;border-radius:12px}
  .s{display:grid;place-items:center;height:44px;padding:0;background:none}
  .s i{position:relative;width:38px;height:22px;border-radius:11px;background:rgba(0,0,0,.45);box-shadow:inset 0 0 0 1px rgba(255,255,255,.3);transition:background .25s}
  .s i::after{content:"";position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#fff;opacity:.75;transition:transform .25s,opacity .25s}
  .s[aria-checked="true"] i{background:var(--c);box-shadow:inset 0 0 0 2px rgba(255,255,255,.75)}
  .s[aria-checked="true"] i::after{transform:translateX(16px);opacity:1}
  .qui,.puces{display:flex;flex-wrap:wrap;gap:8px}.qui{margin:0 0 10px}.puces{margin:10px 0 0}.puces:empty{display:none}
  .qui button,.puces button{padding:8px 14px;border-radius:28px 16px 26px 18px;background:rgba(0,0,0,.35);font-size:13px;font-weight:700}
  .qui button[aria-pressed="true"],.puces button{background:#6e4bd8}
  .s:disabled{opacity:.3;cursor:not-allowed}
  .avis{display:flex;gap:10px;margin:0 0 10px;padding:12px 14px;border-radius:18px;background:rgba(194,65,12,.55);font-size:12px;line-height:1.45}
  .avis b{display:block;font-size:13px}.avis[hidden]{display:none}
  .rien{padding:10px 4px 12px;font-size:12px;opacity:.8}
  .filtre{font-weight:700;font-size:14px;padding:12px 4px 0}
  input{box-sizing:border-box;width:100%;margin:10px 0 4px;font:inherit;font-size:13px;color:#fff;padding:12px 14px;border:0;border-radius:18px;background:rgba(0,0,0,.35)}
  input::placeholder{color:rgba(255,255,255,.6)}`;

const rafraichir = () => ETAT.cartes.forEach((c) => (c.isConnected ? c.dessiner() : null));

class GaletsNotifs extends HTMLElement {
  setConfig(config) { this.config = config; }
  getCardSize() { return 4; }
  getGridOptions() { return { columns: "full", rows: "auto" }; }
  connectedCallback() { ETAT.cartes.add(this); if (this.shadowRoot) this.dessiner(); }
  disconnectedCallback() { ETAT.cartes.delete(this); if (!ETAT.cartes.size) quitter(); }
  set hass(hass) {
    this._hass = hass;
    abonner(hass);
    const gens = Object.keys(hass.states).filter((id) => id.startsWith("person.")).map((id) => `${id}${hass.states[id].attributes.device_trackers}`).join() + hass.user.id;
    /* les registres ne changent presque jamais : inutile de rechercher les appareils à chaque mise à jour */
    if (hass.entities !== this.ent || hass.devices !== this.dev) {
      this.ent = hass.entities; this.dev = hass.devices;
      const liste = this.config.partie === "cameras" ? trouverCameras(hass) : this.config.partie === "portes" ? trouverPortes(hass) : [];
      this.verifier(liste.map((r) => r.id + r.label).join());
    }
    if (gens !== this.gens) { this.gens = gens; this.dessiner(); }
  }
  verifier(trouves) {
    if (this.shadowRoot && trouves === this.trouves) return;
    this.trouves = trouves;
    this.shadowRoot?.replaceChildren();
    this.construire();
    this.gens = null;
  }
  envoyer(changement) {
    this._hass.callWS({ type: "galets/notifications/set", ...(ETAT.choisi ? { user_id: ETAT.choisi } : {}), ...changement })
      .catch((e) => { console.warn(tr("Galets : réglage refusé"), e); rafraichir(); });
  }
  qui() { return (this._hass.user.is_admin && ETAT.choisi) || this._hass.user.id; }
  actif(cle) { return ETAT.prefs?.choices[cle] ?? parDefaut(cle); }
  /* sans application mobile associée à la personne, aucune notification ne peut partir */
  mobile() {
    const p = Object.entries(this._hass.states).find(([id, s]) => id.startsWith("person.") && s.attributes.user_id === this.qui())?.[1];
    return !!p?.attributes.device_trackers?.some((t) => this._hass.entities?.[t]?.platform === "mobile_app");
  }
  construire() {
    const root = this.shadowRoot ?? this.attachShadow({ mode: "open" });
    const t = tableau(this.config, this._hass);
    const carte = el("ha-card");
    carte.style.setProperty("--n", t.colonnes.length);
    if (this.config.partie === "general") { this.choix = el("div", "qui"); carte.append(this.choix);
      this.avis = el("div", "avis");
      const texte = el("div");
      texte.append(el("b", "", tr("Aucun mobile associé à ce compte")), el("span", "", tr("1. Installer l’application Home Assistant sur le téléphone ou la tablette et s’y connecter avec ce compte, en autorisant les notifications. 2. Un administrateur ajoute ensuite l’appareil à la personne : Paramètres, puis Personnes.")));
      this.avis.append(icon("mdi:cellphone-off"), texte);
      this.avis.hidden = true;
      carte.append(this.avis);
    }
    const tete = el("div", "l tete");
    tete.append(el("b", "", t.titre), ...t.colonnes.map(([label, ic]) => { const d = el("div"); d.append(icon(ic), el("span", "", label)); return d; }));
    carte.append(tete);
    this.boutons = [];
    for (const r of t.rangees) {
      const ligne = el("div", "l");
      ligne.style.setProperty("--c", r.accent);
      const nom = el("div", "nom");
      const pastille = el("i");
      pastille.append(icon(r.icon));
      nom.append(pastille, el("span", "", r.label));
      ligne.append(nom, ...r.cles.map((cle, i) => {
        const b = el("button", "s");
        b.setAttribute("role", "switch");
        b.setAttribute("aria-label", `${r.label} : ${t.colonnes[i][0]}`);
        b.append(el("i"));
        b.onclick = () => { if (ETAT.prefs) this.envoyer({ choice: { key: cle, value: !this.actif(cle) } }); };
        this.boutons.push([b, cle]);
        return b;
      }));
      carte.append(ligne);
    }
    const vide = { cameras: tr("Aucune caméra avec détecteur de mouvement"), portes: tr("Aucun capteur d’ouverture") }[this.config.partie];
    if (vide && !t.rangees.length) carte.append(el("div", "rien", vide));
    if (this.config.partie === "agenda") {
      this.puces = el("div", "puces");
      const champ = el("input");
      champ.placeholder = tr("Mot à ignorer, puis Entrée");
      champ.setAttribute("aria-label", tr("Ajouter un mot à ignorer"));
      champ.maxLength = 60;
      champ.enterKeyHint = "done";
      champ.onchange = () => {
        const mot = champ.value.replace(/[,|]/g, " ").trim();
        champ.value = "";
        if (mot && ETAT.prefs && !this.mots().some((m) => simple(m) === simple(mot))) this.envoyer({ ignore: [...this.mots(), mot] });
      };
      carte.append(el("div", "filtre", tr("Rendez-vous à ignorer")), this.puces, champ);
    }
    if (this.config.partie === "general") {
      this.page = el("input");
      this.page.placeholder = tr("Page à ouvrir, ex. /dashboard-cuisine (facultatif)");
      this.page.setAttribute("aria-label", tr("Page ouverte en touchant une notification"));
      this.page.maxLength = 200;
      this.page.onchange = () => ETAT.prefs && this.envoyer({ page: this.page.value.trim().replace(/\/+$/, "") });
      carte.append(this.page);
    }
    root.append(el("style", "", CSS), carte);
    SURFACES.add(this);
  }
  mots() { return ETAT.prefs?.ignore ?? []; }
  dessiner() {
    if (!this._hass || !this.shadowRoot) return;
    if (this.config.partie === "securite") {
      const lignes = JSON.stringify([ETAT.prefs?.available, ETAT.prefs?.custom]);
      if (lignes !== this.lignes) { this.lignes = lignes; this.shadowRoot.replaceChildren(); this.construire(); }
    }
    const mobile = this.mobile();
    for (const [b, cle] of this.boutons) { b.setAttribute("aria-checked", String(this.actif(cle))); b.disabled = !mobile || !ETAT.prefs; }
    if (this.avis) this.avis.hidden = mobile;
    if (this.page && this.shadowRoot.activeElement !== this.page) this.page.value = ETAT.prefs?.page ?? "";
    if (this.puces) this.puces.replaceChildren(...this.mots().map((mot) => {
      const b = el("button", "", `${mot} ✕`);
      b.setAttribute("aria-label", tr("Ne plus ignorer {0}", mot));
      b.onclick = () => this.envoyer({ ignore: this.mots().filter((m) => m !== mot) });
      return b;
    }));
    if (!this.choix) return;
    const gens = Object.entries(this._hass.states)
      .filter(([id, s]) => id.startsWith("person.") && s.attributes.user_id && !(this.config.masquer ?? []).includes(id))
      .map(([, s]) => s.attributes);
    this.choix.hidden = !this._hass.user.is_admin || gens.length < 2;
    this.choix.style.display = this.choix.hidden ? "none" : "";
    this.choix.replaceChildren(...gens.map((p) => {
      const moi = p.user_id === this._hass.user.id;
      const b = el("button", "", moi ? tr("Moi") : p.friendly_name);
      b.setAttribute("aria-pressed", String(p.user_id === this.qui()));
      b.onclick = () => { quitter(); ETAT.essai = 0; ETAT.choisi = moi ? null : p.user_id; abonner(this._hass); rafraichir(); };
      return b;
    }));
  }
}
if (!customElements.get("galets-notifs")) customElements.define("galets-notifs", GaletsNotifs);

