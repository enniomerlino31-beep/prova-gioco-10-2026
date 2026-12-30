// =====================================================================
//  LA ZONA SEGHERIA (Gruppo 9): la segheria, la falegnameria e lo sportello MOBILI
//  Esiste solo quando la zona è costruita (vedi Segheria.apriZona). Il giro del lavoro:
//   1. SEGA: 5 legna diventano 3 assi. La legna la porta il segantino dalla catasta (con la slitta, 40 alla volta, lasciandone sempre
//      50 nella catasta) oppure il boscaiolo, passando sul cerchio della sega con la legna sulla schiena.
//   2. PILA DELLE ASSI: al massimo 100, poi la sega si ferma. Da qui partono anche le assi per i miglioramenti delle mura e degli arcieri.
//   3. FALEGNAMERIA: con le assi si costruiscono, a turno, i prodotti già sbloccati (fasci di legna, sedie, slitte), che vanno sullo
//      scaffale: al massimo 12, poi ci si ferma.
//   4. SPORTELLO MOBILI: i clienti si servono da soli (vedi clienti.js) e lasciano le monete nel cerchio accanto.
//  Sega e banco lavorano solo se c'è qualcuno: il lavoratore al suo posto (sveglio) oppure il boscaiolo fermo sul cerchio.
//  Tutti i numeri sono in CONFIG.laboratorio; cosa è comprato lo dice il numero di passi fatti della fila "zona" (PASSO_ZONA).
// =====================================================================

import * as THREE from 'three';
import { CONFIG, PASSO_ZONA } from '../config.js';
import { creaLavoratore } from '../modelli/boscaiolo.js';
import { animaPersona, animaColpo } from '../modelli/animazioni.js';
import { geometriaTronco, materialiTronco } from '../modelli/carro.js';
import { creaSegheria, CICLO_SEGA } from '../modelli/segheria.js';
import {
  creaFalegnameria, creaSportelloMobili, creaProdotto, formaProdotto, BANCO_FALEGNAME, PARETE_FALEGNAMERIA, GRADINI, PER_GRADINO, SCAFFALE,
} from '../modelli/laboratorio.js';
import { MEZZO_INGOMBRO, BANCO_DENTRO, BANCO_FUORI, DEPOSITO_Z } from '../modelli/sportello.js';
import { creaEtichettaVariabile } from '../modelli/materiali.js';
import { creaZonaATerra } from './catasta.js';
import { SPAZIO_FILA } from './sportello.js';
import { PilaSoldi } from './soldi.js';
import { ASPETTO } from './arrivo.js';
import { MAPPA } from './ambiente.js';
import { suoni } from '../motore/suoni.js';

const L = CONFIG.laboratorio;
export const TIPI = Object.keys(L.prodotti); // 'fascio', 'sedia', 'slitta'
const PASSO_PRODOTTO = { fascio: PASSO_ZONA.falegnameria, sedia: PASSO_ZONA.sedie, slitta: PASSO_ZONA.slitte };
const MEZZO_PI = Math.PI / 2;
const SCALA_CASA = 0.62;
const RAGGIO_CERCHIO = 1;         // i cerchi davanti alla sega e davanti al banco
const VOLO = { durata: 0.4, altezza: 1.2, sbuffo: false };
const INTERVALLO_PEZZO = 0.17;    // secondi tra un tronco e il successivo
const ATTESA_RIPIEGO = 8;         // se le assi non arrivano da tanti secondi il falegname fa un prodotto più piccolo
const ASSI_DISEGNATE = 30;        // assi disegnate al massimo nella pila (il numero vero sta nel cartellino)
const ASSI_PER_FILA = 5;
const LEGNA_DISEGNATA = 9;
const POSTO_PILA = new THREE.Vector3(MAPPA.zona.assi.x + 0.3, 0, MAPPA.zona.assi.z + 1); // dove si mette il falegname per prendere le assi
// La strada del segantino dalla sega alla catasta (e ritorno)
const STRADA_CATASTA = [
  new THREE.Vector3(20.9, 0, -0.3), MAPPA.zona.passaggio[1], MAPPA.zona.passaggio[0],
  new THREE.Vector3(8.6, 0, 0.7), new THREE.Vector3(-2.5, 0, 0.7), new THREE.Vector3(-4.1, 0, -0.9),
];

// ---------------- I DUE LAVORATORI ----------------

