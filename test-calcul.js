"use strict";
const C = require("./calcul.js");

let echecs = 0;
function verif(nom, cond, detail) {
  if (cond) console.log("OK   " + nom);
  else { echecs++; console.log("ECHEC " + nom + (detail ? " -> " + detail : "")); }
}

// 1. Dimensions intérieures simples : 4 coffrets 100x50x30, grille 2x2x1, jeux 0
let d = C.dimensionsInterieures(2, 2, 1, 100, 50, 30, 0, 0);
verif("dims 2x2x1", d.L === 200 && d.l === 100 && d.h === 30, JSON.stringify(d));

// 2. Jeux : jeuParoi 10, jeuCoffret 5 -> L = 2*100 + 5 + 20 = 225
d = C.dimensionsInterieures(2, 1, 1, 100, 50, 30, 5, 10);
verif("dims avec jeux", d.L === 225 && d.l === 70 && d.h === 50, JSON.stringify(d));

// 3. Meilleure disposition pour 12 coffrets 100x50x30 -> 3x2x2 (vol 600*... ) ou 2x3x2 etc.
let r = C.meilleureDisposition(12, [100, 50, 30], { jeuCoffret: 0, jeuParoi: 0, epaisseur: 15 });
verif("12 coffrets capa exacte", r.capacite === 12, JSON.stringify(r));
verif("12 coffrets volume min", r.volumeInterieur === 100 * 50 * 30 * 12, String(r.volumeInterieur));
verif("12 coffrets exterieur", r.exterieur.L === r.interieur.L + 30 && r.exterieur.h === r.interieur.h + 30);

// 4. 7 coffrets -> capacite >= 7, pas de place perdue excessive
r = C.meilleureDisposition(7, [100, 50, 30], { jeuCoffret: 0, jeuParoi: 0, epaisseur: 15 });
verif("7 coffrets capa >= 7", r.capacite >= 7 && r.capacite - 7 <= 1, JSON.stringify({ capa: r.capacite, vides: r.placesVides }));

// 5. Taux de remplissage 100% si capa exacte
verif("taux 100%", r.tauxRemplissage <= 100 && r.tauxRemplissage > 85, String(r.tauxRemplissage));

// 6. Disposition manuelle invalide (capacité < N) -> null
r = C.dispositionManuelle(10, [100, 50, 30], [0, 1, 2], 2, 2, 2, { jeuCoffret: 0, jeuParoi: 0, epaisseur: 15 });
verif("manuelle invalide -> null", r === null);

// 7. Disposition manuelle valide
r = C.dispositionManuelle(8, [100, 50, 30], [0, 1, 2], 2, 2, 2, { jeuCoffret: 5, jeuParoi: 10, epaisseur: 15 });
verif("manuelle valide", r && r.interieur.L === 225 && r.exterieur.L === 255, JSON.stringify(r && r.interieur));

// 8. Positions : nombre et bornes
const pos = C.positionsCoffrets(2, 2, 2, 8, [100, 50, 30], 5, 10, { L: 225, l: 125, h: 75 });
verif("8 positions", pos.length === 8);
const maxX = Math.max(...pos.map((p) => p.x + p.dx / 2));
verif("positions dans la caisse", maxX <= 225 - 10 + 1e-9, String(maxX));

// 9. 1 coffret
r = C.meilleureDisposition(1, [200, 100, 80], { jeuCoffret: 5, jeuParoi: 10, epaisseur: 15 });
verif("1 coffret", r.capacite === 1 && r.interieur.L === 220 && r.exterieur.L === 250, JSON.stringify(r.interieur));

// 10. Grande quantité : performance raisonnable
let t0 = Date.now();
r = C.meilleureDisposition(500, [300, 200, 150], { jeuCoffret: 5, jeuParoi: 10, epaisseur: 18 });
const duree = Date.now() - t0;
verif("500 coffrets capa >= 500", r.capacite >= 500, String(r.capacite));
verif("500 coffrets en < 3s (" + duree + "ms)", duree < 3000);

console.log(echecs === 0 ? "\nTous les tests passent." : "\n" + echecs + " test(s) en echec.");
process.exit(echecs === 0 ? 0 : 1);
