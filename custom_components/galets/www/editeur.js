/* Galets : éditeur visuel et entrée dans « Ajouter une carte » pour toutes les cartes Galets. Aucune dépendance. */
import { tr } from "./langue.js";
(() => {
  const txt = (name, label) => ({ name, label, selector: { text: {} } });
  const oui = (name, label) => ({ name, label, selector: { boolean: {} } });
  const nb = (name, label, min, max) => ({ name, label, selector: { number: { min, max, mode: "box" } } });
  const ico = (name = "icon", label = tr("Icône")) => ({ name, label, selector: { icon: {} } });
  const ent = (name, label, domain, multiple) => ({ name, label, selector: { entity: { ...(domain ? { domain } : {}), multiple: !!multiple } } });
  const choix = (name, label, options, multiple) => ({ name, label, selector: { select: { multiple: !!multiple, mode: multiple ? "list" : "dropdown", options: options.map(([value, l]) => ({ value, label: l })) } } });
  const exclure = ent("exclure", tr("Entités à masquer"), null, true);
  const premier = (hass, domaine) => Object.keys(hass?.states ?? {}).find((id) => id.startsWith(domaine + "."));
  const personnes = (name, label) => ent(name, label, "person", true);

  const CARTES = {
    "galets-titre": { nom: tr("Titre"), champs: [txt("name", tr("Titre")), ico(), oui("salut", tr("Saluer (Bonjour / Bonsoir)"))], base: { name: tr("Titre"), icon: "mdi:home-heart" } },
    "galets-tuile": { nom: tr("Tuile"), champs: [ent("entity", tr("Entité")), txt("name", tr("Nom")), ico(), txt("accent", tr("Couleur (ex. #0097B2)")),
        oui("toggle", tr("Toucher pour allumer / éteindre")), oui("alerte", tr("Entourer en rouge quand actif")), txt("tempo", tr("Rythme de l’animation (ex. 6s)"))],
      stub: (h) => ({ entity: premier(h, "switch") ?? premier(h, "sensor") }) },
    "galets-cadre": { nom: tr("Cadre (caméra, météo ou autre carte)"), editeur: "galets-editeur-cadre",
      stub: (h) => ({ card: { type: "picture-entity", entity: premier(h, "camera"), show_state: false, camera_view: "auto", aspect_ratio: "16:9" } }) },
    "galets-maintenant": { nom: tr("Prochaines heures"), champs: [ent("entity", tr("Météo"), "weather"), ent("temperature", tr("Thermomètre extérieur"), "sensor")], stub: (h) => ({ entity: premier(h, "weather") }) },
    "galets-alarme": { nom: tr("Alarme"), champs: [ent("entity", tr("Centrale"), "alarm_control_panel"), txt("name", tr("Nom"))], stub: (h) => ({ entity: premier(h, "alarm_control_panel") }) },
    "galets-sirenes": { nom: tr("Sirènes"), champs: [ent("entities", tr("Sirènes"), ["siren", "switch"], true)], base: { entities: [] } },
    "galets-liste": { nom: tr("Liste de courses"), champs: [ent("entity", tr("Liste"), "todo"), txt("title", tr("Titre")), oui("rayons", tr("Ranger par rayon")), txt("mots", tr("Vos mots (ex. kombucha = Boissons, sauge = Fruits)"))], defauts: { rayons: true }, stub: (h) => ({ entity: premier(h, "todo") }) },
    "galets-agenda": { nom: tr("Agenda"), champs: [nb("jours", tr("Jours à venir"), 1, 365), nb("nombre", tr("Nombre de rendez-vous"), 1, 20), ent("ignorer", tr("Liste des mots à ignorer"), "todo")], defauts: { jours: 30, nombre: 5 } },
    "galets-chrono": { nom: tr("Chronologie des vidéos"), champs: [txt("dossier", tr("Dossier des clips (media-source://…)"))] },
    "galets-securite-auto": { nom: tr("Liste automatique de capteurs"), champs: [
        choix("groupes", tr("Quoi afficher"), [["ouvertures", tr("Ouvertures")], ["fumee", tr("Fumée, gaz, eau")], ["mouvements", tr("Mouvements")], ["sonnettes", tr("Sonnettes")], ["sabotage", tr("Sabotage")],
          ["piles", tr("Piles")], ["prises", tr("Interrupteurs et prises")], ["energie", tr("Énergie")], ["temperatures", tr("Températures")], ["humidite", tr("Humidité")]], true),
        txt("marque", tr("Marque (ex. Ring, * pour toutes)")), oui("tuiles", tr("Afficher les tuiles")), oui("courbe", tr("Courbe des températures")), exclure],
      defauts: { marque: "*", tuiles: true, courbe: false, groupes: ["ouvertures", "fumee", "mouvements", "sonnettes", "sabotage", "piles"] } },
    "galets-a-surveiller": { nom: tr("À surveiller"), champs: [{ name: "info_piles", type: "constant", label: tr("Piles signalées"), value: tr("selon « Seuil des piles faibles », dans l’intégration Galets") }, exclure] },
    "galets-cameras-auto": { nom: tr("Caméras automatiques"), champs: [oui("interrupteurs", tr("Interrupteurs de détection")), exclure], defauts: { interrupteurs: true } },
    "galets-presence-auto": { nom: tr("Présence"), champs: [personnes("exclure", tr("Personnes à masquer"))] },
    "galets-mises-a-jour": { nom: tr("Mises à jour"), champs: [exclure] },
    "galets-notifs": { nom: tr("Mes notifications"), champs: [choix("partie", tr("Partie"), [["general", tr("Général")], ["cameras", tr("Caméras")], ["securite", tr("Sécurité")], ["portes", tr("Portes")], ["agenda", tr("Agenda")]]), personnes("masquer", tr("Comptes à masquer"))], base: { partie: "general" } },
    "galets-fond": { nom: tr("Mon fond"), champs: [] },
    "galets-chauffage": { nom: tr("Chauffage"), champs: [ent("entity", tr("Radiateur"), "climate"), choix("design", tr("Design"), [["fonte", tr("Fonte")], ["panneau", tr("Panneau")], ["serviettes", tr("Sèche-serviettes")], ["verre", tr("Électrique verre")], ["convecteur", tr("Convecteur")], ["galets", tr("Galets")]]), txt("name", tr("Nom"))], defauts: { design: "fonte" }, stub: (h) => ({ entity: premier(h, "climate"), design: "fonte" }) },
    "galets-chauffage-groupe": { nom: tr("Tous les radiateurs"), champs: [ent("entities", tr("Radiateurs (vide : tous)"), "climate", true), choix("design", tr("Design"), [["fonte", tr("Fonte")], ["panneau", tr("Panneau")], ["serviettes", tr("Sèche-serviettes")], ["verre", tr("Électrique verre")], ["convecteur", tr("Convecteur")], ["galets", tr("Galets")]]), txt("name", tr("Nom"))], defauts: { design: "fonte" }, stub: () => ({ design: "fonte" }) },
    "galets-maison": { nom: tr("Maison"), champs: [{ name: "exterieur", label: tr("Terrasses, balcons"), selector: { area: { multiple: true } } },
        { name: "jardin", label: tr("Jardins, cours"), selector: { area: { multiple: true } } },
        { name: "exclure", label: tr("Pièces à masquer"), selector: { area: { multiple: true } } },
        { name: "garage", label: tr("Garages à part (sans pièce dans Home Assistant)"), selector: { number: { min: 0, max: 3, mode: "box" } } }, ent("porte_garage", tr("Portes de garage (capteurs ou commandes)"), ["cover", "binary_sensor"], true),
        ent("portail", tr("Portail de l’allée (capteur ou commande)"), ["cover", "binary_sensor"]),
        { name: "chiens", label: tr("Chiens dans l’entrée"), selector: { number: { min: 0, max: 2, mode: "box" } } },
        ent("pc", tr("Ordinateurs du bureau"), ["media_player", "device_tracker", "input_boolean"], true)],
      /* une liste à ranger pour chaque pièce qui a plusieurs lumières, déjà remplie */
      pieces: (hass, config) => (window.galetsPieces?.(hass, config) ?? []).filter((p) => p.eclairage.length > 1),
      champsPieces(pieces) {
        return pieces.map((p) => ({ name: `ordre__${p.zone}`, label: `${tr("Ordre des lumières (glisser)")} : ${p.nom}`, selector: { entity: { include_entities: [...p.eclairage], multiple: true, reorder: true } } }));
      } },
    "galets-minuteur": { nom: tr("Minuteur"), champs: [ent("entity", tr("Minuteur"), "timer"), txt("name", tr("Nom")), ent("oeuf", tr("Cuisson des œufs (liste : aucun, coque, mollet, dur, poche)"), "input_select")], stub: (h) => ({ entity: premier(h, "timer") }) },
    "galets-decheterie": { nom: tr("Déchèterie"), champs: [txt("nom", tr("Nom")), txt("ete_matin", tr("Été, matin (09:30-12:30)")), txt("ete_apresmidi", tr("Été, après-midi")),
        txt("hiver_matin", tr("Hiver, matin")), txt("hiver_apresmidi", tr("Hiver, après-midi")), nb("debut_ete", tr("Premier mois d’été (1-12)"), 1, 12), nb("fin_ete", tr("Dernier mois d’été (1-12)"), 1, 12),
        choix("jours_fermes", tr("Jours fermés"), [["1", tr("Lundi")], ["2", tr("Mardi")], ["3", tr("Mercredi")], ["4", tr("Jeudi")], ["5", tr("Vendredi")], ["6", tr("Samedi")], ["0", tr("Dimanche")]], true),
        choix("sans_matin", tr("Jours sans ouverture le matin"), [["1", tr("Lundi")], ["2", tr("Mardi")], ["3", tr("Mercredi")], ["4", tr("Jeudi")], ["5", tr("Vendredi")], ["6", tr("Samedi")], ["0", tr("Dimanche")]], true),
        oui("feries", tr("Fermée les jours fériés"))],
      defauts: { nom: tr("Déchèterie"), ete_matin: "09:30-12:30", ete_apresmidi: "13:30-18:00", hiver_matin: "09:30-12:30", hiver_apresmidi: "13:30-16:30", debut_ete: 4, fin_ete: 10, jours_fermes: ["0"], sans_matin: ["4"], feries: true } },
  };

  class GaletsEditeur extends HTMLElement {
    setConfig(config) { this._config = config; this.dessiner(); }
    set hass(hass) { this._hass = hass; this.dessiner(); }
    async dessiner() {
      if (!this._config || !this._hass) return;
      if (!customElements.get("ha-form")) {
        const outils = await window.loadCardHelpers();
        await outils.createCardElement({ type: "entities", entities: [] }).constructor.getConfigElement();
      }
      const type = this._config.type.replace("custom:", ""), carte = CARTES[type];
      if (!this.form) {
        this.form = document.createElement("ha-form");
        this.form.computeLabel = (c) => c.label ?? c.name;
        this.form.addEventListener("value-changed", (ev) => {
          ev.stopPropagation();
          const valeur = ev.detail.value;
          let config = { ...this._config };
          if (carte.ecrire) config = carte.ecrire(config, valeur);
          else for (const champ of carte.champs) {
            const v = valeur[champ.name], defaut = carte.defauts?.[champ.name];
            const vide = v === undefined || v === "" || (Array.isArray(v) && !v.length && !carte.base?.[champ.name]);
            if (vide || (!(champ.name in this._config) && JSON.stringify(v) === JSON.stringify(defaut))) delete config[champ.name];
            else config[champ.name] = v;
          }
          if (carte.pieces) {
            const sans = { ...config };
            delete sans.ordre_lumieres;
            const defaut = carte.pieces(this._hass, sans), choisi = carte.pieces(this._hass, config);
            const listes = choisi.map((p) => {
              const v = valeur[`ordre__${p.zone}`] ?? p.eclairage;
              return [...v, ...p.eclairage.filter((id) => !v.includes(id))];
            });
            const change = choisi.some((p, i) => JSON.stringify(listes[i]) !== JSON.stringify(defaut.find((d) => d.zone === p.zone)?.eclairage));
            if (change) config.ordre_lumieres = listes.flat();
            else delete config.ordre_lumieres;
          }
          this._config = config;
          this.dispatchEvent(new CustomEvent("config-changed", { bubbles: true, composed: true, detail: { config } }));
        });
        this.append(this.form);
      }
      this.form.hass = this._hass;
      const pieces = carte.pieces?.(this._hass, this._config) ?? [];
      /* le même schéma tant que les pièces ne changent pas, sinon le glisser serait interrompu */
      const cle = JSON.stringify([type, pieces.map((p) => [p.zone, p.nom, [...p.eclairage].sort()])]);
      if (cle !== this._cle) {
        this._cle = cle;
        this.form.schema = pieces.length ? [...carte.champs, ...carte.champsPieces(pieces)] : carte.champs;
      }
      const ordres = Object.fromEntries(pieces.map((p) => [`ordre__${p.zone}`, p.eclairage]));
      this.form.data = { ...(carte.lire ? carte.lire(this._config) : { ...carte.defauts, ...this._config }), ...ordres };
    }
  }
  if (!customElements.get("galets-editeur")) customElements.define("galets-editeur", GaletsEditeur);

  /* Le cadre contient une autre carte : ses réglages, puis l'éditeur habituel de la carte contenue. */
  class GaletsEditeurCadre extends HTMLElement {
    setConfig(config) { this._config = config; this.dessiner(); }
    set hass(hass) { this._hass = hass; this.dessiner(); }
    set lovelace(lovelace) { this._lovelace = lovelace; this.dessiner(); }
    emettre(config) {
      this._config = config;
      this.dispatchEvent(new CustomEvent("config-changed", { bubbles: true, composed: true, detail: { config } }));
      this.dessiner();
    }
    async dessiner() {
      if (!this._config || !this._hass) return;
      await Promise.all([customElements.whenDefined("hui-card-element-editor"), customElements.whenDefined("ha-form")]);
      if (!this.form) {
        this.form = document.createElement("ha-form");
        this.form.computeLabel = (c) => c.label ?? c.name;
        this.form.addEventListener("value-changed", (ev) => {
          ev.stopPropagation();
          const v = ev.detail.value, config = { ...this._config };
          const avant = Array.isArray(config.temperatures) ? config.temperatures : [];
          if (v.mode === "auto") config.temperatures = "auto";
          else if (v.mode === "choix") config.temperatures = (v.pieces ?? []).map((entity) =>
            avant.find((p) => p.entity === entity) ?? { entity, name: this._hass.states[entity]?.attributes.friendly_name ?? entity });
          else delete config.temperatures;
          if (v.sonnette) config.sonnette = true; else delete config.sonnette;
          this.emettre(config);
        });
        const titre = document.createElement("h3");
        titre.textContent = tr("Carte contenue dans le cadre");
        this.interne = document.createElement("hui-card-element-editor");
        this.interne.addEventListener("config-changed", (ev) => {
          ev.stopPropagation();
          if (ev.detail.config) this.emettre({ ...this._config, card: ev.detail.config });
        });
        this.interne.addEventListener("GUImode-changed", (ev) => ev.stopPropagation());
        this.append(this.form, titre, this.interne);
      }
      const t = this._config.temperatures, mode = t === "auto" ? "auto" : Array.isArray(t) ? "choix" : "non";
      this.form.hass = this._hass;
      this.form.schema = [
        choix("mode", tr("Températures des pièces"), [["non", tr("Aucune")], ["auto", tr("Automatique (tous les thermomètres)")], ["choix", tr("Je les choisis")]]),
        ...(mode === "choix" ? [{ name: "pieces", label: tr("Thermomètres"), selector: { entity: { domain: "sensor", device_class: "temperature", multiple: true } } }] : []),
        oui("sonnette", tr("Contour animé (sonnette)"))];
      this.form.data = { mode, pieces: Array.isArray(t) ? t.map((p) => p.entity) : [], sonnette: !!this._config.sonnette };
      this.interne.hass = this._hass;
      this.interne.lovelace = this._lovelace;
      this.interne.value = this._config.card;
    }
  }
  if (!customElements.get("galets-editeur-cadre")) customElements.define("galets-editeur-cadre", GaletsEditeurCadre);

  window.customCards = window.customCards || [];
  for (const [type, carte] of Object.entries(CARTES)) {
    if (!window.customCards.some((c) => c.type === type)) window.customCards.push({ type, name: `Galets · ${carte.nom}`, description: tr("Carte Galets") });
    customElements.whenDefined(type).then(() => {
      const classe = customElements.get(type);
      classe.getConfigElement = () => document.createElement(carte.editeur ?? "galets-editeur");
      classe.getStubConfig = (hass) => ({ ...(carte.base ?? {}), ...(carte.stub?.(hass) ?? {}) });
      /* les cartes se dessinent une seule fois : on demande à Home Assistant de les recréer quand un réglage change */
      const regler = classe.prototype.setConfig;
      classe.prototype.setConfig = function (config) {
        const avant = this.__reglages;
        this.__reglages = JSON.stringify(config);
        regler.call(this, config);
        if (avant && avant !== this.__reglages && this.shadowRoot) queueMicrotask(() => this.dispatchEvent(new CustomEvent("ll-rebuild", { bubbles: true, composed: true })));
      };
    });
  }
})();

