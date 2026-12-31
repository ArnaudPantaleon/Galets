/* Galets : consommation électrique (intégration myEnedis / MyElectricalData). Aucune dépendance. */
import { tr, LIEU, FR } from "./langue.js";
import { vide } from "./vide.js";
(() => {
  const CSS = `
    [hidden]{display:none!important}
    ha-card{display:block;padding:16px 18px 14px;border-radius:28px 14px;cursor:pointer;overflow:hidden}
    .haut{display:flex;align-items:center;gap:12px}
    ha-icon{--mdc-icon-size:28px;color:var(--primary-color);flex:none}
    .t{flex:1;min-width:0}.n{font-weight:700;font-size:15px}
    .e,.pied{font-size:13px;color:var(--secondary-text-color)}
    .v{font-size:28px;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}
    .v small{font-size:14px;font-weight:600;margin-left:3px;color:var(--secondary-text-color)}
    .barres{display:grid;grid-template-columns:repeat(7,1fr);gap:8px;margin-top:12px}
    .j{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:11px;color:var(--secondary-text-color);font-variant-numeric:tabular-nums}
    .col{height:70px;width:100%;display:flex;align-items:flex-end;justify-content:center}
    .b{width:70%;max-width:22px;min-height:4px;border-radius:9px 9px 5px 5px;background:var(--primary-color);opacity:.45;transform-origin:bottom;animation:pousse .7s cubic-bezier(.3,1.4,.5,1) both}
    .j:last-child .b{opacity:1}.j:last-child{color:var(--primary-text-color);font-weight:700}
    .vide .b{height:14px;opacity:.18;animation:attente 1.6s ease-in-out infinite}
    .pied{display:flex;gap:18px;flex-wrap:wrap;margin-top:10px}.pied b{color:var(--primary-text-color)}
    .scene{display:flex;align-items:center;gap:6px;margin-top:6px}
    .compteur{width:128px;height:168px;flex:none;overflow:visible}
    .boitier{fill:#b7d433;stroke:#7f9620;stroke-width:2}.capot{fill:#eef2e4}.ecran{fill:#10261f}
    .ecran-t{fill:#7dffb0;font-family:ui-monospace,monospace;text-anchor:middle}
    .vue{opacity:0;animation:vue 9s linear infinite}.vue:nth-of-type(2){animation-delay:3s}.vue:nth-of-type(3){animation-delay:6s}
    .led{fill:#ff5a36;animation:led var(--rythme,1.4s) ease-in-out infinite}
    .touche{fill:#5d6b57}.cable{fill:none;stroke:#56615a;stroke-width:5;stroke-linecap:round}
    .courant{fill:none;stroke:#ffd54a;stroke-width:3;stroke-linecap:round;stroke-dasharray:3 11;animation:courant var(--rythme,1.4s) linear infinite}
    .chiffres{flex:1;min-width:0;text-align:right}
    .chiffres .v{font-size:36px;line-height:1.1}.cout{font-size:22px;font-weight:700;color:var(--primary-color);font-variant-numeric:tabular-nums}
    .vide .courant{display:none}
    @keyframes vue{0%,31%{opacity:1}34%,97%{opacity:0}100%{opacity:1}}
    @keyframes led{50%{opacity:.2}}
    @keyframes courant{to{stroke-dashoffset:-14}}
    @media (pointer:coarse){ha-card{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}}
    @media (prefers-reduced-motion:reduce){.vue:first-of-type{opacity:1}}
    .mois{margin-top:12px;display:flex;flex-direction:column;gap:8px}
    .m{font-size:13px;color:var(--secondary-text-color)}
    .m div{display:flex;justify-content:space-between;gap:10px}.m b{color:var(--primary-text-color);font-variant-numeric:tabular-nums}
    .m i{display:block;height:8px;border-radius:6px;margin-top:4px;background:var(--primary-color);transform-origin:left;animation:etire .9s ease-out both}
    .m.avant i{opacity:.4}
    .note{font-size:11px;color:var(--secondary-text-color);opacity:.8}
    .compteur{cursor:pointer;-webkit-tap-highlight-color:transparent}
    .manuel .vue{animation:none}.manuel .vue.choisie{opacity:1}
    @keyframes etire{from{transform:scaleX(0)}}
    .annee{margin-top:14px;display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:4px}
    .annee:empty{display:none}
    .an{display:flex;flex-direction:column;align-items:center;gap:3px;font-size:10px;color:var(--secondary-text-color);font-variant-numeric:tabular-nums}
    .an .col{height:56px}.an .b{animation-delay:0ms}.an:last-child .b{opacity:1}.an:last-child{color:var(--primary-text-color);font-weight:700}
    .titre-an{margin-top:14px;font-size:13px;color:var(--secondary-text-color)}.titre-an+.annee{margin-top:4px}
    @keyframes pousse{from{transform:scaleY(0)}}
    @keyframes attente{50%{transform:scaleY(2.6)}}
    @media (prefers-reduced-motion:reduce){*{animation:none!important}}`;
  const num = (v) => { const n = parseFloat(v); return Number.isFinite(n) && n >= 0 ? n : null; };
  const fr = (n, d = 1) => n.toLocaleString(LIEU, { minimumFractionDigits: d, maximumFractionDigits: d });
  // dernier jour vraiment relevé (Enedis met -1 tant que la veille n'est pas arrivée)
  const dernierReleve = (a) => (a?.dailyweek || []).find((d, i) => num(a.daily?.[i]) !== null) || a?.dailyweek?.[0] || "";
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  const trouver = (hass) => Object.keys(hass?.states || {}).find((id) => hass.states[id].attributes.serviceEnedis !== undefined) || "";

  class GaletsElectricite extends HTMLElement {
    static getStubConfig(hass) { return { entity: trouver(hass), name: tr("Électricité") }; }
    static getConfigForm() {
      return {
        schema: [
          { name: "entity", selector: { entity: { domain: "sensor", integration: "myenedis" } } },
          { name: "name", selector: { text: {} } },
          { name: "abonnement", selector: { number: { min: 0, max: 200, step: 0.01, mode: "box", unit_of_measurement: "€/mois" } } },
          { name: "historique", selector: { statistic: {} } },
        ],
        computeLabel: (s) => ({ entity: tr("Capteur Linky (myEnedis)"), name: tr("Nom"), abonnement: tr("Abonnement TTC par mois (facultatif)"), historique: tr("Statistique mensuelle importée (facultatif)") })[s.name],
      };
    }
    setConfig(config) {
      this.config = config;
      this._cle = null;
      this._stats = null;
      this._demande = null;
      const r = this.shadowRoot || this.attachShadow({ mode: "open" });
      r.innerHTML = `<style>${CSS}</style><ha-card>
        <div class="haut"><ha-icon icon="mdi:lightning-bolt"></ha-icon><div class="t"><div class="n"></div><div class="e"></div></div></div>
        <div class="scene"><svg class="compteur" viewBox="0 0 128 168" aria-hidden="true">
          <path class="cable" d="M46 138v12q0 10 10 10h72"/><path class="courant" d="M46 138v12q0 10 10 10h72"/>
          <rect class="boitier" x="6" y="4" width="92" height="136" rx="18"/><rect class="capot" x="14" y="14" width="76" height="92" rx="12"/>
          <rect class="ecran" x="20" y="22" width="64" height="44" rx="6"/><g class="vues"></g>
          <circle class="led" cx="30" cy="82" r="5"/><circle class="touche" cx="56" cy="88" r="7"/><circle class="touche" cx="76" cy="88" r="7"/>
          <path d="M22 118h60M22 126h60" stroke="#7f9620" stroke-width="3" stroke-linecap="round"/></svg>
        <div class="chiffres"><div class="v"></div><div class="cout"></div></div></div>
        <div class="barres"></div><div class="pied"></div><div class="mois"></div><div class="titre-an"></div><div class="annee"></div></ha-card>`;
      r.querySelector(".n").textContent = config.name || tr("Électricité");
      (window.galetsSurfaces ??= new Set()).add(this);
      // toucher le compteur : écran suivant (le défilement automatique s'arrête)
      this._vue = null;
      r.querySelector(".compteur").addEventListener("click", (ev) => {
        ev.stopPropagation();
        this._vue = (this._vue ?? -1) + 1;
        this._montrer();
      });
      r.querySelector("ha-card").addEventListener("click", () =>
        this.dispatchEvent(new CustomEvent("hass-more-info", { bubbles: true, composed: true, detail: { entityId: this.config.entity } })));
    }
    /* sans réglage : le premier compteur Linky trouvé ; aucun : la carte le dit */
    trouverCompteur(hass) {
      if (!this.config.entity) {
        const entity = trouver(hass);
        if (entity) this.config = { ...this.config, entity };
      }
      const la = Boolean(this.config.entity);
      this.shadowRoot.querySelector("ha-card:not(.galets-vide)").hidden = !la;
      vide(this, la ? "" : tr("Aucun compteur Linky (intégration MyElectricalData) dans la maison pour l’instant."));
      return la;
    }
    set hass(hass) {
      if (!this.trouverCompteur(hass)) return;
      const s = hass.states[this.config.entity];
      this._chargerAnnee(hass, s);
      const cle = s ? s.state + JSON.stringify(s.attributes) : "absent";
      if (cle === this._cle) return;
      this._cle = cle;
      const r = this.shadowRoot, a = s?.attributes || {};
      // listes de l'intégration : indice 0 = hier
      const jours = (a.dailyweek || []).map((date, i) => ({ date, kwh: num(a.daily?.[i]) })).slice(0, 7).reverse();
      const connus = jours.filter((j) => j.kwh !== null);
      const dernier = connus[connus.length - 1];
      const carte = r.querySelector("ha-card");
      carte.classList.toggle("vide", !dernier);
      const nomJour = (d, style) => new Date(d + "T12:00").toLocaleDateString(LIEU, { weekday: style });
      let etat = tr("En attente des données d'Enedis"), valeur = "–", prix = "";
      if (dernier) {
        const i = a.dailyweek.indexOf(dernier.date);
        const cout = num(a.dailyweek_cost?.[i]) ?? num(a.dailyweek_costHP?.[i]);
        etat = i === 0 ? tr("Consommation d'hier") : tr("Relevé de ") + nomJour(dernier.date, "long");
        prix = cout ? `${fr(cout, 2)} €` : "";
        valeur = `${fr(dernier.kwh)}<small>kWh</small>`;
      } else if (!s) etat = tr("Capteur introuvable");
      r.querySelector(".e").textContent = etat;
      r.querySelector(".v").innerHTML = valeur;
      r.querySelector(".cout").textContent = prix;
      const moisKwh = num(a.current_month);
      const vues = dernier
        ? [[a.dailyweek.indexOf(dernier.date) === 0 ? tr("HIER") : nomJour(dernier.date, "short").replace(".", "").toUpperCase(), fr(dernier.kwh), "kWh"], prix ? [tr("COÛT"), prix.replace(" €", ""), tr("euros")] : null, moisKwh !== null ? [tr("MOIS"), fr(moisKwh, 0), "kWh"] : null].filter(Boolean)
        : [[tr("ENEDIS"), "- - -", tr("attente")]];
      r.querySelector(".vues").innerHTML = vues.map(([h, v, u]) => `<g class="vue" style="${vues.length === 1 ? "opacity:1;animation:none" : vues.length === 2 ? "animation-duration:6s" : ""}"><text class="ecran-t" x="52" y="34" font-size="9">${h}</text><text class="ecran-t" x="52" y="51" font-size="${v.length > 5 ? 14 : 17}" font-weight="700">${esc(v)}</text><text class="ecran-t" x="52" y="62" font-size="8">${u}</text></g>`).join("");
      this._montrer();
      r.querySelector(".mois").innerHTML = dernier ? this._mois(a, dernier) : "";
      // voyant et courant : plus la puissance moyenne du jour est forte, plus c'est rapide (moins de 3 éclairs par seconde)
      carte.style.setProperty("--rythme", `${dernier ? Math.min(2.4, Math.max(0.5, 48 / Math.max(dernier.kwh, 1))).toFixed(2) : 2}s`);
      const max = Math.max(...connus.map((j) => j.kwh), 0.001);
      r.querySelector(".barres").innerHTML = dernier
        ? jours.map((j, i) => `<div class="j"><span>${j.kwh === null ? "–" : fr(j.kwh, 0)}</span><div class="col"><div class="b" style="height:${j.kwh === null ? 4 : (j.kwh / max) * 70}px;animation-delay:${i * 60}ms"></div></div><span>${esc(nomJour(j.date, "narrow"))}</span></div>`).join("")
        : Array.from({ length: 7 }, (_, i) => `<div class="j"><div class="col"><div class="b" style="animation-delay:${i * 140}ms"></div></div></div>`).join("");
      const semaine = num(a.current_week);
      r.querySelector(".pied").innerHTML = !dernier ? "" :
        (semaine > 0 ? `<span>${tr("Semaine")} <b>${fr(semaine, 0)} kWh</b></span>` : "") +
        "";
    }
    // Mois en cours projeté jusqu'à la fin, et mois précédent. Prix du kWh déduit des coûts de l'intégration.
    _mois(a, dernier) {
      const enCours = num(a.current_month), avant = num(a.last_month);
      if (enCours === null) return "";
      const ref = new Date(dernier.date + "T12:00"), an = ref.getFullYear(), m = ref.getMonth();
      // le total du mois court jusqu'au dernier jour relevé
      const hier = ref;
      const nbJours = new Date(an, m + 1, 0).getDate(), estime = (enCours / hier.getDate()) * nbJours;
      const i = a.dailyweek.indexOf(dernier.date);
      const cout = num(a.dailyweek_cost?.[i]) ?? num(a.dailyweek_costHP?.[i]);
      const prix = cout && dernier.kwh ? cout / dernier.kwh : null;
      const abo = num(this.config.abonnement) || 0;
      const euros = (kwh) => (prix ? ` · ${fr(kwh * prix + abo, 0)} €` : "");
      const nom = (date) => date.toLocaleDateString(LIEU, { month: "long" }).replace(/^./, (c) => c.toUpperCase());
      const max = Math.max(estime, avant || 0, 0.001);
      const ligne = (classe, titre, kwh, signe) => `<div class="m ${classe}"><div><span>${esc(titre)}</span><b>${signe}${fr(kwh, 0)} kWh${euros(kwh)}</b></div><i style="width:${(kwh / max) * 100}%"></i></div>`;
      return ligne("", `${nom(hier)}${tr(", estimation")}`, estime, "≈ ") +
        (avant ? ligne("avant", nom(new Date(an, m - 1, 1)), avant, "") : "") +
        (prix ? `<div class="note">${abo ? tr("Abonnement compris") : tr("Hors abonnement")}${avant ? tr(", au prix actuel du kWh") : ""}</div>` : "");
    }
    // Historique long : statistique importée + relevés accumulés depuis par Home Assistant.
    _chargerAnnee(hass, s) {
      const ids = [this.config.historique, this.config.compteur_energie || this.config.entity.replace("myenedis_", "myenedis_energy_")].filter(Boolean);
      const demande = s?.attributes?.lastUpdate?.slice(0, 13);
      if (!hass.callWS || !demande || demande === this._demande) return;
      this._demande = demande;
      const debut = new Date();
      debut.setMonth(debut.getMonth() - 11, 1);
      debut.setHours(0, 0, 0, 0);
      hass.callWS({ type: "recorder/statistics_during_period", start_time: debut.toISOString(), statistic_ids: ids, period: "month", types: ["change"] })
        .then((r) => { this._stats = r; this._annee(s.attributes); })
        .catch(() => { this._demande = null; });
    }
    _parMois(a) {
      const cle = (d) => d.getFullYear() * 12 + d.getMonth();
      const parMois = new Map();
      Object.values(this._stats || {}).forEach((lignes) => lignes.forEach((l) => {
        if (!(l.change > 0)) return;
        const k = cle(new Date(l.start));
        parMois.set(k, (parMois.get(k) || 0) + l.change);
      }));
      // le mois en cours et le précédent viennent d'Enedis, datés correctement
      const hier = dernierReleve(a) ? new Date(dernierReleve(a) + "T12:00") : null;
      if (hier) {
        if (num(a.current_month) > 0) parMois.set(cle(hier), num(a.current_month));
        if (num(a.last_month) > 0) parMois.set(cle(hier) - 1, num(a.last_month));
      }
      return parMois;
    }
    _annee(a) {
      const parMois = this._parMois(a);
      const mois = [...parMois.keys()].sort((x, y) => x - y).slice(-12);
      const r = this.shadowRoot, max = Math.max(...mois.map((k) => parMois.get(k)), 0.001);
      r.querySelector(".titre-an").textContent = mois.length > 2 ? tr("Mois par mois (kWh)") : "";
      r.querySelector(".annee").innerHTML = mois.length > 2 ? mois.map((k) => {
        const kwh = parMois.get(k), nom = new Date(Math.floor(k / 12), k % 12, 1).toLocaleDateString(LIEU, { month: "short" }).replace(".", "");
        return `<div class="an" title="${esc(nom)} : ${fr(kwh, 0)} kWh"><span>${kwh.toFixed(0)}</span><div class="col"><div class="b" style="height:${(kwh / max) * 56}px"></div></div><span>${esc(nom.slice(0, 4))}</span></div>`;
      }).join("") : "";
    }
    _montrer() {
      const svg = this.shadowRoot.querySelector(".compteur"), vues = svg.querySelectorAll(".vue");
      if (this._vue === null || !vues.length) return;
      svg.classList.add("manuel");
      vues.forEach((v, i) => v.classList.toggle("choisie", i === this._vue % vues.length));
    }
    getCardSize() { return 7; }
  }


  const CSS_D = `
    ha-card{cursor:default}
    h3{margin:18px 0 8px;font-size:14px}
    .tuiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin-top:12px}
    .tu,.info{border-radius:18px 9px;padding:10px 12px;background:color-mix(in srgb,var(--primary-color) 12%,transparent)}
    .tu span{display:block;font-size:12px;color:var(--secondary-text-color)}
    .tu b{font-size:21px;font-variant-numeric:tabular-nums;white-space:nowrap}.tu small{font-size:12px;margin-left:3px;color:var(--secondary-text-color)}
    .l{display:grid;grid-template-columns:54px 26px 1fr 62px 54px 40px;gap:6px;align-items:center;font-size:12px;padding:4px 0;font-variant-numeric:tabular-nums}
    .l>span:first-child{white-space:nowrap}.l>span:nth-child(n+4){text-align:right;white-space:nowrap}
    .l i{display:block;height:9px;border-radius:6px;background:var(--primary-color);transform-origin:left;animation:etire .8s ease-out both}
    .l em{font-style:normal;color:var(--secondary-text-color)}
    .grand{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:5px}
    .g{display:flex;flex-direction:column;align-items:center;gap:4px;font:inherit;font-size:11px;color:var(--secondary-text-color);background:none;border:0;padding:0;cursor:pointer;min-width:0}
    .g .col{height:120px}.g .b{max-width:30px}.g.on{color:var(--primary-text-color);font-weight:700}.g.on .b{opacity:1}
    .info{margin-top:8px;font-size:13px;display:flex;flex-wrap:wrap;gap:4px 16px}
    .pile{display:flex;height:14px;border-radius:8px;overflow:hidden;gap:2px}.pile i{background:var(--primary-color);transform-origin:left;animation:etire .9s ease-out both}.pile i+i{opacity:.4}
    .legende{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;font-size:13px;margin-top:6px}
    .note{margin-top:14px}
    .ax{font-size:11px;text-anchor:middle;fill:var(--secondary-text-color)}.chaud{color:#f08a24;font-weight:700}.ax.chaud{fill:#f08a24}
    .credit{font-size:10px;color:var(--secondary-text-color);opacity:.8;margin-top:2px}
    @media (prefers-reduced-motion:reduce){*{animation:none!important}}`;

  class GaletsElectriciteDetail extends GaletsElectricite {
    static getStubConfig(hass) { return { ...GaletsElectricite.getStubConfig(hass), name: tr("En détail"), meteo: false }; }
    static getConfigForm() {
      const form = GaletsElectricite.getConfigForm(), libelle = form.computeLabel;
      return { schema: [...form.schema, { name: "temperature", selector: { entity: { domain: "sensor", device_class: "temperature" } } }, { name: "meteo", selector: { boolean: {} } }], computeLabel: (s) => (s.name === "meteo" ? tr("Températures extérieures (Open-Meteo, envoie la position arrondie)") : s.name === "temperature" ? tr("Thermomètre extérieur") : libelle(s)) };
    }
    setConfig(config) {
      this.config = config;
      this._cle = this._stats = this._demande = this._choix = this._meteoDemande = this._capteurDemande = null;
      this._temps = new Map();
      this._mesures = new Map();
      const r = this.shadowRoot || this.attachShadow({ mode: "open" });
      r.innerHTML = `<style>${CSS}${CSS_D}</style><ha-card>
        <div class="haut"><ha-icon icon="mdi:chart-bar"></ha-icon><div class="t"><div class="n"></div><div class="e"></div></div></div>
        <div class="corps"><div class="tuiles"></div><div class="froid"></div><div class="jours"></div><div class="histo"></div><div class="facture"></div><div class="note"></div></div></ha-card>`;
      r.querySelector(".n").textContent = config.name || tr("En détail");
      (window.galetsSurfaces ??= new Set()).add(this);
      r.querySelector(".histo").addEventListener("click", (ev) => {
        const barre = ev.target.closest(".g");
        if (!barre) return;
        this._choix = Number(barre.dataset.k);
        this._histo();
      });
    }
    /* sans réglage : le premier compteur Linky trouvé ; aucun : la carte le dit */
    trouverCompteur(hass) {
      if (!this.config.entity) {
        const entity = trouver(hass);
        if (entity) this.config = { ...this.config, entity };
      }
      const la = Boolean(this.config.entity);
      this.shadowRoot.querySelector("ha-card:not(.galets-vide)").hidden = !la;
      vide(this, la ? "" : tr("Aucun compteur Linky (intégration MyElectricalData) dans la maison pour l’instant."));
      return la;
    }
    set hass(hass) {
      if (!this.trouverCompteur(hass)) return;
      const s = hass.states[this.config.entity];
      this._chargerAnnee(hass, s);
      this._chargerMeteo(hass);
      this._chargerCapteur(hass);
      const cle = s ? s.state + JSON.stringify(s.attributes) : "absent";
      if (cle === this._cle) return;
      this._cle = cle;
      this._a = s?.attributes || {};
      this._dessiner();
    }
    _annee() { this._histo(); this._tuiles(); }
    // Moyennes par jour du thermomètre choisi (option « temperature ») : elles passent avant Open-Meteo.
    _chargerCapteur(hass) {
      const id = this.config.temperature, heure = new Date().toISOString().slice(0, 13);
      if (!id || heure === this._capteurDemande) return;
      this._capteurDemande = heure;
      const debut = new Date();
      debut.setMonth(debut.getMonth() - 11, 1);
      debut.setHours(0, 0, 0, 0);
      hass.callWS({ type: "recorder/statistics_during_period", start_time: debut.toISOString(), statistic_ids: [id], period: "day", types: ["mean"] })
        .then((r) => {
          /* le premier jour est incomplet (capteur pas encore en place) : on l'écarte */
          (r?.[id] ?? []).slice(1).forEach((l) => {
            const d = new Date(l.start);
            const jour = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
            if (Number.isFinite(l.mean)) this._mesures.set(jour, l.mean);
          });
          this._appliquerMesures();
          if (this._a) this._dessiner();
        }).catch(() => {});
    }
    _appliquerMesures() { this._mesures.forEach((t, d) => this._temps.set(d, t)); }
    // Températures moyennes par jour à la position de la maison (seulement si « meteo » est activé).
    _chargerMeteo(hass) {
      const lat = hass.config?.latitude, lon = hass.config?.longitude;
      const heure = new Date().toISOString().slice(0, 13);
      if (this.config.meteo !== true || lat === undefined || heure === this._meteoDemande) return;
      this._meteoDemande = heure;
      const jour = (d) => d.toISOString().slice(0, 10), debut = new Date();
      debut.setMonth(debut.getMonth() - 11, 1);
      const q = `latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&daily=temperature_2m_mean&timezone=auto`;
      const lire = (url) => fetch(url).then((r) => (r.ok ? r.json() : null)).catch(() => null);
      Promise.all([
        lire(`https://archive-api.open-meteo.com/v1/archive?${q}&start_date=${jour(debut)}&end_date=${jour(new Date(Date.now() - 5 * 864e5))}`),
        lire(`https://api.open-meteo.com/v1/forecast?${q}&past_days=14&forecast_days=1`),
      ]).then((reponses) => {
        reponses.forEach((r) => r?.daily?.time.forEach((d, i) => {
          const t = r.daily.temperature_2m_mean[i];
          if (Number.isFinite(t)) this._temps.set(String(d), t); // rien d'autre qu'un nombre ne vient de l'extérieur
        }));
        this._appliquerMesures();
        if (this._a) this._dessiner();
      });
    }
    _tempMois(k) {
      const prefixe = `${Math.floor(k / 12)}-${String((k % 12) + 1).padStart(2, "0")}`, hier = dernierReleve(this._a);
      const v = [...this._temps].filter(([d]) => d.startsWith(prefixe) && d <= hier).map(([, t]) => t);
      return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
    }
    _froid(jours) {
      const bloc = this.shadowRoot.querySelector(".froid"), liste = [...jours].reverse();
      const temps = liste.map((j) => this._temps.get(j.date));
      if (liste.length < 2 || temps.some((t) => t === undefined)) { bloc.innerHTML = ""; return; }
      const L = 320, pas = L / liste.length, maxK = Math.max(...liste.map((j) => j.kwh), 0.001);
      const bas = Math.min(...temps) - 1, haut = Math.max(...temps) + 1;
      const x = (i) => pas * i + pas / 2, y = (t) => 62 - ((t - bas) / (haut - bas)) * 44;
      bloc.innerHTML = `<h3>${tr("Consommation et température dehors")}</h3><svg viewBox="0 0 ${L} 170" width="100%" role="img" aria-label="${tr("Consommation et température dehors")}">` +
        liste.map((j, i) => {
          const h = (j.kwh / maxK) * 64;
          return `<rect x="${x(i) - 11}" y="${142 - h}" width="22" height="${h}" rx="7" style="fill:var(--primary-color);opacity:.5"/><text x="${x(i)}" y="${138 - h}" class="ax">${j.kwh.toFixed(0)}</text><text x="${x(i)}" y="158" class="ax">${esc(new Date(j.date + "T12:00").toLocaleDateString(LIEU, { weekday: "short" }).replace(".", ""))}</text>`;
        }).join("") +
        `<polyline points="${temps.map((t, i) => `${x(i)},${y(t)}`).join(" ")}" fill="none" stroke="#f08a24" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>` +
        temps.map((t, i) => `<circle cx="${x(i)}" cy="${y(t)}" r="4" fill="#f08a24"/><text x="${x(i)}" y="${y(t) - 8}" class="ax chaud">${fr(t)}°</text>`).join("") +
        `</svg><div class="legende"><span>▮ ${tr("kWh par jour")}</span><span class="chaud">● ${tr("température moyenne dehors")}</span></div><div class="credit">${tr("Températures")}${FR ? " " : ""}: <a href="https://open-meteo.com/" target="_blank" rel="noopener" style="color:inherit">Open-Meteo.com</a></div>`;
    }
    _jours() {
      const a = this._a;
      return (a.dailyweek || []).slice(0, 7).map((date, i) => ({ date, kwh: num(a.daily?.[i]), cout: num(a.dailyweek_cost?.[i]) ?? num(a.dailyweek_costHP?.[i]) })).filter((j) => j.kwh !== null);
    }
    _prix() { const j = this._jours().find((x) => x.cout && x.kwh); return j ? j.cout / j.kwh : null; }
    _dessiner() {
      const r = this.shadowRoot, jours = this._jours();
      r.querySelector(".e").textContent = jours.length ? tr("7 derniers jours et mois par mois") : tr("En attente des données d'Enedis");
      r.querySelector(".corps").style.display = jours.length ? "" : "none";
      if (!jours.length) return;
      this._froid(jours);
      const max = Math.max(...jours.map((j) => j.kwh), 0.001), moy = jours.reduce((t, j) => t + j.kwh, 0) / jours.length;
      r.querySelector(".jours").innerHTML = `<h3>${tr("Jour par jour")}</h3>` + jours.map((j) => {
        const d = new Date(j.date + "T12:00"), ecart = moy ? Math.round((j.kwh / moy - 1) * 100) : 0;
        return `<div class="l"><span>${esc(d.toLocaleDateString(LIEU, { weekday: "short", day: "numeric" }))}</span><span class="chaud">${this._temps.has(j.date) ? fr(this._temps.get(j.date), 0) + "°" : ""}</span><span><i style="width:${(j.kwh / max) * 100}%"></i></span><span><b>${fr(j.kwh)}</b> <em>kWh</em></span><span>${j.cout === null ? "" : fr(j.cout, 2) + " €"}</span><span title="${tr("par rapport à la moyenne")}"><em>${ecart > 0 ? "+" : ""}${ecart} %</em></span></div>`;
      }).join("");
      this._tuiles();
      this._histo();
      this._facture();
      const prix = this._prix();
      r.querySelector(".note").textContent = prix ? tr("Montants estimés à {0} € le kWh (prix actuel). Ils peuvent différer de la facture.", fr(prix, 4)) : "";
    }
    _tuiles() {
      if (!this._a) return;
      const jours = this._jours();
      if (!jours.length) return;
      const prix = this._prix(), total = jours.reduce((t, j) => t + j.kwh, 0), fort = jours.reduce((x, j) => (j.kwh > x.kwh ? j : x));
      const parMois = this._parMois(this._a), cles = [...parMois.keys()].sort((x, y) => x - y).slice(-12);
      const cumul = cles.reduce((t, k) => t + parMois.get(k), 0);
      const depuis = cles.length ? new Date(Math.floor(cles[0] / 12), cles[0] % 12, 1).toLocaleDateString(LIEU, { month: "long" }) : "";
      const tuile = (titre, valeur, unite) => `<div class="tu"><span>${esc(titre)}</span><b>${valeur}<small>${unite}</small></b></div>`;
      this.shadowRoot.querySelector(".tuiles").innerHTML =
        tuile(tr("Moyenne par jour"), fr(total / jours.length), "kWh") +
        tuile(tr("Jour le plus fort : ") + new Date(fort.date + "T12:00").toLocaleDateString(LIEU, { weekday: "long" }), fr(fort.kwh), "kWh") +
        tuile(tr("Ces ") + jours.length + tr(" jours"), prix ? fr(total * prix, 0) : fr(total, 0), prix ? "€" : "kWh") +
        (cles.length > 2 ? tuile(tr("Cumul depuis ") + depuis, fr(cumul, 0), "kWh") : "");
    }
    _histo() {
      if (!this._a) return;
      const parMois = this._parMois(this._a), cles = [...parMois.keys()].sort((x, y) => x - y).slice(-12);
      const bloc = this.shadowRoot.querySelector(".histo");
      if (!cles.length) { bloc.innerHTML = ""; return; }
      const choix = cles.includes(this._choix) ? this._choix : cles[cles.length - 1];
      const max = Math.max(...cles.map((k) => parMois.get(k)), 0.001), prix = this._prix();
      const date = (k) => new Date(Math.floor(k / 12), k % 12, 1);
      const hier = new Date(dernierReleve(this._a) + "T12:00");
      const enCours = hier.getFullYear() * 12 + hier.getMonth();
      const kwh = parMois.get(choix), nbJours = choix === enCours ? hier.getDate() : new Date(Math.floor(choix / 12), (choix % 12) + 1, 0).getDate();
      bloc.innerHTML = `<h3>${tr("Mois par mois (kWh)")}</h3><div class="grand">` + cles.map((k) =>
        `<button class="g${k === choix ? " on" : ""}" data-k="${k}"><span>${parMois.get(k).toFixed(0)}</span><div class="col"><div class="b" style="height:${(parMois.get(k) / max) * 120}px"></div></div><span>${esc(date(k).toLocaleDateString(LIEU, { month: "short" }).replace(".", "").slice(0, 4))}</span>${this._tempMois(k) === null ? "" : `<span class="chaud">${fr(this._tempMois(k), 0)}°</span>`}</button>`).join("") +
        `</div><div class="info"><b>${esc(date(choix).toLocaleDateString(LIEU, { month: "long", year: "numeric" }))}</b><span>${fr(kwh, 0)} kWh</span>` +
        (this._tempMois(choix) === null ? "" : `<span class="chaud">${fr(this._tempMois(choix))} °C ${tr("dehors en moyenne")}</span>`) +
        (prix ? `<span>≈ ${fr(kwh * prix, 0)} € ${tr("de consommation")}</span>` : "") +
        (choix === cles[0] && choix !== enCours ? `<span>${tr("premier mois, peut-être incomplet")}</span>` : `<span>${fr(kwh / nbJours)} kWh ${tr("par jour")}${choix === enCours ? tr(" (mois en cours)") : ""}</span>`) + "</div>";
    }
    _facture() {
      const a = this._a, prix = this._prix(), enCours = num(a.current_month), abo = num(this.config.abonnement) || 0;
      const bloc = this.shadowRoot.querySelector(".facture"), hier = new Date(dernierReleve(a) + "T12:00");
      if (!prix || enCours === null || Number.isNaN(hier.getTime())) { bloc.innerHTML = ""; return; }
      const conso = (enCours / hier.getDate()) * new Date(hier.getFullYear(), hier.getMonth() + 1, 0).getDate() * prix;
      bloc.innerHTML = `<h3>${esc(hier.toLocaleDateString(LIEU, { month: "long" }).replace(/^./, (c) => c.toUpperCase()))}, ${tr("facture estimée")} : ${fr(conso + abo, 0)} €</h3>` +
        `<div class="pile"><i style="flex:${conso}"></i>${abo ? `<i style="flex:${abo}"></i>` : ""}</div>` +
        `<div class="legende"><span>${tr("Consommation")} ${fr(conso, 0)} €</span>${abo ? `<span>${tr("Abonnement")} ${fr(abo, 2)} €</span>` : ""}</div>`;
    }
    getCardSize() { return 12; }
  }
  if (!customElements.get("galets-electricite")) {
    customElements.define("galets-electricite", GaletsElectricite);
    (window.customCards ||= []).push({ type: "galets-electricite", name: tr("Galets · Électricité"), description: tr("Consommation Linky sur 7 jours (myEnedis)") });
  }
  if (!customElements.get("galets-electricite-detail")) {
    customElements.define("galets-electricite-detail", GaletsElectriciteDetail);
    (window.customCards ||= []).push({ type: "galets-electricite-detail", name: tr("Galets · Électricité en détail"), description: tr("Jour par jour, mois par mois et facture estimée") });
  }
})();

