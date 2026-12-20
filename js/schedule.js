// ============================================================
//  Horaire du congrès  (heures estimées d'après l'horaire visuel)
//  Format : debut / fin en "HH:MM". Une fin plus petite que le
//  début signifie le lendemain (ex. 23:00 → 03:00).
//  Ajoutez « lieu » et « notes » : ils s'affichent dans la fiche.
// ============================================================
window.SCHEDULE = {
  jours: [
    { id: "ven", nom: "Vendredi" },
    { id: "sam", nom: "Samedi" },
    { id: "dim", nom: "Dimanche" }
  ],
  evenements: [
    // Vendredi
    { jour: "ven", titre: "Arrivée des délégations", debut: "14:30", fin: "17:30", lieu: "", notes: "" },
    { jour: "ven", titre: "Cérémonie d’ouverture",   debut: "18:30", fin: "19:30", lieu: "", notes: "" },
    { jour: "ven", titre: "Réseautage",              debut: "20:00", fin: "22:30", lieu: "", notes: "" },
    { jour: "ven", titre: "Soirée du vendredi",      debut: "23:00", fin: "03:00", lieu: "", notes: "" },
    // Samedi
    { jour: "sam", titre: "Déjeuner",                debut: "07:00", fin: "09:00", lieu: "", notes: "" },
    { jour: "sam", titre: "Compétitions",            debut: "09:00", fin: "18:30", lieu: "", notes: "" },
    { jour: "sam", titre: "Souper",                  debut: "19:00", fin: "21:00", lieu: "", notes: "" },
    { jour: "sam", titre: "Soirée du samedi",        debut: "21:30", fin: "03:00", lieu: "", notes: "" },
    // Dimanche
    { jour: "dim", titre: "Déjeuner",                debut: "07:00", fin: "10:30", lieu: "", notes: "" },
    { jour: "dim", titre: "Conférences et tables rondes", debut: "11:00", fin: "18:30", lieu: "", notes: "" },
    { jour: "dim", titre: "Banquet",                 debut: "19:00", fin: "21:00", lieu: "", notes: "" },
    { jour: "dim", titre: "Soirée du dimanche",      debut: "21:30", fin: "03:00", lieu: "", notes: "" }
  ]
};