class LavoratoreZona {
  constructor(lab, tipo, posto) {
    this.lab = lab;
    this.effetti = lab.base.effetti;
    this.posto = posto.clone();
    this.posizione = posto.clone();
    this.percorso = [];
    this.carico = 0;
    this.comparsa = 1;
    this.tempo = 0;
    this.modello = creaLavoratore(ASPETTO[tipo]);
    this.modello.scale.setScalar(CONFIG.segheria.dimensioneBoscaiolo * 0.9);
    this.modello.position.copy(this.posizione);
    lab.base.radice.add(this.modello);
  }

  // Segue i punti del percorso: true quando è arrivato all'ultimo
  segui(dt) {
    const obiettivo = this.percorso[0];
    if (!obiettivo) {
      animaPersona(this.modello, dt, 0, { carica: this.carico > 0 ? 0.5 : 0 });
      return true;
    }
    const verso = obiettivo.clone().sub(this.posizione).setY(0);
    const distanza = verso.length();
    const passo = L.velocita * dt;
    if (distanza <= passo) {
      this.posizione.copy(obiettivo).setY(0);
      this.percorso.shift();
    } else {
      this.posizione.addScaledVector(verso, passo / distanza);
      this.modello.rotation.y = Math.atan2(-verso.x, -verso.z);
    }
    if (animaPersona(this.modello, dt, 1, { carica: this.carico > 0 ? 0.5 : 0 })) this.effetti.passo(this.modello, { grandezza: 1.2 });
    this.modello.position.set(this.posizione.x, 0, this.posizione.z);
    return this.percorso.length === 0;
  }
}

// SEGANTINO: 'sega' (al suo posto), 'va' (alla catasta), 'carica', 'torna', 'scarica'
class Segantino extends LavoratoreZona {
  constructor(lab) {
    super(lab, 'segantino', MAPPA.zona.sega);
    this.stato = 'sega';
    this.inVolo = 0;    // tronchi in volo verso la slitta o verso la sega
    this.attesa = 0;
    this.daPrendere = 0;
    // la slitta dietro di lui, con i tronchi: si vede solo in viaggio
    this.slitta = new THREE.Group();
    this.slitta.position.set(0, 0, 0.85);
    this.slitta.add(creaProdotto('slitta'));
    this.tronchi = new THREE.InstancedMesh(geometriaTronco, materialiTronco, 5);
    this.tronchi.castShadow = true;
    this.tronchi.frustumCulled = false;
    const m = new THREE.Matrix4();
    const lungo = new THREE.Quaternion().setFromEuler(new THREE.Euler(MEZZO_PI, 0, 0));
    [[-0.12, 0.26], [0, 0.26], [0.12, 0.26], [-0.06, 0.37], [0.06, 0.37]].forEach(([x, y], i) => this.tronchi.setMatrixAt(i, m.compose(new THREE.Vector3(x, y, 0.04), lungo, new THREE.Vector3(0.38, 0.36, 0.38))));
    this.slitta.add(this.tronchi);
    this.slitta.visible = false;
    this.modello.add(this.slitta);
    this.aggiornaSlitta();
  }

  // È davanti alla sega e può tagliare?
  get alLavoro() {
    return this.stato === 'sega' && !this.dorme && !this.imbarazzato;
  }

  aggiornaSlitta() {
    this.tronchi.count = Math.min(5, Math.ceil((this.carico / L.caricoSegantino) * 5));
  }

  cimaSlitta() {
    this.modello.updateMatrixWorld();
    return this.slitta.localToWorld(new THREE.Vector3(0, 0.4, 0));
  }

