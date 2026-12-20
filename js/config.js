// ============================================================
//  Configuration de l'application  (à modifier au besoin)
// ============================================================
window.APP_CONFIG = {
  NOM_EVENEMENT: "IISE 2027",
  NOM_DELEGATION: "ULaval – 599",
  TAILLE_DELEGATION: 46,

  // Date du VENDREDI du congrès, format AAAA-MM-JJ (ex. "2027-01-08").
  // Active : « en ce moment / à suivre », la ligne de l'heure actuelle,
  // les dates affichées et l'export vers l'agenda (.ics).
  DATE_VENDREDI: "",

  // URL de votre base Firebase Realtime Database (voir README).
  // Laissée vide = mode démo (messages enregistrés seulement sur l'appareil).
  // Exemple : "https://iise-delegation-default-rtdb.firebaseio.com"
  FIREBASE_URL: "https://iise-delegation-52253-default-rtdb.firebaseio.com/",

  // Canaux de discussion. « annonces : true » = seuls les chefs peuvent écrire.
  CANAUX: [
    { id: "general",   nom: "Général" },
    { id: "annonces",  nom: "Annonces", annonces: true },
    { id: "logistique", nom: "Logistique" }
  ]
};
