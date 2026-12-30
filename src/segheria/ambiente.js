// =====================================================================
//  AMBIENTE DELLA SEGHERIA
//  La radura innevata in alta montagna: terreno, abeti tutt'intorno,
//  montagne sullo sfondo, il sentiero nel bosco, luci, neve e telecamera.
//  Qui c'è anche la "mappa": dove stanno mura, sportelli, catasta, cancello...
//  Vista dall'alto e un po' da dietro, come nei giochi "idle arcade".
// =====================================================================

import * as THREE from 'three';
import { CONFIG } from '../config.js';
import { creaAbetiIstanziati } from '../modelli/albero.js';
import { tinta, matrice } from '../modelli/materiali.js';
import { MEZZO_INGOMBRO } from '../modelli/sportello.js';
import { creaNeve } from '../motore/scena.js';
import { MEZZO_INGOMBRO_CANCELLO } from './cancello.js';
import { creaNeveATerra } from './neveATerra.js';
import { creaSentiero, distanzaDalSentiero, abetiDelSentiero } from './sentiero.js';

const COLORE_CIELO = 0xbfe3f7;
export const R_PALO = 0.24;    // raggio alla base di ogni palo verticale della palizzata
const PASSO_PALI = 0.55;       // distanza tra un palo e l'altro: quasi attaccati (come nella foto distanza-pali)