  aggiorna(dt) {
    if (this.dorme || this.imbarazzato) return;
    const { lab } = this;
    const { catasta, inVolo } = lab.base;
    this.attesa -= dt;
    if (this.stato === 'sega') {
      this.slitta.visible = false;
      this.segui(dt);
      this.modello.rotation.y = 0; // guarda la sega
      if (lab.taglio !== null) {
        // spinge il tronco verso la lama
        const { perni, molla } = this.modello.userData;
        this.tempo += dt;
        perni.braccioSx.rotation.x = perni.braccioDx.rotation.x = 1.15 + Math.sin(this.tempo * 5) * 0.15;
        molla.rotation.x = -0.12;
        return;
      }
      // finita la legna va a prenderne altra, ma solo se la sega potrà usarla e la catasta ne ha più della riserva
      const libera = catasta.quantita - L.riservaCatasta;
      if (lab.legna < L.legnaPerTronco && libera >= L.legnaPerTronco && !lab.pilaPiena && !this.riposo?.stanco) {
        this.stato = 'va';
        this.slitta.visible = true;
        this.percorso = [...STRADA_CATASTA];
      }
    } else if (this.stato === 'va') {
      if (!this.segui(dt)) return;
      this.stato = 'carica';
      this.modello.rotation.y = MEZZO_PI; // guarda la catasta, a sinistra
      this.daPrendere = Math.floor(Math.max(0, Math.min(L.caricoSegantino, catasta.quantita - L.riservaCatasta)) / L.legnaPerTronco) * L.legnaPerTronco;
    } else if (this.stato === 'carica') {
      this.segui(dt);
      if (this.daPrendere > 0 && this.attesa <= 0) {
        this.attesa = INTERVALLO_PEZZO;
        const partenza = catasta.cima();
        const quantita = catasta.prendiPezzo(Math.min(L.legnaPerTronco, this.daPrendere));
        this.daPrendere = quantita > 0 ? this.daPrendere - quantita : 0;
        if (quantita > 0) this.fai('legna', partenza, (v) => v.copy(this.cimaSlitta()), quantita, () => {
          this.carico += quantita;
          this.aggiornaSlitta();
          suoni.suona('legnaSchiena', { volume: lab.ascolto(this.posizione) });
        }, inVolo);
      }
      if (this.daPrendere <= 0 && this.inVolo === 0) {
        this.stato = 'torna';
        this.percorso = [...STRADA_CATASTA].reverse().slice(1).concat(this.posto);
      }
    } else if (this.stato === 'torna') {
      if (!this.segui(dt)) return;
      this.stato = 'scarica';
      this.modello.rotation.y = 0;
    } else {
      this.segui(dt);
      if (this.carico > 0 && this.attesa <= 0) {
        this.attesa = INTERVALLO_PEZZO;
        const quantita = Math.min(L.legnaPerTronco, this.carico);
        this.carico -= quantita;
        this.aggiornaSlitta();
        this.fai('legna', this.cimaSlitta(), lab.depositoSega, quantita, () => {
          lab.depositoSega.aggiungi(quantita);
          suoni.suona('legnaDeposito', { volume: lab.ascolto(this.posizione) });
        }, inVolo);
      }
      if (this.carico <= 0 && this.inVolo === 0) this.stato = 'sega';
    }
  }

  // Un tronco vola (contato in "legna in volo" per il salvataggio)
  fai(tipo, da, verso, quantita, alArrivo, conto) {
    this.inVolo += 1;
    conto.legna += quantita;
    this.effetti.lancia(tipo, da, verso, 0, () => {
      this.inVolo -= 1;
      conto.legna -= quantita;
      alArrivo();
    }, { ...VOLO, scala: 0.5 });
  }
}

// FALEGNAME: 'banco' (al suo posto), 'va' (alla pila delle assi), 'torna' (con le assi in braccio)
class Falegname extends LavoratoreZona {
  constructor(lab) {
    super(lab, 'falegname', MAPPA.zona.banco);
    this.stato = 'banco';
    this.senzaAssi = 0; // da quanti secondi aspetta le assi per il prodotto di turno
    this.assi = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const asse = creaProdotto('asse');
      asse.scale.set(0.62, 0.8, 0.8);
      asse.position.y = i * 0.06;
      this.assi.add(asse);
    }
    this.assi.position.set(0, 0.62, -0.36);
    this.assi.visible = false;
    this.modello.userData.molla.add(this.assi);
  }

  get alLavoro() {
    return this.stato === 'banco' && !this.dorme && !this.imbarazzato;
  }

  aggiorna(dt) {
    if (this.dorme || this.imbarazzato) return;
    const { lab } = this;
    if (this.stato === 'banco') {
      this.segui(dt);
      this.modello.rotation.y = 0; // guarda il banco
      if (lab.opera) {
        animaColpo(this.modello, lab.martellata);
        return;
      }
      if (this.riposo?.stanco || lab.scaffalePieno) return;
      const servono = L.prodotti[lab.prossimoTipo].assi;
      if (lab.assiBanco >= servono) return; // comincia da solo (vedi Laboratorio.aggiornaBanco)
      if (lab.assiBanco + lab.assi >= servono) {
        this.senzaAssi = 0;
        this.stato = 'va';
        this.percorso = [POSTO_PILA];
      } else {
        this.senzaAssi += dt;
        if (this.senzaAssi > ATTESA_RIPIEGO && lab.ripiega()) this.senzaAssi = 0;
      }
    } else if (this.stato === 'va') {
      if (!this.segui(dt)) return;
      this.carico = lab.togliAssi(L.caricoFalegname);
      this.assi.visible = this.carico > 0;
      suoni.suona('asseAppoggiata', { volume: lab.ascolto(this.posizione) });
      this.stato = 'torna';
      this.percorso = [this.posto];
    } else if (this.segui(dt)) {
      lab.assiBanco += this.carico;
      this.carico = 0;
      this.assi.visible = false;
      lab.aggiornaGrafica();
      suoni.suona('asseAppoggiata', { volume: lab.ascolto(this.posizione) });
      this.stato = 'banco';
    } else {
      const { perni } = this.modello.userData;
      perni.braccioSx.rotation.x = perni.braccioDx.rotation.x = 1.1; // le assi in braccio
    }
  }
}

