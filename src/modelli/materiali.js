// =====================================================================
//  MATERIALI: i "colori" e le "stoffe" usati dai modelli
//  Ogni colore viene creato una volta sola e poi riusato (più veloce).
// =====================================================================

import * as THREE from 'three';

const materialiGiaCreati = new Map();

// Restituisce un materiale opaco del colore scelto (es. 0xff0000 = rosso)
export function tinta(colore) {
  if (!materialiGiaCreati.has(colore)) {
    materialiGiaCreati.set(colore, new THREE.MeshLambertMaterial({ color: colore }));
  }
  return materialiGiaCreati.get(colore);
}

// Numeri "a caso" ma sempre uguali per lo stesso seme (così il legno è sempre uguale)
function casoLegno(i, k) {
  const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return v - Math.floor(v);
}

// --- Il legno della palizzata (fatto una volta sola), ispirato a public/riferimenti/legno-riferimento.png ---
// Lo usano le mura e le torrette di legno: corteccia con le venature, punta chiara e neve in cima
let disegni = null;
export function legnoPali() {
  if (disegni) return disegni;
  // Corteccia: bruno rossiccio con le venature lungo il palo e qualche nodo
  // (sulla tela le venature sono verticali: è la direzione lungo il palo)
  const corteccia = document.createElement('canvas');
  corteccia.width = 64;
  corteccia.height = 256;
  let ctx = corteccia.getContext('2d');
  ctx.fillStyle = '#8c4c27';
  ctx.fillRect(0, 0, 64, 256);
  for (let i = 0; i < 16; i++) {
    const scura = i % 3 !== 0;
    ctx.strokeStyle = scura ? 'rgba(80,38,16,0.75)' : 'rgba(184,112,62,0.6)';
    ctx.lineWidth = 1.5 + casoLegno(i, 1) * 3;
    const x = casoLegno(i, 2) * 64;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    for (let y = 0; y <= 256; y += 32) ctx.lineTo(x + Math.sin(y * 0.05 + i) * 3, y);
    ctx.stroke();
  }
  for (let i = 0; i < 3; i++) {
    const x = 10 + casoLegno(i, 3) * 44;
    const y = 30 + casoLegno(i, 4) * 200;
    ctx.fillStyle = '#5a2a12';
    ctx.beginPath();
    ctx.ellipse(x, y, 4, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(190,120,70,0.7)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  const texture = (tela) => {
    const t = new THREE.CanvasTexture(tela);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };
  disegni = {
    corteccia: new THREE.MeshLambertMaterial({ map: texture(corteccia) }),
    punta: new THREE.MeshLambertMaterial({ color: 0xd99a5c, flatShading: true }), // legno chiaro appuntito a colpi d'ascia
    neve: new THREE.MeshLambertMaterial({ color: 0xf4f8ff }),
  };
  return disegni;
}

// Stoffa a quadri rossi e neri per la camicia del boscaiolo
let stoffaQuadri = null;
export function materialeQuadri() {
  if (stoffaQuadri) return stoffaQuadri;
  const tela = document.createElement('canvas');
  tela.width = 32;
  tela.height = 32;
  const ctx = tela.getContext('2d');
  ctx.fillStyle = '#d42a2a';
  ctx.fillRect(0, 0, 32, 32);
  ctx.fillStyle = 'rgba(25,10,10,0.75)';
  ctx.fillRect(0, 0, 16, 32); // banda verticale scura
  ctx.fillRect(0, 0, 32, 16); // banda orizzontale scura (dove si incrociano diventa più scuro)
  ctx.fillStyle = 'rgba(25,10,10,0.5)';
  ctx.fillRect(0, 0, 16, 16);
  const texture = new THREE.CanvasTexture(tela);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 2);
  texture.magFilter = THREE.NearestFilter; // quadretti netti, non sfocati
  stoffaQuadri = new THREE.MeshLambertMaterial({ map: texture });
  return stoffaQuadri;
}

// Crea un cartello piatto con una scritta (es. "+10" sulle porte).
// Va "liberato" quando non serve più: per questo lo segniamo con userData.daLiberare.
export function creaScritta(testo, opzioni = {}) {
  const { larghezza = 2, altezza = 1 } = opzioni;
  const tela = telaPer(larghezza, altezza);
  disegnaScritta(tela, testo, opzioni);

  const texture = new THREE.CanvasTexture(tela);
  texture.colorSpace = THREE.SRGBColorSpace;
  const materiale = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false });
  materiale.userData.daLiberare = true;
  const cartello = new THREE.Mesh(new THREE.PlaneGeometry(larghezza, altezza), materiale);
  cartello.geometry.userData.daLiberare = true;
  return cartello;
}

