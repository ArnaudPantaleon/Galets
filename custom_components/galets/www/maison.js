/* Galets : la maison en 3D. Une pièce par pièce de Home Assistant, qui vit au rythme des appareils. Les images (maison3d/) sont des rendus maison. Aucune dépendance. */
import { tr, LIEU } from "./langue.js";
import { vide } from "./vide.js";
import { vague, LECTEUR } from "./galets.js";
(() => {
  const BASE = new URL("./maison3d/", import.meta.url), NS = "http://www.w3.org/2000/svg";
  let meta;
  const charger = () => (meta ??= fetch(new URL("meta.json", BASE)).then((r) => r.json()).catch((e) => { meta = undefined; throw e; }));

  /* le décor d'une pièce se devine à son nom ; « types » dans la configuration a le dernier mot */
  const DECORS = [["allee", /allee|driveway|parvis/], ["jardin", /jardin|garden|pelouse|potager|verger|lawn|\b(cour|yard)\b/], ["exterieur", /terrasse|balcon|exterieur|outdoor|patio|piscine|veranda|porche/], ["enfant", /enfant|kid|bebe|nursery/], ["chambre", /chambre|bedroom|parent/], ["entree", /entree|vestibule|\bhall\b|hallway|entrance/], ["mezzanine", /mezzanine/], ["salon", /salon|sejour|living|lounge/], ["cuisine", /cuisine|kitchen/],
    ["bain", /sdb|bain|douche|bath|toilet|wc/], ["garage", /garage|carport/], ["buanderie", /buanderie|laundry|cellier/], ["technique", /technique|cave|chaufferie|sous.?sol|maison|utility/],
    ["atelier", /atelier|bureau|office|travaux|workshop/]];
  const RANG = ["allee", "jardin", "exterieur", "garage", "technique", "buanderie", "atelier", "entree", "cuisine", "grenier", "salon", "bain", "enfant", "chambre", "mezzanine"];
  const DEHORS = ["allee", "jardin", "exterieur"], aPart = (type) => type === "garage" || DEHORS.includes(type);
  const decor = (zone, nom) => { const t = `${zone} ${nom}`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); return DECORS.find(([, r]) => r.test(t))?.[0] ?? "grenier"; };
  /* ces interrupteurs commandent autre chose qu’une lampe : toujours confirmer */
  const SENSIBLE = /sirene|siren|alarm|portail|porte|garage|gate|door|serrure|lock|gache|congel|freezer|frigo|fridge|box|router|serveur|server|nas\b|pompe|pump|chaudiere|boiler|chauffe/;
  const REGLAGE = /detection|motion|child.?lock|securite.?enfant|indicat|[ _]led\b|permit.?join|do.?not.?disturb|ne.?pas.?deranger|shuffle|repeat|update/;
  const MINUTE = 60000;
  const simple = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const SAISONS = { hiver: "linear-gradient(#5d6f9e,#c9b7c4)", printemps: "linear-gradient(#6fb0e8,#e7f3df)", ete: "linear-gradient(#3d93e6,#ffe2ad)", automne: "linear-gradient(#7d8fae,#f0c58f)" };
  const saisonDe = (mois) => mois < 2 || mois === 11 ? "hiver" : mois < 5 ? "printemps" : mois < 8 ? "ete" : "automne";

  /* les chiens de l'entrée : leurs deux coussins et leurs coins de jeu (mètres, dans la pièce) */
  const COUSSINS = [[-1.02, -0.35, 0.12], [0.12, -0.82, 0.12]], JEU = [[[-0.8, -0.9, 0], [-0.65, -0.55, 0], [-0.55, -1.05, 0]], [[0.5, -0.55, 0], [0.35, -1.05, 0], [0.65, -0.8, 0]]];
  const TRANCHE = 45000, hasard = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
  /* la nuit ils dorment ; matin et soir ils jouent souvent ; en journée, surtout la sieste */
  const activite = (quand) => {
    const h = new Date(quand).getHours(), r = hasard(Math.floor(quand / TRANCHE));
    if (h >= 22 || h < 7) return "dort";
    const vif = (h >= 7 && h < 10) || (h >= 17 && h < 22);
    return r < (vif ? 0.6 : 0.2) ? "joue" : r < (vif ? 0.85 : 0.4) ? "assis" : "dort";
  };

  const GRIS = [150, 154, 160], TEINTES = [[7, [70, 150, 255]], [12, [150, 200, 255]], [16, [255, 238, 215]], [19, [255, 180, 90]], [22, [255, 125, 50]], [28, [240, 50, 40]]];
  const reunir = (a, b) => { const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y); return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y }; };
  const teinte = (t) => { let i = 1; while (i < TEINTES.length - 1 && t > TEINTES[i][0]) i++; const [a, ca] = TEINTES[i - 1], [b, cb] = TEINTES[i], k = Math.min(1, Math.max(0, (t - a) / (b - a))); return ca.map((v, n) => v + (cb[n] - v) * k); };

  const el = (t, a = {}, p) => { const n = document.createElementNS(NS, t); for (const k in a) n.setAttribute(k, a[k]); p?.append(n); return n; };
  const pts = (q) => q.map((p) => p.join(",")).join(" ");
  /* les blancs, du chaud au froid, et tout le cercle des couleurs */
  const BLANCS = [[255, 217, 160], [223, 239, 255]];
  const blanc = (v) => BLANCS[0].map((c, i) => Math.round(c + (BLANCS[1][i] - c) * v));
  const nuance = (v) => [5, 3, 1].map((n) => { const k = (n + v * 5.5) % 6; return Math.round(255 * (1 - Math.max(0, Math.min(k, 4 - k, 1)))); });
  /* l'endroit d'une gamme le plus proche de la couleur actuelle de la lampe */
  const placeDe = (gamme, rvb) => {
    if (!rvb) return 0;
    let place = 0, ecart = Infinity;
    for (let i = 0; i <= 200; i++) {
      const e = gamme(i / 200).reduce((t, c, k) => t + (c - rvb[k]) ** 2, 0);
      if (e < ecart) [place, ecart] = [i / 200, e];
    }
    return place;
  };
  /* les blancs que toutes ces lampes savent faire, en kelvins ; à défaut, ceux de la première */
  const plageBlancs = (etats) => {
    const bornes = etats.map((e) => [e.attributes.min_color_temp_kelvin ?? 2000, e.attributes.max_color_temp_kelvin ?? 6500]);
    const min = Math.max(...bornes.map((b) => b[0])), max = Math.min(...bornes.map((b) => b[1]));
    return min < max ? [min, max] : bornes[0];
  };
  const html = (t, cls, texte) => { const n = document.createElement(t); if (cls) n.className = cls; if (texte !== undefined) n.textContent = texte; return n; };
  const nombre = (s) => { const n = parseFloat(s); return Number.isFinite(n) ? n : undefined; };
  const ecrit = (n, d = 1) => n.toLocaleString(LIEU, { maximumFractionDigits: d });

  const CSS = `
    ha-card:not(.galets-vide){display:block;padding:6px;border-radius:40px 22px 36px 24px;overflow:hidden}
    [hidden]{display:none!important}
    #cadre{position:relative;overflow:hidden;border-radius:36px 18px 32px 20px;aspect-ratio:var(--forme,4/3)}
    #vue{display:block;width:100%;height:100%}
    .tombe{animation:tombe .7s cubic-bezier(.2,.9,.3,1.15) both}@keyframes tombe{from{transform:translateY(-260px);opacity:0}}
    .fondu{transition:opacity 1.1s ease}
    #bulles{pointer-events:none;transition:opacity .6s}
    .bulle rect{fill:#18221e;fill-opacity:.84;stroke:#ffffff44}.bulle text{fill:#f2f6f4;font:700 15px Montserrat,system-ui,sans-serif;text-anchor:middle}.bulle .al{fill:#ffb74d;font-size:13px}
    .cible{fill:transparent;cursor:pointer;outline:none}.cible:hover,.cible:focus-visible{fill:#ffffff1a}
    #grains{position:absolute;inset:0;pointer-events:none;overflow:hidden}#grains i{position:absolute;top:0;display:block;animation:chute linear infinite}
    @keyframes chute{from{transform:translate(0,-5vh)}50%{transform:translate(3vw,35vh) rotate(180deg)}to{transform:translate(0,75vh) rotate(360deg)}}
    #grains i.luciole{animation:luciole ease-in-out infinite alternate}@keyframes luciole{to{transform:translate(40px,-30px);opacity:.15}}
    .onde{animation:monte 2.2s linear infinite}.vapeur{animation:monte 2.4s linear infinite}@keyframes monte{0%{transform:translateY(10px);opacity:0}40%{opacity:1}100%{transform:translateY(-22px);opacity:0}}
    .fumee{animation:fumee 5s linear infinite;transform-box:fill-box;transform-origin:center}@keyframes fumee{0%{transform:translate(0,0) scale(.4);opacity:0}25%{opacity:.7}100%{transform:translate(50px,-110px) scale(2.2);opacity:0}}
    .defile{animation:defile 4s linear infinite}@keyframes defile{to{transform:translateX(-40px)}}
    .vent{stroke-dasharray:14 30;animation:vent 1.1s linear infinite}@keyframes vent{to{stroke-dashoffset:-44}}
    .flotte{animation:flotte 7s ease-in-out infinite}@keyframes flotte{25%{transform:translate(14px,-4px)}50%{transform:translate(30px,1px)}75%{transform:translate(12px,3px)}}
    .tangue{animation:tangue 1.7s ease-in-out infinite;transform-box:fill-box;transform-origin:50% 80%}@keyframes tangue{0%,100%{transform:rotate(-8deg)}50%{transform:rotate(8deg)}}
    .rond{animation:rond 2.6s ease-out infinite;transform-box:fill-box;transform-origin:center}@keyframes rond{from{transform:scale(.4);opacity:.9}to{transform:scale(1.5);opacity:0}}
    .led{animation:led 1.3s steps(2,start) infinite}@keyframes led{50%{opacity:.15}}
    .ventilo{animation:tourne 1.2s linear infinite;transform-box:fill-box;transform-origin:center}
    .code{stroke-dasharray:80;animation:tape 3.2s linear infinite}@keyframes tape{from{stroke-dashoffset:80}60%,to{stroke-dashoffset:0}}
    .courbe{stroke-dasharray:24 8;animation:vent 1.6s linear infinite}
    .barre{transform-box:fill-box;transform-origin:bottom;animation:barre 1.8s ease-in-out infinite alternate}@keyframes barre{to{transform:scaleY(2.4)}}
    .linge{animation:tourne .9s linear infinite;transform-box:fill-box;transform-origin:center}@keyframes tourne{to{transform:rotate(360deg)}}
    .dort *{animation-play-state:paused!important}
    .chien{pointer-events:none;transition:transform linear}
    .souffle{animation:souffle 3.4s ease-in-out infinite alternate}@keyframes souffle{to{transform:scale(1.025,1.06)}}
    .zzz{animation:monte 3s linear infinite;fill:#fff;font:700 22px Montserrat,system-ui,sans-serif}
    dialog{width:min(980px,96vw);max-height:92vh;overflow:auto;box-sizing:border-box;padding:12px;color:#f2f6f4;background:linear-gradient(155deg,#24332d,#131a17);border:1px solid #ffffff33;border-radius:44px 22px 38px 26px;font-family:Montserrat,system-ui,sans-serif}
    dialog[open]{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(250px,1fr);gap:10px;animation:grandit .5s cubic-bezier(.2,.9,.3,1.1)}
    dialog::backdrop{background:#0b100ecc}
    @keyframes grandit{from{transform:scale(.3);opacity:0}}
    @media(max-width:720px){dialog[open]{grid-template-columns:1fr}}
    .vue-cam{display:block;width:100%;border-radius:22px 12px;margin-bottom:6px;cursor:pointer;background:#0006}
    #grand{width:100%;max-height:74vh;align-self:center}
    .entete{display:flex;justify-content:space-between;align-items:center;gap:8px}h2{margin:4px 0;font-size:20px}h4{margin:12px 0 6px;font-size:13px;color:#a9bdb4}
    .rang{display:flex;gap:6px;flex-wrap:wrap}
    button{font:700 13px Montserrat,system-ui,sans-serif;color:#fff;background:#ffffff1c;border:0;min-height:40px;padding:0 14px;cursor:pointer;border-radius:20px 12px}
    button.oui{background:#8FC4A8;color:#131816}button.sur{background:#d85a30}
    .attente{animation:attente 1s ease-in-out infinite}@keyframes attente{50%{opacity:.4}}
    .lg.nuancier{height:44px;padding:0;flex:none;cursor:pointer}
    .lg.nuancier i{position:absolute;top:50%;width:32px;height:32px;margin:-16px 0 0 -16px;border-radius:50% 42%;border:3px solid #fff;box-shadow:0 2px 8px #0009;pointer-events:none}
    .lg.nuancier.repos i{opacity:.45}
    .lg.nuancier.attente i{animation:pouls-nuance .7s ease-in-out infinite}
    @keyframes pouls-nuance{50%{scale:.75}}
    .lg{justify-content:center;margin-top:8px;cursor:ew-resize;touch-action:none}.lg b{position:relative;font-size:15px;text-shadow:0 1px 4px #000a;pointer-events:none}
    p{margin:6px 0;font-size:14px}
    @media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}`;

  /* ---------- ce que Home Assistant sait de la maison ---------- */
  const lirePieces = (hass, config) => {
    const exclure = config.exclure ?? [], zones = new Map();
    for (const [zone, a] of Object.entries(hass.areas ?? {})) {
      if (exclure.includes(zone)) continue;
      zones.set(zone, { zone, nom: a.name, niveau: hass.floors?.[a.floor_id]?.level ?? 0, type: config.types?.[zone] ?? (config.exterieur?.includes(zone) ? "exterieur" : config.jardin?.includes(zone) ? "jardin" : decor(zone, a.name)),
        lumieres: [], prises: [], interrupteurs: [], sensibles: [], chauffages: [], volets: [], fenetres: [], teles: [], lavage: [], portes: [], pcs: [], cameras: [], detecteurs: [], mouvements: [], temperature: null });
    }
    /* garages sans pièce dans Home Assistant (bâtiments à part) : option « garage », vrai ou un nombre */
    const voulus = Math.min(3, config.garage === true ? 1 : Number(config.garage) || 0);
    for (let k = [...zones.values()].filter((p) => p.type === "garage").length; k < voulus; k++)
      zones.set(`galets_garage${k}`, { zone: `galets_garage${k}`, nom: k ? `Garage ${k + 1}` : "Garage", niveau: 0, type: "garage", lumieres: [], prises: [], interrupteurs: [], sensibles: [], chauffages: [], volets: [], fenetres: [], teles: [], lavage: [], portes: [], pcs: [], cameras: [], detecteurs: [], mouvements: [], temperature: null });
    for (const [id, e] of Object.entries(hass.entities ?? {}).sort(([a], [b]) => a.localeCompare(b))) {
      const piece = zones.get(e.area_id ?? hass.devices?.[e.device_id]?.area_id), s = hass.states[id];
      if (!piece || !s || e.hidden || e.entity_category) continue;
      const domaine = id.split(".")[0], classe = s.attributes.device_class, nom = `${id} ${s.attributes.friendly_name ?? ""}`.toLowerCase();
      if (/lave.?linge|washing|washer/.test(nom) && ["switch", "sensor", "binary_sensor"].includes(domaine)) {
        if (domaine !== "sensor" || classe === "power") piece.lavage.push(id);
      } else if (domaine === "light") { if (!/screen|écran|ecran|[ _]led\b/.test(nom)) piece.lumieres.push(id); }
      else if (domaine === "switch" && /lumi|lampe|plafonnier|applique/.test(nom)) piece.lumieres.push(id);
      else if (domaine === "switch" && classe === "outlet") piece.prises.push(id);
      else if (domaine === "switch") {
        if (REGLAGE.test(simple(nom))) continue;
        piece.interrupteurs.push(id);
        if (SENSIBLE.test(simple(nom))) piece.sensibles.push(id);
      } else if (domaine === "camera") {
        /* une caméra par appareil, le direct plutôt que l'instantané ; une capture d'écran n'est pas une caméra */
        if (/screenshot|capture.?d.?ecran/.test(simple(nom))) continue;
        const deja = e.device_id ? piece.cameras.findIndex((c) => hass.entities[c].device_id === e.device_id) : -1;
        if (deja < 0) piece.cameras.push(id);
        else if (/snapshot|instantane/.test(piece.cameras[deja])) piece.cameras[deja] = id;
      } else if (domaine === "binary_sensor" && (classe === "motion" || classe === "occupancy")) piece.detecteurs.push(id);
      else if (domaine === "climate") piece.chauffages.push(id);
      else if (domaine === "cover" && classe !== "window" && classe !== "garage" && classe !== "gate") piece.volets.push(id);
      else if (domaine === "binary_sensor" && (classe === "window" || classe === "opening") && !/velux/.test(nom)) piece.fenetres.push(id);
      else if (domaine === "media_player" && classe === "tv") piece.teles.push(id);
      else if (domaine === "sensor" && classe === "temperature" && !piece.temperature && !/cpu|batter|puce|chip|cible|target/.test(nom)) piece.temperature = id;
    }
    const pieces = [...zones.values()];
    /* « gauche » avant « droite », pour les boutons comme pour les suspensions */
    const rang = (id) => { const n = `${id} ${hass.states[id]?.attributes.friendly_name ?? ""}`.toLowerCase(); return /gauche|left/.test(n) ? 0 : /droit|right/.test(n) ? 2 : 1; };
    for (const p of pieces) p.lumieres.sort((a, b) => rang(a) - rang(b));
    /* l'ordre choisi dans les réglages de la carte passe devant */
    const choisi = [config.ordre_lumieres ?? []].flat(), place = (id) => (choisi.includes(id) ? choisi.indexOf(id) : choisi.length);
    for (const p of pieces) for (const liste of [p.lumieres, p.interrupteurs]) liste.sort((a, b) => place(a) - place(b));
    /* « mouvement » : les détecteurs qui appartiennent à l'appareil d'une caméra */
    const appareil = (id) => hass.entities[id]?.device_id;
    for (const p of pieces) {
      const cameras = new Set(p.cameras.map(appareil).filter(Boolean));
      p.mouvements = Object.keys(hass.entities).filter((id) => /^(binary_sensor|event)\./.test(id) && ["motion", "occupancy"].includes(hass.states[id]?.attributes.device_class) && cameras.has(appareil(id)));
    }
    /* dehors, ou sans lampe connectée, un interrupteur ordinaire est celui de la lumière */
    for (const p of pieces) p.eclairage = DEHORS.includes(p.type) || !p.lumieres.length ? [...p.lumieres, ...p.interrupteurs.filter((id) => !p.sensibles.includes(id))] : p.lumieres;
    const garages = pieces.filter((p) => p.type === "garage").sort((a, b) => a.nom.localeCompare(b.nom)), bureau = pieces.find((p) => p.type === "mezzanine") ?? pieces.find((p) => p.type === "atelier");
    /* chaque garage reçoit sa porte : celle rangée dans sa pièce, sinon dans l'ordre */
    const portes = config.porte_garage ? [config.porte_garage].flat() : Object.keys(hass.states).filter((id) => /^(cover|binary_sensor)\./.test(id) && /^garage(_door)?$/.test(hass.states[id].attributes.device_class ?? "")).sort();
    const zoneDe = (id) => hass.entities?.[id]?.area_id ?? hass.devices?.[hass.entities?.[id]?.device_id]?.area_id;
    for (const g of garages) g.portes = portes.filter((id) => zoneDe(id) === g.zone).slice(0, 1);
    const libres = portes.filter((id) => !garages.some((g) => g.portes.includes(id)));
    for (const g of garages) if (!g.portes.length && libres.length) g.portes = [libres.shift()];
    /* le portail de l'allée, comme la porte de garage */
    const allee = pieces.find((p) => p.type === "allee");
    if (allee) allee.portes = config.portail ? [config.portail].flat() : Object.keys(hass.states).filter((id) => /^(cover|binary_sensor)\./.test(id) && hass.states[id].attributes.device_class === "gate").sort().slice(0, 1);
    if (bureau) bureau.pcs = config.pc ? [config.pc].flat() : Object.keys(hass.states).filter((id) => /^(media_player|device_tracker)\.(pc|.*_pc|9070xt|desktop.*)$/.test(id));
    return pieces.sort((a, b) => a.niveau - b.niveau || RANG.indexOf(a.type) - RANG.indexOf(b.type) || a.nom.localeCompare(b.nom)).slice(0, 16);
  };
  /* l'éditeur de la carte a besoin des mêmes pièces que la carte */
  window.galetsPieces = lirePieces;
  const lireVelux = (hass, config) => (config.velux ?? Object.keys(hass.states).filter((id) => {
    const s = hass.states[id], nom = `${id} ${s.attributes.friendly_name ?? ""}`.toLowerCase();
    return (id.startsWith("cover.") && (s.attributes.device_class === "window" || /velux/.test(nom))) || (id.startsWith("binary_sensor.") && /velux/.test(nom));
  }).sort()).filter((id) => hass.states[id]).slice(0, 2);
  const ouvertVelux = (s) => !s ? 0 : s.entity_id?.startsWith("cover.") ? s.attributes.current_position ?? (s.state === "open" ? 80 : 0) : s.state === "on" ? 80 : 0;

  /* part ouverte de la porte de garage ; null tant qu'aucun capteur ne la surveille */
  const ouvertPorte = (s) => !s || ["unavailable", "unknown"].includes(s.state) ? null : s.attributes.current_position != null ? s.attributes.current_position / 100 : ["on", "open", "opening"].includes(s.state) ? 1 : 0;
  const lireEtat = (hass, p) => {
    const s = (id) => hass.states[id], on = (id) => s(id)?.state === "on";
    const allumees = p.eclairage.filter(on), couleur = allumees.map((id) => s(id).attributes.rgb_color).find(Boolean);
    const vif = allumees.map((id) => s(id).attributes.brightness).filter((v) => v != null);
    const c = s(p.chauffages[0]), v = s(p.volets[0]);
    return {
      aLumiere: p.eclairage.length > 0, lumiere: allumees.length > 0, intensite: vif.length ? vif.reduce((a, b) => a + b, 0) / vif.length / 255 : 1,
      couleur: couleur ? `rgb(${couleur})` : null,
      temperature: nombre(s(p.temperature)?.state) ?? nombre(c?.attributes.current_temperature),
      chauffage: c ? { consigne: nombre(c.attributes.temperature), marche: c.state !== "off" && c.state !== "unavailable" } : null,
      volet: !v ? 0 : v.attributes.current_position != null ? 1 - v.attributes.current_position / 100 : v.state === "closed" ? 1 : 0,
      fenetre: p.fenetres.some(on),
      tele: p.teles.some((id) => !["off", "standby", "unavailable", "unknown", "idle"].includes(s(id)?.state)),
      lavage: p.lavage.some((id) => on(id) || nombre(s(id)?.state) > 10),
      porte: ouvertPorte(s(p.portes[0])),
      camera: p.cameras.some((id) => !["unavailable", "unknown", undefined].includes(s(id)?.state)),
      /* certaines caméras (Ring) n’envoient qu’un événement daté : l’alerte dure une minute */
      mouvement: p.mouvements.some((id) => id.startsWith("event.") ? Date.now() - Date.parse(s(id)?.state) < MINUTE : on(id)),
      pc: p.pcs.some((id) => !["off", "unavailable", "unknown", "not_home", undefined].includes(s(id)?.state)),
    };
  };

  class GaletsMaison3d extends HTMLElement {
    static getStubConfig() { return {}; }
    setConfig(config) {
      this.config = config;
      this._structure = this._pieces = null;
      this._tuiles = [];
      const root = this.shadowRoot || this.attachShadow({ mode: "open" });
      root.innerHTML = `<style>${LECTEUR}${CSS}</style><ha-card><div id="cadre"><svg id="vue" role="group"><defs id="defs"></defs><g id="scene"></g><g id="bulles"></g></svg><div id="grains"></div></div></ha-card><dialog></dialog>`;
      root.querySelector("dialog").addEventListener("close", () => { this._vue = null; root.querySelector("dialog").textContent = ""; });
      root.querySelector("dialog").addEventListener("click", (ev) => { if (ev.target.tagName === "DIALOG") ev.target.close(); });
      (window.galetsSurfaces ??= new Set()).add(this);
      if (this._hass) this.hass = this._hass;
    }
    connectedCallback() {
      this._structure = null;
      this._eveil = false; /* la maison reprend vie à chaque ouverture de la page */
      /* hors de l'écran, tout s'arrête : la tablette reste fluide */
      this._oeil ??= new IntersectionObserver(([e]) => this.shadowRoot?.querySelector("ha-card")?.classList.toggle("dort", !e.isIntersecting));
      this._oeil.observe(this);
      this._taille ??= new ResizeObserver(() => {
        if (!this._boite || !this._tuiles.length) return;
        if (this.enLarge() !== this._large) { this._structure = null; this.hass = this._hass; } else this.bulles();
      });
      this._taille.observe(this.shadowRoot.querySelector("#cadre"));
      if (this._hass && this.config) this.hass = this._hass;
    }
    disconnectedCallback() {
      this._oeil?.disconnect();
      this._taille?.disconnect();
      clearTimeout(this._reveil);
      clearTimeout(this._oubli);
      clearTimeout(this._patte);
      this.filmer(false);
      this._patte = 0;
      cancelAnimationFrame(this._image);
      this._image = 0;
      this.shadowRoot?.querySelector("dialog")?.close();
    }
    set hass(hass) {
      const registres = [hass.entities, hass.devices, hass.areas, hass.floors];
      if (!this._pieces || registres.some((r, i) => r !== this._registres[i])) {
        this._registres = registres;
        this._pieces = lirePieces(hass, this.config);
        this._velux = lireVelux(hass, this.config);
        this._meteo = this.config.meteo ?? Object.keys(hass.states).sort().find((id) => id.startsWith("weather.") && hass.states[id].attributes.temperature != null);
        const energie = Object.keys(hass.states).filter((id) => hass.states[id].attributes.device_class === "energy" && /linky|enedis/i.test(id));
        this._energie = this.config.energie ?? energie.find((id) => /hours|jour|today|daily/i.test(id)) ?? energie[0];
        this._puissances = this.config.puissance ? [this.config.puissance] : Object.keys(hass.states).filter((id) => id.startsWith("sensor.") && hass.states[id].attributes.device_class === "power");
        this._structure = null;
      }
      this._hass = hass;
      const vides = !this._pieces.length;
      this.shadowRoot.querySelector("ha-card:not(.galets-vide)").hidden = vides;
      vide(this, vides ? tr("Range tes appareils dans des pièces (Paramètres → Pièces) et la maison se dessine toute seule.") : "");
      if (vides || !this.isConnected) return;
      if (!this._M) {
        charger().then((M) => { this._M = M; this.hass = this._hass; }).catch(() => {});
        return;
      }
      /* un mouvement daté s’efface tout seul : on repasse quand sa minute est écoulée */
      const fins = this._pieces.flatMap((p) => p.mouvements).filter((id) => id.startsWith("event.")).map((id) => Date.parse(hass.states[id]?.state) + MINUTE - Date.now()).filter((v) => v > 0);
      clearTimeout(this._oubli);
      if (fins.length) this._oubli = setTimeout(() => { this.hass = this._hass; }, Math.min(...fins) + 200);
      /* on ne touche à rien tant qu'aucun appareil de la maison n'a changé */
      const cle = JSON.stringify([this._pieces.map((p) => lireEtat(hass, p)), this._velux.map((id) => ouvertVelux(hass.states[id])), this.dehors(), this.puissance(), hass.states[this._energie]?.state,
        this._pieces.flatMap((p) => [...p.lumieres, ...p.prises, ...p.interrupteurs].map((id) => hass.states[id]?.state))]);
      const saison = saisonDe(new Date().getMonth()), structure = `${saison}${this.enLarge()}`;
      if (structure !== this._structure) { this._structure = structure; this._cle = cle; this.construire(saison); this.appliquer(); return; }
      if (cle === this._cle) return;
      this._cle = cle;
      this.appliquer();
    }
    /* tablette et grand écran : format large, annexes de part et d’autre ; téléphone : annexes en dessous */
    enLarge() { const l = this.shadowRoot.querySelector("#cadre")?.clientWidth; return !l || l >= 600; }
    dehors() { return nombre(this._hass.states[this._meteo]?.attributes.temperature); }
    puissance() {
      const v = this._puissances.map((id) => { const s = this._hass.states[id], n = nombre(s?.state); return n === undefined ? undefined : s.attributes.unit_of_measurement === "kW" ? n * 1000 : n; }).filter((n) => n !== undefined);
      return v.length ? Math.round(v.reduce((a, b) => a + b, 0)) : undefined;
    }

    /* ---------- construction ---------- */
    image(nom, parent, attrs = {}) {
      const i = this._M.img[nom];
      return el("image", { href: new URL(`${nom}.webp`, BASE).href, x: i.x, y: i.y, width: i.w, height: i.h, ...attrs }, parent);
    }
    dep(x, y, z) {
      const { r, u, S } = this._M;
      return [(x * r[0] + y * r[1] + z * r[2]) * S, -(x * u[0] + y * u[1] + z * u[2]) * S];
    }
    construire(saison) {
      const root = this.shadowRoot, scene = root.querySelector("#scene"), M = this._M, anime = !this._eveil;
      scene.textContent = "";
      root.querySelector("#defs").textContent = "";
      root.querySelector("dialog").close();
      this._saison = saison;
      this._tuiles = [];
      const liste = this._pieces.filter((p) => !aPart(p.type)).slice(0, 12), n = liste.length, cols = n <= 1 ? 1 : n <= 4 ? 2 : n <= 9 ? 3 : 4, etages = Math.ceil(n / cols), hiver = saison === "hiver", suf = hiver ? "" : "s";
      while (liste.length < Math.max(1, cols * etages)) liste.push(null);
      const large = this._large = this.enLarge(), rangs = Math.max(1, etages);
      let box = { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 };
      const occupe = (k, dx, dy) => { const i = M.img[k]; box = { x0: Math.min(box.x0, i.x + dx), x1: Math.max(box.x1, i.x + i.w + dx), y0: Math.min(box.y0, i.y + dy), y1: Math.max(box.y1, i.y + i.h + dy) }; };
      this.image(`sol${cols}_${saison}`, scene); occupe(`sol${cols}_${saison}`, 0, 0);
      for (let f = 0; f < rangs; f++) for (let c = cols - 1; c >= 0; c--) {
        const rang = f * cols + c, piece = liste[rang], type = piece?.type ?? "grenier", [dx, dy] = this.dep((c - (cols - 1) / 2) * 3.6, 0, f * 2.68);
        const g = this.groupe(scene, rang, dx, dy, anime);
        this.tuile(piece, type, type, g, rang, dx, dy);
        occupe(type, dx, dy);
      }
      /* toit, Velux, cheminée */
      const nom = `toit${cols}${suf}`, [tx, ty] = this.dep(0, 0, (rangs - 1) * 2.68 + 2.5);
      const tg = el("g", {}, el("g", { transform: `translate(${tx} ${ty})` }, scene));
      if (anime) { tg.setAttribute("class", "tombe"); tg.style.animationDelay = `${0.4 + cols * etages * 0.18}s`; }
      this.image(nom, tg);
      const toit = el("g", { transform: `translate(${M.img[nom].x} ${M.img[nom].y})` }, tg);
      this._velus = this._velux.map((id, k) => ({ id, k, vu: 0, images: Array.from({ length: 7 }, (_, i) => this.image(`v${cols}${"gd"[k]}${i + 1}${suf}`, toit, { opacity: 0 })) }));
      if (hiver || saison === "automne") {
        const [fx, fy] = M.img[nom].fumee, fum = el("g", { fill: "#e8ecf4" }, toit);
        for (let i = 0; i < 5; i++) el("circle", { class: "fumee", cx: fx, cy: fy, r: 13, style: `animation-delay:-${i}s;opacity:0` }, fum);
      }
      occupe(nom, tx, ty);
      this.annexes(scene, cols, large, saison, suf, anime, occupe);
      /* format 16/9 sur grand écran : on élargit le ciel, rien n'est rogné */
      let w = box.x1 - box.x0, h = box.y1 - box.y0;
      if (large) {
        if (w / h < 16 / 9) { const plus = (h * 16) / 9 - w; box.x0 -= plus / 2; box.x1 += plus / 2; w += plus; }
        else { const plus = (w * 9) / 16 - h; box.y0 -= plus; h += plus; }
      }
      this._boite = { ...box, tx, ty, nom };
      root.querySelector("#vue").setAttribute("viewBox", `${box.x0} ${box.y0} ${w} ${h}`);
      root.querySelector("#cadre").style.setProperty("--forme", `${w}/${h}`);
      root.querySelector("#cadre").style.background = SAISONS[saison];
      this.tomber(saison);
      /* à l'ouverture : la maison se pose, puis les capteurs prennent la main */
      clearTimeout(this._reveil);
      this._eveil = !anime;
      if (anime) this._reveil = setTimeout(() => { this._eveil = true; this.appliquer(); }, 1100 + this._tuiles.length * 180);
    }
    groupe(scene, rang, dx, dy, anime) {
      const g = el("g", { id: `p${rang}` }, el("g", { transform: `translate(${dx} ${dy})` }, scene));
      if (anime) {
        g.setAttribute("class", "tombe");
        g.style.animationDelay = `${0.2 + rang * 0.18}s`;
        g.onanimationend = (ev) => { if (ev.target === g) { g.removeAttribute("class"); g.removeAttribute("style"); } };
      }
      return g;
    }
    tuile(piece, type, img, g, rang, dx, dy) {
      this.image(img, g);
      const t = { piece, type, img, g, rang, dx, dy, vu: { c: [...GRIS], n: 1, h: 0, f: 0, v: 0, p: 0 } };
      t.off = this.image(`${img}_off`, g, { class: "fondu" });
      this.decorer(t);
      this._tuiles.push(t);
      return t;
    }
    /* jardin, terrasse et garages : chacun sur sa parcelle, à côté de la maison */
    annexes(scene, cols, large, saison, suf, anime, occupe) {
      const toutes = this._pieces.filter((p) => aPart(p.type)), dehors = toutes.filter((p) => DEHORS.includes(p.type)).slice(0, 3), garages = toutes.filter((p) => p.type === "garage").slice(0, 3);
      const places = [], bord = cols * 1.8 + 2.35, PAS = 4.1, n = garages.length;
      /* plusieurs garages ne font qu'un bâtiment : places accolées, une parcelle et un toit à leur largeur */
      const accoles = (milieu, z) => garages.forEach((p, k) => places.push([p, milieu + (k - (n - 1) / 2) * 3.6, z, k]));
      if (large) {
        if (n) accoles(bord + (n - 1) * 1.8, 0);
        dehors.forEach((p, k) => places.push([p, -(bord + (dehors.length - 1 - k) * PAS), 0, -1]));
      } else {
        dehors.forEach((p, k) => {
          const r = Math.floor(k / 2), ici = Math.min(2, dehors.length - r * 2);
          places.push([p, (k % 2 - (ici - 1) / 2) * PAS, -4.3 - r * 4.4, -1]);
        });
        if (n) accoles(0, -4.3 - Math.ceil(dehors.length / 2) * 4.4);
      }
      if (n > 1) {
        const [, x, z] = places.find((v) => v[3] === 0), milieu = x + (n - 1) * 1.8, sol = `parcelle${n}_${saison}`, [dx, dy] = this.dep(milieu, 0, z);
        this.image(sol, el("g", { transform: `translate(${dx} ${dy})` }, scene));
        occupe(sol, dx, dy);
      }
      /* de droite à gauche : les blocs de gauche passent devant */
      places.sort((a, b) => b[2] - a[2] || b[1] - a[1]).forEach(([p, x, z, k]) => {
        const rang = this._tuiles.length, [dx, dy] = this.dep(x, 0, z), sol = `parcelle_${p.type === "jardin" ? "arbre_" : ""}${saison}`;
        const g = this.groupe(scene, rang, dx, dy, anime), seul = p.type !== "garage" || n === 1;
        if (seul) { this.image(sol, g); occupe(sol, dx, dy); }
        if (p.type === "garage") p.auto = k % 2 ? "auto2" : "auto";
        const img = p.type, t = this.tuile(p, p.type, img, g, rang, dx, dy);
        if (seul) t.cadrage = reunir(this._M.img[sol], this._M.img[img]);
        else t.bas = k % 2 === 1;
        occupe(img, dx, dy);
      });
      if (!n) return;
      /* le toit, posé sur toutes les places à la fois */
      const [, x, z] = places.find((v) => v[3] === 0), nom = `toitg${n > 1 ? n : ""}${suf}`, [tx, ty] = this.dep(x + (n - 1) * 1.8, 0, z + 2.5);
      const tg = el("g", { style: "pointer-events:none" }, el("g", { transform: `translate(${tx} ${ty})` }, scene));
      if (anime) { tg.setAttribute("class", "tombe"); tg.style.animationDelay = `${0.4 + this._tuiles.length * 0.18}s`; }
      this.image(nom, tg);
      occupe(nom, tx, ty);
    }
    tomber(saison) {
      const g = this.shadowRoot.querySelector("#grains"), R = Math.random;
      g.textContent = "";
      const n = { hiver: 50, printemps: 25, ete: 14, automne: 22 }[saison];
      for (let i = 0; i < n; i++) {
        const p = html("i"), d = 8 + R() * 10, t = 2 + R() * 4, rond = saison === "hiver" || saison === "ete";
        if (saison === "ete") p.className = "luciole";
        p.style.cssText = `left:${R() * 100}%;width:${rond ? t : t * 2.4}px;height:${rond ? t : t * 1.5}px;opacity:${0.5 + R() * 0.5};animation-duration:${saison === "ete" ? 2 + R() * 3 : d}s;animation-delay:-${R() * d}s;border-radius:${rond ? "50%" : "60% 10%"};background:${{ hiver: "#fff", printemps: ["#ffc2da", "#fff"][i % 2], ete: "#ffe66b", automne: ["#d9822b", "#b5432f", "#e0b23c"][i % 3] }[saison]}`;
        if (saison === "ete") { p.style.top = `${30 + R() * 65}%`; p.style.boxShadow = "0 0 8px 2px #ffe66b"; }
        g.append(p);
      }
    }
    /* le décor animé, identique pour deux pièces du même type */
    decorer(t) {
      const M = this._M, base = M.img[t.img], p = base.pts || {}, piece = t.piece, i = t.rang, defs = this.shadowRoot.querySelector("#defs");
      const g = el("g", { transform: `translate(${base.x} ${base.y})` }, t.g);
      const filtre = el("filter", { id: `f${i}`, "color-interpolation-filters": "sRGB" }, defs);
      t.flood = el("feFlood", { "flood-color": "#000" }, filtre);
      el("feComposite", { operator: "in", in2: "SourceAlpha" }, filtre);
      t.voile = el("image", { href: new URL(`${t.img}.webp`, BASE).href, width: base.w, height: base.h, filter: `url(#f${i})`, style: "mix-blend-mode:soft-light;pointer-events:none", opacity: 0 }, g);
      if (p.rad && piece?.chauffages.length) {
        const xs = p.rad.flat().map((q) => q[0]), ys = p.rad.flat().map((q) => q[1]), b = { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
        const lg = el("linearGradient", { id: `r${i}`, gradientUnits: "userSpaceOnUse", x1: 0, y1: b.y1, x2: 0, y2: b.y0 }, defs), s = [0, 1, 2, 3].map(() => el("stop", {}, lg));
        const m = el("g", { style: "mix-blend-mode:multiply" }, g);
        p.rad.forEach((q) => el("polygon", { points: pts(q), fill: `url(#r${i})` }, m));
        const rg = el("radialGradient", { id: `h${i}` }, defs), h = [el("stop", { offset: 0 }, rg), el("stop", { offset: 1, "stop-opacity": 0 }, rg)];
        const halo = el("ellipse", { cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2, rx: b.x1 - b.x0, ry: b.y1 - b.y0, fill: `url(#h${i})`, style: "mix-blend-mode:screen", opacity: 0 }, g);
        const on = el("g", { fill: "none", stroke: "#ffb27a", "stroke-width": 3, "stroke-linecap": "round", opacity: 0 }, g);
        for (let k = 0; k < 3; k++) { const x = b.x0 + ((k + 0.5) * (b.x1 - b.x0)) / 3; el("path", { class: "onde", d: `M${x} ${b.y0}q-7-7 0-14t0-14`, style: `animation-delay:-${k * 0.7}s` }, on); }
        t.rad = { s, h, halo, on };
      }
      if (p.fen) t.fen = { p: p.fen, g: el("g", {}, g) };
      if (p.tele) {
        const [tl, tr_, , bl] = p.tele, m = `matrix(${(tr_[0] - tl[0]) / 100} ${(tr_[1] - tl[1]) / 100} ${(bl[0] - tl[0]) / 60} ${(bl[1] - tl[1]) / 60} ${tl[0]} ${tl[1]})`;
        t.tv = el("g", { transform: m, class: "fondu", style: "opacity:0" }, g);
        const c = el("clipPath", { id: `tv${i}` }, defs);
        el("rect", { width: 100, height: 60 }, c);
        const d = el("g", { "clip-path": `url(#tv${i})` }, t.tv);
        el("rect", { width: 100, height: 60, fill: "#3f86c8" }, d);
        el("circle", { cx: 80, cy: 14, r: 7, fill: "#ffd56b" }, d);
        const f = el("g", { class: "defile" }, d);
        for (let k = 0; k < 5; k++) el("path", { d: `M${k * 40} 60l20-30l24 30z`, fill: k % 2 ? "#2f6b55" : "#43936f" }, f);
      }
      if (p.tambour) {
        const q = p.tambour, cx = q.reduce((a, v) => a + v[0], 0) / 4, cy = q.reduce((a, v) => a + v[1], 0) / 4, R = (q[1][0] - q[0][0]) / 2;
        t.lave = el("g", { display: "none" }, g);
        el("circle", { cx, cy, r: R, fill: "#16222f", "fill-opacity": 0.55 }, t.lave);
        const li = el("g", { class: "linge" }, t.lave);
        el("circle", { cx, cy, r: R, fill: "none" }, li);
        [["#e0607e", 0], ["#6bb6ff", 2.1], ["#ffd56b", 4.2]].forEach(([c, a]) => el("ellipse", { cx: cx + R * 0.45 * Math.cos(a), cy: cy + R * 0.45 * Math.sin(a), rx: R * 0.45, ry: R * 0.3, fill: c }, li));
        el("circle", { cx, cy, r: R, fill: "none", stroke: "#cfd4da", "stroke-width": 2.5 }, t.lave);
      }
      if (p.vapeur) {
        const [x, y] = p.vapeur, v = el("g", { fill: "none", stroke: "#fff", "stroke-width": 3, "stroke-linecap": "round", opacity: 0.55 }, g);
        for (let k = 0; k < 3; k++) el("path", { class: "vapeur", d: `M${x - 16 + k * 16} ${y}q-8-9 0-18t0-18`, style: `animation-delay:-${k * 0.8}s` }, v);
      }
      if (p.canard) {
        const [x, y] = p.canard, m = M.img.canard;
        const a = el("g", { class: "flotte" }, g), b = el("g", { class: "tangue" }, a);
        el("image", { href: new URL("canard.webp", BASE).href, x: x - m.w / 2, y: y - m.h * 0.66, width: m.w, height: m.h }, b);
      }
      if (p.ecrans) {
        t.pc = el("g", { class: "fondu", style: "opacity:0" }, g);
        p.ecrans.forEach((q, e) => {
          const [a, b, , d] = q, m = `matrix(${(b[0] - a[0]) / 100} ${(b[1] - a[1]) / 100} ${(d[0] - a[0]) / 60} ${(d[1] - a[1]) / 60} ${a[0]} ${a[1]})`, ecran = el("g", { transform: m }, t.pc);
          el("rect", { width: 100, height: 60, fill: ["#10233f", "#0f1f1a", "#2a1740"][e % 3] }, ecran);
          if (e === 1) for (let k = 0; k < 7; k++) el("path", { class: "code", d: `M${6 + (k % 3) * 6} ${8 + k * 7}h${30 + ((k * 23) % 50)}`, stroke: k % 2 ? "#5dffa8" : "#9fd0ff", "stroke-width": 3, style: `animation-delay:-${k * 0.45}s` }, ecran);
          else { el("path", { class: "courbe", d: "M4 46q10-26 20-12t20-8t20 6t32-20", fill: "none", stroke: e ? "#ff9ad5" : "#4fd1ff", "stroke-width": 3 }, ecran); for (let k = 0; k < 6; k++) el("rect", { class: "barre", x: 8 + k * 15, y: 44, width: 8, height: 12, fill: "#ffd56b", style: `animation-delay:-${k * 0.3}s` }, ecran); }
        });
        (p.ventilos ?? []).forEach(([x, y], k) => {
          const v = el("g", { fill: "none", "stroke-width": 3.5 }, t.pc), c = ["#4fd1ff", "#c77dff", "#ff5fa2"][k % 3];
          el("circle", { cx: x, cy: y, r: 13, stroke: c, opacity: 0.45 }, v);
          el("circle", { class: "ventilo", cx: x, cy: y, r: 13, stroke: c, "stroke-dasharray": "22 19" }, v);
        });
      }
      if (t.type === "allee") t.porte = el("g", { style: "pointer-events:none" }, g);
      /* la porte est au fond, puis la voiture passe devant elle */
      if (t.type === "garage") {
        t.porte = el("g", { style: "pointer-events:none" }, g);
        const auto = (nom, cls) => el("image", { href: new URL(`${nom}.webp`, BASE).href, width: base.w, height: base.h, class: cls, style: "pointer-events:none" }, g);
        const nom = piece.auto ?? "auto";
        auto(nom, "");
        t.autoOff = auto(`${nom}_off`, "fondu");
      }
      if (p.leds) {
        p.leds.forEach(([x, y], k) => el("circle", { class: "led", cx: x, cy: y, r: 3.2, fill: k < 4 ? "#5dffa8" : "#ffb04a", style: `animation-delay:-${k * 0.37}s;animation-duration:${0.7 + k * 0.23}s` }, g));
        if (!p.compteur) return this.murer(t);
        const [x, y] = p.compteur;
        t.lcd = el("text", { x, y: y + 3, "text-anchor": "middle", "font-size": 9, "font-weight": 700, fill: "#0d2b1c", "font-family": "monospace" }, g);
      }
      if (t.type === "entree" && Number(this.config.chiens) > 0) this.installer(t, g);
      if (piece?.cameras.length) this.camera(t, g);
      if (piece && piece.eclairage.length > 1 && this._M.img[`lampe_${t.img}`]) this.suspendre(t, g, i);
      this.murer(t);
    }
    /* plusieurs lumières dans la pièce : une suspension par lumière, chacune suit la sienne (quatre au plus) */
    suspendre(t, g, i) {
      const nom = `lampe_${t.img}`, l = this._M.img[nom], base = this._M.img[t.img];
      const ids = t.piece.eclairage.slice(0, 4);
      const grad = el("radialGradient", { id: `l${i}` }, t.g.ownerSVGElement.querySelector("defs"));
      el("stop", { offset: 0, "stop-color": "#ffd58a", "stop-opacity": 0.85 }, grad);
      el("stop", { offset: 1, "stop-color": "#ffd58a", "stop-opacity": 0 }, grad);
      t.lampes = ids.map((id, k) => {
        /* l'une des places est celle de la suspension déjà peinte dans la pièce */
        const [dx] = this.dep([[-0.95, 0], [-1.05, 0, 1.0], [-1.1, 0, 0.6, 1.15]][ids.length - 2][k], 0, 0);
        const c = el("g", { style: "pointer-events:none", transform: `translate(${dx} 0)` }, g);
        const halo = el("ellipse", { cx: l.x - base.x + l.w / 2, cy: l.y - base.y + l.h * 0.95, rx: l.w, ry: l.h * 0.6, fill: `url(#l${i})`, style: "mix-blend-mode:screen", opacity: 0 }, c);
        const image = (n) => el("image", { href: new URL(`${n}.webp`, BASE).href, x: l.x - base.x, y: l.y - base.y, width: l.w, height: l.h }, c);
        return { id, halo, eteinte: image(`${nom}_off`), allumee: image(nom) };
      });
    }
    /* la caméra de la pièce : au mur, ou sur un mât dehors */
    camera(t, g) {
      const dehors = DEHORS.includes(t.type), nom = dehors ? "camera_mat" : "camera", i = this._M.img[nom], base = this._M.img[t.img];
      const [a, b] = this.dep(dehors ? 1.5 : 1.3, dehors ? 1.2 : 1.55, dehors ? 1.45 : 2.2), x = a - base.x, y = b - base.y;
      const c = el("g", { style: "pointer-events:none" }, g);
      const onde = el("circle", { class: "rond", cx: x - 6, cy: y + 6, r: 34, fill: "none", stroke: "#ff8a3d", "stroke-width": 5, display: "none" }, c);
      const image = el("image", { href: new URL(`${nom}.webp`, BASE).href, x: x + i.x, y: y + i.y, width: i.w, height: i.h }, c);
      const led = el("circle", { class: "led", cx: x + i.x + i.pts.led[0], cy: y + i.y + i.pts.led[1], r: 3, fill: "#ff4a4a" }, c);
      t.cam = { onde, led, image };
    }
    /* un ou deux chiens : un groupe par chien, qui glisse d'un endroit à l'autre */
    installer(t, g) {
      const couche = el("g", { style: "pointer-events:none" }, g);
      t.chiens = { couche, betes: Array.from({ length: Math.min(2, Number(this.config.chiens)) }, (_, k) => {
        const place = el("g", { class: "chien" }, couche), sens = el("g", {}, place), corps = el("g", { style: "transform-box:fill-box;transform-origin:50% 100%" }, sens);
        const vue = el("svg", {}, corps), image = el("image", {}, vue);
        const zzz = el("text", { class: "zzz", x: 40, y: -75, style: `animation-delay:-${k * 1.4}s` }, place);
        zzz.textContent = "z z";
        return { k, place, sens, corps, vue, image, zzz, n: 1, rang: k * 3 };
      }) };
    }
    /* une pose est une bande d'images côte à côte, que l'on fait défiler dans une fenêtre */
    montrer(b, pose, gauche, anime) {
      const nom = `chien${b.k + 1}_${pose}`, i = this._M.img[nom];
      if (b.nom !== nom) {
        b.nom = nom; b.n = i.n ?? 1; b.l = i.w;
        for (const [k, v] of Object.entries({ x: i.x, y: i.y, width: i.w, height: i.h, viewBox: `0 0 ${i.w} ${i.h}` })) b.vue.setAttribute(k, v);
        for (const [k, v] of Object.entries({ href: new URL(`${nom}.webp`, BASE).href, x: -(b.rang % b.n) * i.w, width: i.w * b.n, height: i.h })) b.image.setAttribute(k, v);
      }
      b.sens.setAttribute("transform", gauche ? "scale(-1,1)" : "");
      b.corps.setAttribute("class", anime);
      b.zzz.setAttribute("display", pose === "dort" ? "inline" : "none");
    }
    /* va jusqu'à un point à vitesse constante ; renvoie la durée du trajet en ms */
    placer(t, b, [X, Y, Z], vitesse) {
      const base = this._M.img[t.img], [a, c] = this.dep(X, Y, Z), x = a - base.x, y = c - base.y, avant = b.px ?? [x, y];
      const duree = vitesse ? Math.round(Math.hypot(x - avant[0], y - avant[1]) / vitesse * 1000) : 0;
      b.place.style.transitionDuration = `${duree}ms`;
      b.place.style.transform = `translate(${x}px,${y}px)`;
      b.recul = x < avant[0]; b.px = [x, y]; b.y = Y;
      return duree;
    }
    /* douze images par seconde, seulement quand quelque chose bouge */
    filmer(oui) {
      if (!oui || matchMedia("(prefers-reduced-motion: reduce)").matches) { clearInterval(this._film); this._film = 0; return; }
      this._film ||= setInterval(() => {
        if (!this.isConnected || !this._eveil || this.shadowRoot.querySelector("ha-card").classList.contains("dort")) return;
        for (const t of this._tuiles) for (const b of t.chiens?.betes ?? []) if (b.n > 1) b.image.setAttribute("x", -(++b.rang % b.n) * b.l);
      }, 85);
    }
    /* un pas de la vie des chiens, puis on repasse : souvent quand ils jouent, rarement quand ils dorment */
    vivre() {
      clearTimeout(this._patte);
      this._patte = 0;
      const tuiles = this._tuiles.filter((t) => t.chiens);
      if (!tuiles.length || !this._eveil || !this.isConnected) return this.filmer(false);
      const maintenant = Date.now(), quoi = activite(maintenant), pas = (this._pas = (this._pas ?? 0) + 1);
      let marche = false;
      if (!this.shadowRoot.querySelector("ha-card").classList.contains("dort")) for (const t of tuiles) {
        const seul = t.chiens.betes.length === 1;
        const buts = t.chiens.betes.map((b) => (quoi === "joue" ? JEU[(b.k + (pas >> 1)) % 2][pas % 3] : COUSSINS[b.k]));
        /* le plus au fond est dessiné en premier : on range avant de partir, un élément déplacé en route sauterait à l'arrivée */
        const ordre = [...t.chiens.betes].sort((a, b) => buts[b.k][1] - buts[a.k][1]);
        if (ordre.some((b, i) => t.chiens.couche.children[i] !== b.place)) ordre.forEach((b) => { t.chiens.couche.append(b.place); getComputedStyle(b.place).getPropertyValue("transform"); });
        for (const b of t.chiens.betes) {
          clearTimeout(b.arrivee);
          /* toujours à pattes, jamais d'un bond : même pour aller s'asseoir ou se coucher */
          const duree = this.placer(t, b, buts[b.k], 130);
          const arriver = () => {
            if (quoi !== "joue") return this.montrer(b, quoi, b.k === 1, "souffle");
            const autre = seul ? null : t.chiens.betes[1 - b.k];
            this.montrer(b, "joue", autre?.px ? autre.px[0] < b.px[0] : b.k === 1, "");
          };
          if (!duree) { arriver(); continue; }
          marche = true;
          this.montrer(b, "court", b.recul, "");
          b.arrivee = setTimeout(arriver, duree);
        }
      }
      this.filmer(quoi !== "dort" || marche);
      this._patte = setTimeout(() => this.vivre(), quoi === "joue" ? 4500 : TRANCHE - (maintenant % TRANCHE) + 100);
    }
    /* le mur de gauche, transparent, devant tout ce qui bouge, puis la zone à toucher */
    murer(t) {
      const piece = t.piece;
      const mur = el("g", { opacity: 0.4, style: "pointer-events:none" }, t.g);
      /* dehors, pas de mur */
      if (this._M.img[`${t.img}_mur`]) {
        this.image(`${t.img}_mur`, mur);
        t.murOff = this.image(`${t.img}_mur_off`, mur, { class: "fondu" });
      }
      if (piece) {
        const a = el("polygon", { class: "cible", tabindex: 0, role: "button", "aria-label": piece.nom, points: pts([this.dep(-1.75, 0, 0.05), this.dep(1.75, 0, 0.05), this.dep(1.75, 0, 2.6), this.dep(-1.75, 0, 2.6)]) }, t.g);
        a.onclick = () => this.ouvrir(t);
        a.onkeydown = (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); this.ouvrir(t); } };
      }
    }

    /* ---------- les capteurs ---------- */
    appliquer() {
      const hass = this._hass, nuit = hass.states["sun.sun"]?.state === "below_horizon";
      for (const t of this._tuiles) {
        const s = t.piece ? lireEtat(hass, t.piece) : null, eveil = this._eveil;
        t.etat = s;
        /* sans lumière connectée, la pièce suit le jour et la nuit */
        const ombre = !eveil ? 1 : !s ? (nuit ? 0.7 : 0.15) : s.aLumiere && (!DEHORS.includes(t.type) || s.lumiere || nuit) ? (s.lumiere ? 0.75 * (1 - s.intensite) : nuit ? 1 : 0.7) : nuit ? 0.6 : 0.1;
        t.off.setAttribute("opacity", ombre);
        t.murOff?.setAttribute("opacity", ombre);
        t.autoOff?.setAttribute("opacity", ombre);
        if (t.porte) t.porte.style.filter = `brightness(${1 - 0.5 * ombre})`;
        t.voile.setAttribute("opacity", eveil && s?.couleur ? 0.5 * s.intensite : 0);
        if (s?.couleur) t.flood.setAttribute("flood-color", s.couleur);
        if (t.tv) t.tv.style.opacity = eveil && s?.tele ? 1 : 0;
        if (t.pc) t.pc.style.opacity = eveil && s?.pc ? 1 : 0;
        t.cam?.onde.setAttribute("display", eveil && s?.mouvement ? "inline" : "none");
        t.cam?.led.setAttribute("fill", s?.camera ? "#ff4a4a" : "#8b929c");
        if (t.cam) t.cam.image.style.filter = `brightness(${1 - 0.5 * ombre})`;
        if (t.chiens) { t.chiens.couche.style.filter = `brightness(${1 - 0.55 * ombre})`; t.chiens.couche.style.display = eveil ? "" : "none"; }
        for (const l of t.lampes ?? []) {
          const oui = eveil && hass.states[l.id]?.state === "on";
          l.allumee.setAttribute("opacity", oui ? 1 : 0);
          l.halo.setAttribute("opacity", oui ? 1 : 0);
          l.eteinte.style.filter = `brightness(${1.5 - 0.5 * ombre})`;
        }
        t.lave?.setAttribute("display", eveil && s?.lavage ? "inline" : "none");
        if (t.lcd) { const w = this.puissance(); t.lcd.textContent = eveil && w !== undefined ? `${w} W` : ""; }
      }
      this.bulles();
      this.animer();
      if (!this._patte) this.vivre();
      if (this._vue) this.panneau();
    }
    /* radiateurs, Velux, fenêtres et volets glissent vers la valeur du capteur, puis la boucle s'arrête */
    animer() {
      if (this._image || !this._eveil) return;
      let avant = performance.now();
      const pas = (maintenant) => {
        const dt = Math.max(16, Math.min(64, maintenant - avant)), k = 1 - Math.exp(-dt / 380);
        avant = maintenant;
        let reste = false;
        const vers = (o, c, but, seuil) => { const d = but - o[c]; if (Math.abs(d) > seuil) { o[c] += d * k; reste = true; return true; } if (d) { o[c] = but; return true; } return false; };
        for (const t of this._tuiles) {
          const s = t.etat;
          if (!s) continue;
          if (t.rad) {
            const c = s.chauffage, chaud = c?.marche && c.consigne !== undefined, cible = chaud ? teinte(c.consigne) : GRIS;
            let bouge = cible.map((v, i) => vers(t.vu.c, i, v, 1)).some(Boolean);
            bouge = vers(t.vu, "n", chaud ? (c.consigne <= 8 ? 0.85 : Math.min(1, 0.2 + ((c.consigne - 7) / 21) * 0.85)) : 1, 0.005) || bouge;
            bouge = vers(t.vu, "h", chaud ? Math.max(0, Math.min(1, (c.consigne - 16) / 6)) : 0, 0.01) || bouge;
            if (bouge || !t.rad.peint) this.chauffer(t, chaud);
          }
          if (t.porte && (vers(t.vu, "p", s.porte ?? 0, 0.004) || !t.porte.firstChild)) this.fermeture(t);
          if (t.fen) {
            let bouge = vers(t.vu, "f", s.fenetre ? 1 : 0, 0.004);
            bouge = vers(t.vu, "v", s.volet, 0.004) || bouge;
            if (bouge) this.ouvrant(t);
          }
        }
        for (const v of this._velus) {
          if (!vers(v, "vu", ouvertVelux(this._hass.states[v.id]), 0.3)) continue;
          const f = (v.vu / 100) * 7, bas = Math.floor(f);
          v.images.forEach((img, i) => img.setAttribute("opacity", i + 1 === bas ? 1 : i + 1 === bas + 1 ? (f - bas).toFixed(3) : 0));
        }
        this._image = reste ? requestAnimationFrame(pas) : 0;
      };
      this._image = requestAnimationFrame(pas);
    }
    chauffer(t, chaud) {
      const c = `rgb(${t.vu.c.map(Math.round)})`, n = Math.max(0, Math.min(1, t.vu.n)), r = t.rad;
      [[0, c], [Math.max(0, n - 0.14), c], [Math.min(1, n + 0.14), "#fff"], [1, "#fff"]].forEach(([o, col], i) => { r.s[i].setAttribute("offset", o); r.s[i].setAttribute("stop-color", col); });
      r.h.forEach((s) => s.setAttribute("stop-color", c));
      r.halo.setAttribute("opacity", (chaud ? 0.18 + 0.28 * t.vu.h : 0).toFixed(3));
      r.on.setAttribute("opacity", t.vu.h.toFixed(2));
      r.peint = true;
    }
    fermeture(t) {
      if (t.type === "allee") return this.portail(t);
      const g = t.porte, o = t.vu.p, base = this._M.img[t.type], haut = 1.95, bas = o * haut * 0.86, gauche = -1.42, droite = 1.22;
      const q = (x, z) => { const [a, b] = this.dep(x, 1.58, z); return [a - base.x, b - base.y]; };
      const plan = (x0, x1, z0, z1, fill, plus) => el("polygon", { points: pts([q(x0, z0), q(x1, z0), q(x1, z1), q(x0, z1)]), fill, ...plus }, g);
      g.textContent = "";
      plan(gauche - 0.08, droite + 0.08, 0, haut + 0.09, "#59606b");
      /* ouverte, on voit dehors */
      if (o > 0.005) {
        plan(gauche, droite, 0, haut, this._saison === "hiver" ? "#8ea6d8" : "#9fd0f5");
        plan(gauche, droite, 0, 0.45, { hiver: "#eef4fb", printemps: "#8fc36a", ete: "#7fae4c", automne: "#c98a45" }[this._saison]);
      }
      plan(gauche, droite, bas, haut, "#d9dde3", { stroke: "#8b929c", "stroke-width": 2 });
      for (let z = bas + 0.39; z < haut - 0.05; z += 0.39) { const a = q(gauche, z), b = q(droite, z); el("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: "#a4abb5", "stroke-width": 3 }, g); }
      if (haut - bas > 0.5) plan(-0.24, 0.04, bas + 0.14, bas + 0.2, "#4a5058");
    }
    /* deux vantaux entre les piliers, qui pivotent vers l'allée */
    portail(t) {
      const g = t.porte, base = this._M.img[t.img], angle = t.vu.p * 1.35;
      g.textContent = "";
      for (const cote of [-1, 1]) {
        const q = (d, z) => { const [a, b] = this.dep(cote * (0.5 - d * Math.cos(angle)), 1.58 - d * Math.sin(angle), z); return [a - base.x, b - base.y]; };
        const barre = (d0, z0, d1, z1, w) => { const a = q(d0, z0), b = q(d1, z1); el("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: "#2e3c36", "stroke-width": w, "stroke-linecap": "round" }, g); };
        for (const z of [0.14, 0.66]) barre(0.02, z, 0.48, z, 6);
        for (let k = 0; k < 4; k++) barre(0.05 + k * 0.14, 0.08, 0.05 + k * 0.14, 0.8, 4);
      }
    }
    ouvrant(t) {
      const g = t.fen.g, vf = t.vu.f, vv = t.vu.v, saison = this._saison;
      g.textContent = "";
      if (vf < 0.01 && vv < 0.01) return;
      const [tl, tr_, br, bl] = t.fen.p, mel = (u, v, k) => [u[0] + (v[0] - u[0]) * k, u[1] + (v[1] - u[1]) * k];
      if (vf > 0.01) {
        el("polygon", { points: pts(t.fen.p), fill: saison === "hiver" ? "#8ea6d8" : "#9fd0f5" }, g);
        el("polygon", { points: pts([bl, br, [br[0], br[1] - 22], [bl[0], bl[1] - 14]]), fill: { hiver: "#eef4fb", printemps: "#8fc36a", ete: "#7fae4c", automne: "#c98a45" }[saison] }, g);
      }
      if (vv > 0.01) {
        el("polygon", { points: pts([tl, tr_, mel(tr_, br, vv), mel(tl, bl, vv)]), fill: "#b9bec6", stroke: "#8b929c", "stroke-width": 2 }, g);
        for (let y = 0.08; y < vv; y += 0.09) { const u = mel(tl, bl, y), v = mel(tr_, br, y); el("line", { x1: u[0], y1: u[1], x2: v[0], y2: v[1], stroke: "#868d97", "stroke-width": 1.6 }, g); }
      }
      if (vf < 0.01) return;
      const a = vf * 1.15, larg = Math.hypot(tr_[0] - tl[0], tr_[1] - tl[1]) / this._M.S, d = this.dep(larg * Math.cos(a), -larg * Math.sin(a), 0), h = [tl[0] + d[0], tl[1] + d[1]], b = [bl[0] + d[0], bl[1] + d[1]];
      el("polygon", { points: pts([tl, h, b, bl]), fill: "#cfe6ff", "fill-opacity": 0.35, stroke: "#f6f4ef", "stroke-width": 7, "stroke-linejoin": "round" }, g);
      const m1 = mel(tl, h, 0.5), m2 = mel(bl, b, 0.5);
      el("line", { x1: m1[0], y1: m1[1], x2: m2[0], y2: m2[1], stroke: "#f6f4ef", "stroke-width": 4 }, g);
      const cx = (tl[0] + tr_[0]) / 2, cy = (tl[1] + bl[1]) / 2, v = el("g", { fill: "none", stroke: saison === "hiver" ? "#cfe4ff" : "#fff", "stroke-width": 2.5, "stroke-linecap": "round", opacity: vf * 0.8 }, g);
      for (let k = -1; k <= 1; k++) el("path", { class: "vent", d: `M${cx - 10} ${cy + k * 30}q30 -14 55 6t60 14`, style: `animation-delay:-${(k + 1) * 0.35}s` }, v);
    }
    bulles() {
      const zone = this.shadowRoot.querySelector("#bulles"), box = this._boite, M = this._M;
      zone.textContent = "";
      zone.style.opacity = this._eveil ? 1 : 0;
      /* les étiquettes gardent une taille lisible, du téléphone au grand écran */
      const large = this.shadowRoot.querySelector("#vue").clientWidth || 1000;
      const k = Math.max(1, Math.min(3.4, ((box.x1 - box.x0) / large) * (large < 600 ? 0.7 : 0.9)));
      const bulle = (x, y, l1, al) => {
        const g = el("g", { class: "bulle", transform: `translate(${x} ${y}) scale(${k})` }, zone), w = Math.max(l1.length, (al || "").length * 0.87) * 8.6 + 22;
        el("rect", { x: -w / 2, y: -14, width: w, height: al ? 43 : 27, rx: 13 }, g);
        el("text", { x: 0, y: 5 }, g).textContent = l1;
        if (al) el("text", { x: 0, y: 23, class: "al" }, g).textContent = al;
      };
      const dehors = this.dehors(), velux = this._velux.some((id) => ouvertVelux(this._hass.states[id])), fenetre = this._tuiles.some((t) => t.etat?.fenetre);
      if (dehors !== undefined) bulle(box.x0 + 110 * k, box.y0 + 34 * k, `${tr("Dehors")} ${ecrit(dehors, 0)}°`, velux ? tr("Velux ouvert") : fenetre ? tr("Fenêtre ouverte") : "");
      for (const t of this._tuiles) {
        const s = t.etat;
        if (!s) continue;
        const i = M.img[t.type], w = this.puissance();
        const al = s.mouvement ? tr("Mouvement détecté") : t.type === "garage" && s.porte > 0 ? tr("Porte ouverte") : t.type === "allee" && s.porte > 0 ? tr("Portail ouvert") : s.fenetre ? tr("Fenêtre ouverte") : s.lavage ? tr("Lavage en cours") : s.chauffage?.marche && s.chauffage.consigne !== undefined ? `${tr("Consigne")} ${ecrit(s.chauffage.consigne)}°`
          : s.pc ? tr("PC allumé") : t.type === "technique" && w !== undefined ? `${ecrit(w, 0)} W` : "";
        bulle(i.x + t.dx + i.w * 0.52, i.y + t.dy + i.h * 0.21 + (t.bas ? 46 * k : 0), s.temperature === undefined ? t.piece.nom : `${t.piece.nom} ${ecrit(s.temperature)}°`, al);
      }
    }

    /* ---------- la pièce en grand ---------- */
    ouvrir(t) {
      if (!this._eveil) return;
      const dialogue = this.shadowRoot.querySelector("dialog"), base = t.cadrage ?? this._M.img[t.img];
      this._vue = t;
      dialogue.textContent = "";
      const grand = el("svg", { id: "grand", viewBox: `${base.x} ${base.y} ${base.w} ${base.h}` }, dialogue);
      el("use", { href: `#${t.g.id}` }, grand);
      this._reglages = html("div");
      dialogue.append(this._reglages);
      this.panneau();
      dialogue.showModal();
    }
    /* une commande : l'élément clignote jusqu'à ce que l'appareil réponde */
    commander(element, domaine, service, donnees) {
      element.classList.add("attente");
      const fin = () => element.classList.remove("attente");
      setTimeout(fin, 8000);
      this._hass.callService(domaine, service, donnees)?.catch?.(fin);
    }
    curseur(parent, nom, couleur, valeur, texte, valider) {
      const z = html("div", "lg joue");
      z.setAttribute("role", "slider");
      z.setAttribute("aria-label", nom);
      z.tabIndex = 0;
      z.style.setProperty("--primary-color", couleur);
      z.innerHTML = `<div class="eau"><div class="corps"></div></div><b></b>`;
      z.querySelector(".eau").append(vague(7), vague(9));
      parent.append(z);
      let v = valeur;
      const peindre = () => { z.querySelector(".eau").style.width = `${6 + v * 94}%`; z.querySelector("b").textContent = texte(v); z.setAttribute("aria-valuetext", texte(v)); };
      const suivre = (ev) => { const r = z.getBoundingClientRect(); v = Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)); peindre(); };
      z.onpointerdown = (ev) => { this._glisse = true; z.setPointerCapture(ev.pointerId); suivre(ev); };
      z.onpointermove = (ev) => { if (z.hasPointerCapture(ev.pointerId)) suivre(ev); };
      z.onpointerup = () => { this._glisse = false; valider(v, z); };
      z.onpointercancel = () => { this._glisse = false; this.panneau(); };
      z.onkeydown = (ev) => { const d = { ArrowRight: 0.05, ArrowUp: 0.05, ArrowLeft: -0.05, ArrowDown: -0.05 }[ev.key]; if (d) { ev.preventDefault(); v = Math.min(1, Math.max(0, v + d)); peindre(); valider(v, z); } };
      peindre();
    }
    /* toute une gamme sur une ligne : la lampe suit le doigt, puis reçoit la teinte choisie au lâcher ; « repos » : la lampe est dans l'autre mode */
    nuancier(parent, nom, gamme, valeur, repos, texte, envoyer) {
      const z = html("div", `lg nuancier${repos ? " repos" : ""}`);
      z.setAttribute("role", "slider");
      z.setAttribute("aria-label", nom);
      z.setAttribute("aria-valuemin", "0");
      z.setAttribute("aria-valuemax", "100");
      z.tabIndex = 0;
      const points = Array.from({ length: 51 }, (_, i) => `rgb(${gamme(i / 50)}) ${i * 2}%`);
      z.style.background = `linear-gradient(90deg,${points.join(",")})`;
      const galet = html("i");
      z.append(galet);
      parent.append(z);
      let v = valeur, dernier = 0;
      const peindre = () => {
        galet.style.left = `calc(18px + (100% - 36px) * ${v})`;
        galet.style.background = `rgb(${gamme(v)})`;
        z.setAttribute("aria-valuenow", String(Math.round(v * 100)));
        if (texte) z.setAttribute("aria-valuetext", texte(v));
      };
      const suivre = (ev) => {
        const r = z.getBoundingClientRect();
        v = Math.min(1, Math.max(0, (ev.clientX - r.left - 18) / (r.width - 36)));
        peindre();
      };
      z.onpointerdown = (ev) => { this._glisse = true; z.classList.remove("repos"); dernier = Date.now(); z.setPointerCapture(ev.pointerId); suivre(ev); };
      z.onpointermove = (ev) => {
        if (!z.hasPointerCapture(ev.pointerId)) return;
        suivre(ev);
        /* au plus deux ordres par seconde pendant le glissement, pour ne pas saturer les ampoules */
        if (Date.now() - dernier > 500) { dernier = Date.now(); envoyer(v); }
      };
      z.onpointerup = () => { this._glisse = false; envoyer(v, z); };
      z.onpointercancel = () => { this._glisse = false; this.panneau(); };
      z.onkeydown = (ev) => {
        const d = { ArrowRight: 0.03, ArrowUp: 0.03, ArrowLeft: -0.03, ArrowDown: -0.03 }[ev.key];
        if (d) { ev.preventDefault(); v = Math.min(1, Math.max(0, v + d)); peindre(); envoyer(v, z); }
      };
      peindre();
    }
    panneau() {
      if (this._glisse || !this._vue) return;
      const t = this._vue, p = t.piece, s = t.etat, R = this._reglages, hass = this._hass;
      const nomDe = (id) => String(hass.states[id]?.attributes.friendly_name ?? id);
      R.textContent = "";
      const entete = html("div", "entete"), fermer = html("button", "", "✕");
      fermer.setAttribute("aria-label", tr("Fermer"));
      fermer.onclick = () => this.shadowRoot.querySelector("dialog").close();
      entete.append(html("h2", "", s.temperature === undefined ? p.nom : `${p.nom} · ${ecrit(s.temperature)}°`), fermer);
      R.append(entete);
      const titre = (n) => R.append(html("h4", "", n));
      const rang = () => { const d = html("div", "rang"); R.append(d); return d; };
      const bouton = (d, texte, oui, fait, cls = "") => { const b = html("button", `${cls}${oui ? " oui" : ""}`, texte); b.onclick = () => fait(b); d.append(b); return b; };
      if (p.lumieres.length) {
        titre(tr("Lumière"));
        const d = rang();
        for (const id of p.lumieres) bouton(d, nomDe(id), hass.states[id]?.state === "on", (b) => this.commander(b, "homeassistant", "toggle", { entity_id: id }));
        const modes = (id) => hass.states[id]?.attributes.supported_color_modes ?? [];
        const variables = p.lumieres.filter((id) => modes(id).some((m) => m !== "onoff"));
        const couleurs = p.lumieres.filter((id) => modes(id).some((m) => ["hs", "rgb", "rgbw", "rgbww", "xy"].includes(m)));
        if (variables.length) this.curseur(R, tr("Intensité"), "#d99a1c", s.lumiere ? s.intensite : 0, (v) => `${Math.round(v * 100)} %`, (v, z) => this.commander(z, "light", "turn_on", { entity_id: variables, brightness_pct: Math.max(1, Math.round(v * 100)) }));
        const envoyer = (donnees, z) => {
          if (z) this.commander(z, "light", "turn_on", donnees);
          else this._hass.callService("light", "turn_on", donnees)?.catch?.(() => {});
        };
        /* un vrai blanc (température) éclaire bien plus qu'un blanc composé en couleur : celui-ci ne sert qu'aux lampes qui n'ont pas mieux */
        const blancs = p.lumieres.filter((id) => modes(id).includes("color_temp")), composes = couleurs.filter((id) => !blancs.includes(id));
        const allumee = (ids) => ids.map((id) => hass.states[id]).find((e) => e?.state === "on")?.attributes;
        if (blancs.length || composes.length) {
          const [min, max] = blancs.length ? plageBlancs(blancs.map((id) => hass.states[id])) : [2000, 6500];
          /* en mireds, chaque pas du doigt change la teinte d'autant pour l'œil */
          const kelvins = (v) => Math.round(1e6 / (1e6 / min + v * (1e6 / max - 1e6 / min)));
          const a = allumee(blancs), k = a?.color_mode === "color_temp" ? a.color_temp_kelvin : null;
          const place = k ? Math.min(1, Math.max(0, (1e6 / min - 1e6 / k) / (1e6 / min - 1e6 / max))) : blancs.length ? 0.5 : placeDe(blanc, allumee(composes)?.rgb_color);
          this.nuancier(R, tr("Blanc"), blanc, place, blancs.length > 0 && !k, blancs.length ? (v) => `${kelvins(v)} K` : null, (v, z) => {
            if (blancs.length) envoyer({ entity_id: blancs, color_temp_kelvin: kelvins(v) }, z);
            if (composes.length) envoyer({ entity_id: composes, rgb_color: blanc(v) }, z);
          });
        }
        if (couleurs.length) {
          const a = allumee(couleurs), enCouleur = a?.rgb_color && a.color_mode !== "color_temp";
          this.nuancier(R, tr("Couleur"), nuance, enCouleur ? placeDe(nuance, a.rgb_color) : 0, !enCouleur, null, (v, z) => envoyer({ entity_id: couleurs, rgb_color: nuance(v) }, z));
        }
      }
      for (const id of p.chauffages) {
        const e = hass.states[id], min = e.attributes.min_temp ?? 7, max = e.attributes.max_temp ?? 28, pas = e.attributes.target_temp_step ?? 0.5, consigne = nombre(e.attributes.temperature), eteint = e.state === "off";
        titre(nomDe(id));
        if (consigne !== undefined) this.curseur(R, tr("Température voulue"), eteint ? "#6d737b" : `rgb(${teinte(consigne).map((c) => Math.round(c * 0.8))})`, Math.min(1, Math.max(0, (consigne - min) / (max - min))),
          (v) => `${ecrit(Math.round((min + v * (max - min)) / pas) * pas)} °`, (v, z) => this.commander(z, "climate", "set_temperature", { entity_id: id, temperature: Math.round((min + v * (max - min)) / pas) * pas }));
        const modes = e.attributes.hvac_modes ?? [], allumer = ["heat", "auto", "heat_cool"].find((m) => modes.includes(m));
        if (modes.includes("off") && allumer) bouton(rang(), eteint ? tr("Allumer") : tr("Éteindre"), false, (b) => this.commander(b, "climate", "set_hvac_mode", { entity_id: id, hvac_mode: eteint ? allumer : "off" }));
      }
      if (p.fenetres.length) { titre(tr("Fenêtre")); R.append(html("p", "", s.fenetre ? tr("Fenêtre ouverte") : tr("Fenêtre fermée"))); }
      for (const id of p.volets) {
        const e = hass.states[id], position = e.attributes.current_position;
        titre(nomDe(id));
        if (position != null && e.attributes.supported_features & 4) this.curseur(R, nomDe(id), "#0097b2", position / 100, (v) => `${tr("Ouvert")} ${Math.round(v * 100)} %`, (v, z) => this.commander(z, "cover", "set_cover_position", { entity_id: id, position: Math.round(v * 100) }));
        const d = rang();
        bouton(d, tr("Ouvrir"), false, (b) => this.commander(b, "cover", "open_cover", { entity_id: id }));
        bouton(d, tr("Fermer"), false, (b) => this.commander(b, "cover", "close_cover", { entity_id: id }));
      }
      if (p.cameras.length) {
        titre(tr("Caméra"));
        if (s.mouvement) R.append(html("p", "", tr("Mouvement détecté")));
        for (const id of p.cameras) {
          const e = hass.states[id], direct = () => { this.shadowRoot.querySelector("dialog").close(); this.dispatchEvent(new CustomEvent("hass-more-info", { bubbles: true, composed: true, detail: { entityId: id } })); };
          /* l'image n'apparaît qu'ici, jamais sur la maison vue en entier */
          if (e.attributes.entity_picture && !["unavailable", "unknown"].includes(e.state)) {
            const img = html("img", "vue-cam");
            img.src = e.attributes.entity_picture;
            img.alt = nomDe(id);
            img.onclick = direct;
            img.onerror = () => img.remove();
            R.append(img);
          }
          bouton(rang(), `${nomDe(id)} · ${tr("Voir en direct")}`, false, direct);
        }
      }
      for (const id of p.teles) { titre(nomDe(id)); bouton(rang(), tr("Ouvrir la télé"), false, () => { this.shadowRoot.querySelector("dialog").close(); this.dispatchEvent(new CustomEvent("hass-more-info", { bubbles: true, composed: true, detail: { entityId: id } })); }); }
      if (p.lavage.length) { titre(tr("Lave-linge")); R.append(html("p", "", s.lavage ? tr("Lavage en cours") : tr("Arrêté"))); }
      if (p.interrupteurs.length) {
        titre(tr("Interrupteurs"));
        const d = rang();
        for (const id of p.interrupteurs) {
          const marche = hass.states[id]?.state === "on";
          bouton(d, nomDe(id), marche, (b) => {
            if (p.sensibles.includes(id) && !b.classList.contains("sur")) { b.classList.add("sur"); b.textContent = tr("Toucher encore pour confirmer"); return; }
            this.commander(b, "switch", marche ? "turn_off" : "turn_on", { entity_id: id });
          });
        }
      }
      if (p.prises.length) {
        titre(tr("Prises"));
        const d = rang();
        /* couper une prise peut couper la box ou le congélateur : il faut confirmer */
        for (const id of p.prises) {
          const marche = hass.states[id]?.state === "on";
          bouton(d, nomDe(id), marche, (b) => {
            if (marche && !b.classList.contains("sur")) { b.classList.add("sur"); b.textContent = tr("Toucher encore pour couper"); return; }
            this.commander(b, "switch", marche ? "turn_off" : "turn_on", { entity_id: id });
          });
        }
      }
      if (p.type === "garage" || (p.type === "allee" && p.portes.length)) {
        const portail = p.type === "allee";
        titre(tr(portail ? "Portail" : "Porte de garage"));
        const id = p.portes[0];
        R.append(html("p", "", s.porte === null ? tr("Aucun capteur relié pour l’instant : la porte est dessinée fermée.") : s.porte > 0 ? tr(portail ? "Portail ouvert" : "Porte ouverte") : tr(portail ? "Portail fermé" : "Porte fermée")));
        if (id?.startsWith("cover.")) {
          const d = rang();
          /* comme une serrure : jamais d'ouverture sur un seul appui */
          for (const [texte, service] of [[tr("Ouvrir"), "open_cover"], [tr("Fermer"), "close_cover"]]) bouton(d, texte, false, (b) => {
            if (!b.classList.contains("sur")) { b.classList.add("sur"); b.textContent = tr("Toucher encore pour confirmer"); return; }
            this.commander(b, "cover", service, { entity_id: id });
          });
        }
      }
      if (p.pcs.length) { titre(tr("Ordinateur")); R.append(html("p", "", s.pc ? tr("PC allumé") : tr("PC éteint"))); }
      if (p.type === "technique") {
        const w = this.puissance(), e = hass.states[this._energie];
        titre(tr("Électricité"));
        if (w !== undefined) R.append(html("p", "", `${tr("En ce moment")} : ${ecrit(w, 0)} W`));
        if (e && nombre(e.state) !== undefined) R.append(html("p", "", `${nomDe(this._energie)} : ${ecrit(nombre(e.state), 2)} ${e.attributes.unit_of_measurement ?? ""}`));
      }
      if (!R.querySelector("h4")) R.append(html("p", "", tr("Aucun appareil à régler dans cette pièce pour le moment.")));
    }
    getCardSize() { return 12; }
    getGridOptions() { return { columns: "full", rows: "auto" }; }
  }
  if (!customElements.get("galets-maison")) customElements.define("galets-maison", GaletsMaison3d);
})();
