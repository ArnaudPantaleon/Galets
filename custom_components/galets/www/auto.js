/* Galets : liste automatiquement les capteurs (marque, groupes et courbe au choix). Nécessite galets.js. */
import { tr, LIEU } from "./langue.js";
(() => {
  const GROUPES = [
    { titre: tr("Ouvertures"), icone: "mdi:door", accent: "#F57C00", alerte: true,
      garde: (d, c) => d === "binary_sensor" && ["door", "window", "garage_door", "opening"].includes(c),
      pic: (c) => (c === "window" ? "mdi:window-closed-variant" : c === "garage_door" ? "mdi:garage" : "mdi:door") },
    { titre: tr("Fumée, gaz et eau"), icone: "mdi:smoke-detector", accent: "#D32F2F", alerte: true,
      garde: (d, c) => d === "binary_sensor" && ["smoke", "carbon_monoxide", "gas", "moisture", "safety"].includes(c),
      pic: (c) => (c === "moisture" ? "mdi:water-alert" : "mdi:smoke-detector") },
    { titre: tr("Mouvements"), icone: "mdi:motion-sensor", accent: "#0097B2", alerte: true,
      garde: (d, c) => d === "binary_sensor" && c === "motion", pic: () => "mdi:motion-sensor" },
    { titre: tr("Sonnettes"), icone: "mdi:doorbell", accent: "#C79A00", alerte: true,
      garde: (d, c, id) => d === "binary_sensor" && id.endsWith("_ding"), pic: () => "mdi:doorbell" },
    { titre: tr("Sabotage"), icone: "mdi:alert", accent: "#D32F2F", alerte: true, seulementActif: tr("Aucun sabotage"),
      garde: (d, c) => d === "binary_sensor" && c === "tamper", pic: () => "mdi:alert" },
    { titre: tr("Piles"), icone: "mdi:battery", accent: "#00897B",
      garde: (d, c) => d === "sensor" && c === "battery", pic: () => null },
  ];
  const capteur = (classe) => (d, c, id, e) => d === "sensor" && c === classe && !e.entity_category;
  GROUPES.push(
    { titre: tr("Interrupteurs & prises"), icone: "mdi:toggle-switch-outline", accent: "#C79A00", seul: true, bascule: true,
      garde: (d, c, id, e) => (d === "switch" || d === "light") && !e.entity_category, pic: () => null },
    { titre: tr("Énergie"), icone: "mdi:flash", accent: "#6E4BD8", seul: true, garde: capteur("power"), pic: () => "mdi:flash" },
    { titre: tr("Températures"), icone: "mdi:thermometer", accent: "#F57C00", seul: true, garde: capteur("temperature"), pic: () => "mdi:thermometer" },
    { titre: tr("Humidité"), icone: "mdi:water-percent", accent: "#0097B2", seul: true, garde: capteur("humidity"), pic: () => "mdi:water-percent" },
  );
  const CLES = ["ouvertures", "fumee", "mouvements", "sonnettes", "sabotage", "piles", "prises", "energie", "temperatures", "humidite"];
  GROUPES.forEach((g, i) => (g.cle = CLES[i]));
  const piece = (nom) => {
    const n = nom.replace(/^temp[eé]rature\s+/i, "").replace(/\s+\d+$/, "").trim();
    return n.charAt(0).toUpperCase() + n.slice(1);
  };
  /** Tous les thermomètres de la maison (sert aussi à la carte météo : temperatures: auto). */
  window.galetsThermos = (hass) =>
    Object.entries(hass.entities)
      .filter(([id, e]) => !e.hidden && !e.entity_category && hass.states[id]?.attributes.device_class === "temperature" && id.startsWith("sensor."))
      .map(([id]) => {
        const a = hass.devices[hass.entities[id].device_id];
        return { entity: id, name: piece(a?.name_by_user || a?.name || hass.states[id].attributes.friendly_name || id) };
      })
      .sort((a, b) => a.name.localeCompare(b.name, LIEU));
  const cle = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+\d+$/, "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const mort = (s) => !s || s.state === "unavailable" || s.state === "unknown";

  /* Entités modifiées entre deux mises à jour : calculées une fois, partagées par toutes les cartes de la page. */
  const DIFFS = new WeakMap();
  const modifiees = (avant, apres) => {
    if (avant === apres) return [];
    const deja = DIFFS.get(apres);
    if (deja?.avant === avant) return deja.liste;
    const liste = [];
    for (const id in apres) if (apres[id] !== avant[id]) liste.push(id);
    for (const id in avant) if (!(id in apres)) liste.push(id);
    DIFFS.set(apres, { avant, liste });
    return liste;
  };
  /* Faut-il refaire la liste ? Oui si les registres changent, ou si une entité qui concerne la carte a changé. */
  const aRefaire = (carte, avant, hass) =>
    !avant || !carte._signature || avant.entities !== hass.entities || avant.devices !== hass.devices ||
    modifiees(avant.states, hass.states).some((id) => carte.concerne(id, avant.states[id]) || carte.concerne(id, hass.states[id]));

  class GaletsSecuriteAuto extends HTMLElement {
    setConfig(config) { this.config = { marque: "*", sauf_marques: [], exclure: [], courbe: false, groupes: CLES.slice(0, 6), ...config }; this._signature = null; }
    getGridOptions() { return { columns: "full", rows: "auto" }; }
    getCardSize() { return 6; }

    concerne(id, s) {
      const e = s && this._hass.entities[id];
      return !!e && GROUPES.some((g) => this.config.groupes.includes(g.cle) && g.garde(id.split(".")[0], s.attributes.device_class, id, e));
    }
    trouver(hass) {
      const marque = this.config.marque.toLowerCase();
      const trouves = GROUPES.map(() => new Map());
      for (const [id, e] of Object.entries(hass.entities)) {
        const appareil = hass.devices[e.device_id];
        const s = hass.states[id];
        if (!s || e.hidden || this.config.exclure.includes(id)) continue;
        const fabricant = (appareil?.manufacturer || "").toLowerCase();
        if (marque !== "*" && fabricant !== marque) continue;
        const nom = (appareil?.name_by_user || appareil?.name || s.attributes.friendly_name || id).replace(/\s+\d+$/, "");
        GROUPES.forEach((g, i) => {
          if (!this.config.groupes.includes(g.cle) || !g.garde(id.split(".")[0], s.attributes.device_class, id, e)) return;
          if (g.cle === "prises" && this.config.sauf_marques.some((m) => m.toLowerCase() === fabricant)) return;
          if (g.seulementActif && s.state !== "on") return;
          if (g.titre === tr("Piles") && mort(s)) return; // appareil filaire : pas de pile à afficher
          // même appareil vu par deux intégrations : une seule tuile, celle qui répond
          const affiche = g.bascule ? s.attributes.friendly_name || nom : g.seul ? piece(nom) : nom;
          const k = g.seul ? id : cle(nom), deja = trouves[i].get(k);
          if (!deja || (mort(hass.states[deja.id]) && !mort(s))) trouves[i].set(k, { id, nom: affiche, classe: s.attributes.device_class });
        });
      }
      return trouves.map((m) => [...m.values()].sort((a, b) => a.nom.localeCompare(b.nom, LIEU)));
    }

    set hass(hass) {
      const avant = this._hass;
      this._hass = hass;
      if (!this.shadowRoot) {
        this.attachShadow({ mode: "open" }).innerHTML =
          `<style>:host{display:block}.g{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
          .g>.large{grid-column:1/-1}.calme{grid-column:1/-1;font:600 12px Montserrat,sans-serif;color:#fff;opacity:.8;padding:0 6px;text-shadow:0 1px 4px #000}</style><div class="g"></div>`;
      }
      if (aRefaire(this, avant, hass)) {
        const liste = this.trouver(hass);
        const signature = liste.map((l) => l.map((x) => x.id + x.nom).join()).join("|");
        if (signature !== this._signature) { this._signature = signature; this.construire(liste); }
      }
      this._tuiles?.forEach((t) => (t.hass = hass));
    }

    async courbe(grille, liste) {
      /* la place est réservée tout de suite : la courbe reste sous ses tuiles, même chargée plus tard */
      const zone = document.createElement("div");
      zone.className = "large";
      grille.append(zone);
      const outils = await window.loadCardHelpers();
      const carte = outils.createCardElement({ type: "history-graph", hours_to_show: 24, entities: liste.map((x) => ({ entity: x.id, name: x.nom })) });
      carte.className = "large";
      carte.hass = this._hass;
      zone.append(carte);
      this._tuiles.push(carte);
      /* carte de Home Assistant : on l'inscrit pour les effets de saison (neige, sapins…) une fois dessinée */
      await customElements.whenDefined(carte.localName);
      await carte.updateComplete;
      if (carte.shadowRoot && carte.isConnected) (window.galetsSurfaces ??= new Set()).add(carte);
    }

    construire(liste) {
      const grille = this.shadowRoot.querySelector(".g");
      grille.textContent = "";
      this._tuiles?.forEach((t) => window.galetsSurfaces?.delete(t));
      this._tuiles = [];
      const poser = (type, config, large) => {
        const carte = document.createElement(type);
        carte.setConfig(config);
        if (large) carte.className = "large";
        grille.append(carte);
        this._tuiles.push(carte);
      };
      GROUPES.forEach((g, i) => {
        if (!this.config.groupes.includes(g.cle) || (!liste[i].length && !g.seulementActif)) return;
        poser("galets-titre", { name: g.titre, icon: g.icone }, true);
        if (!liste[i].length) {
          const p = document.createElement("div");
          p.className = "calme"; p.textContent = g.seulementActif;
          grille.append(p);
        }
        (this.config.tuiles === false ? [] : liste[i]).forEach((x) => {
          const config = { entity: x.id, name: x.nom, accent: g.accent, alerte: g.alerte, tempo: "7s" };
          const pic = g.pic(x.classe);
          if (pic) config.icon = pic;
          if (g.bascule) config.toggle = true;
          poser("galets-tuile", config);
        });
        if ((g.cle === "temperatures" || g.cle === "humidite") && this.config.courbe) {
          poser("galets-titre", { name: tr("Évolution sur 24 h"), icon: "mdi:chart-line" }, true);
          this.courbe(grille, liste[i]);
        }
      });
    }
  }
  if (!customElements.get("galets-securite-auto")) customElements.define("galets-securite-auto", GaletsSecuriteAuto);

  /* --- Autres listes automatiques : à surveiller, caméras, présence, mises à jour --- */
  const appareilDe = (hass, id) => hass.devices[hass.entities[id]?.device_id];
  const nomDe = (hass, id) => {
    const a = appareilDe(hass, id);
    return (a?.name_by_user || a?.name || hass.states[id].attributes.friendly_name || id).replace(/\s+\d+$/, "");
  };
  const visibles = (hass, config) =>
    Object.entries(hass.entities).filter(([id, e]) => hass.states[id] && !e.hidden && !config.exclure?.includes(id));
  const titre = (name, ic) => ({ type: "galets-titre", config: { name, icon: ic }, large: true });
  const tuile = (entity, name, ic, accent, plus) => ({ type: "galets-tuile", config: { entity, name, accent, tempo: "7s", ...(ic ? { icon: ic } : {}), ...plus } });

  class Auto extends HTMLElement {
    setConfig(config) { this.config = { exclure: [], ...config }; this._signature = null; }
    getGridOptions() { return { columns: "full", rows: "auto" }; }
    getCardSize() { return 2; }
    concerne() { return true; }
    set hass(hass) {
      const avant = this._hass;
      this._hass = hass;
      if (!this.shadowRoot) {
        this.attachShadow({ mode: "open" }).innerHTML =
          `<style>:host{display:block}.g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
          .g>.large{grid-column:1/-1}.calme{grid-column:1/-1;font:600 13px Montserrat,sans-serif;color:#fff;padding:10px 16px;border-radius:26px 16px 24px 18px;background:rgba(46,158,79,.45)}</style><div class="g"></div>`;
      }
      if (aRefaire(this, avant, hass)) this.construire(this.lister(hass));
      this._cartes.forEach((c) => (c.hass = hass));
    }
    construire(items) {
      const signature = JSON.stringify(items);
      if (signature !== this._signature) {
        this._signature = signature;
        const grille = this.shadowRoot.querySelector(".g");
        grille.textContent = "";
        this._cartes = [];
        for (const x of items) {
          let carte;
          if (x.texte) { carte = document.createElement("div"); carte.className = "calme"; carte.textContent = x.texte; }
          else {
            carte = document.createElement(x.type);
            carte.setConfig(x.config);
            if (x.large) carte.className = "large";
            this._cartes.push(carte);
          }
          grille.append(carte);
        }
      }
    }
  }

  const SURVEILLEES = new Set(["door", "window", "garage_door", "opening", "tamper", "smoke", "carbon_monoxide", "gas", "moisture", "battery", "temperature"]);
  const seuilDe = (hass) => Object.values(hass.entities).find((e) => e.platform === "galets" && e.translation_key === "battery_threshold")?.entity_id;

  class ASurveiller extends Auto {
    concerne(id, s) { return id === this._seuil || SURVEILLEES.has(s?.attributes.device_class); }
    lister(hass) {
      const vus = new Map();
      this._seuil = seuilDe(hass);
      const seuil = Number(hass.states[this._seuil]?.state) || 15;
      for (const [id, e] of visibles(hass, this.config)) {
        if (e.platform === "mobile_app") continue;
        const s = hass.states[id], d = id.split(".")[0], c = s.attributes.device_class;
        let alerte;
        if (d === "binary_sensor" && s.state === "on") {
          if (["door", "window", "garage_door", "opening"].includes(c)) alerte = ["ouvert", "mdi:door-open", "#F57C00"];
          else if (c === "tamper") alerte = ["sabotage", "mdi:alert-octagon", "#D32F2F"];
          else if (["smoke", "carbon_monoxide", "gas", "moisture"].includes(c)) alerte = ["danger", "mdi:alert", "#D32F2F"];
        } else if (d === "sensor" && c === "battery" && s.state !== "" && Number(s.state) <= seuil) alerte = ["pile", "mdi:battery-alert", "#C2410C"];
        else if (s.state === "unavailable" && !e.entity_category && (["door", "window", "smoke", "moisture", "temperature"].includes(c)))
          alerte = ["injoignable", "mdi:lan-disconnect", "#64748B"];
        if (!alerte) continue;
        const nom = nomDe(hass, id);
        vus.set(alerte[0] + nom.toLowerCase().replace(/[^a-z0-9]/g, ""), tuile(id, nom, alerte[1], alerte[2], { alerte: alerte[0] !== "pile" }));
      }
      const liste = [...vus.values()];
      return [titre(tr("À surveiller"), "mdi:eye-check"), ...(liste.length ? liste : [{ texte: tr("✓ Tout va bien") }])];
    }
  }

  class CamerasAuto extends Auto {
    concerne(id, s) { return /^(camera|switch)\./.test(id) || id.endsWith("_ding") || s?.attributes.device_class === "doorbell"; }
    lister(hass) {
      const cameras = new Map(), detections = new Map(), sonnettes = new Set();
      for (const [id] of visibles(hass, this.config)) {
        const [d] = id.split("."), nom = nomDe(hass, id), k = nom.toLowerCase();
        if (id.endsWith("_ding") || hass.states[id].attributes.device_class === "doorbell") sonnettes.add(k);
        if (d === "camera") {
          const deja = cameras.get(k);
          const note = (i) => (hass.states[i].state === "unavailable" ? 0 : 2) + (i.endsWith("_snapshot") ? 0 : 1);
          if (!deja || note(id) > note(deja.id)) cameras.set(k, { id, nom });
        }
        if (d === "switch" && /(detection_de_mouvement|motion_detection)$/.test(id) && (!detections.has(k) || id.endsWith("detection_de_mouvement")))
          detections.set(k, { id, nom });
      }
      const rang = ([k, x]) => (sonnettes.has(k) && x.id.includes("porte") ? "0" : "1") + x.nom;
      const liste = [...cameras].sort((a, b) => rang(a).localeCompare(rang(b), LIEU));
      if (!liste.length) return [];
      const items = this.config.apercus === false ? [] : [titre(tr("Caméras"), "mdi:cctv"), ...liste.map(([, x], i) => ({
        type: "galets-cadre", large: i === 0 && liste.length % 2 === 1,
        config: { card: { type: "picture-entity", entity: x.id, name: x.nom, show_state: false, camera_view: "auto", aspect_ratio: "16:9" } },
      }))];
      if (this.config.interrupteurs !== false && detections.size) {
        const couleurs = ["#2E9E4F", "#0097B2", "#C79A00", "#6E4BD8", "#E0447C"];
        items.push(titre(tr("Détection des caméras"), "mdi:eye"), ...[...detections.values()]
          .sort((a, b) => a.nom.localeCompare(b.nom, LIEU))
          .map((x, i) => tuile(x.id, x.nom, "mdi:eye", couleurs[i % couleurs.length])));
      }
      return items;
    }
  }

  class PresenceAuto extends Auto {
    concerne(id) { return id.startsWith("person."); }
    lister(hass) {
      const couleurs = ["#2E9E4F", "#E0447C", "#0097B2", "#6E4BD8", "#C79A00"];
      return Object.keys(hass.states)
        .filter((id) => id.startsWith("person.") && !this.config.exclure.includes(id))
        .sort()
        .map((id, i) => tuile(id, String(hass.states[id].attributes.friendly_name ?? id.split(".")[1]).split(" ")[0], null, couleurs[i % couleurs.length]));
    }
  }

  class MisesAJour extends Auto {
    concerne(id) { return id.startsWith("update."); }
    lister(hass) {
      const liste = visibles(hass, this.config)
        .filter(([id]) => id.startsWith("update.") && hass.states[id].state === "on")
        .map(([id]) => tuile(id, hass.states[id].attributes.title || nomDe(hass, id), "mdi:package-up", "#2F7FC1"));
      return liste.length ? [titre(tr("Mises à jour"), "mdi:package-up"), ...liste] : [];
    }
  }
  for (const [nom, classe] of Object.entries({ "galets-a-surveiller": ASurveiller, "galets-cameras-auto": CamerasAuto,
    "galets-presence-auto": PresenceAuto, "galets-mises-a-jour": MisesAJour }))
    if (!customElements.get(nom)) customElements.define(nom, classe);
})();