// La tela su cui si disegna una scritta larga "larghezza" e alta "altezza" metri
function telaPer(larghezza, altezza) {
  const tela = document.createElement('canvas');
  tela.width = 256;
  tela.height = Math.round((256 * altezza) / larghezza);
  return tela;
}

// Disegna (da capo) la scritta sulla tela: sfondo, icona e testo con il bordo
function disegnaScritta(tela, testo, opzioni) {
  const {
    coloreTesto = '#ffffff',
    coloreBordo = 'rgba(0,0,0,0.55)',
    sfondo = null,          // colore di sfondo, oppure null per trasparente
    icona = null,           // 'legna', 'carne', 'moneta'...: disegna l'iconcina prima del testo
  } = opzioni;
  const ctx = tela.getContext('2d');
  ctx.clearRect(0, 0, tela.width, tela.height);
  if (sfondo) {
    ctx.fillStyle = sfondo;
    ctx.beginPath();
    ctx.roundRect(4, 4, tela.width - 8, tela.height - 8, 24);
    ctx.fill();
  }
  let dimensioneCarattere = Math.round(tela.height * 0.72);
  ctx.font = `${dimensioneCarattere}px "Lilita One", "Arial Black", sans-serif`;
  // se il testo (con l'icona) non ci sta nel cartello, i caratteri si rimpiccioliscono: così non viene mai tagliato
  const larghezzaTesto = ctx.measureText(testo).width + (icona ? dimensioneCarattere * 1.05 * 1.15 : 0) + dimensioneCarattere * 0.14;
  const spazioUtile = tela.width - 12;
  if (larghezzaTesto > spazioUtile) {
    dimensioneCarattere = Math.floor((dimensioneCarattere * spazioUtile) / larghezzaTesto);
    ctx.font = `${dimensioneCarattere}px "Lilita One", "Arial Black", sans-serif`;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  let xTesto = tela.width / 2;
  if (icona) {
    // icona + testo, centrati insieme
    const latoIcona = dimensioneCarattere * 1.05;
    const spazio = latoIcona * 0.15;
    const inizio = (tela.width - (latoIcona + spazio + ctx.measureText(testo).width)) / 2;
    disegnaIcona(ctx, icona, inizio, tela.height / 2 - latoIcona / 2, latoIcona);
    ctx.textAlign = 'left';
    xTesto = inizio + latoIcona + spazio;
  }
  ctx.lineJoin = 'round';
  ctx.lineWidth = dimensioneCarattere * 0.14;
  ctx.strokeStyle = coloreBordo;
  ctx.strokeText(testo, xTesto, tela.height / 2 + 4);
  ctx.fillStyle = coloreTesto;
  ctx.fillText(testo, xTesto, tela.height / 2 + 4);
}

// Come creaScritta, ma la scritta è sempre girata verso la telecamera (uno "sprite").
// Si usa per i numeri che galleggiano sopra le cose (es. "x150" sulla schiena).
// Si disegna sempre sopra a tutto (anche alla testa del boscaiolo), così si legge sempre intera.
export function creaEtichetta(testo, opzioni = {}) {
  const { larghezza = 1, altezza = 0.4 } = opzioni;
  const cartello = creaScritta(testo, opzioni);
  const materiale = new THREE.SpriteMaterial({ map: cartello.material.map, transparent: true, depthWrite: false, depthTest: false });
  cartello.material.dispose();
  cartello.geometry.dispose();
  const etichetta = new THREE.Sprite(materiale);
  etichetta.renderOrder = 10;
  etichetta.scale.set(larghezza, altezza, 1);
  return etichetta;
}

// Come creaEtichetta, ma il testo si può cambiare quando si vuole con imposta(testo): ridisegna sempre
// la stessa tela, senza creare ogni volta una texture nuova (es. il numero delle monete nel cerchio).
// Restituisce { sprite, imposta }.
export function creaEtichettaVariabile(opzioni = {}) {
  const { larghezza = 1, altezza = 0.4 } = opzioni;
  const tela = telaPer(larghezza, altezza);
  const texture = new THREE.CanvasTexture(tela);
  texture.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false, depthTest: false }));
  sprite.renderOrder = 10;
  sprite.scale.set(larghezza, altezza, 1);
  let ultimo = null;
  const imposta = (testo) => {
    if (testo === ultimo) return;
    ultimo = testo;
    disegnaScritta(tela, testo, opzioni);
    texture.needsUpdate = true;
  };
  return { sprite, imposta };
}

