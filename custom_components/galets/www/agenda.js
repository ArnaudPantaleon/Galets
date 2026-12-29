/** Carte « Galets » : les prochains rendez-vous de tous les calendriers (un calendrier ajouté apparaît seul). */
import { tr, LIEU } from "./langue.js";
const SURFACES = (window.galetsSurfaces ??= new Set());
const COULEURS = ["var(--primary-color,#f472b6)", "var(--accent-color,#2dd4bf)", "#f0b429", "#8b7cf6", "#f4724a", "#4aa8f4"];
/* couleurs proposées ; le choix est enregistré sur le compte et suit l'utilisateur d'un appareil à l'autre */
const PALETTE = [[tr("Rose"), "#e0447c"], [tr("Rouge"), "#e5484d"], [tr("Orange"), "#f4724a"], [tr("Jaune"), "#d99a06"], [tr("Vert"), "#2e9e4f"], [tr("Turquoise"), "#14a398"], [tr("Bleu"), "#2f7fc1"], [tr("Violet"), "#6e4bd8"]];
const CLE = "galets_agenda_couleurs";
/* comparaison sans majuscules ni accents ; la liste est une suite de mots séparés par des virgules */
const simple = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const mots = (etat) => (!etat || etat.state === "unknown" || etat.state === "unavailable" ? [] : etat.state.split(",").map((m) => m.trim()).filter(Boolean));
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const CSS = `
  :host{display:block;font-family:Montserrat,var(--paper-font-body1_-_font-family,sans-serif);color:#fff}
  ha-card{display:grid;gap:6px;padding:12px;color:#fff;border-radius:30px 18px 28px 20px;
    background:linear-gradient(155deg,rgba(28,28,36,.44),rgba(20,20,28,.28));
    backdrop-filter:blur(16px) saturate(145%);-webkit-backdrop-filter:blur(16px) saturate(145%);
    border:1px solid rgba(255,255,255,.14);border-top-color:rgba(255,255,255,.24);
    box-shadow:0 8px 24px rgba(0,0,0,.26),inset 0 1px 0 rgba(255,255,255,.08)}
  .e{display:flex;align-items:center;gap:10px;padding:6px 10px 6px 6px;border-radius:14px;background:rgba(0,0,0,.28);color:#fff}
  .j{flex:none;display:grid;justify-items:center;align-content:center;width:44px;height:44px;line-height:1.1;color:#fff;
    background:color-mix(in srgb,var(--c) 70%,#000);border-radius:56% 44% 50% 50%/48% 52% 48% 52%}
  .j small{font-size:9px;text-transform:uppercase}.j b{font-size:16px}
  .t{min-width:0;line-height:1.3}.t b,.t small{display:block}.t b{font-size:13px;overflow-wrap:anywhere}.t small{font-size:11px;opacity:.85}
  .e.proche{box-shadow:inset 0 0 0 2px var(--c)}
  .vide{font-size:13px;opacity:.8;padding:6px}
  button{font:inherit;color:inherit;border:0;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent}
  button.j small,button.j b{display:block}
  .choix{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;padding:8px;border-radius:18px;background:rgba(0,0,0,.35)}
  .choix button{width:28px;height:28px;border-radius:56% 44% 50% 50%/48% 52% 48% 52%}
  .choix button[aria-pressed="true"]{box-shadow:0 0 0 3px #fff}`;