// Dove si trova ogni cosa nella segheria (x = destra/sinistra, z = avanti/indietro; z negativo = lontano)
// Disposizione: a sinistra la colonna della LEGNA, a destra quella della CARNE, al centro una corsia libera.
// Dall'alto in basso la colonna della legna ha: catasta, deposito e sportello; quella della carne: il banco
// da lavoro del cacciatore, il deposito (il tavolo dove arriva anche la carne della corsa) e lo sportello.
const COLONNA = 5.5; // distanza delle due colonne dal centro della base
// le torrette stanno a cavallo della palizzata, due per lato: una sopra e una sotto il cancello del lato.
// L'ordine è quello in cui si comprano: sinistra 1 (in alto), destra 1 (in alto), sinistra 2 (in basso), destra 2 (in basso)
const TORRI = [
  new THREE.Vector3(-11.2, 0, -4.2), new THREE.Vector3(11.2, 0, -4.2),
  new THREE.Vector3(-11.2, 0, 2.8), new THREE.Vector3(11.2, 0, 2.8),
];
// Il cerchio di ogni torre, dentro la base: quelle in alto 2 metri dentro, alla stessa altezza; quelle in basso
// un po' più dentro e più in alto
const CERCHIO_TORRE = (i) => {
  const torre = TORRI[i];
  const verso = Math.sign(torre.x);
  return i < 2 ? new THREE.Vector3(torre.x - verso * 2, 0, torre.z) : new THREE.Vector3(torre.x - verso * 2.6, 0, torre.z - 1.2);
};
// Gruppo 9: i cerchi della zona segheria, accanto alla sega e accanto alla falegnameria
const POSTO_SEGA = new THREE.Vector3(13.1, 0, -4.2);
const POSTO_BANCO = new THREE.Vector3(13.1, 0, 4.1);
// Un posto di un cerchio con la scritta sotto invece che sopra
const sotto = (punto) => Object.assign(punto, { scrittaSotto: true });
const MURA = { sinistra: -11.2, destra: 11.2, fondo: -7.4, fronte: 7.3 }; // le quattro file della palizzata (con la zona segheria "destra" si sposta: vedi apriZona)
const META_LATO = (MURA.fondo + MURA.fronte) / 2; // il centro dei lati sinistro e destro
// ---------------- LA ZONA SEGHERIA (Gruppo 9) ----------------
// Un pezzo di base in più, a destra: 12 x 14,7 metri. In alto la segheria, in basso la falegnameria con lo sportello MOBILI, in mezzo
// un corridoio che continua dal vecchio cancello di destra (che diventa un passaggio sempre aperto) al nuovo cancello.
const ZONA = { sinistra: MURA.destra, destra: 23.2, fondo: MURA.fondo, fronte: MURA.fronte };
export const LARGHEZZA_ZONA = ZONA.destra - ZONA.sinistra;
export const MAPPA = {
  zona: {
    aperta: false,                                         // diventa vero quando la zona è costruita (apriZona)
    mura: ZONA,
    centro: new THREE.Vector3((ZONA.sinistra + ZONA.destra) / 2, 0, META_LATO),
    cancello: new THREE.Vector3(ZONA.destra, 0, META_LATO),          // il nuovo cancello di destra
    // il passaggio tra la base e la zona: appena dentro la base e appena dentro la zona (ci passano i lavoratori)
    passaggio: [new THREE.Vector3(ZONA.sinistra - 1.4, 0, META_LATO), new THREE.Vector3(ZONA.sinistra + 1.4, 0, META_LATO)],
    casa: new THREE.Vector3(18.3, 0, -4.35),               // l'edificio della segheria
    sega: new THREE.Vector3(20.9, 0, -1.75),               // il cerchio davanti alla sega: qui si lascia la legna e si taglia
    legna: new THREE.Vector3(19.1, 0, -2.2),               // la legna che aspetta di essere tagliata
    assi: new THREE.Vector3(15.2, 0, 1.4),                 // la pila delle assi
    falegnameria: new THREE.Vector3(18, 0, 2.7),           // il centro della falegnameria
    banco: new THREE.Vector3(18, 0, 3.2),                  // il cerchio davanti al banco del falegname
    sportello: new THREE.Vector3(18, 0, MURA.fronte),      // lo sportello MOBILI
    monete: new THREE.Vector3(21.4, 0, 5.3),               // le monete dello sportello MOBILI
    pareti: MURA.destra,                                   // la vecchia fila di pali di destra, che ora divide la base dalla zona
  },
  limiti: { xMin: -19, xMax: 19, zMin: -14.5, zMax: 16 }, // fin dove può andare il boscaiolo (anche fuori dalle mura)
  mura: MURA,
  partenza: new THREE.Vector3(0, 0, 0.2),                // dove compare il boscaiolo: in mezzo alla corsia centrale (tra la scritta del pavimento e quella del venditore)
  catasta: new THREE.Vector3(-COLONNA, 0, -1.6),         // qui arriva la legna dalla corsa
  // Il banco da lavoro del cacciatore, nella colonna di destra (di fronte alla catasta);
  // quando non caccia, il cacciatore sta davanti al banco, girato verso il tavolo
  bancoCacciatore: new THREE.Vector3(COLONNA, 0, -1.6),
  casaCacciatore: new THREE.Vector3(COLONNA, 0, -0.75),
  // Cerchi dei miglioramenti, ognuno accanto a dove compare quello che compra. Delle due file (DIFESA ed
  // ECONOMIA) si vede solo il prossimo acquisto, nel suo posto; comprato quello, il cerchio si sposta nel
  // posto del successivo. Una lista invece di un punto = un posto diverso per ogni livello.
  // Nessun cerchio (e nessuna scritta dei cerchi) tocca un altro cerchio, un edificio o un'insegna:
  // "sotto" = la scritta sta sotto il cerchio (di solito sta sopra, ma lì non ci sarebbe posto).
  miglioramenti: {
    // in alto, ai due lati del cerchio CORSA: mura a destra, riparazione a sinistra
    mura: sotto(new THREE.Vector3(3.2, 0, -5.9)),
    riparazione: sotto(new THREE.Vector3(-3.2, 0, -5.9)),
    // ogni torretta accanto alla sua torre; "Potenzia arcieri" (livelli 5 e 6) accanto alla torre destra 1
    torretta: [CERCHIO_TORRE(0), CERCHIO_TORRE(1), CERCHIO_TORRE(2), CERCHIO_TORRE(3), CERCHIO_TORRE(1), CERCHIO_TORRE(1)],
    aiutante: sotto(new THREE.Vector3(-2.6, 0, -1.6)), // accanto alla catasta, verso la corsia (non sulla strada catasta-sportello)
    venditore: new THREE.Vector3(0, 0, 2.65),          // al centro, tra i due sportelli dove lavorano i venditori
    venditoreLegna: new THREE.Vector3(0, 0, 2.65),     // il venditore gratuito della legna è il primo cerchio: stesso posto del venditore della carne, che arriva dopo
    cacciatore: new THREE.Vector3(5.8, 0, -4.5),       // accanto al banco del cacciatore, in alto a destra: non è sulla strada di nessuno
    secondoCacciatore: new THREE.Vector3(5.8, 0, -4.5), // nello stesso posto: si compra dopo il primo
    // l'ultimo acquisto (quando compare tutti gli altri cerchi sono spariti): accanto alla catasta dove scarica la
    // legna, un po' più verso il centro del vecchio cerchio dell'aiutante, così non sfiora il cerchio della catasta
    boscaioloSecondario: sotto(new THREE.Vector3(-2.2, 0, -1.6)),
    // il pavimento (si vede solo quando sono stati assunti tutti i lavoratori base): al centro della base, tra il
    // cerchio CORSA e il punto dove compare il boscaiolo, con la scritta sotto
    pavimentoPietra: sotto(new THREE.Vector3(0, 0, -3.45)),
    // Gruppo 9: "Espandi" sta nella base, accanto al cancello di destra; gli altri nella colonna sinistra della zona nuova
    zona: [
      sotto(new THREE.Vector3(8.6, 0, 2.6)),
      POSTO_SEGA,      // Segantino
      POSTO_BANCO,     // Falegnameria
      POSTO_BANCO,     // Falegname
      POSTO_BANCO,     // Sedie
      POSTO_SEGA,      // Sega veloce
      POSTO_BANCO,     // Slitte
      POSTO_BANCO,     // Attrezzi migliori
    ],
  },
  // La strada del boscaiolo secondario, dalla catasta (dove scarica la legna, accanto al cerchio della
  // catasta) al cancello della corsa e poi nella foresta, girando a sinistra del sentiero
  giroSecondario: [
    new THREE.Vector3(-COLONNA + 1.5, 0, -2.2), // accanto alla catasta
    new THREE.Vector3(0, 0, -6.2),              // davanti al cancello della corsa, dentro la base
    new THREE.Vector3(0, 0, -9.0),              // appena fuori dal cancello, sul sentiero
    new THREE.Vector3(-5.5, 0, -9.8),           // lungo le mura, a sinistra del sentiero
    new THREE.Vector3(-10, 0, -19.5),           // tra gli abeti, dove sparisce
  ],
  // Il grande cerchio verde dove si porta la legna per riparare le mura (compare sotto il 25% della vita), esattamente al
  // centro della base. Finché c'è, i cerchi e le scritte che si sovrappongono (pavimento, venditore, aiutante...) si
  // rimpiccioliscono e poi tornano come prima (vedi gestisceRiparazione)
  riparazioneMura: new THREE.Vector3(0, 0, META_LATO),
  // L'unico cerchio delle monete: i clienti dei due sportelli pagano qui, dentro la base tra i due depositi
  monete: new THREE.Vector3(0, 0, 5.2),
  torri: TORRI,
  // Tre cancelli (il punto è il centro del varco, sulla linea delle mura)
  cancelli: {
    corsa: new THREE.Vector3(0, 0, MURA.fondo),              // in alto al centro, davanti al sentiero nel bosco: per partire per una corsa
    foresta: new THREE.Vector3(MURA.sinistra, 0, META_LATO), // al centro del lato sinistro: per uscire nella foresta
    destra: new THREE.Vector3(MURA.destra, 0, META_LATO),    // al centro del lato destro (lo usa anche il cacciatore)
  },
  // Gli sportelli di vendita sono varchi nella palizzata davanti (in basso nello schermo)
  sportelli: {
    legna: new THREE.Vector3(-COLONNA, 0, 7.3),
    carne: new THREE.Vector3(COLONNA, 0, 7.3),
  },
  // I clienti arrivano dal basso, si mettono in fila davanti al loro sportello e se ne vanno di nuovo in basso
  ingressoClienti: new THREE.Vector3(0, 0, 16),
};