// Libera la memoria di un'etichetta che non serve più
export function liberaEtichetta(etichetta) {
  etichetta.material.map.dispose();
  etichetta.material.dispose();
}

// Disegna un'iconcina ('legna', 'carne', 'moneta', 'pietra', 'metallo', 'ascia', 'torre', 'martello', 'arco',
// 'arcoOro', 'cacciatore', 'venditore', 'secondario'; dal Gruppo 9 'segheria', 'segantino', 'falegnameria', 'falegname', 'asse',
// 'fascio', 'sedia', 'slitta', 'segaVeloce', 'attrezzi') in un quadrato di lato "lato"
// (legna, carne, moneta e ascia sono uguali alle icone in stile.css). Niente emoji: non tutti i dispositivi le hanno.
export function disegnaIcona(ctx, tipo, x, y, lato) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(lato / 32, lato / 32); // i disegni sono fatti su una griglia 32 x 32
  ctx.lineCap = 'round';
  const tratto = (percorso, colore, spessore) => {
    ctx.strokeStyle = colore;
    ctx.lineWidth = spessore;
    ctx.stroke(new Path2D(percorso));
  };
  const ellisse = (cx, cy, rx, ry, rotazione, riempimento, bordo = null, spessore = 0) => {
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, rotazione, 0, Math.PI * 2);
    if (riempimento) {
      ctx.fillStyle = riempimento;
      ctx.fill();
    }
    if (bordo) {
      ctx.strokeStyle = bordo;
      ctx.lineWidth = spessore;
      ctx.stroke();
    }
  };
  const pieno = (percorso, colore, bordo = null, spessore = 0) => {
    const forma = new Path2D(percorso);
    ctx.fillStyle = colore;
    ctx.fill(forma);
    if (bordo) {
      ctx.strokeStyle = bordo;
      ctx.lineWidth = spessore;
      ctx.lineJoin = 'round';
      ctx.stroke(forma);
    }
  };
  const blocco = (bx, by, larghezza, altezza, raggio, colore, bordo, spessore) => {
    ctx.beginPath();
    ctx.roundRect(bx, by, larghezza, altezza, raggio);
    ctx.fillStyle = colore;
    ctx.fill();
    ctx.strokeStyle = bordo;
    ctx.lineWidth = spessore;
    ctx.stroke();
  };
  if (tipo === 'moneta') {
    ellisse(16, 16, 13.5, 13.5, 0, '#f6c33b', '#b9821a', 2.5);
    ellisse(16, 16, 8.5, 8.5, 0, null, '#d99a1e', 2);
    tratto('M9.5 12a7.5 7.5 0 0 1 5.5-5', '#fff3c4', 2.4);
  } else if (tipo === 'pietra') {
    blocco(3, 18, 12, 9, 3, '#8e97a3', '#5d6672', 1.5);
    blocco(17, 18, 12, 9, 3, '#a3acb7', '#5d6672', 1.5);
    blocco(9, 8, 14, 9, 3, '#b8c0ca', '#5d6672', 1.5);
  } else if (tipo === 'metallo') {
    // tre pali di legno tenuti insieme da due assi di ferro con i bulloni
    for (const px of [5, 13.5, 22]) blocco(px, 3, 5.5, 26, 2, '#a0672f', '#6b4426', 1.2);
    for (const py of [9, 19]) {
      blocco(2, py, 28, 5, 1.2, '#3b4149', '#22262b', 1);
      for (const px of [7.75, 16.25, 24.75]) ellisse(px, py + 2.5, 1.5, 1.5, 0, '#c9d0d8');
    }
  } else if (tipo === 'torre') {
    // torretta di legno: quattro gambe incrociate, piattaforma con la ringhiera e una bandierina
    tratto('M10 30L11.5 16M22 30L20.5 16M11 22L21 29M21 22L11 29', '#7a461c', 2.2);
    blocco(6, 12.5, 20, 4, 1.2, '#a0672f', '#6b4426', 1.2);
    blocco(7.5, 8, 17, 4.5, 1, '#c08a52', '#6b4426', 1.2);
    tratto('M23 8V1.5', '#6b4426', 1.4);
    pieno('M23.5 1.5L30 3.5L23.5 5.5Z', '#d8262e');
  } else if (tipo === 'martello') {
    // martello (manico e testa di ferro) con un "+" verde: le mura si riparano
    tratto('M7 28L18 15', '#8a5328', 4);
    ctx.save();
    ctx.translate(19.5, 12.5);
    ctx.rotate(0.7);
    blocco(-7.5, -3.5, 15, 7, 1.5, '#9aa3ad', '#5d6672', 1.5);
    ctx.restore();
    tratto('M26 21v9M21.5 25.5h9', '#3fae5a', 3.2);
  } else if (tipo === 'arco' || tipo === 'arcoOro') {
    // arco con la corda e una freccia pronta ("arcoOro": arco dorato e punta che brilla, l'ultimo potenziamento)
    const oro = tipo === 'arcoOro';
    if (oro) ellisse(27.5, 16, 5, 5, 0, 'rgba(255,214,90,0.55)');
    tratto('M11 3Q27 16 11 29', oro ? '#d9a520' : '#4a2d16', 3.2);
    tratto('M11 3L11 29', '#efe6d0', 1.2);
    tratto('M4 16H26', '#6b4426', 2.2);
    pieno('M31 16L25 12.5V19.5Z', oro ? '#ffe066' : '#9aa3ad', oro ? '#e0a010' : '#5d6672', 1);
    pieno('M5 16L2 12.5H6L8.5 16L6 19.5H2Z', oro ? '#f2b632' : '#2f7fd6');
  } else if (['cacciatore', 'venditore', 'secondario', 'segantino', 'falegname'].includes(tipo)) {
    // la faccia del lavoratore con il suo berretto (verde il cacciatore, giallo il venditore, viola il
    // boscaiolo secondario) e in basso a destra cosa fa: la carne che porta, la moneta che incassa o la legna
    const [berretto, scuro] = { cacciatore: ['#3d7a34', '#2b5a25'], venditore: ['#f2b632', '#c98f1c'], secondario: ['#8e4fc4', '#6a3596'], segantino: ['#f07f2e', '#bf5a14'], falegname: ['#1fa79a', '#147a70'] }[tipo];
    ellisse(14, 18, 9.5, 9.5, 0, '#f5c49c', '#c98a6a', 1.2);
    ellisse(10.5, 18.5, 1.4, 1.7, 0, '#1b1b1b');
    ellisse(17.5, 18.5, 1.4, 1.7, 0, '#1b1b1b');
    pieno('M4 14.5A10 10 0 0 1 24 14.5Z', berretto, scuro, 1.2);
    blocco(3.5, 12.5, 21, 4, 1.5, scuro, scuro, 0.5);
    ellisse(14, 4, 2.8, 2.8, 0, berretto);
    disegnaIcona(ctx, { cacciatore: 'carne', venditore: 'moneta', secondario: 'legna', segantino: 'asse', falegname: 'sedia' }[tipo], 18, 18, 14);
  } else if (tipo === 'pavimento') {
    // lastre di pietra grigie con le fughe scure
    blocco(2, 3, 15, 11, 2, '#a7afb9', '#5d6672', 1.5);
    blocco(19, 3, 11, 11, 2, '#8e97a3', '#5d6672', 1.5);
    blocco(2, 16, 9, 13, 2, '#9aa2ad', '#5d6672', 1.5);
    blocco(13, 16, 17, 13, 2, '#b8c0ca', '#5d6672', 1.5);
  } else if (tipo === 'asse') {
    // due assi di legno chiaro una sull'altra, un po' in diagonale
    ctx.save();
    ctx.translate(16, 16);
    ctx.rotate(-0.35);
    blocco(-14, 0.5, 27, 7, 1.2, '#c99350', '#7a4a24', 1.5);
    blocco(-12, -7.5, 27, 7, 1.2, '#eec07c', '#7a4a24', 1.5);
    tratto('M-8 -4h9M4 -3.4h6', '#b57a45', 1.2);
    ctx.restore();
  } else if (tipo === 'fascio') {
    for (const [fx, fy] of [[8, 21], [16, 21], [24, 21], [12, 13.5], [20, 13.5]]) ellisse(fx, fy, 4.6, 4.6, 0, '#f1cf96', '#8a5328', 2);
    tratto('M4 25.5Q16 30 28 25.5M7 11Q16 5 25 11', '#d8262e', 2.6);
  } else if (tipo === 'sedia') {
    tratto('M9 3V29M23 18V29M9 18V29', '#7a4a24', 3.2);
    blocco(7.5, 4, 5, 13, 1.5, '#c08a52', '#7a4a24', 1.3);
    blocco(7.5, 16, 18, 4.5, 1.5, '#d9423a', '#8e241d', 1.3);
  } else if (tipo === 'slitta') {
    tratto('M2.5 13Q2 25 10 25.5H29', '#c8392f', 3);
    tratto('M11 25V18M23 25V18', '#7a4a24', 2.4);
    blocco(6, 13, 23, 5, 1.5, '#e0b271', '#7a4a24', 1.4);
  } else if (tipo === 'segheria' || tipo === 'segaVeloce') {
    // la lama della sega circolare; "segaVeloce" ha le righe del movimento
    const denti = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const r = i % 2 ? 9.6 : 13;
      denti.push(`${i ? 'L' : 'M'}${(17 + Math.cos(a) * r).toFixed(2)} ${(15.5 + Math.sin(a) * r).toFixed(2)}`);
    }
    pieno(`${denti.join('')}Z`, '#c9d2dc', '#5d6672', 1.4);
    ellisse(17, 15.5, 3.4, 3.4, 0, tipo === 'segheria' ? '#8a5328' : '#d8262e', '#3b4149', 1.4);
    if (tipo === 'segaVeloce') tratto('M1 9h5M0.5 15h4M1 21h5', '#f07f2e', 2.4);
    else blocco(2, 24, 28, 5.5, 1.2, '#c08a52', '#6b4426', 1.3);
  } else if (tipo === 'falegnameria') {
    // il banco da lavoro con il martello sopra
    tratto('M6 19V29M26 19V29', '#6b4426', 3.4);
    blocco(2, 15, 28, 5, 1.2, '#e0b271', '#7a4a24', 1.4);
    tratto('M9 12.5L22 7', '#8a5328', 3);
    ctx.save();
    ctx.translate(22, 7);
    ctx.rotate(1.15);
    blocco(-5.5, -2.8, 11, 5.6, 1.2, '#9aa3ad', '#5d6672', 1.3);
    ctx.restore();
  } else if (tipo === 'attrezzi') {
    // martello e scalpello incrociati
    tratto('M6 28L21 10', '#8a5328', 3.6);
    ctx.save();
    ctx.translate(22, 9);
    ctx.rotate(0.7);
    blocco(-7, -3.2, 14, 6.4, 1.4, '#9aa3ad', '#5d6672', 1.4);
    ctx.restore();
    tratto('M26 28L19 20', '#d8262e', 4.6);
    tratto('M17.5 18.5L8 7.5', '#c9d2dc', 3.4);
  } else if (tipo === 'ascia') {
    tratto('M8 29L21 6', '#8a5328', 3.6);
    pieno('M16.5 5.5L21.5 8.4Q29 8 28.4 16.6Q24.6 12.6 19.2 12.2Z', '#c9d2dc', '#6f7b88', 1.5);
  } else if (tipo === 'carne') {
    tratto('M17 17l8 8', '#faf3e3', 4);
    ellisse(27.3, 24.3, 2.7, 2.7, 0, '#faf3e3');
    ellisse(24.3, 27.3, 2.7, 2.7, 0, '#faf3e3');
    ellisse(13, 13, 11, 9, -Math.PI / 4, '#f3a7a0');
    ellisse(12.4, 12.4, 9, 7.2, -Math.PI / 4, '#c8392f');
    tratto('M7.5 12a5.5 5.5 0 0 1 4.5-4.5', '#e8685d', 2);
  } else {
    ctx.fillStyle = '#8a5328';
    ctx.beginPath();
    ctx.roundRect(2, 9, 24, 14, 7);
    ctx.fill();
    tratto('M6 13h10M9 19h10', '#683c1c', 1.6);
    ellisse(25, 16, 5, 7, 0, '#f1cf96', '#c98a4b', 1.6);
    ellisse(25, 16, 2.2, 3.2, 0, null, '#c98a4b', 1.3);
  }
  ctx.restore();
}

// Costruisce una matrice di posizione/rotazione/scala (serve per mettere i pezzi al loro posto)
export function matrice(posizione = [0, 0, 0], rotazione = [0, 0, 0], scala = [1, 1, 1]) {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(...posizione),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotazione)),
    new THREE.Vector3(...scala)
  );
}