class GaletsAgenda extends HTMLElement {
  setConfig(config) { this.config = config; }
  getCardSize() { return 4; }
  getGridOptions() { return { columns: "full", rows: "auto" }; }
  disconnectedCallback() { this.arret?.then((stop) => stop?.()).catch(() => {}); this.arret = null; }
  ecouter(hass) {
    if (this.arret || !this.isConnected) return;
    this.arret = hass.connection.subscribeMessage((m) => {
      if (m.ignore.join() === (this.mots ?? []).join()) return;
      this.mots = m.ignore;
      this.hass = this._hass;
    }, { type: "galets/notifications/subscribe" });
    this.arret.catch(() => {});
  }
  set hass(hass) {
    this._hass = hass;
    if (!this.shadowRoot) {
      const root = this.attachShadow({ mode: "open" });
      this.carte = el("ha-card");
      this.carte.append(el("div", "vide", tr("Chargement…")));
      root.append(el("style", "", CSS), this.carte);
      SURFACES.add(this);
      this.couleurs = {};
      hass.callWS?.({ type: "frontend/get_user_data", key: CLE })
        .then((r) => { this.couleurs = { ...r?.value, ...this.couleurs }; if (this.evenements) this.dessiner(); })
        .catch(() => {});
    }
    const ids = this.config.entities ?? Object.keys(hass.states).filter((id) => id.startsWith("calendar.")).sort();
    /* on relit quand un calendrier change, et sinon toutes les 10 minutes */
    /* chaque personne a ses mots à masquer : ceux de « Mes notifications », sauf si une autre liste est choisie */
    if (!this.config.ignorer) this.ecouter(hass);
    /* « ignorer » : la liste de tâches des notifications (lignes « <id utilisateur>|ignore:<mot> ») */
    this.liste = typeof this.config.ignorer === "string" ? this.config.ignorer : this.config.ignorer?.[hass.user?.id];
    const cle = ids.map((id) => `${id}:${hass.states[id]?.last_updated}`).join() + hass.states[this.liste]?.state + hass.states[this.liste]?.last_updated + this.mots?.join() + Math.floor(Date.now() / 600000);
    if (cle !== this.cle) { this.cle = cle; this.charger(ids); }
  }
  async charger(ids) {
    const debut = new Date();
    const fin = new Date(debut.getTime() + (this.config.jours ?? 30) * 86400000);
    const cle = this.cle;
    const reponses = await Promise.allSettled(ids.map((id) =>
      this._hass.callApi("GET", `calendars/${id}?start=${encodeURIComponent(debut.toISOString())}&end=${encodeURIComponent(fin.toISOString())}`)));
    if (cle !== this.cle) return;
    let ignores = this.config.ignorer ? mots(this._hass.states[this.liste]) : this.mots ?? [];
    if (this.liste?.startsWith("todo.")) {
      const debutLigne = `${this._hass.user.id}|ignore:`;
      const r = await this._hass.callWS({ type: "todo/item/list", entity_id: this.liste }).catch(() => ({ items: [] }));
      ignores = r.items.filter((i) => i.status === "needs_action" && i.summary.startsWith(debutLigne)).map((i) => i.summary.slice(debutLigne.length));
      if (cle !== this.cle) return;
    }
    const masques = ignores.map(simple);
    const evenements = reponses.flatMap((r, i) => (r.status === "fulfilled" ? r.value : []).map((e) => {
      const journee = !e.start.dateTime;
      return {
        titre: e.summary, lieu: e.location, journee,
        debut: new Date(journee ? `${e.start.date}T00:00:00` : e.start.dateTime),
        nom: this._hass.states[ids[i]]?.attributes.friendly_name ?? ids[i],
        calendrier: ids[i],
        defaut: COULEURS[i % COULEURS.length],
      };
    })).filter((e) => !masques.some((m) => simple(e.titre).includes(m))).sort((a, b) => a.debut - b.debut).slice(0, this.config.nombre ?? 5);
    this.evenements = evenements;
    this.erreur = reponses.some((r) => r.status === "rejected");
    this.dessiner();
  }
  choisirCouleur(calendrier, couleur) {
    this.couleurs = { ...this.couleurs, [calendrier]: couleur };
    this.ouvert = null;
    this.dessiner();
    this._hass.callWS({ type: "frontend/set_user_data", key: CLE, value: this.couleurs }).catch(() => {});
  }
  dessiner() {

    const aujourdhui = iso(new Date());
    const d = new Date(); d.setDate(d.getDate() + 1);
    const demain = iso(d);
    const lignes = this.evenements.flatMap((e, rang) => {
      /* un évènement commencé avant aujourd'hui et toujours en cours se range à aujourd'hui */
      const quand = e.debut < new Date(`${aujourdhui}T00:00:00`) ? new Date() : e.debut;
      const jour = iso(quand);
      const ligne = el("div", jour === aujourdhui || jour === demain ? "e proche" : "e");
      const couleur = this.couleurs[e.calendrier] ?? e.defaut;
      ligne.style.setProperty("--c", couleur);
      /* toucher la pastille ouvre le choix de la couleur du calendrier */
      const pastille = el("button", "j");
      pastille.setAttribute("aria-label", tr("Changer la couleur du calendrier {0}", e.nom));
      pastille.onclick = () => { this.ouvert = this.ouvert === rang ? null : rang; this.dessiner(); };
      pastille.append(el("small", "", quand.toLocaleDateString(LIEU, { month: "short" })), el("b", "", String(quand.getDate())));
      const texte = el("div", "t");
      const nomJour = jour === aujourdhui ? tr("Aujourd'hui") : jour === demain ? tr("Demain")
        : quand.toLocaleDateString(LIEU, { weekday: "long" }).replace(/^./, (l) => l.toUpperCase());
      const heure = e.journee ? "" : e.debut.toLocaleTimeString(LIEU, { hour: "2-digit", minute: "2-digit" });
      texte.append(el("b", "", e.titre), el("small", "", [nomJour, heure, e.lieu || e.nom].filter(Boolean).join(" · ")));
      ligne.append(pastille, texte);
      if (this.ouvert !== rang) return [ligne];
      const choix = el("div", "choix");
      for (const [nom, valeur] of PALETTE) {
        const b = el("button");
        b.style.background = valeur;
        b.setAttribute("aria-label", nom);
        b.setAttribute("aria-pressed", String(couleur === valeur));
        b.onclick = () => this.choisirCouleur(e.calendrier, valeur);
        choix.append(b);
      }
      return [ligne, choix];
    });
    if (this.erreur) lignes.push(el("div", "vide", tr("Un calendrier n'a pas répondu.")));
    this.carte.replaceChildren(...(lignes.length ? lignes : [el("div", "vide", tr("Rien de prévu pour le moment."))]));
  }
}
if (!customElements.get("galets-agenda")) customElements.define("galets-agenda", GaletsAgenda);

