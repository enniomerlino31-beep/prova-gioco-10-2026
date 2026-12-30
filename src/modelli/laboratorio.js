// =====================================================================
//  MODELLI DELLA ZONA SEGHERIA (Gruppo 9)
//  La falegnameria (pavimento di assi, parete bassa con gli attrezzi, tettoia piccola e banco da lavoro), lo sportello MOBILI con lo
//  scaffale a tre gradini, le assi e i tre prodotti: fascio di legna, sedia e slitta.
//  Leggero per il telefono: ogni cosa ferma è una forma sola (vedi pezzi.js).
//  L'edificio della segheria con la sega è quello di modelli/segheria.js.
// =====================================================================

import * as THREE from 'three';
import { pezzo, unisciPezzi } from './pezzi.js';
import { creaSportello, DEPOSITO_Z } from './sportello.js';

const LEGNO = 0x8a5a31;
const SCURO = 0x5e3517;
const CHIARO = 0xb57a45;
const ASSE = 0xe0b271;
const NEVE = 0xf3f8ff;
const FERRO = 0x7f8894;
const MEZZO_PI = Math.PI / 2;

// Tanti pezzi colorati -> una forma sola { geometria, materiale }
function unita(pezzi) {
  const [{ geometria, materiale }] = unisciPezzi(pezzi);
  return { geometria, materiale };
}