// La zona segheria c'è: le mura, il cancello, le torri di destra e i limiti del boscaiolo si spostano di 12 metri. Tutto il gioco legge
// MAPPA quando serve, quindi lupi, cacciatori e arcieri usano subito le mura nuove. Ricaricando la pagina si riparte dalla base piccola.
export function allargaMappa() {
  if (MAPPA.zona.aperta) return;
  MAPPA.zona.aperta = true;
  MURA.destra = ZONA.destra;
  MAPPA.cancelli.destra = MAPPA.zona.cancello;
  MAPPA.sportelli.mobili = MAPPA.zona.sportello;
  MAPPA.torri[1].x = MAPPA.torri[3].x = ZONA.destra;
  MAPPA.limiti.xMax += LARGHEZZA_ZONA;
}

// Il punto (x, z) sta dentro la zona segheria (o a meno di "margine" metri)? Vale anche prima di costruirla
export function dentroLaZona(x, z, margine = 0) {
  return x > ZONA.sinistra - margine && x < ZONA.destra + margine && z > ZONA.fondo - margine && z < ZONA.fronte + margine;
}

// Da che parte è "fuori" per un punto sulla linea delle mura (es. un cancello): { x, z }
export function latoDelleMura(punto) {
  if (Math.abs(punto.z - MURA.fondo) < 0.01) return { x: 0, z: -1 };
  if (Math.abs(punto.z - MURA.fronte) < 0.01) return { x: 0, z: 1 };
  return { x: Math.sign(punto.x), z: 0 };
}