/** Les mots qui masquent un rendez-vous, sur l'accueil comme dans les notifications (stockés dans un input_text). */
class GaletsAgendaFiltre extends HTMLElement {
  setConfig(config) { this.config = config; }
  getCardSize() { return 2; }
  getGridOptions() { return { columns: "full", rows: "auto" }; }
  set hass(hass) {
    this._hass = hass;
    if (!this.shadowRoot) {
      const root = this.attachShadow({ mode: "open" });
      const carte = el("ha-card");
      this.puces = el("div", "puces");
      this.champ = el("input");
      this.champ.placeholder = tr("Mot à ignorer, puis Entrée");
      this.champ.setAttribute("aria-label", tr("Ajouter un mot à ignorer"));
      this.champ.enterKeyHint = "done";
      this.champ.onchange = () => {
        const ajout = this.champ.value.replace(/,/g, " ").trim();
        this.champ.value = "";
        const liste = mots(this._hass.states[this.config.entity]);
        if (ajout && !liste.some((m) => simple(m) === simple(ajout))) this.enregistrer([...liste, ajout]);
      };
      carte.append(el("div", "titre", tr("Rendez-vous à ignorer")), this.puces, this.champ);
      root.append(el("style", "", CSS + CSS_FILTRE), carte);
      SURFACES.add(this);
    }
    const etat = hass.states[this.config.entity];
    if (etat === this.vu) return;
    this.vu = etat;
    this.puces.replaceChildren(...mots(etat).map((mot) => {
      const b = el("button", "", `${mot} ✕`);
      b.setAttribute("aria-label", tr("Ne plus ignorer {0}", mot));
      b.onclick = () => this.enregistrer(mots(this._hass.states[this.config.entity]).filter((m) => m !== mot));
      return b;
    }));
  }
  enregistrer(liste) {
    this._hass.callService("input_text", "set_value", { entity_id: this.config.entity, value: liste.join(", ").slice(0, 255) });
  }
}
const CSS_FILTRE = `
  .titre{font-weight:700;font-size:14px;padding:2px 4px}
  .puces{display:flex;flex-wrap:wrap;gap:8px}.puces:empty{display:none}
  .puces button{padding:8px 14px;border-radius:28px 16px 26px 18px;background:#6e4bd8;font-size:13px;font-weight:700}
  input{font:inherit;font-size:13px;color:#fff;min-width:0;padding:12px 14px;border:0;border-radius:18px;background:rgba(0,0,0,.35)}
  input::placeholder{color:rgba(255,255,255,.6)}`;
if (!customElements.get("galets-agenda-filtre")) customElements.define("galets-agenda-filtre", GaletsAgendaFiltre);