// ---------------- LO SPORTELLO MOBILI ----------------
// Ha le stesse funzioni degli altri sportelli (vedi sportello.js) che servono ai clienti, ma non ha venditore: ci si serve da soli.
class SportelloMobili {
  constructor(lab, soldi) {
    this.lab = lab;
    this.soldi = soldi;
    this.posizione = MAPPA.zona.sportello.clone();
    this.versoFuori = 1; // la fila si allunga verso destra
    this.puntoCliente = this.posizione.clone().add(new THREE.Vector3(0, 0, BANCO_FUORI + 0.7));
    this.uscita = new THREE.Vector3(this.posizione.x + 3.5, 0, MAPPA.ingressoClienti.z);
    this.gruppo = creaSportelloMobili();
    this.gruppo.position.copy(this.posizione);
    lab.base.radice.add(this.gruppo);
    this.ostacoli = [
      { x: this.posizione.x, z: this.posizione.z + (BANCO_DENTRO + BANCO_FUORI) / 2, mezzaX: MEZZO_INGOMBRO, mezzaZ: (BANCO_FUORI - BANCO_DENTRO) / 2 },
      { x: this.posizione.x, z: this.posizione.z + DEPOSITO_Z, mezzaX: SCAFFALE.mezzaX, mezzaZ: SCAFFALE.mezzaZ },
    ];
    // i prodotti sullo scaffale: una forma ripetuta per ogni tipo
    this.mesh = {};
    for (const tipo of TIPI) {
      const { geometria, materiale } = formaProdotto(tipo);
      const mesh = new THREE.InstancedMesh(geometria, materiale, L.scaffale);
      mesh.castShadow = true;
      mesh.frustumCulled = false;
      this.gruppo.add(mesh);
      this.mesh[tipo] = mesh;
    }
    this.aggiornaGrafica();
  }

  posizioneFila(posto, risultato = new THREE.Vector3()) {
    return risultato.copy(this.puntoCliente).setX(this.puntoCliente.x + posto * SPAZIO_FILA);
  }

  // Un cliente nuovo sceglie un prodotto non ancora promesso a chi è già in fila (null = non c'è niente per lui)
  scegli(inFila) {
    const liberi = [];
    for (const tipo of TIPI) {
      const promessi = inFila.filter((cliente) => cliente.prodotto === tipo).length;
      for (let i = promessi; i < this.lab.prodotti[tipo]; i++) liberi.push(tipo);
    }
    return liberi[Math.floor(Math.random() * liberi.length)] ?? null;
  }

  // Il posto numero i dello scaffale (dentro lo sportello); si riempie prima il gradino davanti
  posto(i) {
    const gradino = GRADINI[Math.min(GRADINI.length - 1, Math.floor(i / PER_GRADINO))];
    return new THREE.Vector3(-0.96 + (i % PER_GRADINO) * 0.64, gradino.y, gradino.z);
  }

  puntoDiArrivo(tipo, risultato = new THREE.Vector3()) {
    return risultato.copy(this.posto(Math.min(L.scaffale - 1, this.lab.pronti))).add(this.posizione);
  }

  // Il cliente prende il suo prodotto: restituisce da dove parte (null = non c'è)
  prendi(tipo) {
    if (this.lab.prodotti[tipo] <= 0) return null;
    const indice = TIPI.slice(0, TIPI.indexOf(tipo) + 1).reduce((somma, t) => somma + this.lab.prodotti[t], 0) - 1;
    this.lab.prodotti[tipo] -= 1;
    this.aggiornaGrafica();
    return this.posto(indice).add(this.posizione);
  }

