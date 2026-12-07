"use strict";
// Smoke test du moteur 3D avec canvas factice
const ops = { fill: 0, stroke: 0 };
const ctx = {
  setTransform() {}, clearRect() {}, beginPath() {}, moveTo() {}, lineTo() {},
  closePath() {}, fill() { ops.fill++; }, stroke() { ops.stroke++; },
  set fillStyle(v) {}, set strokeStyle(v) {}, set lineWidth(v) {}, set globalAlpha(v) {},
};
const listeners = {};
const canvas = {
  clientWidth: 800, clientHeight: 600, width: 0, height: 0,
  getContext: () => ctx,
  addEventListener: (t, f) => { listeners[t] = f; },
};
global.window = {
  devicePixelRatio: 1,
  addEventListener: (t, f) => { listeners["win:" + t] = f; },
};
global.self = global.window;
require("./render3d.js");
const R = global.window.Render3D;
if (!R) throw new Error("Render3D non exposé");
const rendu = R.creerRendu(canvas);
const C = require("./calcul.js");
const r = C.meilleureDisposition(24, [300, 200, 150], { jeuCoffret: 5, jeuParoi: 10, epaisseur: 15 });
const faces = [];
faces.push(...R.caisseFaces(0, 0, 0, r.exterieur.L, r.exterieur.l, r.exterieur.h, 15, {
  couleurParoi: "#8fa8bf", alphaParoi: 0.28, contourParoi: "rgba(30,50,70,0.8)",
}));
const pos = C.positionsCoffrets(r.nx, r.ny, r.nz, 24, r.dimsOrientees, 5, 10, r.interieur);
pos.forEach((p, i) => {
  faces.push(...R.boxFaces(p.x - r.interieur.L / 2, p.y - r.interieur.h / 2, p.z - r.interieur.l / 2, p.dx, p.dy, p.dz, { couleur: "#c98a4b" }));
});
rendu.definirCible({ x: 0, y: -r.exterieur.h / 4, z: 0 });
rendu.ajusterEchelle(Math.hypot(r.exterieur.L, r.exterieur.l, r.exterieur.h));
rendu.dessiner(faces);
console.log("faces rendues: " + faces.length + ", fill=" + ops.fill + ", stroke=" + ops.stroke);
if (ops.fill !== faces.length) throw new Error("Toutes les faces devraient être remplies");
// simulation interaction souris
listeners["mousedown"]({ clientX: 100, clientY: 100 });
listeners["win:mousemove"]({ clientX: 160, clientY: 130 });
listeners["win:mouseup"]();
listeners["wheel"]({ deltaY: -100, preventDefault() {} });
rendu.dessiner(faces);
console.log("interactions OK, re-rendu OK");
console.log("SMOKE TEST RENDU OK");
