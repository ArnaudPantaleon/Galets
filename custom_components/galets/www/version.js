/* Galets : après une mise à jour, l’appareil garde parfois les anciens fichiers. On propose de recharger. */
import { tr } from "./langue.js";
const ICI = new URL(".", import.meta.url).pathname;
const recharger = async () => {
  try { await Promise.all((await caches.keys()).map((cle) => caches.delete(cle))); } catch { /* pas de cache accessible */ }
  location.reload();
};
const verifier = async (racine) => {
  try {
    const { url } = await racine.hass.callWS({ type: "galets/version" });
    if (url.startsWith(ICI)) return;
    racine.dispatchEvent(new CustomEvent("hass-notification", { bubbles: true, composed: true,
      detail: { message: tr("Galets a été mis à jour : rechargez la page."), duration: -1, dismissable: true, action: { text: tr("Recharger"), action: recharger } } }));
  } catch { /* version plus ancienne côté serveur */ }
};
const attendre = (essais = 60) => {
  const racine = document.querySelector("home-assistant");
  if (!racine?.hass?.connection) { if (essais) setTimeout(() => attendre(essais - 1), 1000); return; }
  verifier(racine);
  /* après un redémarrage, la page restée ouverte se reconnecte */
  racine.hass.connection.addEventListener("ready", () => setTimeout(() => verifier(racine), 3000));
};
attendre();