  aggiornaGrafica() {
    const m = new THREE.Matrix4();
    let i = 0;
    for (const tipo of TIPI) {
      const mesh = this.mesh[tipo];
      mesh.count = Math.min(L.scaffale, this.lab.prodotti[tipo]);
      for (let k = 0; k < mesh.count; k++) mesh.setMatrixAt(k, m.makeTranslation(this.posto(i++)));
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
}

// ---------------- LA ZONA ----------------

export class Laboratorio {
  // base: la Segheria (radice, effetti, catasta, livelli, giocatore...); dati: stato.zona del salvataggio
  constructor(base, dati) {
    this.base = base;
    this.legna = dati.legna;                    // legna accanto alla sega
    this.assi = dati.assi;                      // assi nella pila
    this.assiBanco = 0;                         // assi già sul banco del falegname
    this.assiInVolo = 0;                        // assi appena tagliate o tolte, ancora in volo
    this.prodotti = { ...dati.prodotti };       // quanti prodotti pronti per tipo
    this.inConsegna = [];                       // prodotti finiti in volo verso lo scaffale
    this.taglio = null;                         // a che punto è il taglio (da 0 a 1; null = nessun tronco sotto la lama)
    this.opera = null;                          // { tipo, k }: cosa si sta costruendo
    this.turno = 0;                             // il prossimo prodotto da costruire, tra quelli sbloccati
    this.martellata = 0;
    this.segantino = null;
    this.falegname = null;
    this.tempo = 0;
    const Z = MAPPA.zona;
    const { radice } = base;

    // --- la segheria ---
    this.casa = creaSegheria();
    this.casa.scale.setScalar(SCALA_CASA);
    this.casa.position.copy(Z.casa);
    this.casa.userData.imposta(base.livelli.mura, false);
    radice.add(this.casa);
    this.cerchioSega = this.creaCerchio(Z.sega, 0xffb066);
    // la legna che aspetta di essere tagliata, accanto alla porta
    this.meshLegna = new THREE.InstancedMesh(geometriaTronco, materialiTronco, LEGNA_DISEGNATA);
    this.meshLegna.castShadow = true;
    this.meshLegna.frustumCulled = false;
    const m = new THREE.Matrix4();
    const traverso = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, MEZZO_PI));
    for (let i = 0; i < LEGNA_DISEGNATA; i++) this.meshLegna.setMatrixAt(i, m.compose(this.postoLegna(i), traverso, new THREE.Vector3(0.8, 0.6, 0.8)));
    radice.add(this.meshLegna);
    // il cerchio della sega fa da "sportello" per la legna: il boscaiolo ci lascia quella che porta (vedi Segheria.scarica)
    this.depositoSega = {
      tipo: 'legna',
      vicino: (pos) => this.dentro(pos, Z.sega),
      aggiungi: (quantita) => {
        this.legna += quantita;
        this.aggiornaGrafica();
      },
      puntoDiArrivo: (tipo, v = new THREE.Vector3()) => v.copy(this.postoLegna(Math.min(LEGNA_DISEGNATA - 1, Math.ceil(this.legna / L.legnaPerTronco)))),
      rimbalza: () => {},
    };

    // --- la pila delle assi, con il numero ---
    const { geometria, materiale } = formaProdotto('asse');
    this.meshAssi = new THREE.InstancedMesh(geometria, materiale, ASSI_DISEGNATE);
    this.meshAssi.castShadow = true;
    this.meshAssi.frustumCulled = false;
    for (let i = 0; i < ASSI_DISEGNATE; i++) this.meshAssi.setMatrixAt(i, m.makeTranslation(this.postoAsse(i)));
    radice.add(this.meshAssi);
    this.numeroAssi = creaEtichettaVariabile({ larghezza: 1.5, altezza: 0.5, icona: 'asse', sfondo: 'rgba(70,40,15,0.82)', coloreTesto: '#ffffff', coloreBordo: 'rgba(0,0,0,0.8)' });
    this.numeroAssi.sprite.position.copy(Z.assi).setY(1.25);
    radice.add(this.numeroAssi.sprite);

    // --- lo sportello MOBILI e il suo cerchio delle monete ---
    this.soldi = new PilaSoldi(radice, Z.monete, dati.soldi);
    this.soldi.gruppo.visible = false;
    this.sportello = new SportelloMobili(this, this.soldi);

    const casa = { x: Z.casa.x, z: Z.casa.z, mezzaX: 2.3, mezzaZ: 1.35 };
    const tavolo = { x: Z.casa.x + 4.85 * SCALA_CASA, z: Z.casa.z + 0.6 * SCALA_CASA, mezzaX: 0.75, mezzaZ: 1.0 };
    this.ostacoli = [casa, tavolo, { x: Z.assi.x, z: Z.assi.z, mezzaX: 0.65, mezzaZ: 0.5 }, ...this.sportello.ostacoli];

    this.falegnameriaAperta = false;
    this.aggiornaGrafica();
  }

