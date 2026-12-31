/* Galets : tableau de bord prêt à l'emploi, construit à partir des appareils de la maison. */
import { tr } from "./langue.js";
const premier = (hass, domaine) => Object.keys(hass.states).find((id) => id.startsWith(`${domaine}.`) && !hass.entities[id]?.hidden);
const reglage = (hass, cle) => Object.values(hass.entities).find((e) => e.platform === "galets" && e.translation_key === cle)?.entity_id;
const carte = (type, config = {}) => ({ type: `custom:galets-${type}`, ...config });
const titre = (name, icon) => carte("titre", { name, icon });
const vue = (title, path, icon, sections) => ({ title, path, icon, type: "sections", max_columns: 3,
  sections: sections.map((cards) => ({ type: "grid", cards: cards.filter(Boolean) })).filter((s) => s.cards.length) });

/* Le tableau de bord Galets est enregistré à sa première ouverture par un administrateur :
   le crayon le modifie alors tout de suite. Les listes automatiques continuent de suivre la maison. */
const ADRESSE = "galets-maison";
async function enregistrer(tableau, hass) {
  if (!hass.user?.is_admin || location.pathname.split("/")[1] !== ADRESSE) return;
  if (hass.config?.state && hass.config.state !== "RUNNING") return; // maison pas encore complète
  try { await hass.callWS({ type: "lovelace/config/save", url_path: ADRESSE, config: tableau }); }
  catch (erreur) { console.warn("Galets : tableau de bord non enregistré", erreur); }
}

class StrategieGalets extends HTMLElement {
  static async generate(config, hass) {
    const a = (domaine) => premier(hass, domaine);
    const meteo = a("weather"), courses = a("todo"), alarme = a("alarm_control_panel"), camera = a("camera");
    const seuil = reglage(hass, "battery_threshold"), effets = reglage(hass, "seasonal_effects");
    /* fenêtre de sonnette : la caméra du même appareil */
    const sonnette = Object.values(hass.entities).find((e) => e.entity_id.startsWith("event.") && hass.states[e.entity_id]?.attributes.device_class === "doorbell" && e.device_id);
    const vueSonnette = sonnette && Object.values(hass.entities).find((e) => e.device_id === sonnette.device_id && e.entity_id.startsWith("camera.") && !e.entity_id.endsWith("_snapshot"))?.entity_id;
    const sonne = reglage(hass, "ringing");
    const partie = (nom) => carte("notifs", { partie: nom });
    const tableau = { views: [
      vue(tr("Accueil"), "accueil", "mdi:home-heart", [
        [carte("titre", { name: tr("Bonjour"), icon: "mdi:home-heart", salut: true }), meteo && carte("maintenant", { entity: meteo }),
          carte("presence-auto"), sonne && vueSonnette && carte("sonnette", { declencheur: sonne, camera: vueSonnette, name: tr("On sonne à la porte") }), carte("a-surveiller")],
        [a("calendar") && titre(tr("Agenda"), "mdi:calendar"), a("calendar") && carte("agenda"),
          courses && carte("liste", { entity: courses, title: hass.states[courses].attributes.friendly_name })],
        [carte("mises-a-jour")],
      ]),
      ...(Object.keys(hass.areas ?? {}).length ? [vue(tr("Maison"), "maison", "mdi:home-floor-1", [[carte("maison")]])] : []),
      vue(tr("Sécurité"), "securite", "mdi:shield-home", [
        [alarme && carte("alarme", { entity: alarme }), carte("securite-auto", { groupes: ["ouvertures", "fumee", "sabotage"], marque: "*" })],
        [carte("cameras-auto", { interrupteurs: false }), carte("securite-auto", { groupes: ["mouvements", "piles"], marque: "*" })],
      ]),
      vue(tr("Appareils"), "appareils", "mdi:all-inclusive", [
        [Object.keys(hass.states).filter((id) => id.startsWith("climate.") && !hass.entities[id]?.hidden).length > 1 ? carte("chauffage-groupe") : a("climate") && carte("chauffage", { entity: a("climate") })],
        [carte("securite-auto", { groupes: ["prises", "energie"], marque: "*" })],
        [carte("securite-auto", { groupes: ["temperatures", "humidite"], marque: "*" })],
      ]),
      vue(tr("Notifications"), "notifications", "mdi:bell-ring", [
        [titre(tr("Mes notifications"), "mdi:bell-ring"), partie("general"), titre(tr("Sécurité"), "mdi:shield-home"), partie("securite")],
        [camera && titre(tr("Caméras"), "mdi:cctv"), camera && partie("cameras"), titre(tr("Agenda"), "mdi:calendar"), partie("agenda")],
        [titre(tr("Portes"), "mdi:door"), partie("portes")],
      ]),
      vue(tr("Options"), "options", "mdi:tune-variant", [
        [titre(tr("Options"), "mdi:tune-variant"), carte("fond"), effets && carte("tuile", { entity: effets, name: tr("Effets de saison"), toggle: true, accent: "#0369A1" }),
          seuil && carte("tuile", { entity: seuil, name: tr("Seuil des piles"), accent: "#C2410C" })],
      ]),
    ] };
    if (config?.modifiable) enregistrer(tableau, hass);
    return tableau;
  }
}
if (!customElements.get("ll-strategy-dashboard-galets")) customElements.define("ll-strategy-dashboard-galets", StrategieGalets);
