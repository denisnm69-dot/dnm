(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.CalculCaisse = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const ORIENTATIONS = [
    { nom: "L×l×h (standard)", dims: [0, 1, 2] },
    { nom: "L×h×l", dims: [0, 2, 1] },
    { nom: "l×L×h", dims: [1, 0, 2] },
    { nom: "l×h×L", dims: [1, 2, 0] },
    { nom: "h×L×l", dims: [2, 0, 1] },
    { nom: "h×l×L", dims: [2, 1, 0] },
  ];

  function arrondir(mm) {
    return Math.round(mm * 100) / 100;
  }

  function dimensionsInterieures(nx, ny, nz, dimX, dimY, dimZ, jeuCoffret, jeuParoi) {
    return {
      L: arrondir(nx * dimX + (nx - 1) * jeuCoffret + 2 * jeuParoi),
      l: arrondir(ny * dimY + (ny - 1) * jeuCoffret + 2 * jeuParoi),
      h: arrondir(nz * dimZ + (nz - 1) * jeuCoffret + 2 * jeuParoi),
    };
  }

  function evaluerDisposition(N, nx, ny, nz, dims, jeuCoffret, jeuParoi, epaisseur) {
    const capa = nx * ny * nz;
    if (capa < N) return null;
    const [dx, dy, dz] = dims;
    const int = dimensionsInterieures(nx, ny, nz, dx, dy, dz, jeuCoffret, jeuParoi);
    const ext = {
      L: arrondir(int.L + 2 * epaisseur),
      l: arrondir(int.l + 2 * epaisseur),
      h: arrondir(int.h + 2 * epaisseur),
    };
    const volInt = int.L * int.l * int.h;
    const volCoffret = dx * dy * dz;
    return {
      nx, ny, nz,
      capacite: capa,
      placesVides: capa - N,
      interieur: int,
      exterieur: ext,
      volumeInterieur: arrondir(volInt),
      volumeCoffret: arrondir(volCoffret),
      tauxRemplissage: arrondir((100 * N * volCoffret) / volInt),
    };
  }

  function meilleureDisposition(N, coffret, opts) {
    const o = opts || {};
    const jeuCoffret = o.jeuCoffret != null ? o.jeuCoffret : 5;
    const jeuParoi = o.jeuParoi != null ? o.jeuParoi : 10;
    const epaisseur = o.epaisseur != null ? o.epaisseur : 15;
    const orientations = o.orientations != null ? o.orientations : ORIENTATIONS.map((x) => x.dims);
    let best = null;
    for (const perm of orientations) {
      const dims = [coffret[perm[0]], coffret[perm[1]], coffret[perm[2]]];
      for (let nx = 1; nx <= N; nx++) {
        for (let ny = 1; ny <= Math.ceil(N / nx); ny++) {
          const nz = Math.ceil(N / (nx * ny));
          const r = evaluerDisposition(N, nx, ny, nz, dims, jeuCoffret, jeuParoi, epaisseur);
          if (!r) continue;
          const cle = r.volumeInterieur * 1e6 + r.interieur.h;
          if (!best || cle < best._cle) {
            r._cle = cle;
            r.orientation = ORIENTATIONS.find((x) => x.dims === perm) || null;
            best = r;
          }
        }
      }
    }
    if (best) {
      delete best._cle;
      best.dimsOrientees = [
        coffret[best.orientation.dims[0]],
        coffret[best.orientation.dims[1]],
        coffret[best.orientation.dims[2]],
      ];
    }
    return best;
  }

  function dispositionManuelle(N, coffret, perm, nx, ny, nz, opts) {
    const o = opts || {};
    const jeuCoffret = o.jeuCoffret != null ? o.jeuCoffret : 5;
    const jeuParoi = o.jeuParoi != null ? o.jeuParoi : 10;
    const epaisseur = o.epaisseur != null ? o.epaisseur : 15;
    const dims = [coffret[perm[0]], coffret[perm[1]], coffret[perm[2]]];
    const r = evaluerDisposition(N, nx, ny, nz, dims, jeuCoffret, jeuParoi, epaisseur);
    if (r) {
      r.orientation = ORIENTATIONS.find((x) => x.dims === perm) || null;
      r.dimsOrientees = dims;
    }
    return r;
  }

  function positionsCoffrets(nx, ny, nz, N, dims, jeuCoffret, jeuParoi, interieur) {
    const [dx, dy, dz] = dims;
    const pos = [];
    let places = 0;
    outer: for (let z = 0; z < nz; z++) {
      for (let y = 0; y < ny; y++) {
        for (let x = 0; x < nx; x++) {
          if (places >= N) break outer;
          pos.push({
            x: jeuParoi + x * (dx + jeuCoffret) + dx / 2,
            y: jeuParoi + y * (dy + jeuCoffret) + dy / 2,
            z: jeuParoi + z * (dz + jeuCoffret) + dz / 2,
            dx, dy, dz,
          });
          places++;
        }
      }
    }
    return pos;
  }

  return {
    ORIENTATIONS,
    dimensionsInterieures,
    evaluerDisposition,
    meilleureDisposition,
    dispositionManuelle,
    positionsCoffrets,
  };
});