  creaCerchio(posto, colore) {
    const cerchio = creaZonaATerra(RAGGIO_CERCHIO, colore);
    cerchio.position.x = posto.x;
    cerchio.position.z = posto.z;
    cerchio.position.y = 0.05;
    this.base.radice.add(cerchio);
    return cerchio;
  }

  // Questa cosa della fila "zona" è comprata?
  ha(cosa) {
    return this.base.livelli.zona >= PASSO_ZONA[cosa];
  }

  dentro(pos, posto) {
    return Math.hypot(pos.x - posto.x, pos.z - posto.z) < RAGGIO_CERCHIO;
  }

  ascolto(posizione) {
    return this.base.ascoltoLavori(posizione.x, posizione.z);
  }

  postoLegna(i) {
    const fila = i < 4 ? 0 : i < 7 ? 1 : 2;
    const k = i - [0, 4, 7][fila];
    return MAPPA.zona.legna.clone().add(new THREE.Vector3(0, 0.13 + fila * 0.19, -0.33 + k * 0.23 + fila * 0.115));
  }

  postoAsse(i) {
    const strato = Math.floor(i / ASSI_PER_FILA);
    return MAPPA.zona.assi.clone().add(new THREE.Vector3((strato % 2) * 0.05, strato * 0.07, (i % ASSI_PER_FILA - 2) * 0.22));
  }

  // ---- la falegnameria ----

  // Compare la falegnameria (conAnimazione: spunta dal basso)
  apriFalegnameria(conAnimazione) {
    if (this.falegnameriaAperta) return;
    this.falegnameriaAperta = true;
    const Z = MAPPA.zona;
    this.mobile = creaFalegnameria();
    this.mobile.position.copy(Z.falegnameria);
    this.base.radice.add(this.mobile);
    this.cerchioBanco = this.creaCerchio(Z.banco, 0xffb066);
    this.soldi.gruppo.visible = true;
    // le assi già sul banco e il prodotto che prende forma
    const { geometria, materiale } = formaProdotto('asse');
    this.meshBanco = new THREE.InstancedMesh(geometria, materiale, 5);
    this.meshBanco.castShadow = true;
    this.meshBanco.frustumCulled = false;
    const m = new THREE.Matrix4();
    const piano = Z.falegnameria.clone().add(new THREE.Vector3(BANCO_FALEGNAME.x - 0.68, BANCO_FALEGNAME.altezza, BANCO_FALEGNAME.z));
    for (let i = 0; i < 5; i++) this.meshBanco.setMatrixAt(i, m.makeScale(0.5, 0.8, 0.8).setPosition(piano.x, piano.y + Math.floor(i / 2) * 0.05, piano.z - 0.1 + (i % 2) * 0.2));
    this.base.radice.add(this.meshBanco);
    this.pezzo = null; // il prodotto sul banco
    for (const { x, z, mezzaX, mezzaZ } of [BANCO_FALEGNAME, PARETE_FALEGNAMERIA]) {
      const ostacolo = { x: Z.falegnameria.x + x, z: Z.falegnameria.z + z, mezzaX, mezzaZ };
      this.ostacoli.push(ostacolo);
      this.base.ostacoliFissi.push(ostacolo);
    }
    this.spunta = conAnimazione ? 0 : 1;
    if (conAnimazione) {
      this.base.effetti.sbuffo(Z.falegnameria.x, 0.4, Z.falegnameria.z, 0xb07a45, 26, 4);
      suoni.suona('comparsa');
      suoni.suona('costruisciLegno', { ritardo: 0.15 });
    }
    this.aggiornaGrafica();
  }

  get sbloccati() {
    return TIPI.filter((tipo) => this.base.livelli.zona >= PASSO_PRODOTTO[tipo]);
  }

  // I prodotti si fanno a turno
  get prossimoTipo() {
    const tipi = this.sbloccati;
    return tipi[this.turno % tipi.length] ?? 'fascio';
  }

  // Le assi non bastano per il prodotto di turno: se bastano per uno più piccolo tocca a lui
  ripiega() {
    const tipi = this.sbloccati;
    const i = tipi.findIndex((tipo) => L.prodotti[tipo].assi <= this.assiBanco + this.assi);
    if (i < 0) return false;
    this.turno = i;
    return true;
  }

