(function (root) {
  "use strict";

  function vec(x, y, z) { return { x, y, z }; }
  function sub(a, b) { return vec(a.x - b.x, a.y - b.y, a.z - b.z); }
  function cross(a, b) {
    return vec(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
  }
  function dot(a, b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
  function norm(a) { const l = Math.hypot(a.x, a.y, a.z) || 1; return vec(a.x / l, a.y / l, a.z / l); }

  // Boîte définie par centre + dimensions, rendue comme 6 faces
  function boxFaces(cx, cy, cz, dx, dy, dz, opts) {
    const o = opts || {};
    const hx = dx / 2, hy = dy / 2, hz = dz / 2;
    const p = [
      vec(cx - hx, cy - hy, cz - hz), vec(cx + hx, cy - hy, cz - hz),
      vec(cx + hx, cy + hy, cz - hz), vec(cx - hx, cy + hy, cz - hz),
      vec(cx - hx, cy - hy, cz + hz), vec(cx + hx, cy - hy, cz + hz),
      vec(cx + hx, cy + hy, cz + hz), vec(cx - hx, cy + hy, cz + hz),
    ];
    const defs = [
      { idx: [0, 3, 2, 1], n: vec(0, 0, -1) }, // arrière
      { idx: [4, 5, 6, 7], n: vec(0, 0, 1) },  // avant
      { idx: [0, 1, 5, 4], n: vec(0, -1, 0) }, // bas
      { idx: [3, 7, 6, 2], n: vec(0, 1, 0) },  // haut
      { idx: [0, 4, 7, 3], n: vec(-1, 0, 0) }, // gauche
      { idx: [1, 2, 6, 5], n: vec(1, 0, 0) },  // droite
    ];
    return defs.map((f) => ({
      pts: f.idx.map((i) => p[i]),
      n: f.n,
      couleur: o.couleur || "#888",
      alpha: o.alpha != null ? o.alpha : 1,
      contour: o.contour || "rgba(0,0,0,0.35)",
      epaisseurLigne: o.epaisseurLigne || 1,
    }));
  }

  // Panneaux de la caisse : fond + 4 parois (ouverte en haut)
  function caisseFaces(cx, cy, cz, L, l, h, ep, opts) {
    const o = opts || {};
    const faces = [];
    const e = ep;
    // fond
    faces.push(...boxFaces(cx, cy - h / 2 + e / 2, cz, L, e, l, {
      couleur: o.couleurParoi, alpha: o.alphaParoi, contour: o.contourParoi, epaisseurLigne: 1.5,
    }));
    // paroi arrière (z -)
    faces.push(...boxFaces(cx, cy, cz - l / 2 + e / 2, L, h, e, {
      couleur: o.couleurParoi, alpha: o.alphaParoi, contour: o.contourParoi, epaisseurLigne: 1.5,
    }));
    // paroi avant (z +)
    faces.push(...boxFaces(cx, cy, cz + l / 2 - e / 2, L, h, e, {
      couleur: o.couleurParoi, alpha: o.alphaParoi, contour: o.contourParoi, epaisseurLigne: 1.5,
    }));
    // paroi gauche (x -)
    faces.push(...boxFaces(cx - L / 2 + e / 2, cy, cz, e, h, l - 2 * e, {
      couleur: o.couleurParoi, alpha: o.alphaParoi, contour: o.contourParoi, epaisseurLigne: 1.5,
    }));
    // paroi droite (x +)
    faces.push(...boxFaces(cx + L / 2 - e / 2, cy, cz, e, h, l - 2 * e, {
      couleur: o.couleurParoi, alpha: o.alphaParoi, contour: o.contourParoi, epaisseurLigne: 1.5,
    }));
    return faces;
  }

  function couleurOmbree(base, facteur) {
    const m = base.match(/^#([0-9a-f]{6})$/i);
    if (!m) return base;
    const v = parseInt(m[1], 16);
    const r = Math.min(255, Math.round(((v >> 16) & 255) * facteur));
    const g = Math.min(255, Math.round(((v >> 8) & 255) * facteur));
    const b = Math.min(255, Math.round((v & 255) * facteur));
    return "rgb(" + r + "," + g + "," + b + ")";
  }

  function creerRendu(canvas) {
    const ctx = canvas.getContext("2d");
    let theta = -Math.PI / 4;      // azimut
    let phi = Math.PI / 3.2;       // élévation
    let distance = 1000;
    let cible = vec(0, 0, 0);
    const lum = norm(vec(-0.5, -0.8, -0.6));
    let largeur = 800, hauteur = 600, echelle = 1;

    function ajuster() {
      const dpr = window.devicePixelRatio || 1;
      largeur = canvas.clientWidth || 800;
      hauteur = canvas.clientHeight || 600;
      canvas.width = largeur * dpr;
      canvas.height = hauteur * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function projeter(p) {
      // rotation autour de Y (theta) puis X (phi), caméra sur l'axe Z
      const ct = Math.cos(theta), st = Math.sin(theta);
      const cp = Math.cos(phi), sp = Math.sin(phi);
      let x = p.x * ct - p.z * st;
      let z = p.x * st + p.z * ct;
      let y = p.y * cp - z * sp;
      z = p.y * sp + z * cp;
      const zc = z + distance;
      const f = 900 / Math.max(1, zc);
      return { x: largeur / 2 + (x - cible.x) * f * echelle, y: hauteur / 2 - (y - cible.y) * f * echelle, z: zc };
    }

    function dessiner(faces) {
      ajuster();
      ctx.clearRect(0, 0, largeur, hauteur);
      const projetees = faces.map((f) => {
        const pts = f.pts.map(projeter);
        const prof = pts.reduce((s, p) => s + p.z, 0) / pts.length;
        // normale dans le repère monde, orientée vers la caméra si visible
        const n = f.n;
        const versCam = { x: -Math.sin(theta) * 0, y: 0, z: 0 };
        return { pts, prof, n, f };
      });
      projetees.sort((a, b) => b.prof - a.prof);
      for (const it of projetees) {
        const intensite = 0.55 + 0.45 * Math.abs(dot(it.n, lum));
        ctx.beginPath();
        ctx.moveTo(it.pts[0].x, it.pts[0].y);
        for (let i = 1; i < it.pts.length; i++) ctx.lineTo(it.pts[i].x, it.pts[i].y);
        ctx.closePath();
        ctx.globalAlpha = it.f.alpha;
        ctx.fillStyle = couleurOmbree(it.f.couleur, intensite);
        ctx.fill();
        ctx.globalAlpha = Math.min(1, it.f.alpha + 0.3);
        ctx.strokeStyle = it.f.contour;
        ctx.lineWidth = it.f.epaisseurLigne;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }

    function lierSouris() {
      let enCours = false, px = 0, py = 0;
      canvas.addEventListener("mousedown", (e) => { enCours = true; px = e.clientX; py = e.clientY; });
      window.addEventListener("mouseup", () => { enCours = false; });
      window.addEventListener("mousemove", (e) => {
        if (!enCours) return;
        theta += (e.clientX - px) * 0.01;
        phi = Math.min(Math.PI - 0.05, Math.max(0.05, phi + (e.clientY - py) * 0.01));
        px = e.clientX; py = e.clientY;
      });
      canvas.addEventListener("wheel", (e) => {
        e.preventDefault();
        distance = Math.min(20000, Math.max(50, distance * (e.deltaY > 0 ? 1.1 : 0.9)));
      }, { passive: false });
      // tactile
      canvas.addEventListener("touchstart", (e) => {
        if (e.touches.length === 1) { enCours = true; px = e.touches[0].clientX; py = e.touches[0].clientY; }
      }, { passive: true });
      canvas.addEventListener("touchend", () => { enCours = false; });
      canvas.addEventListener("touchmove", (e) => {
        if (!enCours || e.touches.length !== 1) return;
        e.preventDefault();
        theta += (e.touches[0].clientX - px) * 0.01;
        phi = Math.min(Math.PI - 0.05, Math.max(0.05, phi + (e.touches[0].clientY - py) * 0.01));
        px = e.touches[0].clientX; py = e.touches[0].clientY;
      }, { passive: false });
    }

    lierSouris();
    window.addEventListener("resize", ajuster);

    return {
      dessiner,
      ajusterEchelle(diag) {
        distance = Math.max(50, diag * 2.2);
        echelle = 1;
      },
      reinitialiserVue() {
        theta = -Math.PI / 4; phi = Math.PI / 3.2;
      },
      definirCible(c) { cible = c; },
    };
  }

  root.Render3D = { creerRendu, boxFaces, caisseFaces };
})(typeof self !== "undefined" ? self : this);