export function creaAmbiente() {
  const scena = new THREE.Scene();
  scena.background = new THREE.Color(COLORE_CIELO);
  scena.fog = new THREE.Fog(COLORE_CIELO, 30, 80);

  // --- Luci ---
  // (un po' meno forti che nella corsa: vista dall'alto la neve sembrerebbe tutta bianca)
  scena.add(new THREE.HemisphereLight(0xeaf6ff, 0x9fb9d6, 1.5));
  const sole = new THREE.DirectionalLight(0xfff1dc, 2.1);
  sole.position.set(8, 20, 8);
  sole.castShadow = true;
  sole.shadow.mapSize.set(2048, 2048);
  Object.assign(sole.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 60 });
  sole.shadow.bias = -0.0008;
  scena.add(sole, sole.target);

  // --- Terreno innevato, anche dentro la base (onde leggere, mucchietti, scintillio: vedi neveATerra.js) ---
  const neveATerra = creaNeveATerra(scena, distanzaDalSentiero);

  // --- Palizzata continua attorno a tutta la base ---
  // Solo pali verticali grossi, quasi attaccati. Qui ci sono solo i "dati" (dove sta ogni palo, ogni fila):
  // i pali li disegna mura.js, tutti in un colpo solo.
  // Si interrompe solo dove ci sono gli sportelli di vendita e i cancelli:
  // ogni fila di pali arriva fino ai pali grossi del varco e riprende subito dopo.
  // Ogni fila è anche un "muro" solido: un rettangolo che il boscaiolo non può attraversare.
  const pali = [];         // { position, userData: { normale } } (normale = da che parte è "fuori": le rocce stanno solo lì)
  const collegamenti = []; // coppie di pali vicini nella stessa fila [indiceA, indiceB] (servono per le fasce di metallo)
  const muri = [];
  const file = [];         // le file dritte di pali { x1, z1, x2, z2, normale } (le usa il cantiere per coprire la palizzata con i teli)
  // Pali in fila dritta da (x1, z1) a (x2, z2), con un palo a ogni estremità (le file sono sempre dritte in x o in z)
  const filaDiPali = (x1, z1, x2, z2, normale) => {
    const n = Math.max(1, Math.round(Math.hypot(x2 - x1, z2 - z1) / PASSO_PALI));
    for (let i = 0; i <= n; i++) {
      if (i > 0) collegamenti.push([pali.length - 1, pali.length]);
      pali.push({ position: new THREE.Vector3(x1 + ((x2 - x1) * i) / n, 0, z1 + ((z2 - z1) * i) / n), userData: { normale } });
    }
    file.push({ x1, z1, x2, z2, normale });
    muri.push({
      x: (x1 + x2) / 2,
      z: (z1 + z2) / 2,
      mezzaX: Math.abs(x2 - x1) / 2 + R_PALO,
      mezzaZ: Math.abs(z2 - z1) / 2 + R_PALO,
    });
  };
  // Divide un lato (da "da" ad "a") nei tratti che restano fuori dai varchi { centro, mezzo }
  const tratti = (da, a, varchi) => {
    const risultato = [];
    let inizio = da;
    for (const varco of [...varchi].sort((p, q) => p.centro - q.centro)) {
      risultato.push([inizio, varco.centro - varco.mezzo]);
      inizio = varco.centro + varco.mezzo;
    }
    risultato.push([inizio, a]);
    return risultato;
  };
  const M = MAPPA.mura;
  const varchiFronte = Object.values(MAPPA.sportelli).map((p) => ({ centro: p.x, mezzo: MEZZO_INGOMBRO + R_PALO }));
  // i cancelli di ogni lato: sul lato in alto il varco è lungo x, su quelli a destra e sinistra lungo z
  const cancelli = Object.values(MAPPA.cancelli);
  const varchiCancelli = (lato) => cancelli
    .filter((p) => { const n = latoDelleMura(p); return n.x === lato.x && n.z === lato.z; })
    .map((p) => ({ centro: lato.z ? p.x : p.z, mezzo: MEZZO_INGOMBRO_CANCELLO + R_PALO }));
  for (const [a, b] of tratti(M.sinistra, M.destra, varchiCancelli({ x: 0, z: -1 }))) filaDiPali(a, M.fondo, b, M.fondo, { x: 0, z: -1 });
  for (const [a, b] of tratti(M.sinistra, M.destra, varchiFronte)) filaDiPali(a, M.fronte, b, M.fronte, { x: 0, z: 1 });
  // i due lati partono un passo dopo gli angoli (i pali d'angolo ci sono già)
  for (const [a, b] of tratti(M.fondo + PASSO_PALI, M.fronte - PASSO_PALI, varchiCancelli({ x: -1, z: 0 }))) filaDiPali(M.sinistra, a, M.sinistra, b, { x: -1, z: 0 });
  for (const [a, b] of tratti(M.fondo + PASSO_PALI, M.fronte - PASSO_PALI, varchiCancelli({ x: 1, z: 0 }))) filaDiPali(M.destra, a, M.destra, b, { x: 1, z: 0 });
  // --- Le file della zona segheria (Gruppo 9): ci sono solo quando la zona è costruita (vedi mura.js) ---
  // Stanno in fondo agli elenchi, dopo quelle della base; "interno" = i pali della vecchia fila di destra, che poi resta in mezzo
  for (const palo of pali) palo.interno = palo.position.x === M.destra && Math.abs(palo.position.z - M.fondo) > 0.01 && Math.abs(palo.position.z - M.fronte) > 0.01;
  for (const riga of file) riga.interno = riga.x1 === M.destra && riga.x2 === M.destra;
  const base = { pali: pali.length, collegamenti: collegamenti.length, file: file.length, muri: muri.length };
  const angoloDestra = (z) => pali.findIndex((palo) => Math.abs(palo.position.x - M.destra) < 0.01 && Math.abs(palo.position.z - z) < 0.01);
  const Z = MAPPA.zona.mura;
  // le due file in alto e in basso riprendono dal palo d'angolo della base: il muro e i teli partono da lì, i pali un passo dopo
  const filaDaAngolo = (x2, z, normale) => {
    const angolo = angoloDestra(z);
    collegamenti.push([angolo, pali.length]);
    filaDiPali(Z.sinistra + PASSO_PALI, z, x2, z, normale);
    file[file.length - 1].x1 = Z.sinistra;
    const muro = muri[muri.length - 1];
    muro.x -= PASSO_PALI / 2;
    muro.mezzaX += PASSO_PALI / 2;
  };
  filaDaAngolo(Z.destra, Z.fondo, { x: 0, z: -1 });
  const mezzoSportello = MEZZO_INGOMBRO + R_PALO;
  filaDaAngolo(MAPPA.zona.sportello.x - mezzoSportello, Z.fronte, { x: 0, z: 1 });
  filaDiPali(MAPPA.zona.sportello.x + mezzoSportello, Z.fronte, Z.destra, Z.fronte, { x: 0, z: 1 });
  const mezzoCancello = MEZZO_INGOMBRO_CANCELLO + R_PALO;
  filaDiPali(Z.destra, Z.fondo + PASSO_PALI, Z.destra, MAPPA.zona.cancello.z - mezzoCancello, { x: 1, z: 0 });
  filaDiPali(Z.destra, MAPPA.zona.cancello.z + mezzoCancello, Z.destra, Z.fronte - PASSO_PALI, { x: 1, z: 0 });
  const palizzata = { pali, collegamenti, basePali: base.pali, baseCollegamenti: base.collegamenti, file: file.slice(0, base.file), fileZona: file.slice(base.file) };
  const muriZona = muri.splice(base.muri);

  // Il sentiero che esce dal cancello della corsa e va nel bosco (vedi sentiero.js)
  scena.add(creaSentiero());

  // --- Foresta molto più grande e più densa intorno alla base ---
  // niente alberi sul sentiero né dove passa il boscaiolo secondario (gli ultimi due punti della sua strada)
  const [da, a] = MAPPA.giroSecondario.slice(-2);
  const strada = new THREE.Line3(da, a);
  const vicino = new THREE.Vector3();
  const libero = (x, z) => {
    const punto = new THREE.Vector3(x, 0, z);
    return strada.closestPointToPoint(punto, true, vicino).distanceTo(punto) > 2;
  };
  const posti = abetiDelSentiero(libero);
  const postiZona = []; // gli abeti che lasciano il posto alla zona segheria (Gruppo 9): spariscono quando cominciano i lavori
  for (let i = 0; i < 560; i++) {
    const angolo = Math.random() * Math.PI * 2;
    const raggio = 21.5 + Math.random() * 36;
    const x = Math.cos(angolo) * raggio;
    const z = Math.sin(angolo) * raggio * 0.95;
    const scala = 1.1 + Math.random() * 1.3;
    if (distanzaDalSentiero(x, z) < 2 + scala) continue;
    const daTogliere = x > 0 && Math.hypot(Math.max(0, x - LARGHEZZA_ZONA), z / 0.95) < 21.5;
    (daTogliere ? postiZona : posti).push(matrice([x, 0, z], [0, Math.random() * 6, 0], [scala, scala * 1.18, scala]));
  }
  scena.add(creaAbetiIstanziati(posti));
  const abetiZona = creaAbetiIstanziati(postiZona);
  scena.add(abetiZona);

  // --- Montagne sullo sfondo con la cima innevata ---
  const cono = new THREE.ConeGeometry(1, 1, 7);
  for (let i = 0; i < 9; i++) {
    const x = -70 + i * 17 + Math.random() * 6;
    const altezza = 18 + Math.random() * 16;
    const larghezza = 14 + Math.random() * 8;
    const z = -55 - Math.random() * 15;
    const roccia = new THREE.Mesh(cono, tinta(0x8fa6c4));
    roccia.scale.set(larghezza, altezza, larghezza);
    roccia.position.set(x, altezza / 2 - 1, z);
    const cima = new THREE.Mesh(cono, tinta(0xffffff));
    cima.scale.set(larghezza * 0.42, altezza * 0.42, larghezza * 0.42);
    cima.position.set(x, altezza - 1 - (altezza * 0.42) / 2 + 0.2, z);
    scena.add(roccia, cima);
  }

  // --- Neve che cade ---
  const neve = creaNeve();
  scena.add(neve.punti);

  // --- Telecamera ---
  const telecamera = new THREE.PerspectiveCamera(50, 1, 0.1, 200);
  function adattaSchermo() {
    telecamera.aspect = window.innerWidth / window.innerHeight;
    const cfg = CONFIG.telecameraSegheria;
    telecamera.fov = telecamera.aspect < 1 ? cfg.angoloTelefono : cfg.angoloComputer;
    telecamera.updateProjectionMatrix();
  }
  window.addEventListener('resize', adattaSchermo);
  adattaSchermo();

  const puntoSeguito = new THREE.Vector3();
  let zoomAttuale = 1;
  let primaVolta = true;

  return {
    scena,
    telecamera,
    palizzata,
    muri,
    muriZona,
    // Gruppo 9: cominciano i lavori della zona segheria: via gli abeti e i mucchietti di neve che sono lì
    liberaZona() {
      abetiZona.visible = false;
      neveATerra.togliMucchietti((x, z) => dentroLaZona(x, z, 1.5));
    },
    // Gruppo 9: la zona è costruita: la mappa si allarga e le ombre coprono anche la parte nuova
    apriZona() {
      this.liberaZona();
      allargaMappa();
      const meta = LARGHEZZA_ZONA / 2;
      sole.position.x += meta;
      sole.target.position.x += meta;
      Object.assign(sole.shadow.camera, { left: -22 - meta, right: 22 + meta });
      sole.shadow.camera.updateProjectionMatrix();
    },
    // La telecamera segue il boscaiolo con un po' di morbidezza.
    // Opzioni (le usa la telecamera che va a vedere un miglioramento appena comprato):
    //  zoom: 1 = normale, più di 1 = più in alto e più lontano, meno di 1 = più vicino
    //  libero: true = può guardare anche il bordo della base (di solito resta un po' verso il centro)
    //  morbidezza: più è alta, più in fretta raggiunge il punto
    segui(posizione, dt, { zoom = 1, libero = false, morbidezza = 4 } = {}) {
      const cfg = CONFIG.telecameraSegheria;
      // la telecamera non si allontana troppo dalla base (ma segue il boscaiolo anche quando esce)
      const obiettivo = libero
        ? new THREE.Vector3(posizione.x, 0, posizione.z)
        : new THREE.Vector3(THREE.MathUtils.clamp(posizione.x, MURA.sinistra + 1.2, MURA.destra - 1.2), 0, THREE.MathUtils.clamp(posizione.z, -6.5, 7.5));
      const passo = Math.min(1, dt * morbidezza);
      if (primaVolta) {
        puntoSeguito.copy(obiettivo);
        zoomAttuale = zoom;
        primaVolta = false;
      } else {
        puntoSeguito.lerp(obiettivo, passo);
        zoomAttuale += (zoom - zoomAttuale) * passo;
      }
      telecamera.position.set(puntoSeguito.x, cfg.altezza * zoomAttuale, puntoSeguito.z + cfg.distanzaDietro * zoomAttuale);
      telecamera.lookAt(puntoSeguito.x, 0, puntoSeguito.z - 1);
      neve.aggiorna(dt, telecamera.position);
      neveATerra.aggiorna(dt);
    },
    reimpostaTelecamera() {
      primaVolta = true;
    },
  };
}