  get pronti() {
    return TIPI.reduce((somma, tipo) => somma + this.prodotti[tipo], 0);
  }

  get scaffalePieno() {
    return this.pronti + this.inConsegna.length + (this.opera ? 1 : 0) >= L.scaffale;
  }

  get pilaPiena() {
    return this.assi + this.assiInVolo + L.assiPerTronco > L.assiMassime;
  }

  // La sega è ferma perché nella catasta è rimasta solo la riserva (serve all'avviso)
  get fermoSenzaLegna() {
    return this.taglio === null && this.segantino?.stato === 'sega' && this.legna < L.legnaPerTronco && !this.pilaPiena
      && this.base.catasta.quantita - L.riservaCatasta < L.legnaPerTronco;
  }

  // Toglie assi dalla pila (al massimo "quante"): restituisce quante
  togliAssi(quante) {
    const prese = Math.min(this.assi, quante);
    this.assi -= prese;
    this.aggiornaGrafica();
    return prese;
  }

  cimaAssi() {
    return this.postoAsse(Math.max(0, this.meshAssi.count - 1)).setY(0.1 + Math.floor(this.meshAssi.count / ASSI_PER_FILA) * 0.07);
  }

  aggiornaGrafica() {
    this.meshAssi.count = Math.min(ASSI_DISEGNATE, Math.ceil((this.assi / L.assiMassime) * ASSI_DISEGNATE));
    this.meshLegna.count = Math.min(LEGNA_DISEGNATA, Math.ceil(this.legna / L.legnaPerTronco));
    this.numeroAssi.imposta(String(this.assi));
    if (this.meshBanco) this.meshBanco.count = Math.min(5, Math.ceil(this.assiBanco / 3));
  }

  // ---- il lavoro ----

  aggiornaSega(dt, pos) {
    // un tronco nuovo sotto la lama, se c'è legna e posto nella pila
    const qualcuno = this.segantino?.alLavoro || (pos && this.dentro(pos, MAPPA.zona.sega));
    if (!qualcuno) {
      this.casa.userData.aggiorna(dt, 0);
      return;
    }
    if (this.taglio === null && this.legna >= L.legnaPerTronco && !this.pilaPiena) {
      this.legna -= L.legnaPerTronco;
      this.taglio = 0;
      this.aggiornaGrafica();
    }
    if (this.taglio === null) {
      this.casa.userData.aggiorna(dt, 0);
      return;
    }
    const durata = this.ha('segaVeloce') ? L.tempoTaglioVeloce : L.tempoTaglio;
    this.taglio += dt / durata;
    this.casa.userData.aggiorna(dt, (dt / durata) * CICLO_SEGA);
    suoni.suona('sega', { volume: this.ascolto(MAPPA.zona.sega) * 0.7 });
    if (this.taglio < 1) return;
    this.taglio = null;
    const da = MAPPA.zona.sega.clone().add(new THREE.Vector3(0, 0.8, -1.4));
    this.assiInVolo += L.assiPerTronco;
    for (let i = 0; i < L.assiPerTronco; i++) {
      this.base.effetti.lancia('asse', da, () => this.cimaAssi(), i * 0.09, () => {
        this.assiInVolo -= 1;
        this.assi += 1;
        this.aggiornaGrafica();
        if (i === 0) suoni.suona('asseAppoggiata', { volume: this.ascolto(MAPPA.zona.assi) });
      }, { ...VOLO, durata: 0.6, altezza: 1.8, scala: 0.7 });
    }
  }