function comeMesh({ geometria, materiale }) {
  const mesh = new THREE.Mesh(geometria, materiale);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

// Unisce in una forma sola tutte le parti di un tinta unita di un modello (le scritte, che hanno un disegno, restano a parte)
function unisciModello(modello) {
  const pezzi = [];
  const scritte = [];
  modello.updateMatrixWorld(true);
  modello.traverse((parte) => {
    if (!parte.isMesh) return;
    if (parte.material.map) {
      scritte.push(parte);
      return;
    }
    const forma = parte.geometry.clone().applyMatrix4(parte.matrixWorld);
    pezzi.push(pezzo('tutto', forma, parte.material.color.getHex(), [0, 0, 0], [1, 1, 1]));
  });
  const gruppo = new THREE.Group();
  gruppo.add(comeMesh(unita(pezzi)));
  for (const scritta of scritte) {
    scritta.matrixWorld.decompose(scritta.position, scritta.quaternion, scritta.scale);
    gruppo.add(scritta);
  }
  for (const p of pezzi) p.forma.dispose();
  return gruppo;
}

// ---------------- I PRODOTTI E LE ASSI ----------------
// Misure vere (metri), appoggiati a terra al centro: stanno in un quadrato di circa mezzo metro.

const forme = {};

// { geometria, materiale } di 'asse', 'fascio', 'sedia' o 'slitta' (fatte una volta sola)
export function formaProdotto(tipo) {
  forme[tipo] ??= unita(PEZZI[tipo]());
  return forme[tipo];
}

const p = (forma, colore, pos, scala, rot) => pezzo('tutto', forma, colore, pos, scala, rot);

const PEZZI = {
  asse: () => [
    p('scatola', ASSE, [0, 0.03, 0], [1.3, 0.06, 0.2]),
    p('scatola', 0xc28f50, [0, 0.062, 0.03], [1.1, 0.004, 0.02]),
  ],
  // cinque legnetti legati con due corde
  fascio: () => {
    const pezzi = [];
    const posti = [[-0.11, 0.08], [0.0, 0.08], [0.11, 0.08], [-0.055, 0.18], [0.055, 0.18]];
    posti.forEach(([z, y], i) => {
      pezzi.push(p('cilindro', i % 2 ? CHIARO : 0xa86d3a, [0, y, z], [0.062, 0.52, 0.062], [0, 0, MEZZO_PI]));
      pezzi.push(p('cilindro', 0xf1cf96, [0, y, z], [0.05, 0.53, 0.05], [0, 0, MEZZO_PI]));
    });
    for (const x of [-0.13, 0.13]) pezzi.push(p('scatola', 0xd8262e, [x, 0.13, 0], [0.045, 0.24, 0.3]));
    return pezzi;
  },
  sedia: () => {
    const pezzi = [
      p('scatola', CHIARO, [0, 0.3, 0], [0.4, 0.05, 0.38]),
      p('scatola', 0xd9423a, [0, 0.34, 0], [0.32, 0.03, 0.3]), // cuscino
      p('scatola', CHIARO, [0, 0.6, -0.17], [0.4, 0.1, 0.04]),
      p('scatola', CHIARO, [0, 0.46, -0.17], [0.4, 0.06, 0.04]),
    ];
    for (const x of [-0.17, 0.17]) {
      pezzi.push(p('scatola', LEGNO, [x, 0.14, 0.16], [0.05, 0.28, 0.05]));
      pezzi.push(p('scatola', LEGNO, [x, 0.33, -0.17], [0.05, 0.66, 0.05]));
    }
    return pezzi;
  },
  // la slitta guarda verso -z (la punta dei pattini è lì)
  slitta: () => {
    const pezzi = [];
    for (const x of [-0.16, 0.16]) {
      pezzi.push(p('scatola', 0xc8392f, [x, 0.03, 0.04], [0.05, 0.05, 0.66]));
      pezzi.push(p('scatola', 0xc8392f, [x, 0.1, -0.33], [0.05, 0.05, 0.18], [0.95, 0, 0]));
      for (const z of [-0.12, 0.22]) pezzi.push(p('scatola', SCURO, [x, 0.09, z], [0.04, 0.1, 0.04]));
    }
    for (const x of [-0.13, 0, 0.13]) pezzi.push(p('scatola', x === 0 ? ASSE : CHIARO, [x, 0.16, 0.04], [0.115, 0.04, 0.62]));
    return pezzi;
  },
};

export function creaProdotto(tipo) {
  return comeMesh(formaProdotto(tipo));
}

// ---------------- LA FALEGNAMERIA ----------------
// Origine = il centro (MAPPA.zona.falegnameria). Il banco è appena dietro il centro, il davanti (z positivo) è aperto.
export const BANCO_FALEGNAME = { x: 0, z: -0.35, mezzaX: 1.1, mezzaZ: 0.32, altezza: 0.78 };
export const PARETE_FALEGNAMERIA = { x: 0, z: -1.25, mezzaX: 2.1, mezzaZ: 0.12 };

export function creaFalegnameria() {
  const pezzi = [];
  const s = (colore, pos, scala, rot) => pezzi.push(p('scatola', colore, pos, scala, rot));
  // pavimento di tavole
  for (let i = 0; i < 8; i++) s(i % 2 ? 0xa9743f : 0x9c6936, [-1.93 + i * 0.55, 0.02, 0.05], [0.53, 0.04, 2.6]);
  // parete bassa di tavole, con i pali e una mensola
  const P = PARETE_FALEGNAMERIA;
  for (let i = 0; i < 7; i++) s(i % 2 ? LEGNO : CHIARO, [-1.8 + i * 0.6, 0.75, P.z], [0.58, 1.5, 0.1]);
  for (const x of [-2.1, 2.1]) s(SCURO, [x, 0.98, P.z], [0.18, 1.96, 0.18]);
  s(SCURO, [0, 1.52, P.z], [4.3, 0.1, 0.18]);
  // tettoia piccola, solo sopra la parete: il banco si vede sempre
  for (let i = 0; i < 7; i++) s(i % 2 ? 0x7a4a24 : 0x8a5630, [-2.04 + i * 0.68, 2.02, P.z + 0.12], [0.66, 0.08, 0.8], [0.22, 0, 0]);
  s(NEVE, [0, 2.09, P.z + 0.02], [4.7, 0.1, 0.55], [0.22, 0, 0]);
  // gli attrezzi appesi: una sega, un martello e una squadra
  const zA = P.z + 0.08;
  s(FERRO, [-1.2, 1.05, zA], [0.6, 0.16, 0.03], [0, 0, 0.12]);
  s(SCURO, [-0.82, 1.1, zA], [0.16, 0.2, 0.05], [0, 0, 0.12]);
  s(CHIARO, [0.1, 1.0, zA], [0.05, 0.46, 0.05]);
  s(FERRO, [0.1, 1.24, zA], [0.26, 0.11, 0.08]);
  s(0xd9a520, [1.15, 0.86, zA], [0.5, 0.06, 0.03]);
  s(0xd9a520, [0.93, 1.06, zA], [0.06, 0.46, 0.03]);
  // il banco da lavoro
  const B = BANCO_FALEGNAME;
  s(ASSE, [0, B.altezza - 0.05, B.z], [B.mezzaX * 2, 0.1, B.mezzaZ * 2]);
  s(LEGNO, [0, 0.3, B.z], [B.mezzaX * 1.8, 0.06, B.mezzaZ * 1.5]);
  for (const x of [-0.98, 0.98]) for (const z of [-0.24, 0.24]) s(SCURO, [x, (B.altezza - 0.1) / 2, B.z + z], [0.12, B.altezza - 0.1, 0.12]);
  s(FERRO, [0.95, B.altezza + 0.07, B.z + 0.18], [0.22, 0.14, 0.2]); // la morsa
  return comeMesh(unita(pezzi));
}

// ---------------- LO SPORTELLO MOBILI ----------------
// Come gli altri due, ma dentro la base ha uno scaffale a tre gradini: quattro prodotti per gradino
export const GRADINI = [0, 1, 2].map((i) => ({ y: 0.32 + i * 0.4, z: DEPOSITO_Z + 0.34 - i * 0.4 }));
export const PER_GRADINO = 4;
export const SCAFFALE = { mezzaX: 1.35, mezzaZ: 0.62 };

export function creaSportelloMobili() {
  const modello = creaSportello('mobili');
  const pezzi = [];
  GRADINI.forEach(({ y, z }) => {
    pezzi.push(p('scatola', CHIARO, [0, y - 0.04, z], [SCAFFALE.mezzaX * 2, 0.08, 0.42]));
    pezzi.push(p('scatola', LEGNO, [0, (y - 0.08) / 2, z], [SCAFFALE.mezzaX * 2 - 0.16, y - 0.08, 0.34]));
  });
  modello.add(comeMesh(unita(pezzi)));
  return unisciConColori(modello);
}

// Come unisciModello, ma tiene i colori delle forme già unite (lo scaffale)
function unisciConColori(modello) {
  const giaUnite = [];
  modello.traverse((parte) => { if (parte.isMesh && parte.material.vertexColors) giaUnite.push(parte); });
  for (const parte of giaUnite) parte.removeFromParent();
  const gruppo = unisciModello(modello);
  for (const parte of giaUnite) gruppo.add(parte);
  return gruppo;
}
