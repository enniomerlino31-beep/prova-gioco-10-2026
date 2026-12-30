// =====================================================================
//  IL SENTIERO NEL BOSCO
//  Dal cancello della corsa un sentiero di neve battuta va nella foresta,
//  con qualche curva, tra due file di abeti fitti. In mezzo ci sono i due
//  solchi lasciati dalle slitte. Si vede dalla base: è la strada della corsa.
//  Un solo disegno per il sentiero; gli abeti si uniscono a quelli della
//  foresta (vedi ambiente.js), quindi non pesa sul telefono.
// =====================================================================

import * as THREE from 'three';
import { matrice } from '../modelli/materiali.js';

// Da dove passa: parte dal cancello e si perde nella nebbia
const PUNTI = [[0, -7.2], [0, -10], [0.9, -14], [-0.5, -19], [-2.2, -25], [0.4, -32], [3, -40], [1.5, -49], [-1, -58]];
const QUOTA = -0.005;        // appena sopra la neve
const INIZIO_ABETI = -17;    // prima di qui può camminare il boscaiolo: niente alberi
const CURVA = new THREE.CatmullRomCurve3(PUNTI.map(([x, z]) => new THREE.Vector3(x, 0, z)));
const TRATTI = 90;
const CAMPIONI = CURVA.getSpacedPoints(TRATTI);

// Il profilo da un bordo all'altro: [distanza dal centro in metri, colore]. I bordi hanno il colore della neve intorno
const PROFILO = [
  [-1.75, 0xf0f5fb], [-1.3, 0xdcdfe2], [-0.72, 0xd8d8d8], [-0.6, 0xb9b4ae], [-0.42, 0xb9b4ae], [-0.3, 0xdadbdc],
  [0.3, 0xdadbdc], [0.42, 0xb9b4ae], [0.6, 0xb9b4ae], [0.72, 0xd8d8d8], [1.3, 0xdcdfe2], [1.75, 0xf0f5fb],
];

// Quanti metri ci sono da un punto al centro del sentiero
export function distanzaDalSentiero(x, z) {
  let minima = Infinity;
  for (const p of CAMPIONI) minima = Math.min(minima, Math.hypot(p.x - x, p.z - z));
  return minima;
}

// Il nastro di neve battuta
export function creaSentiero() {
  const posizioni = [];
  const colori = [];
  const indici = [];
  const colore = new THREE.Color();
  const n = PROFILO.length;
  CAMPIONI.forEach((punto, i) => {
    const verso = CURVA.getTangentAt(i / TRATTI);
    const largo = 1 + Math.sin(i * 0.9) * 0.05; // i bordi non sono perfetti
    for (const [lato, tinta] of PROFILO) {
      posizioni.push(punto.x - verso.z * lato * largo, QUOTA, punto.z + verso.x * lato * largo);
      colore.setHex(tinta).toArray(colori, colori.length);
    }
    if (i === 0) return;
    for (let k = 0; k < n - 1; k++) {
      const a = (i - 1) * n + k;
      const b = i * n + k;
      indici.push(a, a + 1, b, b, a + 1, b + 1);
    }
  });
  const geometria = new THREE.BufferGeometry();
  geometria.setAttribute('position', new THREE.Float32BufferAttribute(posizioni, 3));
  geometria.setAttribute('normal', new THREE.Float32BufferAttribute(posizioni.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); // tutto rivolto in su
  geometria.setAttribute('color', new THREE.Float32BufferAttribute(colori, 3));
  geometria.setIndex(indici);
  const sentiero = new THREE.Mesh(geometria, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  sentiero.receiveShadow = true;
  return sentiero;
}

// Gli abeti ai due lati: tre file per lato, fitte, un po' irregolari. libero(x, z): dice se lì si può mettere un albero
export function abetiDelSentiero(libero) {
  const posti = [];
  for (const punto of CAMPIONI) {
    if (punto.z > INIZIO_ABETI) continue;
    for (const lato of [-1, 1]) {
      for (const fila of [3.4, 6, 9]) {
        if (Math.random() < 0.45) continue;
        const x = punto.x + lato * (fila + Math.random() * 1.6);
        const z = punto.z + (Math.random() - 0.5) * 1.2;
        const scala = 1.05 + Math.random() * 0.7;
        if (z > INIZIO_ABETI || distanzaDalSentiero(x, z) < 2 + scala || !libero(x, z)) continue;
        posti.push(matrice([x, 0, z], [0, Math.random() * 6, 0], [scala, scala * 1.18, scala]));
      }
    }
  }
  return posti;
}