  aggiornaBanco(dt, pos) {
    if (!this.falegnameriaAperta) return;
    const boscaiolo = Boolean(pos && this.dentro(pos, MAPPA.zona.banco));
    if (!this.falegname?.alLavoro && !boscaiolo) return;
    if (!this.opera && !this.scaffalePieno) {
      if (boscaiolo) {
        // il boscaiolo lavora da solo: le assi che mancano volano dalla pila al banco
        let tipo = this.prossimoTipo;
        if (this.assiBanco + this.assi < L.prodotti[tipo].assi && this.ripiega()) tipo = this.prossimoTipo;
        const mancano = L.prodotti[tipo].assi - this.assiBanco;
        if (mancano > 0 && this.assi >= mancano) {
          const da = this.cimaAssi();
          this.assiBanco += this.togliAssi(mancano);
          for (let i = 0; i < Math.min(3, mancano); i++) this.base.effetti.lancia('asse', da, (v) => this.puntoBanco(v), i * 0.08, null, { ...VOLO, scala: 0.6 });
        }
      }
      const tipo = this.prossimoTipo;
      if (this.assiBanco >= L.prodotti[tipo].assi) {
        this.assiBanco -= L.prodotti[tipo].assi;
        this.opera = { tipo, k: 0 };
        this.turno = (this.sbloccati.indexOf(tipo) + 1) % this.sbloccati.length;
        this.pezzo = creaProdotto(tipo);
        this.pezzo.position.copy(this.puntoBanco(new THREE.Vector3()));
        this.pezzo.scale.setScalar(0.001);
        this.base.radice.add(this.pezzo);
        this.aggiornaGrafica();
      }
    }
    if (!this.opera) return;
    const { tipo } = this.opera;
    this.opera.k += (dt / L.prodotti[tipo].tempo) * (this.ha('attrezzi') ? L.rapiditaAttrezzi : 1);
    // il prodotto prende forma a colpi di martello
    this.pezzo.scale.setScalar(0.25 + 0.75 * Math.min(1, this.opera.k));
    const prima = this.martellata;
    this.martellata = (this.martellata + dt * 1.6) % 1;
    if (prima < 0.5 && this.martellata >= 0.5) {
      const volume = this.ascolto(MAPPA.zona.banco);
      if (volume > 0) {
        suoni.suona('martello', { volume: volume * 0.8 });
        this.base.effetti.sbuffo(this.pezzo.position.x, this.pezzo.position.y + 0.15, this.pezzo.position.z, 0xd8b078, 2, 1);
      }
    }
    if (this.opera.k < 1) return;
    // finito: vola sullo scaffale
    this.base.radice.remove(this.pezzo);
    this.pezzo = null;
    this.opera = null;
    this.inConsegna.push(tipo);
    this.base.effetti.lancia(tipo, this.puntoBanco(new THREE.Vector3()), this.sportello, 0, () => {
      this.inConsegna.splice(this.inConsegna.indexOf(tipo), 1);
      this.prodotti[tipo] += 1;
      this.sportello.aggiornaGrafica();
      suoni.suona('legnaDeposito', { volume: this.ascolto(MAPPA.zona.sportello) });
    }, { ...VOLO, durata: 0.6, altezza: 1.6, scala: 0.85 });
  }

  puntoBanco(risultato) {
    const F = MAPPA.zona.falegnameria;
    return risultato.set(F.x + BANCO_FALEGNAME.x + 0.25, BANCO_FALEGNAME.altezza, F.z + BANCO_FALEGNAME.z);
  }

  // A ogni fotogramma nella base. pos: dove sta il boscaiolo (null = non può lavorare, es. mentre la telecamera guarda altro)
  aggiorna(dt, pos) {
    this.tempo += dt;
    if (this.mobile && this.spunta < 1) {
      this.spunta = Math.min(1, this.spunta + dt * 1.6);
      const k = this.spunta - 1;
      this.mobile.scale.set(1, Math.max(0.001, 1 + 2.7 * k ** 3 + 1.7 * k ** 2), 1);
    }
    this.segantino?.aggiorna(dt);
    this.falegname?.aggiorna(dt);
    this.aggiornaSega(dt, pos);
    this.aggiornaBanco(dt, pos);
  }

  // ---- i lavoratori (chi arriva e chi va via lo decide Personale) ----

  nuovoSegantino() {
    this.segantino ??= new Segantino(this);
  }

  nuovoFalegname() {
    this.falegname ??= new Falegname(this);
  }

  // Il lavoratore se ne va: quello che portava torna al suo posto
  perdi(chiave) {
    const o = this[chiave];
    if (chiave === 'segantino') this.base.catasta.aggiungi(o.carico);
    else this.assi += o.carico;
    o.carico = 0;
    this[chiave] = null;
    this.aggiornaGrafica();
    return o;
  }

  // ---- il salvataggio: quello che è a metà o in volo non si perde mai ----
  dati() {
    const prodotti = { ...this.prodotti };
    for (const tipo of this.inConsegna) prodotti[tipo] += 1;
    return {
      legna: this.legna + (this.taglio !== null ? L.legnaPerTronco : 0),
      assi: this.assi + this.assiInVolo + this.assiBanco + (this.falegname?.carico ?? 0) + (this.opera ? L.prodotti[this.opera.tipo].assi : 0),
      prodotti,
      soldi: this.soldi.valore,
    };
  }
}
