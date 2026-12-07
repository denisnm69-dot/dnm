"use strict";

(function () {
  const C = window.CalculCaisse;
  const $ = (id) => document.getElementById(id);

  const els = {
    longueur: $("longueur"), largeur: $("largeur"), hauteur: $("hauteur"),
    nombre: $("nombre"), epaisseur: $("epaisseur"),
    jeuCoffret: $("jeuCoffret"), jeuParoi: $("jeuParoi"),
    mode: $("mode"),
    manuel: $("panneauManuel"),
    nx: $("nx"), ny: $("ny"), nz: $("nz"), orientation: $("orientation"),
    rInt: $("rInt"), rExt: $("rExt"), rDisp: $("rDisp"), rTaux: $("rTaux"), rVides: $("rVides"),
    erreur: $("erreur"),
    canvas: $("vue3d"),
    reinitVue: $("reinitVue"),
  };

  const PALETTE = ["#c98a4b", "#b5773d", "#d69a5c", "#a96b36", "#cf9257", "#bd7f45"];
  const rendu = window.Render3D.creerRendu(els.canvas);
  let resultat = null;

  function lireCoffret() {
    return [Number(els.longueur.value), Number(els.largeur.value), Number(els.hauteur.value)];
  }

  function lireOpts() {
    return {
      jeuCoffret: Number(els.jeuCoffret.value),
      jeuParoi: Number(els.jeuParoi.value),
      epaisseur: Number(els.epaisseur.value),
    };
  }

  function calculer() {
    const N = Math.max(1, Math.floor(Number(els.nombre.value) || 1));
    const coffret = lireCoffret();
    if (coffret.some((v) => !(v > 0))) return afficherErreur("Dimensions du coffret invalides.");
    const opts = lireOpts();
    if ([opts.jeuCoffret, opts.jeuParoi, opts.epaisseur].some((v) => !(v >= 0))) {
      return afficherErreur("Jeux et épaisseur doivent être positifs ou nuls.");
    }
    let r;
    if (els.mode.value === "manuel") {
      const perm = C.ORIENTATIONS[Number(els.orientation.value)].dims;
      r = C.dispositionManuelle(
        N, coffret, perm,
        Math.max(1, Math.floor(Number(els.nx.value) || 1)),
        Math.max(1, Math.floor(Number(els.ny.value) || 1)),
        Math.max(1, Math.floor(Number(els.nz.value) || 1)),
        opts
      );
      if (!r) {
        const capa = Math.floor(Number(els.nx.value)) * Math.floor(Number(els.ny.value)) * Math.floor(Number(els.nz.value));
        return afficherErreur("Capacité insuffisante : " + capa + " places pour " + N + " coffrets.");
      }
    } else {
      r = C.meilleureDisposition(N, coffret, opts);
      if (!r) return afficherErreur("Impossible de calculer une disposition.");
      els.nx.value = r.nx; els.ny.value = r.ny; els.nz.value = r.nz;
      els.orientation.value = String(C.ORIENTATIONS.indexOf(r.orientation));
    }
    afficherErreur("");
    resultat = { r, N, coffret, opts };
    afficherResultats(r, N);
    dessinerScene(r, N, coffret, opts);
  }

  function afficherErreur(msg) {
    els.erreur.textContent = msg;
    els.erreur.style.display = msg ? "block" : "none";
  }

  function afficherResultats(r, N) {
    const f = (o) => o.L + " × " + o.l + " × " + o.h + " mm";
    els.rInt.textContent = f(r.interieur);
    els.rExt.textContent = f(r.exterieur);
    els.rDisp.textContent = r.nx + " × " + r.ny + " × " + r.nz +
      (r.orientation ? "  (" + r.orientation.nom + ")" : "");
    els.rTaux.textContent = r.tauxRemplissage + " %";
    els.rVides.textContent = r.placesVides + " / " + N;
  }

  function dessinerScene(r, N, coffret, opts) {
    const ext = r.exterieur;
    const int = r.interieur;
    const faces = [];
    faces.push(...window.Render3D.caisseFaces(0, 0, 0, ext.L, ext.l, ext.h, opts.epaisseur, {
      couleurParoi: "#8fa8bf", alphaParoi: 0.28, contourParoi: "rgba(30,50,70,0.8)",
    }));
    // volume intérieur en filigrane
    faces.push(...window.Render3D.boxFaces(0, 0, 0, int.L, int.h, int.l, {
      couleur: "#dfe9f2", alpha: 0.06, contour: "rgba(90,120,150,0.25)", epaisseurLigne: 0.5,
    }));
    const pos = C.positionsCoffrets(r.nx, r.ny, r.nz, N, r.dimsOrientees, opts.jeuCoffret, opts.jeuParoi, int);
    pos.forEach((p, i) => {
      faces.push(...window.Render3D.boxFaces(
        p.x - int.L / 2, p.y - int.h / 2, p.z - int.l / 2,
        p.dx, p.dy, p.dz,
        { couleur: PALETTE[i % PALETTE.length], alpha: 0.95 }
      ));
    });
    const diag = Math.hypot(ext.L, ext.l, ext.h);
    rendu.definirCible({ x: 0, y: -ext.h / 4, z: 0 });
    rendu.ajusterEchelle(diag);
    rendu.dessiner(faces);
  }

  function basculerMode() {
    els.manuel.style.display = els.mode.value === "manuel" ? "grid" : "none";
    calculer();
  }

  ["longueur", "largeur", "hauteur", "nombre", "epaisseur", "jeuCoffret", "jeuParoi",
   "nx", "ny", "nz", "orientation"].forEach((id) => els[id].addEventListener("input", calculer));
  els.mode.addEventListener("change", basculerMode);
  els.reinitVue.addEventListener("click", () => { if (resultat) dessinerScene(resultat.r, resultat.N, resultat.coffret, resultat.opts); });
  window.addEventListener("resize", () => { if (resultat) dessinerScene(resultat.r, resultat.N, resultat.coffret, resultat.opts); });

  (function initOrientation() {
    C.ORIENTATIONS.forEach((o, i) => {
      const opt = document.createElement("option");
      opt.value = String(i);
      opt.textContent = o.nom;
      els.orientation.appendChild(opt);
    });
  })();

  basculerMode();
})();
