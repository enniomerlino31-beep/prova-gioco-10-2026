// =====================================================================
//  SEGHERIA: il "regista" della base
//  Mette insieme ambiente e mura, boscaiolo, catasta, sportelli
//  di vendita (con il cerchio delle monete), clienti, cancelli, cerchi dei
//  miglioramenti, pavimento, lavoratori (aiutante, due cacciatori, venditori),
//  torrette con l'arciere, lupi e la zona segheria del Gruppo 9 (laboratorio.js). A ogni fotogramma:
//   - muove il boscaiolo con il joystick (le mura e i cancelli chiusi lo bloccano)
//   - raccoglie/scarica la merce quando il boscaiolo è nella zona giusta
//   - fa pagare i miglioramenti quando il boscaiolo sta sul loro cerchio
//   - fa comprare i clienti
//   - fa lavorare i lavoratori e tirare gli arcieri; ripara le mura se c'è la riparazione
//   - quando si compra qualcosa che compare lontano, porta la telecamera a vederlo
//   - alla prima partita guida il giocatore con il tutorial (e intanto niente lupi)
//   - salva i progressi sul dispositivo
// =====================================================================

import * as THREE from 'three';
import { CONFIG, PASSO_ZONA } from '../config.js';
import { carica, salva, ricominciaDaCapo } from '../salvataggio.js';
import { registraVendita } from '../economia.js';
import { Effetti } from '../motore/effetti.js';
import { creaAmbiente, MAPPA, latoDelleMura, dentroLaZona, LARGHEZZA_ZONA } from './ambiente.js';
import { Giocatore } from './giocatore.js';
import { Deposito } from './catasta.js';
import { Sportello } from './sportello.js';
import { PilaSoldi } from './soldi.js';
import { Pavimento } from './pavimento.js';
import { Clienti } from './clienti.js';
import { Cancello } from './cancello.js';
import { CerchioMiglioramento } from './miglioramenti.js';
import { Aiutante } from './aiutante.js';
import { Cacciatore } from './cacciatore.js';
import { Venditore, postoVenditore } from './venditore.js';
import { Torrette } from './torrette.js';
import { Tutorial } from './tutorial.js';
import { Mura } from './mura.js';
import { BancoCacciatore } from './banco.js';
import { BoscaioloSecondario, durataGiro } from './secondario.js';
import { lavoroOffline, secondiDiAssenza } from './offline.js';
import { creaBarraGigante } from './barraGigante.js';
import { CerchioRiparazione } from './cerchioRiparazione.js';
import { Cantiere, DURATA_SVELAMENTO_MASSIMA } from './cantiere.js';
import { ArrivoLavoratore, durataArrivo } from './arrivo.js';
import { Giornata } from './giornata.js';
import { Personale } from './personale.js';
import { Riposo } from './riposo.js';
import { Laboratorio } from './laboratorio.js';
import { LAVORATORI } from '../salvataggio.js';
import { Avvisi } from '../avvisi.js';
import { suoni } from '../motore/suoni.js';
import { creaLupo } from '../modelli/lupo.js';
import { animaGaloppo, animaMorso, animaPassoPesante, animaUlulato, COLPO } from '../modelli/animazioni.js';
import { creaCarne } from '../modelli/carne.js';

const OGNI_QUANTO_SALVARE = 2; // secondi
const MONETE_INFINITE = 999999; // con ?moneteinfinite le monete in tasca tornano sempre a questo numero
const LAVORATORI_BASE = ['aiutante', 'cacciatore', 'venditore']; // assunti tutti e tre, compare il cerchio del pavimento
// I due cerchi della fila ECONOMIA vanno avanti a coppie: prima "Aiutante" e "Cacciatore", poi "Venditore" e
// "Secondo cacciatore", poi i potenziamenti (vedi aggiornaVisibilita)
const CERCHI_ECONOMIA = ['economia', 'caccia'];
const PASSI_INSIEME = 2; // quanti passi dei due cerchi si comprano a coppie (dopo, i potenziamenti aspettano tutti e quattro)
// il cerchio del pavimento (nome del cerchio -> tipo di pavimento)
const PAVIMENTI = { pavimentoPietra: 'pietra' };

// Opzioni dei voli dentro la segheria (più brevi e piccoli di quelli della corsa)
const VOLO_CORTO = { durata: 0.35, altezza: 1.4, scala: 0.55, sbuffo: false };
// quando il boscaiolo lascia i tronchi sulla rastrelliera: uno alla volta, con un arco e un piccolo rimbalzo
const VOLO_CADUTA = { durata: 0.42, altezza: 1.2, scala: 0.55, sbuffo: false, rimbalzo: true };

// A quale catena appartiene il livello che si sta costruendo nel cerchio "nomeCerchio" (null = fila finita).
// Una fila ha tanti passi di catene diverse; il pavimento ha il cerchio e la catena con lo stesso nome.
function catenaDelCerchio(stato, nomeCerchio) {
  const passi = CONFIG.file[nomeCerchio];
  if (!passi) return nomeCerchio;
  const i = passi.findIndex(([catena, indice]) => (stato.miglioramenti[catena]?.comprati ?? 0) <= indice);
  return i < 0 ? null : passi[i][0];
}

// Toglie un comando di prova (come ?gigante) dall'indirizzo, così ricaricando la pagina non si ripete
function togliDallIndirizzo(nome) {
  const indirizzo = new URL(window.location.href);
  indirizzo.searchParams.delete(nome);
  window.history.replaceState(null, '', indirizzo);
}

// ---------------- LUPI ----------------
const DISTANZA_PREPARA_CORSA = 5; // a questa distanza dal cerchio CORSA (metri) la corsa comincia a prepararsi
const PULSANTE_TOCCATO = 'pulsantePersonaleToccato'; // segnato tra gli avvisi visti quando il pulsante del personale è stato toccato
const FUGA = { velocita: 6, fine: 27, fineZona: 39, svanisceIn: 3 }; // i lupi che scappano dal gigante: metri al secondo, a che distanza dal centro spariscono, negli ultimi metri si rimpiccioliscono
const LUPI_NORMALI = 12;  // lupi normali che possono esserci al massimo (più il lupo gigante)
const SCALA_LUPO = 0.72;  // grandezza dei lupi intorno alla base
const VERDE = 0x6fe17d;
// Da dove escono dalla foresta (fuori dalle mura); i lupi di un gruppo partono un po' sparsi attorno al punto
const PARTENZE_LUPI = [
  { x: -14.9, z: -5.4 }, { x: 13.9, z: -3.9 }, { x: -12.0, z: 9.0 }, { x: 14.4, z: 8.3 }, { x: -16.1, z: 3.4 },
];

// Barra della vita sopra un lupo: una striscia che si accorcia a ogni colpo (verde, poi gialla, poi rossa).
// larga: lunghezza nel modello del lupo; tacche: in quante parti è divisa da righe scure (0 = nessuna).
// Il lupo normale ha 5 tacche: ogni freccia della torretta di legno ne toglie una, un colpo d'ascia quasi due.
function creaBarra(larga, tacche, altezza) {
  const gruppo = new THREE.Group();
  gruppo.position.set(0, altezza, 0);
  gruppo.visible = false;
  const sfondo = new THREE.Mesh(new THREE.BoxGeometry(larga + 0.08, 0.17, 0.02), new THREE.MeshBasicMaterial({ color: 0x1d2128 }));
  sfondo.position.z = 0.03; // dietro la striscia, visto dalla telecamera
  const pieno = new THREE.Mesh(new THREE.BoxGeometry(larga, 0.1, 0.03), new THREE.MeshBasicMaterial({ color: VERDE }));
  gruppo.add(sfondo, pieno);
  for (let i = 1; i < tacche; i++) {
    const riga = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.12, 0.035), sfondo.material);
    riga.position.set(-larga / 2 + (larga * i) / tacche, 0, -0.005); // davanti alla striscia
    gruppo.add(riga);
  }
  return {
    gruppo,
    aggiorna: (lupo) => {
      const parte = Math.max(0, lupo.hp / lupo.vita);
      pieno.scale.x = Math.max(0.001, parte);
      pieno.position.x = ((1 - parte) * larga) / 2; // resta attaccata a sinistra e si accorcia da destra
      pieno.material.color.set(parte > 0.5 ? VERDE : parte > 0.25 ? 0xffd23f : 0xe8483a);
    },
  };
}

export class Segheria {
  // alPartenzaCorsa: funzione chiamata quando il boscaiolo riempie il cerchio del cancello della corsa
  // alVicinoAlCancello(true/false): chiamata quando il boscaiolo si avvicina al cancello della corsa (e quando si allontana):
  // serve a preparare la corsa un attimo prima, così all'avvio non c'è lo scatto
  constructor(renderer, schermate, joystick, alPartenzaCorsa, alVicinoAlCancello = () => {}) {
    this.renderer = renderer;
    this.schermate = schermate;
    this.joystick = joystick;
    this.alPartenzaCorsa = alPartenzaCorsa;
    this.alVicinoAlCancello = alVicinoAlCancello;
    this.vicinoAlCancello = false;

    const ambiente = creaAmbiente();
    this.ambiente = ambiente;
    this.scena = ambiente.scena;
    this.telecamera = ambiente.telecamera;

    // Progressi salvati
    this.stato = carica();
    const s = this.stato;
    // Tutorial: solo alla prima partita (aggiungendo ?tutorial all'indirizzo si può rivedere,
    // con ?senzatutorial si salta: 3 = tutti e tre i passaggi fatti)
    const indirizzo = new URLSearchParams(window.location.search);
    if (indirizzo.has('tutorial')) s.tutorial = 0;
    if (indirizzo.has('senzatutorial')) s.tutorial = 3;
    // Per le prove: con ?moneteinfinite le monete in tasca non finiscono mai (vedi aggiorna)
    this.moneteInfinite = indirizzo.has('moneteinfinite');
    // Per le prove: con ?tuttocomprato è già comprato tutto tranne il boscaiolo secondario, con 5000 monete in tasca
    if (indirizzo.has('tuttocomprato')) this.compraTuttoPerProva();
    // Per le prove (Gruppo 9): con ?zona è già comprato quello che serve per vedere il cerchio "Espandi", con tante monete e legna
    if (indirizzo.has('zona')) this.compraTuttoPerProva(true);
    // Per le prove: con ?ricco si parte con tante monete e legna (e il tutorial fatto), per provare l'economia senza giocare mezz'ora
    if (indirizzo.has('ricco')) this.partiRicco();
    // Per le prove: con ?cantieri=0.1 i lavori durano un decimo (1 = come sempre)
    if (indirizzo.has('cantieri')) {
      CONFIG.cantieri.ognuno = THREE.MathUtils.clamp(Number(indirizzo.get('cantieri')) || 1, 0.01, 5);
      togliDallIndirizzo('cantieri');
    }
    // Gli avvisi delle novità (vedi src/avvisi.js). Per le prove: con ?avvisi si rivedono tutti da capo
    if (indirizzo.has('avvisi')) {
      s.avvisiVisti = [];
      togliDallIndirizzo('avvisi');
      salva(s);
    }
    this.avvisi = new Avvisi(s, () => this.salvaOra());
    // Gruppo 8: la giornata. Per le prove: con ?giornata=30 la giornata dura 30 secondi (vale finché la pagina resta aperta)
    if (indirizzo.has('giornata')) {
      CONFIG.giornata.durata = THREE.MathUtils.clamp(Number(indirizzo.get('giornata')) || CONFIG.giornata.durata, 5, 3600);
      togliDallIndirizzo('giornata');
    }
    // Per le prove: con ?stanchezza=10 i lavoratori si stancano dopo 10-15 secondi (e sbadigliano per 2)
    if (indirizzo.has('stanchezza')) {
      const lavoro = THREE.MathUtils.clamp(Number(indirizzo.get('stanchezza')) || 150, 3, 600);
      CONFIG.personale.stanchezza.lavoro = [lavoro, lavoro + 5];
      CONFIG.personale.stanchezza.sbadiglio = Math.min(CONFIG.personale.stanchezza.sbadiglio, 2);
      togliDallIndirizzo('stanchezza');
    }
    this.giornata = new Giornata(s.giornata);
    this.schermoNero = false;     // lo schermo nero di fine giornata è sullo schermo
    this.giornoInSospeso = null;  // la giornata è finita durante una corsa: lo schermo nero compare al ritorno nella base
    this.hudGiornoVisibile = false;
    // Mentre si era via la base ha lavorato (?offline=N finge N minuti di assenza, per provare)
    this.lavoroMentreVia(indirizzo.get('offline'));

    this.radice = new THREE.Group();
    this.scena.add(this.radice);
    this.effetti = new Effetti(this.radice, schermate);

    this.giocatore = new Giocatore(this.radice, this.effetti);
    for (const [tipo, quantita] of Object.entries(s.schiena)) if (quantita > 0) this.giocatore.aggiungi(tipo, quantita);
    // a ogni passo del boscaiolo: morbido sulla neve, diverso sul pavimento di pietra (gli altri non fanno rumore)
    this.giocatore.alPasso = () => suoni.suona(this.pavimento.copre(this.giocatore.posizione) ? 'passoPietra' : 'passoNeve');
    this.catasta = new Deposito(this.radice, 'legna', MAPPA.catasta, s.catasta);
    // un solo cerchio delle monete, tra i due sportelli: ci pagano i clienti di tutti e due
    this.soldi = new PilaSoldi(this.radice, MAPPA.monete, s.soldiATerra);
    this.sportelli = {
      legna: new Sportello(this.radice, 'legna', MAPPA.sportelli.legna, s.sportelli.legna, this.soldi),
      carne: new Sportello(this.radice, 'carne', MAPPA.sportelli.carne, s.sportelli.carne, this.soldi),
    };
    // tre cancelli: quello della corsa in alto (con il cerchio CORSA), quello della foresta a sinistra e uno a destra
    const cancello = (posizione, opzioni = {}) => new Cancello(this.radice, posizione, { normale: latoDelleMura(posizione), ...opzioni });
    this.cancelli = {
      corsa: cancello(MAPPA.cancelli.corsa, { scritta: 'CORSA' }),
      foresta: cancello(MAPPA.cancelli.foresta),
      destra: cancello(MAPPA.cancelli.destra),
    };
    // Cose che il boscaiolo non attraversa mai: palizzata, banconi e depositi degli sportelli
    this.ostacoliFissi = [...ambiente.muri, ...Object.values(this.sportelli).flatMap((sportello) => sportello.ostacoli)];

    // Merce e soldi "in volo": se la pagina si chiude a metà volo, nel salvataggio non si perdono
    this.inVolo = { legna: 0, carne: 0, soldi: 0 };

    this.clienti = new Clienti(this.radice, this.sportelli, this.effetti, this.inVolo, (tipo, quantita, incasso) =>
      registraVendita(this.stato, tipo, quantita, incasso)
    );

    this.attesaRaccolta = 0;
    this.trasferimento = null; // { chiave, pezzo }: quanto è grande ogni pezzo nel trasferimento in corso
    this.attesaSalvataggio = OGNI_QUANTO_SALVARE;
    this.attiva = false;
    this.haCamminato = false;
    this.mura = new Mura(this.radice, ambiente.palizzata, MAPPA.miglioramenti.mura, this.effetti);
    // Il grande cerchio verde dove si porta la legna per riparare le mura: compare sotto il 25% della vita (vedi gestisceRiparazione)
    const R = CONFIG.muraAllarme;
    this.cerchioMura = new CerchioRiparazione(this.radice, MAPPA.riparazioneMura, R.legnaRiparazione, R.raggioCerchio);
    this.cerchioMura.nascondi(true, true);
    this.tempoGioco = 0;
    // Da dove arrivano i lupi (vedi aggiornaLupi): ogni "fronte" ha il suo orologio, che parte quando il fronte si apre.
    // lato: -1 = dal lato sinistro della foresta, 1 = dal destro, 0 = da tutte le parti
    const primo = CONFIG.segheria.primoLupo;
    this.fronti = {
      deboli: { tempo: 0, prossimo: primo, lato: 0 },   // dopo le mura di pietra: pochi lupi deboli
      sinistra: { tempo: 0, prossimo: primo, lato: -1 }, // dopo la torretta di sinistra
      destra: { tempo: 0, prossimo: primo, lato: 1 },    // dopo la torretta di destra
    };
    this.lupiBase = this.creaLupiBase();
    this.lupoGigante = this.lupiBase.find((lupo) => lupo.gigante);
    this.prossimoGigante = CONFIG.lupoGigante.ogniMinimo + Math.random() * (CONFIG.lupoGigante.ogniMassimo - CONFIG.lupoGigante.ogniMinimo);
    this.attesaAvvisoGigante = null; // secondi alla scritta "Arriva il lupo gigante!" (parte quando la telecamera è arrivata da lui)
    this.muraCadute = false;         // le mura sono arrivate a zero: partita persa, si aspetta "Ricomincia"
    this.dannoGigante = 0;           // quanto danno ha fatto alle mura il lupo gigante di adesso (non può superare CONFIG.lupoGigante.limiteDanno)
    this.riparazioneAperta = false;  // il cerchio verde per riparare le mura con la legna c'è (resta finché le mura non sono riparate)
    this.attesaAllarme = 0;          // secondi prima che l'avviso "Le mura stanno cedendo!" possa ricomparire
    // Per le prove: ?gigante fa arrivare subito il lupo gigante, ?mura=N mette le mura a N% della vita (0 = cadono)
    this.provaGigante = indirizzo.has('gigante');
    if (this.provaGigante) {
      this.prossimoGigante = 3;
      togliDallIndirizzo('gigante');
    }
    // Per le prove: ?lupi=N tiene sempre N lupi normali in giro (al massimo 12): appena uno muore ne arriva un altro
    this.provaLupi = indirizzo.has('lupi') ? THREE.MathUtils.clamp(Math.floor(Number(indirizzo.get('lupi'))) || 0, 0, LUPI_NORMALI) : 0;
    if (indirizzo.has('lupi')) togliDallIndirizzo('lupi');
    this.attaccoCooldown = 0;
    this.colpoInArrivo = null; // il colpo d'ascia del boscaiolo arriva sul lupo quando la lama cala
    this.carneCadute = [];

    // Quanti livelli di ogni catena sono stati comprati (mura, torretta, riparazione, aiutante, ..., il pavimento)
    this.livelli = {};
    for (const [nome, catena] of Object.entries(CONFIG.miglioramenti)) {
      if (Array.isArray(catena)) this.livelli[nome] = s.miglioramenti[nome]?.comprati ?? 0;
    }
    // Cerchi dei miglioramenti: le file (DIFESA e i due cerchi ECONOMIA), che mostrano solo il loro prossimo
    // acquisto nel posto giusto per lui (accanto a quello che compra), e il pavimento. Sopra c'è solo il nome
    // dell'acquisto (niente titolo della fila)
    this.cerchi = {};
    const posto = (catena, indice) => {
      const p = MAPPA.miglioramenti[catena];
      return Array.isArray(p) ? p[indice] : p;
    };
    for (const [fila, passi] of Object.entries(CONFIG.file)) {
      const livelli = passi.map(([catena, indice]) => ({ ...CONFIG.miglioramenti[catena][indice], catena, indice }));
      const posti = passi.map(([catena, indice]) => posto(catena, indice));
      this.cerchi[fila] = new CerchioMiglioramento(this.radice, posti, livelli, this.prossimoPasso(fila), s.file[fila]?.pagato ?? 0);
    }
    for (const nome of Object.keys(PAVIMENTI)) {
      this.cerchi[nome] = new CerchioMiglioramento(this.radice, MAPPA.miglioramenti[nome], CONFIG.miglioramenti[nome], this.livelli[nome], s.miglioramenti[nome].pagato, 'PAVIMENTO', 2);
    }
    this.torrette = new Torrette(this.radice, this.effetti, MAPPA.torri, this.mura);
    this.pavimento = new Pavimento(this.radice, this.effetti);
    // I lavori in corso (cantieri) rimasti dall'ultima volta: ognuno sta sulla sua costruzione (il suo cerchio è nascosto)
    this.cantieri = [];
    this.svelamenti = []; // i cantieri appena finiti che stanno togliendo teli e operai (vedi finisceCantiere)
    this.finitiInCorsa = []; // i cantieri finiti mentre si correva: il miglioramento è già effettivo, al ritorno si fa lo svelamento (vedi finisceInCorsa)
    this.fileMura = ambiente.palizzata.file; // le file di pali: i cantieri delle mura le coprono con i teli
    this.arrivi = []; // i lavoratori che stanno arrivando a piedi da un cancello (vedi arrivaALavorare)
    this.cacciatori = []; // il primo esce dal cancello di sinistra, il secondo da quello di destra
    this.laboratorio = null; // Gruppo 9: la segheria e la falegnameria (null = la zona non è ancora costruita)
    if (this.livelli.zona > 0) this.apriZona();
    for (const lavori of s.cantieri) this.avviaCantiere(lavori.cerchio, lavori.durata, lavori.rimasto, false);
    this.venditori = [];
    this.attesaScintille = 0;
    this.regia = null; // la telecamera che va a vedere un miglioramento appena comprato (null = segue il boscaiolo)
    // Il banco del cacciatore compare quando si comprano le mura di pietra; nei salvataggi con le mura di pietra
    // o il cacciatore già comprati c'è subito
    this.banco = new BancoCacciatore(this.radice, MAPPA.bancoCacciatore, this.effetti);
    this.bancoAperto = this.livelli.mura >= 1 || this.livelli.cacciatore >= 1;
    if (this.bancoAperto) this.banco.mostra(false);
    this.tutorial = new Tutorial(this.radice, schermate, s.tutorial);
    this.festaDopoLaRegia = false; // finito il tutorial, quando la telecamera torna sul boscaiolo arriva la schermata di festa
    this.inFesta = false;          // la schermata di festa è aperta: il gioco aspetta il pulsante "Gioca"
    this.personale = new Personale(this); // Gruppo 8: paga, licenziare e assumere (prima di ripristinare i lavoratori: chi è a casa non compare)
    this.riposo = new Riposo(this, document.getElementById('gioco')); // Gruppo 8: stanchezza e risveglio
    this.ripristinaMiglioramenti();
    this.aggiornaVisibilita(true);
    if (indirizzo.has('mura')) {
      this.mura.hp = this.mura.maxHp * THREE.MathUtils.clamp(Number(indirizzo.get('mura')) / 100, 0, 1);
      togliDallIndirizzo('mura');
    }
    // Durante il tutorial si può comprare solo il primo acquisto della fila DIFESA (le mura di pietra): gli altri
    // cerchi sono spenti (grigi); il cerchio DIFESA si accende solo al terzo passaggio, vedi aggiorna
    for (const [nome, cerchio] of Object.entries(this.cerchi)) cerchio.spegni(!this.tutorial.finito && (nome !== 'difesa' || this.tutorial.passo < 2));
    // Inizio più veloce: finché non ci sono le mura di pietra i clienti sono di più e comprano più in fretta
    this.clienti.spinta = this.livelli.mura === 0 ? 1 : 0;

    document.addEventListener('keydown', (event) => {
      if (event.code === 'Space' || event.key === 'e' || event.key === 'E') this.attaccaLupi(true);
    });

    // Salva anche quando la pagina viene chiusa o messa in secondo piano
    window.addEventListener('pagehide', () => this.salvaOra());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.salvaOra();
        return;
      }
      // Si torna nella base dopo un po' con la pagina rimasta aperta (es. sul telefono, cambiando app):
      // si ricarica, così si calcolano i guadagni di quando si era via, come riaprendo il gioco
      const via = (Date.now() - this.stato.orologio) / 1000;
      if (this.attiva && this.tutorial.finito && via >= CONFIG.offline.minimoMinuti * 60) window.location.reload();
    });
  }

  // Per le prove (?tuttocomprato): tutti i miglioramenti comprati tranne il boscaiolo secondario (il suo cerchio
  // compare subito), le monete già messe nei cerchi azzerate e 5000 monete in tasca. Il tutorial risulta finito.
  // Poi ?tuttocomprato sparisce dall'indirizzo, così ricaricando la pagina la partita va avanti normalmente.
  // soloPerLaZona (?zona, Gruppo 9): non sono comprate nemmeno la zona segheria e i miglioramenti che poi costano assi; 20.000 monete e 1000 legna
  compraTuttoPerProva(soloPerLaZona = false) {
    const s = this.stato;
    for (const [nome, catena] of Object.entries(CONFIG.miglioramenti)) {
      if (!Array.isArray(catena)) continue;
      const quanti = { boscaioloSecondario: 0, ...(soloPerLaZona ? { zona: 0, mura: 1, torretta: MAPPA.torri.length } : {}) };
      s.miglioramenti[nome] = { comprati: quanti[nome] ?? catena.length, pagato: 0 };
    }
    for (const fila of Object.keys(CONFIG.file)) s.file[fila] = { pagato: 0 };
    s.secondarioMancano = null;
    s.cantieri = [];
    s.soldi = soloPerLaZona ? 20000 : CONFIG.miglioramenti.boscaioloSecondario[0].prezzo;
    if (soloPerLaZona) s.catasta = Math.max(s.catasta, 1000);
    s.tutorial = 3;
    const indirizzo = new URL(window.location.href);
    indirizzo.searchParams.delete('tuttocomprato');
    indirizzo.searchParams.delete('zona');
    window.history.replaceState(null, '', indirizzo);
    salva(s);
  }

  // Per le prove (?ricco): tutorial fatto, 20.000 monete in tasca, 500 legna in catasta e un po' di legna e carne sugli sportelli.
  // Poi ?ricco sparisce dall'indirizzo (le monete restano salvate: per tornare a una partita normale si ricomincia con ?reset).
  partiRicco() {
    const s = this.stato;
    s.tutorial = 3;
    s.soldi = Math.max(s.soldi, 20000);
    s.catasta = Math.max(s.catasta, 500);
    s.sportelli.legna += 200;
    s.sportelli.carne += 60;
    togliDallIndirizzo('ricco');
    salva(s);
  }

  // ---------------- MENTRE SI ERA VIA ----------------

  // All'avvio: la base ha lavorato per il tempo in cui si era via (vedi offline.js). Le monete guadagnate non sono
  // ancora date: aspettano nel salvataggio ("bentornato") finché non si preme "Raccogli" (vedi apriBentornato).
  // Durante il tutorial e sotto i "minimoMinuti" non succede niente; oltre le "massimoOre" non si conta più.
  // minutiFinti: da ?offline=N nell'indirizzo, per provare senza aspettare (poi sparisce dall'indirizzo)
  lavoroMentreVia(minutiFinti) {
    const s = this.stato;
    const adesso = Date.now();
    if (minutiFinti !== null) {
      const indirizzo = new URL(window.location.href);
      indirizzo.searchParams.delete('offline');
      window.history.replaceState(null, '', indirizzo);
    }
    const via = secondiDiAssenza(s, adesso, minutiFinti);
    const massimo = CONFIG.offline.massimoOre * 3600;
    // l'ora salvata non torna mai indietro (se l'orologio del telefono va indietro non si guadagna due volte
    // lo stesso tempo), ma non resta nemmeno più avanti di "massimoOre" rispetto a adesso
    s.orologio = Math.min(Math.max(Number(s.orologio) || 0, adesso), adesso + massimo * 1000);
    // i cantieri vanno avanti anche a gioco chiuso: quelli finiti nel frattempo sono già comprati (vedi ripristinaMiglioramenti)
    s.cantieri = s.cantieri.filter((cantiere) => {
      cantiere.rimasto -= Math.min(via, massimo);
      if (cantiere.rimasto > 0) return true;
      const catena = catenaDelCerchio(s, cantiere.cerchio);
      if (catena) s.miglioramenti[catena].comprati += 1;
      return false;
    });
    if (s.tutorial < 3 || via < CONFIG.offline.minimoMinuti * 60) return;
    const secondi = Math.min(via, massimo);
    const fatto = lavoroOffline(s, secondi);
    if (fatto.legnaPortata > 0 || fatto.monete > 0) {
      // se c'erano già guadagni non raccolti (la pagina è stata chiusa prima di "Raccogli"), si sommano
      const prima = s.bentornato ?? { secondi: 0, legna: 0, monete: 0 };
      s.bentornato = { secondi: prima.secondi + secondi, legna: prima.legna + fatto.legnaPortata, monete: prima.monete + fatto.monete };
    }
    salva(s); // subito: ricaricando la pagina lo stesso tempo non deve contare di nuovo
  }

  // La schermata "Bentornato!": premendo "Raccogli" le monete guadagnate volano nel cerchio delle monete
  apriBentornato() {
    const guadagno = this.stato.bentornato;
    this.joystick.spegni();
    // la prima volta la schermata spiega anche come funziona (avviso "ritornoAssenza")
    const spiegazione = this.avvisi.consuma('ritornoAssenza')?.testo ?? null;
    this.schermate.mostraBentornato(guadagno, () => {
      this.joystick.attivo = true;
      this.stato.bentornato = null;
      this.versaMonete(guadagno.monete);
      this.salvaOra();
    }, spiegazione);
  }

  // Le monete cadono dall'alto nel cerchio delle monete, in qualche mucchietto
  versaMonete(totale) {
    if (totale <= 0) return;
    const pila = this.soldi;
    const mucchietti = Math.min(10, Math.max(1, Math.ceil(totale / 50)));
    let rimasti = totale;
    for (let i = 0; i < mucchietti; i++) {
      const parte = i === mucchietti - 1 ? rimasti : Math.floor(totale / mucchietti);
      rimasti -= parte;
      this.inVolo.soldi += parte;
      const partenza = pila.posizione.clone().add(new THREE.Vector3((Math.random() - 0.5) * 3, 5, (Math.random() - 0.5) * 2));
      this.effetti.lancia('soldi', partenza, pila, 0.2 + i * 0.12, () => {
        this.inVolo.soldi -= parte;
        pila.aggiungi(parte);
        suoni.suona('monete');
        this.effetti.scintille(pila.posizione.x, 0.4, pila.posizione.z, 0xffe066, 5);
      }, { durata: 0.6, altezza: 0.6 });
    }
    this.effetti.testo(pila.posizione.x, 2.4, pila.posizione.z, `+${totale}`, 'buono', 'moneta');
  }

  // Durante una corsa la base non si vede, ma il boscaiolo secondario continua i suoi giri
  lavoraDuranteLaCorsa(dt) {
    this.secondario?.avanza(dt, false);
    this.avanzaGiornata(dt);
    this.personale.aggiorna(dt);
    for (const voce of [...this.cantieri]) {
      voce.cantiere.passa(dt); // anche i lavori vanno avanti, alla stessa velocità
      if (voce.cantiere.finito && !voce.fase) this.finisceInCorsa(voce);
    }
  }

  // ---------------- LA GIORNATA (Gruppo 8) ----------------

  // Il tempo della giornata scorre (non durante il tutorial); a fine giornata si pagano i lavoratori e compare lo schermo nero
  avanzaGiornata(dt) {
    if (!this.tutorial.finito || this.muraCadute) return;
    if (this.giornata.avanza(dt)) this.fineGiornata();
  }

  // Fine della giornata: la paga (vedi personale.js) e lo schermo nero con "Giorno N". Se si è in corsa lo schermo nero
  // compare al ritorno nella base (la paga è già stata data).
  fineGiornata() {
    const paga = this.personale?.pagaFineGiornata() ?? 0;
    this.personale?.nuovaGiornata();
    this.riposo?.nuovaGiornata(); // si svegliano tutti
    this.salvaOra();
    const dati = { giorno: this.giornata.giorno, paga: paga + (this.giornoInSospeso?.paga ?? 0) };
    if (this.attiva) this.mostraGiorno(dati);
    else this.giornoInSospeso = dati;
  }

  // Lo schermo nero con "Giorno N" e (se c'è stata) la paga. Il gioco continua sotto, solo il boscaiolo sta fermo.
  mostraGiorno({ giorno, paga }) {
    this.schermoNero = true;
    this.joystick.spegni();
    this.schermate.mostraGiorno(giorno, paga > 0 ? `Paga: -${paga} monete` : '', CONFIG.giornata.nero, () => {
      this.schermoNero = false;
      this.joystick.attivo = this.attiva;
    });
  }

  // L'etichetta del giorno sotto l'ingranaggio: c'è nella base, dopo il tutorial
  aggiornaHudGiornata() {
    const visibile = this.attiva && this.tutorial.finito;
    const pulsante = visibile && this.personale.ciSono; // il pulsante del personale c'è solo con almeno un lavoratore a pagamento
    // lampeggia da quando compare il suo avviso a quando viene toccato la prima volta (vedi personaleToccato)
    const lampeggia = pulsante && this.avvisi.visto('personale') && !this.avvisi.visto(PULSANTE_TOCCATO);
    if (visibile !== this.hudGiornoVisibile || pulsante !== this.hudPulsante || lampeggia !== this.hudLampeggia) {
      this.hudLampeggia = lampeggia;
      this.hudGiornoVisibile = visibile;
      this.hudPulsante = pulsante;
      this.schermate.mostraPersonaleHud(visibile, pulsante, lampeggia);
    }
    if (visibile) this.schermate.aggiornaGiorno(this.giornata.giorno, this.giornata.frazione);
  }

  // Il pulsante del personale è stato toccato: smette di lampeggiare per sempre (si ricorda insieme agli avvisi visti, così resta
  // anche ricominciando dopo la caduta delle mura)
  personaleToccato() {
    if (this.avvisi.visto(PULSANTE_TOCCATO)) return;
    this.avvisi.segna(PULSANTE_TOCCATO);
    this.salvaOra();
    this.aggiornaHudGiornata();
  }

  // Un cantiere finisce mentre si corre: il miglioramento diventa effettivo subito (dati e disegno, senza animazione, senza suoni
  // né telecamera: la base non si vede) e il cantiere aspetta in finitiInCorsa; al ritorno lo svelamento si vede una volta sola
  // (vedi riprendiCantieri).
  finisceInCorsa(voce) {
    this.cantieri.splice(this.cantieri.indexOf(voce), 1);
    this.finitiInCorsa.push(voce.cantiere);
    this.cerchi[voce.cerchio].finisciCantiere();
    this.completaMiglioramento(voce.cerchio, { silenzioso: true });
  }

  // Si torna nella base: ogni cantiere ancora in corso mostra subito le fasi che la barra ha raggiunto (altrimenti scatterebbero
  // tutte insieme) e quelli finiti durante la corsa vengono svelati, con un solo giro di telecamera: una tappa per cantiere.
  riprendiCantieri() {
    for (const voce of this.cantieri) voce.cantiere.riallinea();
    const finiti = this.finitiInCorsa;
    this.finitiInCorsa = [];
    if (finiti.length === 0) return;
    const tappe = finiti.map((cantiere) => {
      cantiere.riallinea();
      const azione = () => {
        cantiere.svela();
        this.svelamenti.push(cantiere);
        this.suonoFineLavori();
      };
      return { punto: cantiere.centro.clone(), zoom: this.zoomCantiere(cantiere), sempre: true, sosta: DURATA_SVELAMENTO_MASSIMA + 0.2, punti: cantiere.punti, azione, senzaTesto: true };
    });
    this.regia = { tappe, indice: 0, tempo: 0, nome: 'Cantiere' };
    // se intanto è finita la giornata, i teli aspettano che lo schermo nero se ne sia andato
    if (this.giornoInSospeso) this.regia.tempo = -(CONFIG.giornata.nero.entrata + CONFIG.giornata.nero.fermo);
  }

  // Il bottino della corsa vinta finisce nella catasta (la legna) e sul tavolo dello sportello CARNE (la carne),
  // e viene salvato subito.
  // La prima corsa del tutorial si completa solo vincendo, e porta a casa almeno "legnaPrimaCorsa" legna
  // (se ne serve, si aggiunge un bonus). Restituisce il bonus, da mostrare nella schermata di fine corsa.
  aggiungiBottino(legna, carne) {
    const bonus = this.tutorial.passo === 0 ? Math.max(0, CONFIG.tutorial.legnaPrimaCorsa - legna) : 0;
    // la catasta non ha limite
    this.catasta.aggiungi(legna + bonus);
    this.sportelli.carne.aggiungi(carne);
    this.ultimoBottino = { legna: legna + bonus, carne };
    this.completaTutorial('corsa');
    this.salvaOra();
    return bonus;
  }

  // Sta per partire una corsa: dice se è la prima (tutorial: niente orso né porte tutte rosse) e quale orso aspetta alla fine
  // (livello, oppure null se è ancora lontano: dopo che è stato sconfitto salta da 3 a 5 corse; ogni corsa iniziata ne conta una)
  preparaCorsa() {
    const opzioni = this.opzioniCorsa();
    if (!opzioni.primaCorsa && this.stato.orso.corseMancanti > 0) this.stato.orso.corseMancanti--;
    this.salvaOra();
    return opzioni;
  }

  // Come sarà la prossima corsa, senza cambiare niente (serve a prepararla in anticipo: vedi alVicinoAlCancello)
  opzioniCorsa() {
    const primaCorsa = this.tutorial.passo === 0;
    const o = this.stato.orso;
    return { primaCorsa, orso: primaCorsa || o.corseMancanti > 0 ? null : o.livello };
  }

  // Finita una corsa: se l'orso è stato sconfitto sale di livello e sparisce per un numero di corse a caso (3-5);
  // se ha vinto lui, resta lo stesso livello e alla corsa dopo c'è di nuovo
  registraOrso(risultato) {
    if (!risultato.vinto || !risultato.orsoSconfitto) return;
    const [da, a] = CONFIG.orso.corseSaltate;
    this.stato.orso.livello = risultato.livelloOrso + 1;
    this.stato.orso.corseMancanti = da + Math.floor(Math.random() * (a - da + 1));
    this.salvaOra();
  }

  // Si entra nella segheria (all'avvio o dopo una corsa)
  entra() {
    this.chiudiRegia();
    if (this.lupoGigante.vivo && !this.muraCadute) suoni.impostaPaura(true); // il lupo gigante c'è ancora: torna la musica inquietante
    this.attiva = true;
    this.giocatore.riposiziona();
    for (const cancello of Object.values(this.cancelli)) cancello.azzera();
    this.ambiente.reimpostaTelecamera();
    this.ambiente.segui(this.giocatore.posizione, 0);
    this.joystick.attivo = true;
    this.schermate.mostraSegheria(!this.haCamminato);
    this.schermate.aggiornaMura(this.mura.ratio);
    this.riprendiCantieri();
    // la giornata è finita durante la corsa: adesso compare lo schermo nero
    if (this.giornoInSospeso) {
      this.mostraGiorno(this.giornoInSospeso);
      this.giornoInSospeso = null;
    }
    // Mostra cosa è arrivato dalla corsa
    if (this.ultimoBottino) {
      const { legna, carne } = this.ultimoBottino;
      if (legna > 0) this.effetti.testo(MAPPA.catasta.x, 2.6, MAPPA.catasta.z, `+${legna} legna`, 'buono');
      const tavolo = this.sportelli.carne.zona;
      if (carne > 0) this.effetti.testo(tavolo.x, 2, tavolo.z, `+${carne} carne`, 'buono');
      this.effetti.sbuffo(MAPPA.catasta.x, 1, MAPPA.catasta.z, 0xb07a45, 16, 3);
      this.ultimoBottino = null;
    }
    // Guadagni di quando si era via, da raccogliere (mai durante il tutorial)
    if (this.stato.bentornato && this.tutorial.finito) this.apriBentornato();
  }

  // Si esce dalla segheria (parte una corsa)
  esci() {
    this.vicinoAlCancello = false;
    this.tutorial.nascondi();
    suoni.impostaPaura(false); // durante la corsa c'è la musica della corsa
    this.attiva = false;
    this.aggiornaHudGiornata();
    this.joystick.spegni();
    this.stato.corseFatte += 1;
    this.salvaOra();
  }

  // ---------------- LUPI (restano sempre fuori dalle mura) ----------------

  // Tutti i lupi della base, nascosti finché non arrivano: LUPI_NORMALI lupi normali e un lupo gigante
  creaLupiBase() {
    const lupi = [];
    for (let i = 0; i < LUPI_NORMALI; i++) lupi.push(this.creaLupoBase(false));
    lupi.push(this.creaLupoBase(true));
    return lupi;
  }

  // Un lupo. gigante: grande il doppio, con il pelo più scuro, gli occhi gialli e la barra della vita grande
  creaLupoBase(gigante) {
    const G = CONFIG.lupoGigante;
    const modello = creaLupo({ gigante });
    const { gruppo } = modello;
    gruppo.scale.setScalar(SCALA_LUPO * (gigante ? G.grandezza : 1));
    gruppo.rotation.y = Math.PI;
    gruppo.visible = false;
    // ogni lupo ha i suoi materiali (copie di quelli del modello), così può lampeggiare da solo quando viene colpito
    const materiali = new Map();
    gruppo.traverse((parte) => {
      if (!parte.isMesh) return;
      if (!materiali.has(parte.material)) materiali.set(parte.material, parte.material.clone());
      parte.material = materiali.get(parte.material);
    });
    const barra = gigante ? creaBarraGigante() : creaBarra(0.8, 5, 1.45);
    gruppo.add(barra.gruppo);
    this.radice.add(gruppo);
    const vita = gigante ? G.vita : CONFIG.segheria.hpLupo;
    return {
      gigante, x: 0, z: 0, vita, hp: vita, vivo: false, obiettivo: null,
      dannoAscia: gigante ? G.dannoAscia : CONFIG.segheria.dannoAscia, // punti tolti da un colpo d'ascia (boscaiolo o cacciatore)
      ingombro: gigante ? 0.8 : 0,            // quanto è più grosso di un lupo normale (per colpirlo e per stare fuori dalle mura)
      gruppo, modello, barra, flash: 0, lampo: 0, materiali: [...materiali.values()],
      angolo: Math.PI, // verso dove guarda (si gira dolcemente verso dove corre)
      generazione: 0, // cresce ogni volta che il lupo ricompare (così le frecce non inseguono il lupo "nuovo")
    };
  }

  // Un lupo esce dalla foresta nel punto (x, z) e va verso le mura.
  // fronte: da quale fronte arriva (per contarli); debole: lupo debole (meno vita); velocita: parte della velocità piena
  sveglia(lupo, x, z, { fronte = null, debole = false, velocita = 1 } = {}) {
    lupo.fronte = fronte;
    lupo.debole = debole;
    lupo.velocita = velocita;
    lupo.vita = lupo.gigante ? CONFIG.lupoGigante.vita : debole ? CONFIG.segheria.lupiDeboli.vita : CONFIG.segheria.hpLupo;
    lupo.vivo = true;
    lupo.inFuga = false;
    lupo.generazione += 1;
    lupo.hp = lupo.vita;
    lupo.flash = 0;
    lupo.lampo = 0;
    lupo.x = x;
    lupo.z = z;
    lupo.obiettivo = this.bersaglioVicino(lupo);
    lupo.angolo = Math.atan2(-(lupo.obiettivo.x - x), -(lupo.obiettivo.z - z)); // esce già girato verso le mura
    lupo.gruppo.visible = true;
    lupo.barra.gruppo.visible = true;
    lupo.gruppo.position.set(x, 0, z);
    lupo.barra.aggiorna(lupo);
  }

  // Un punto a caso della foresta da cui escono i lupi: lato -1 = a sinistra della base, 1 = a destra, 0 = ovunque
  partenzaLupi(lato) {
    const partenze = PARTENZE_LUPI.filter((p) => lato === 0 || Math.sign(p.x) === lato);
    const { x, z } = partenze[Math.floor(Math.random() * partenze.length)];
    // con la zona segheria (o mentre si stanno togliendo i teli) a destra escono 12 metri più in là
    const spostati = MAPPA.zona.aperta || this.cantieri.some((voce) => voce.cantiere.tipo === 'zona' && voce.fase);
    return { x: x > 0 && spostati ? x + LARGHEZZA_ZONA : x, z };
  }

  // Arriva un gruppo di "quanti" lupi dallo stesso punto della foresta, un po' sparsi.
  // fronte: il nome del fronte (deboli, sinistra o destra); opzioni: come in sveglia
  arrivaGruppo(quanti, fronte, opzioni = {}) {
    const partenza = this.partenzaLupi(this.fronti[fronte].lato);
    const lupi = this.lupiBase.filter((lupo) => !lupo.vivo && !lupo.inFuga && !lupo.gigante).slice(0, quanti);
    lupi.forEach((lupo, i) => {
      const angolo = (i / lupi.length) * Math.PI * 2 + Math.random();
      const distanza = lupi.length > 1 ? 1.1 : 0;
      this.sveglia(lupo, partenza.x + Math.cos(angolo) * distanza, partenza.z + Math.sin(angolo) * distanza, { fronte, ...opzioni });
    });
    if (lupi.length > 0 && !this.bancoAperto) this.apriBanco();
  }

  // Quanti lupi vivi sono arrivati da questo fronte
  lupiDelFronte(nome) {
    return this.lupiBase.filter((lupo) => lupo.vivo && lupo.fronte === nome).length;
  }

  // Quali fronti sono aperti: i lupi deboli dopo le mura di pietra, ogni lato dopo la sua torretta
  frontiAperti() {
    const torri = this.livelli.torretta;
    return { deboli: this.livelli.mura >= 1, sinistra: torri >= 1, destra: torri >= 2 };
  }

  // Per le prove (?lupi=N): se i lupi normali vivi sono meno di N ne arrivano altri, da punti a caso della foresta
  tieniLupiDiProva() {
    let vivi = this.lupiBase.filter((lupo) => lupo.vivo && !lupo.gigante).length;
    for (const lupo of this.lupiBase) {
      if (vivi >= this.provaLupi) break;
      if (lupo.vivo || lupo.inFuga || lupo.gigante) continue;
      const partenza = this.partenzaLupi(0);
      this.sveglia(lupo, partenza.x + (Math.random() - 0.5) * 2, partenza.z + (Math.random() - 0.5) * 2);
      vivi += 1;
    }
  }

  // Un lupo debole e lento, da un punto qualsiasi della foresta (se non ce ne sono già abbastanza).
  // Restituisce fra quanti secondi arriva il prossimo.
  arrivaDebole() {
    const D = CONFIG.segheria.lupiDeboli;
    if (this.lupiDelFronte('deboli') < D.insieme) this.arrivaGruppo(1, 'deboli', { debole: true, velocita: D.velocita });
    return D.intervalloMinimo + Math.random() * (D.intervalloMassimo - D.intervalloMinimo);
  }

  // Un gruppo di lupi normali da un lato. Più il lato è aperto da tanto, più i lupi sono numerosi e veloci
  // (nei primi "calmaIniziale" secondi sono più lenti e più radi). Restituisce fra quanti secondi arriva il prossimo gruppo.
  arrivaDalLato(nome, fronte) {
    const cfg = CONFIG.segheria;
    const calma = THREE.MathUtils.clamp(fronte.tempo / cfg.calmaIniziale, 0, 1);
    const massimi = Math.min(cfg.lupiInsiemeMassimo, cfg.lupiInsiemeInizio + Math.floor(fronte.tempo / cfg.unLupoInPiuOgni));
    const posto = massimi - this.lupiDelFronte(nome);
    if (posto > 0) {
      this.arrivaGruppo(Math.min(this.grandezzaGruppo(fronte.tempo), posto), nome, { velocita: THREE.MathUtils.lerp(cfg.velocitaLupiInizio, 1, calma) });
    }
    const intervallo = cfg.intervalloLupiMinimo + Math.random() * (cfg.intervalloLupiMassimo - cfg.intervalloLupiMinimo);
    return intervallo * THREE.MathUtils.lerp(cfg.intervalloLupiInizio, 1, calma);
  }

  // Quanti lupi nel prossimo gruppo: all'inizio 1 o 2, poi pian piano 3 o 4 (tempo: da quanto è aperto il lato)
  grandezzaGruppo(tempo) {
    const cfg = CONFIG.segheria;
    const crescita = THREE.MathUtils.clamp(tempo / cfg.gruppiCresconoIn, 0, 1);
    const media = THREE.MathUtils.lerp(cfg.lupiPerGruppoInizio, cfg.lupiPerGruppoFine, crescita);
    return THREE.MathUtils.clamp(Math.round(media + Math.random() - 0.5), 1, 4);
  }

  // Arriva il lupo gigante, con la scritta sullo schermo
  // (arriva da un lato già aperto: solo da sinistra finché non c'è la torretta di destra)
  // La telecamera va dolcemente su di lui (se non si vede già bene) mentre il boscaiolo resta fermo; lui si ferma e ulula
  // con la testa al cielo; quando la telecamera è arrivata compare la scritta e si sente l'ululato; poi la telecamera
  // torna sul boscaiolo e il lupo si muove verso le mura.
  arrivaGigante() {
    const G = CONFIG.lupoGigante;
    const gigante = this.lupoGigante;
    const partenza = this.partenzaLupi(this.frontiAperti().destra ? 0 : -1);
    this.sveglia(gigante, partenza.x, partenza.z, { fronte: 'gigante' });
    for (const lupo of this.lupiBase) if (lupo.vivo && !lupo.gigante) this.scappa(lupo);
    this.effetti.sbuffo(partenza.x, 0.5, partenza.z, 0xf4f8ff, 20, 4);
    const punto = new THREE.Vector3(partenza.x, 0, partenza.z);
    const conTelecamera = !this.visibile(punto); // se si vede già bene la telecamera non si muove
    const viaggio = conTelecamera ? CONFIG.regia.viaggio : 0;
    if (conTelecamera) {
      this.regia = { tappe: [{ punto, azione: () => {}, zoom: G.zoomTelecamera, sempre: false, sosta: G.sostaTelecamera, punti: [punto], senzaTesto: true }], indice: 0, tempo: 0, nome: 'Lupo gigante' };
    }
    this.dannoGigante = 0;
    gigante.prossimoMorso = 0.4;
    suoni.impostaPaura(true); // la musica normale sfuma e parte quella inquietante
    gigante.fermoPer = viaggio + G.ululato; // fermo (a ululare) finché la telecamera non ha finito di guardarlo
    gigante.modello.anim.ululato = 0;
    this.attesaAvvisoGigante = viaggio;
  }

  // Arriva il gigante e un lupo normale ha paura: scappa dritto nella foresta. Non è più "vivo" (nessuno lo colpisce più, non morde,
  // non lascia carne): lo muove aggiornaFuga finché sparisce tra gli abeti
  scappa(lupo) {
    lupo.vivo = false;
    lupo.inFuga = true;
    lupo.generazione += 1; // frecce e colpi già partiti lo mancano
    lupo.flash = 0;
    lupo.barra.gruppo.visible = false;
    for (const materiale of lupo.materiali) materiale.emissive?.setScalar(0);
    const distanza = Math.hypot(lupo.x, lupo.z) || 1;
    const fine = lupo.x > 0 && MAPPA.zona.aperta ? FUGA.fineZona : FUGA.fine;
    lupo.obiettivo = { x: (lupo.x / distanza) * fine, z: (lupo.z / distanza) * fine }; // via dal centro: non attraversa le mura
  }

  aggiornaFuga(lupo, dt) {
    const dx = lupo.obiettivo.x - lupo.x;
    const dz = lupo.obiettivo.z - lupo.z;
    const manca = Math.hypot(dx, dz);
    const passo = FUGA.velocita * dt;
    if (manca <= passo) {
      lupo.inFuga = false;
      lupo.gruppo.visible = false;
      lupo.gruppo.scale.setScalar(SCALA_LUPO);
      return;
    }
    lupo.x += (dx / manca) * passo;
    lupo.z += (dz / manca) * passo;
    this.animaLupo(lupo, dt, FUGA.velocita, false);
    lupo.gruppo.scale.setScalar(SCALA_LUPO * Math.min(1, manca / FUGA.svanisceIn)); // negli ultimi metri sparisce tra gli alberi
  }

  // Un palo a caso tra i più vicini al lupo: il lupo ci va davanti, dal lato esterno delle mura
  bersaglioVicino(lupo) {
    const vicini = [...this.mura.paliEsterni]
      .sort((a, b) => Math.hypot(a.position.x - lupo.x, a.position.z - lupo.z) - Math.hypot(b.position.x - lupo.x, b.position.z - lupo.z))
      .slice(0, 10);
    const palo = vicini[Math.floor(Math.random() * vicini.length)];
    return this.fuoriDalleMura(palo.position.x, palo.position.z, 0.8 + lupo.ingombro);
  }

  // Se il punto è dentro le mura (o ci è troppo vicino), lo sposta fuori dal lato più vicino
  fuoriDalleMura(x, z, margine) {
    const M = MAPPA.mura;
    const sx = M.sinistra - margine;
    const dx = M.destra + margine;
    const fo = M.fondo - margine;
    const fr = M.fronte + margine;
    if (x <= sx || x >= dx || z <= fo || z >= fr) return { x, z };
    const uscite = [
      { d: x - sx, x: sx, z },
      { d: dx - x, x: dx, z },
      { d: z - fo, x, z: fo },
      { d: fr - z, x, z: fr },
    ];
    return uscite.reduce((a, b) => (b.d < a.d ? b : a));
  }

  aggiornaLupi(dt) {
    const cfg = CONFIG.segheria;
    const G = CONFIG.lupoGigante;
    // Nessun lupo finché non ci sono le mura di pietra (e mentre è aperta la schermata di fine tutorial).
    // Poi pochi lupi deboli; ogni torretta apre un lato da cui arrivano lupi normali, sempre di più:
    // così la difficoltà cresce insieme alle difese.
    const aperti = this.inFesta ? {} : this.frontiAperti();
    // Finché c'è il lupo gigante non ne arrivano altri (e il conto dei fronti si ferma).
    for (const [nome, fronte] of Object.entries(this.fronti)) {
      if (!aperti[nome] || this.lupoGigante.vivo) continue;
      fronte.tempo += dt;
      fronte.prossimo -= dt;
      if (fronte.prossimo <= 0) fronte.prossimo = nome === 'deboli' ? this.arrivaDebole() : this.arrivaDalLato(nome, fronte);
    }
    // il lupo gigante, ogni 2-3 minuti dopo la prima torretta (uno solo alla volta: se c'è ancora, il prossimo aspetta)
    if (this.provaLupi > 0 && !this.inFesta && !this.lupoGigante.vivo) this.tieniLupiDiProva();
    if (aperti.sinistra || this.provaGigante) this.prossimoGigante -= dt;
    if (this.prossimoGigante <= 0) {
      if (this.lupoGigante.vivo) {
        this.prossimoGigante = G.ogniMinimo + Math.random() * (G.ogniMassimo - G.ogniMinimo);
      } else if (!this.regia && !this.inFesta) {
        // se la telecamera sta mostrando un acquisto, il lupo gigante aspetta che abbia finito
        this.arrivaGigante();
        this.prossimoGigante = G.ogniMinimo + Math.random() * (G.ogniMassimo - G.ogniMinimo);
      }
    }
    if (this.attesaAvvisoGigante !== null) {
      this.attesaAvvisoGigante -= dt;
      if (this.attesaAvvisoGigante <= 0) {
        this.attesaAvvisoGigante = null;
        this.schermate.mostraAvviso('Arriva il lupo gigante!', G.tempoAvviso);
        suoni.suona('ululato');
      }
    }

    const pos = this.giocatore.posizione;
    for (const lupo of this.lupiBase) {
      if (lupo.inFuga) this.aggiornaFuga(lupo, dt);
      if (!lupo.vivo) continue;
      lupo.flash = Math.max(0, lupo.flash - dt * 2.5);
      // appena colpito lampeggia di bianco: si accende e si spegne tre volte
      lupo.lampo = Math.max(0, lupo.lampo - dt);
      const acceso = lupo.lampo > 0 && Math.floor(lupo.lampo / 0.07) % 2 === 0;
      for (const materiale of lupo.materiali) materiale.emissive?.setScalar(acceso ? 0.85 : 0); // gli occhi del gigante (che brillano da soli) non lampeggiano
      const distanza = Math.hypot(pos.x - lupo.x, pos.z - lupo.z);
      const target = lupo.obiettivo;
      const versoX = (target.x - lupo.x) * 0.28;
      const versoZ = (target.z - lupo.z) * 0.28;
      const fermo = (lupo.fermoPer ?? 0) > 0; // il gigante appena arrivato si ferma a ululare
      if (fermo) lupo.fermoPer -= dt;
      const velocita = fermo ? 0 : cfg.velocitaLupo * lupo.velocita * (lupo.gigante ? G.velocita : 1);
      lupo.x += versoX * dt * velocita;
      lupo.z += versoZ * dt * velocita;
      // i lupi non passano le mura (nemmeno dai cancelli)
      const fuori = this.fuoriDalleMura(lupo.x, lupo.z, 0.6 + lupo.ingombro);
      lupo.x = fuori.x;
      lupo.z = fuori.z;
      const daMura = Math.hypot(lupo.x - target.x, lupo.z - target.z);
      const attacca = !fermo && daMura < 1.7 + lupo.ingombro;
      this.animaLupo(lupo, dt, Math.hypot(versoX, versoZ) * velocita, attacca, fermo);
      if (daMura < 1.1 + lupo.ingombro) lupo.obiettivo = this.bersaglioVicino(lupo); // passa a un palo lì vicino

      if (attacca) {
        // i lupi normali tolgono vita alle mura in continuazione; il gigante a ogni morso (vedi sotto)
        if (!lupo.gigante) this.mura.danneggia(cfg.dannoMura * dt);
        // ogni tanto un morso si vede: il palo trema, schegge e neve (il gigante morde più forte e più spesso)
        lupo.prossimoMorso = (lupo.prossimoMorso ?? Math.random()) - dt;
        if (lupo.prossimoMorso <= 0) {
          if (lupo.gigante) {
            const [minimo, massimo] = G.intervalloMorso;
            lupo.prossimoMorso = minimo + Math.random() * (massimo - minimo);
            this.mordeIlGigante();
          } else {
            lupo.prossimoMorso = 1.1 + Math.random() * 0.6;
          }
          this.mura.colpisci(lupo.x, lupo.z, lupo.gigante ? 1.6 : 1);
          suoni.suona(lupo.gigante ? 'morsoGigante' : 'morso');
        }
      }

      if (distanza < 1.4 + lupo.ingombro) {
        pos.x += (pos.x - lupo.x) * dt * 0.18;
        pos.z += (pos.z - lupo.z) * dt * 0.18;
      }

      if (distanza < 1.8 + lupo.ingombro && this.attaccoCooldown <= 0) this.attaccaLupi(true);
    }
  }

  // Come si muove un lupo: corre a balzi girato verso dove va (con la polvere di neve quando atterra);
  // quando è alle mura si gira verso di loro e le morde e graffia. Salta un po' quando viene colpito.
  animaLupo(lupo, dt, velocita, attacca, fermo = false) {
    let angoloVoluto = null;
    if (attacca) {
      // si gira verso il punto delle mura più vicino a lui
      const M = MAPPA.mura;
      const x = THREE.MathUtils.clamp(lupo.x, M.sinistra, M.destra);
      const z = THREE.MathUtils.clamp(lupo.z, M.fondo, M.fronte);
      angoloVoluto = Math.atan2(-(x - lupo.x), -(z - lupo.z));
      animaMorso(lupo.modello, dt);
    } else {
      let atterra;
      if (lupo.gigante && fermo) {
        animaUlulato(lupo.modello, dt); // testa al cielo, bocca aperta
        atterra = false;
      } else if (lupo.gigante) {
        atterra = animaPassoPesante(lupo.modello, dt, velocita); // cammina pesante e minaccioso
        if (atterra) suoni.suona('passoGigante');
      } else {
        atterra = animaGaloppo(lupo.modello, dt, 8 + velocita * 1.5, Math.min(1, velocita / 1.2));
      }
      if (atterra) {
        // quando atterra: un po' di neve e un'impronta di zampa, una a destra e una a sinistra
        this.effetti.polvere(lupo.x, lupo.z, lupo.gigante ? 5 : 3, lupo.gigante ? 2.6 : 1.2);
        const scala = lupo.gruppo.scale.x;
        lupo.passi = (lupo.passi ?? 0) + 1;
        const fianco = (lupo.passi % 2 ? 0.12 : -0.12) * scala;
        this.effetti.orma(lupo.x + Math.cos(lupo.angolo) * fianco, lupo.z - Math.sin(lupo.angolo) * fianco, lupo.angolo, scala);
      }
      if (velocita > 0.05) angoloVoluto = Math.atan2(-(lupo.obiettivo.x - lupo.x), -(lupo.obiettivo.z - lupo.z));
    }
    if (angoloVoluto !== null) {
      const differenza = Math.atan2(Math.sin(angoloVoluto - lupo.angolo), Math.cos(angoloVoluto - lupo.angolo));
      lupo.angolo += differenza * Math.min(1, dt * 6);
    }
    lupo.gruppo.position.set(lupo.x, lupo.flash * 0.5, lupo.z);
    lupo.gruppo.rotation.y = lupo.angolo;
    lupo.barra.gruppo.rotation.y = Math.PI - lupo.angolo; // la barra resta sempre dritta verso la telecamera
  }

  attaccaLupi(auto = false) {
    if (this.attaccoCooldown > 0 || !this.attiva || this.avvisi.attivo) return;
    const pos = this.giocatore.posizione;
    const distanza = (lupo) => Math.hypot(pos.x - lupo.x, pos.z - lupo.z) - lupo.ingombro;
    const obiettivo = this.lupiBase
      .filter((lupo) => lupo.vivo)
      .sort((a, b) => distanza(a) - distanza(b))
      .find((lupo) => distanza(lupo) < CONFIG.segheria.raggioAttaccoLupo + (auto ? 0.4 : 0));

    if (!obiettivo) return;
    this.giocatore.colpisciAscia(obiettivo.x, obiettivo.z);
    this.attaccoCooldown = CONFIG.segheria.attaccoCooldown;
    // il boscaiolo prima carica l'ascia: il lupo viene colpito quando la lama cala
    this.colpoInArrivo = { lupo: obiettivo, generazione: obiettivo.generazione, tempo: COLPO.durata * COLPO.impatto };
  }

  // Conta il tempo del colpo d'ascia in arrivo; se il lupo è ancora lì (vivo e non già ricomparso) viene colpito
  aggiornaColpo(dt) {
    if (!this.colpoInArrivo) return;
    this.colpoInArrivo.tempo -= dt;
    if (this.colpoInArrivo.tempo > 0) return;
    const { lupo, generazione } = this.colpoInArrivo;
    if (lupo.vivo && lupo.generazione === generazione) this.colpisciLupo(lupo, lupo.dannoAscia, 'ascia');
    this.colpoInArrivo = null;
  }

  // Un colpo a un lupo (ascia del boscaiolo, freccia di un arciere o ascia del cacciatore):
  // lampeggia e perde "danno" tacche di vita; a zero muore e lascia la carne a terra.
  // arma: 'ascia' o 'freccia' (ognuna con il suo suono quando colpisce)
  colpisciLupo(lupo, danno = 1, arma = 'freccia') {
    if (!lupo.vivo) return;
    lupo.hp -= danno;
    if (arma === 'ascia') suoni.suona('ascia');
    lupo.flash = lupo.gigante ? 0.2 : 0.5; // il gigante è pesante: salta poco
    lupo.lampo = 0.42;
    lupo.gruppo.position.x += 0.14;
    lupo.gruppo.position.z += 0.1;
    const altezza = lupo.gigante ? 2.8 : 1.6;
    this.effetti.testo(lupo.x, altezza, lupo.z, `-${danno}`, 'cattivo');
    // scintille del colpo e qualche ciuffo di pelo
    const punto = lupo.gigante ? 1.2 : 0.6;
    this.effetti.scintille(lupo.x, punto, lupo.z, 0xfff3b0, 5, 2);
    this.effetti.sbuffo(lupo.x, punto, lupo.z, lupo.gigante ? 0x2b3245 : 0x4d5b7c, 3, 2);
    lupo.barra.aggiorna(lupo);

    if (lupo.hp <= 0) {
      if (lupo.gigante) suoni.impostaPaura(false); // sfuma la musica inquietante e torna quella normale
      suoni.suona('lupoMuore');
      lupo.vivo = false;
      lupo.gruppo.visible = false;
      lupo.barra.gruppo.visible = false;
      const cfg = CONFIG.segheria;
      const carne = lupo.gigante
        ? CONFIG.lupoGigante.carne
        : cfg.carneLupoMinima + Math.floor(Math.random() * (cfg.carneLupoMassima - cfg.carneLupoMinima + 1));
      this.lasciaCarne(lupo.x, lupo.z, carne, lupo.gigante ? CONFIG.lupoGigante.pezziCarne : 1);
      this.effetti.testo(lupo.x, altezza + 0.2, lupo.z, `+${carne} carne`, 'buono');
    }
  }

  // La carne di un lupo morto resta a terra: "unita" unità divise in "pezzi" pezzi sparsi intorno (sempre fuori dalle mura)
  lasciaCarne(x, z, unita, pezzi = 1) {
    for (let i = 0; i < pezzi; i++) {
      const quantita = Math.floor(unita / pezzi) + (i < unita % pezzi ? 1 : 0);
      const angolo = (i / pezzi) * Math.PI * 2;
      const distanza = pezzi > 1 ? 0.6 + (i % 2) * 0.5 : 0;
      const punto = this.fuoriDalleMura(x + Math.cos(angolo) * distanza, z + Math.sin(angolo) * distanza, 0.6);
      const mesh = creaCarne();
      mesh.position.set(punto.x, 0.35, punto.z);
      mesh.rotation.y = angolo;
      mesh.scale.setScalar(0.8);
      this.radice.add(mesh);
      this.carneCadute.push({ mesh, x: punto.x, z: punto.z, preso: false, quantita });
    }
  }

  // ---------------- MIGLIORAMENTI ----------------

  // Il prossimo passo da comprare di una fila: il primo il cui livello non è ancora stato comprato
  // (i passi già fatti, ad esempio nei salvataggi vecchi, si saltano). Fila finita = numero dei passi.
  prossimoPasso(fila) {
    const passi = CONFIG.file[fila];
    const i = passi.findIndex(([catena, indice]) => this.livelli[catena] <= indice);
    return i < 0 ? passi.length : i;
  }

  // Quali cerchi si vedono. I due cerchi ECONOMIA compaiono insieme quando c'è il banco del cacciatore
  // (con le mura di pietra) e vanno avanti a coppie: un cerchio al passo N si vede solo quando anche
  // l'altro ha comprato i suoi passi prima di N (dopo il secondo passo: quando sono stati assunti tutti e quattro).
  // Il pavimento compare quando sono stati assunti tutti i lavoratori base.
  // subito: all'avvio, senza l'animazione del cerchio che compare
  aggiornaVisibilita(subito) {
    // Il primo cerchio in assoluto dopo il tutorial è il venditore della legna (gratuito): finché non è comprato
    // tutti gli altri cerchi restano nascosti. Compare dopo la festa di fine tutorial (e dopo i lavori delle mura di pietra).
    const dopoTutorial = this.tutorial.finito && !this.festaDopoLaRegia && !this.inFesta;
    this.cerchi.legna.nascondi(!dopoTutorial, subito);
    const attesaVenditore = this.tutorial.finito && this.livelli.venditoreLegna === 0;
    // mentre si costruisce la zona segheria le mura cambiano forma: DIFESA aspetta (e viceversa, vedi sotto)
    const lavori = (nome) => this.cantieri.some((voce) => voce.cerchio === nome);
    this.cerchi.difesa.nascondi(attesaVenditore || lavori('zona'), subito);
    for (const fila of CERCHI_ECONOMIA) {
      const passo = Math.min(this.cerchi[fila].comprati, PASSI_INSIEME);
      const coppiaPronta = CERCHI_ECONOMIA.every((altra) => this.cerchi[altra].comprati >= passo);
      this.cerchi[fila].nascondi(!this.bancoAperto || !coppiaPronta || attesaVenditore, subito);
    }
    // il boscaiolo secondario (anche lui della fila ECONOMIA) è l'ultimo acquisto: compare quando tutte le altre
    // file sono finite (potenziamenti compresi) ed è stato comprato il pavimento
    const altreFileFinite = Object.keys(CONFIG.file)
      .filter((fila) => fila !== 'secondario' && fila !== 'zona') // la zona segheria non serve per il secondario
      .every((fila) => this.cerchi[fila].comprati >= CONFIG.file[fila].length);
    const pavimentoComprato = Object.keys(PAVIMENTI).every((nome) => this.livelli[nome] > 0);
    this.cerchi.secondario.nascondi(!altreFileFinite || !pavimentoComprato, subito);
    // Gruppo 9: "Espandi" compare con le quattro torrette, l'aiutante, il venditore della carne e i due cacciatori; dopo, uno alla
    // volta, i cerchi della segheria e della falegnameria
    const l = this.livelli;
    const espandi = l.torretta >= MAPPA.torri.length && l.aiutante > 0 && l.venditore > 0 && l.secondoCacciatore > 0;
    this.cerchi.zona.nascondi(!this.laboratorio && (!espandi || attesaVenditore || lavori('difesa')), subito);
    const tuttiAssunti = LAVORATORI_BASE.every((nome) => this.livelli[nome] > 0);
    for (const nome of Object.keys(PAVIMENTI)) this.cerchi[nome].nascondi(!tuttiAssunti || this.livelli[nome] > 0, subito);
  }

  // Compare il banco del cacciatore con la sua costruzione (se è fuori dallo schermo la telecamera va a
  // vederlo, come per i miglioramenti). Di solito succede con le mura di pietra (vedi tappeDelMiglioramento);
  // se nel frattempo arrivano i lupi e il banco non c'è ancora, compare in quel momento.
  apriBanco() {
    this.bancoAperto = true;
    const punto = MAPPA.bancoCacciatore;
    const azione = () => this.banco.mostra(true);
    if (this.regia || this.inFesta || this.visibile(punto)) {
      azione();
      return;
    }
    const tappa = { punto: punto.clone(), azione, zoom: 0.8, sempre: false, sosta: CONFIG.regia.sosta, punti: [punto] };
    this.regia = { tappe: [tappa], indice: 0, tempo: 0, nome: 'Banco del cacciatore' };
  }

  // Il boscaiolo sta sul cerchio: le monete volano dentro un po' alla volta
  gestisceMiglioramenti(pos, dt) {
    for (const [nome, cerchio] of Object.entries(this.cerchi)) {
      cerchio.aggiorna(dt);
      if (this.regia || !cerchio.contiene(pos)) continue;
      // il cerchio gratuito (il venditore della legna) si riempie con il tempo passato sopra
      if (cerchio.livello?.gratis) {
        if (cerchio.riempiGratis(dt)) this.pagatoMiglioramento(nome);
        continue;
      }
      // Gruppo 9: alcuni miglioramenti costano anche assi: partono da sole dalla pila
      const assi = this.laboratorio ? cerchio.prossimaRataAssi(this.laboratorio.assi, dt) : 0;
      if (assi > 0) {
        const pila = this.laboratorio.cimaAssi();
        this.laboratorio.togliAssi(assi);
        this.effetti.lancia('asse', pila, cerchio, 0, () => {
          suoni.suona('legnaDeposito');
          if (cerchio.riceviAssi(assi)) this.pagatoMiglioramento(nome);
        }, { durata: 0.7, altezza: 3, scala: 0.7, sbuffo: false });
      }
      const rata = cerchio.prossimaRata(this.stato.soldi, dt);
      if (rata <= 0) continue;
      this.stato.soldi -= rata;
      // una goccia di monete entra nel cerchio (una alla volta)
      suoni.suona('pagamento');
      const partenza = this.giocatore.cimaSchiena(new THREE.Vector3(), 'monete'); // le monete partono dalla pila sulla schiena
      this.effetti.lancia('soldi', partenza, cerchio, 0, () => {
        if (cerchio.riceviRata(rata)) this.pagatoMiglioramento(nome);
      }, { durata: 0.35, altezza: 1.2, scala: 0.8, sbuffo: false });
    }
  }

  // ---------------- CANTIERI ----------------

  // Un livello è pagato tutto. Se migliora una COSTRUZIONE (mura, riparazione, torrette, pavimento: ha "cantiere" in CONFIG)
  // parte il cantiere sulla cosa migliorata, e solo alla fine compare il miglioramento (vedi finisceCantiere); nel frattempo
  // funziona al livello vecchio. Se assume o migliora un lavoratore non c'è cantiere: il lavoratore arriva a piedi da un cancello
  // (vedi arrivaALavorare). Nel tutorial, pagate le mura di pietra il passaggio è fatto.
  pagatoMiglioramento(nomeCerchio) {
    const cerchio = this.cerchi[nomeCerchio];
    const livello = cerchio.livello;
    const { x, z } = cerchio.posizione;
    suoni.suona('acquisto');
    if (!livello.cantiere) {
      this.effetti.testo(x, 2.2, z, 'Pagato!', 'buono');
      this.completaMiglioramento(nomeCerchio);
      this.completaTutorial('miglioramento');
      return;
    }
    const durata = Math.max(1, livello.cantiere * CONFIG.cantieri.ognuno);
    this.effetti.testo(x, 2.2, z, 'Pagato! Lavori in corso', 'buono');
    this.avviaCantiere(nomeCerchio, durata, durata, true);
    this.mostraInizioLavori(this.cantieri.find((voce) => voce.cerchio === nomeCerchio)?.cantiere);
    this.completaTutorial('miglioramento');
    this.salvaOra();
  }

  // Appena pagato, la telecamera va a vedere il cantiere che spunta e poi torna sul boscaiolo.
  // La primissima volta, quando è arrivata, compare l'avviso "Lavori in corso!" (che pensa lui a riportarla indietro).
  mostraInizioLavori(cantiere) {
    if (!cantiere) return;
    const azione = () => {
      if (this.muraCadute || this.avvisi.visto('primoCantiere') || this.regia.tappe.length > 1) return;
      this.regia = null;
      this.controllaAvvisi('primoCantiere');
    };
    this.mostraTappe([{ punto: cantiere.centro.clone(), zoom: this.zoomCantiere(cantiere), sempre: true, sosta: CONFIG.regia.sosta, punti: cantiere.punti, azione, senzaTesto: true }], 'Cantiere');
  }

  // La telecamera va a vedere queste tappe; se sta già facendo un giro, vanno in coda (anche se stava già tornando sul boscaiolo)
  mostraTappe(tappe, nome) {
    const r = this.regia;
    if (!r) {
      this.regia = { tappe, indice: 0, tempo: 0, nome };
      return;
    }
    if (r.indice >= r.tappe.length) r.tempo = 0;
    r.tappe.push(...tappe);
  }

  // La fine dei lavori si sente: un "ta-dà!" di ottoni e un gruppo di persone che esulta
  suonoFineLavori() {
    suoni.suona('fineLavori');
    suoni.suona('fineLavoriCoro', { ritardo: 0.25 });
  }

  // Dove sta il cantiere di un livello: sulla cosa migliorata. Mura: la palizzata avvolta dai teli; torretta: sulle torri nuove
  // (o su tutte, con "Potenzia arcieri"), avvolte dai teli. La riparazione e il pavimento non hanno cantiere (null).
  cantierePer(cerchio) {
    const livello = cerchio.livello;
    const catena = livello.catena;
    if (catena === 'mura') return { tipo: 'mura', punti: [], file: this.fileMura };
    if (catena === 'zona') return { tipo: 'zona', punti: [], file: this.ambiente.palizzata.fileZona };
    if (catena === 'torretta') {
      const prima = CONFIG.miglioramenti.torretta[livello.indice - 1];
      const nuove = [];
      for (let i = prima?.torri ?? 0; i < livello.torri; i++) nuove.push(i);
      const indici = nuove.length > 0 ? nuove : this.torrette.torri.map((_, i) => i).filter((i) => i < livello.torri);
      return { tipo: 'torre', punti: indici.map((i) => this.torrette.torri[i].posizione) };
    }
    return null;
  }

  // Mette in piedi il cantiere di un cerchio. conAnimazione: appena pagato spunta con un saltello;
  // dal salvataggio c'è subito (rimasto = i secondi che mancano ancora)
  avviaCantiere(nomeCerchio, durata, rimasto, conAnimazione) {
    const cerchio = this.cerchi[nomeCerchio];
    const dove = cerchio && this.cantierePer(cerchio);
    if (!dove) return;
    if (dove.tipo === 'zona') {
      // via gli abeti che sono dove si costruisce
      this.ambiente.liberaZona();
      const { mura } = MAPPA.zona;
      if (conAnimazione) for (let i = 0; i < 6; i++) this.effetti.sbuffo(mura.sinistra + 2 + (i % 3) * 4, 0.6, i < 3 ? mura.fondo + 2 : mura.fronte - 2, 0xf4f8ff, 10, 3.5);
    }
    const cantiere = new Cantiere(this.radice, this.effetti, { ...dove, durata, rimasto, ascolto: (x, z) => this.ascoltoLavori(x, z) });
    if (!conAnimazione) cantiere.comparsa = 1;
    cerchio.iniziaCantiere();
    if (!conAnimazione) {
      cerchio.presenza = 0;
      cerchio.gruppo.visible = false;
    }
    this.cantieri.push({ cerchio: nomeCerchio, cantiere });
  }

  // A ogni fotogramma i cantieri vanno avanti. Finiti i lavori (barra piena) la telecamera va a guardare, e quando è
  // arrivata partono INSIEME i teli che si alzano e, dopo l'attimo in cui il primo telo comincia a salire, il miglioramento vero
  // (vedi iniziaFinale e finisceCantiere). Se la telecamera è occupata, ci va appena ha finito.
  aggiornaCantieri(dt) {
    for (const voce of [...this.cantieri]) {
      voce.cantiere.aggiorna(dt);
      if (!voce.cantiere.finito) continue;
      // il lupo gigante è proprio dove nasce la zona segheria: si aspetta che se ne vada
      if (!voce.fase && voce.cantiere.tipo === 'zona' && this.lupoGigante.vivo && dentroLaZona(this.lupoGigante.x, this.lupoGigante.z, 3)) continue;
      if (!voce.fase) this.iniziaFinale(voce);
      else if (voce.fase === 'svela' && voce.cantiere.svelando >= voce.cantiere.attesaEffetto) this.finisceCantiere(voce);
    }
    // quelli già finiti: operai che se ne vanno e teli che si alzano, poi si tolgono
    for (const cantiere of [...this.svelamenti]) {
      cantiere.aggiorna(dt);
      if (cantiere.svelato) {
        cantiere.distruggi();
        this.svelamenti.splice(this.svelamenti.indexOf(cantiere), 1);
      }
    }
  }

  // Barra piena. Il cantiere resta nella lista (e nel salvataggio, con 0 secondi che mancano) finché il miglioramento non è
  // effettivo: se si esce dalla pagina prima, al ritorno il miglioramento c'è già (vedi lavoroMentreVia).
  iniziaFinale(voce) {
    const cantiere = voce.cantiere;
    voce.fase = 'attesa';
    const parti = () => {
      voce.fase = 'svela';
      if (cantiere.tipo === 'zona') this.liberaZonaDaiLupi();
      cantiere.svela(); // operai che esultano e se ne vanno, teli che si alzano
    };
    if (this.inFesta) {
      parti();
      return;
    }
    // la telecamera va sempre a vedere il risultato (se è occupata, subito dopo): arriva e SOLO ALLORA i teli si alzano
    this.mostraTappe([{ punto: cantiere.centro.clone(), zoom: this.zoomCantiere(cantiere), sempre: true, sosta: DURATA_SVELAMENTO_MASSIMA + 0.2, punti: cantiere.punti, azione: parti, senzaTesto: true }], cantiere.tipo);
  }

  // Il primo telo comincia ad alzarsi: ADESSO il miglioramento diventa effettivo (mura più forti, torrette attive, pavimento nuovo...).
  // Il cantiere esce dalla lista; resta solo da togliere in scena (svelamenti).
  finisceCantiere(voce) {
    this.cantieri.splice(this.cantieri.indexOf(voce), 1);
    this.svelamenti.push(voce.cantiere);
    this.cerchi[voce.cerchio].finisciCantiere();
    this.completaMiglioramento(voce.cerchio, { daCantiere: true });
  }

  // ---------------- LA ZONA SEGHERIA (Gruppo 9) ----------------

  // I lupi che si trovano dove sta per nascere la zona scappano nella foresta
  liberaZonaDaiLupi() {
    for (const lupo of this.lupiBase) if (lupo.vivo && !lupo.gigante && dentroLaZona(lupo.x, lupo.z, 1.5)) this.scappa(lupo);
  }

  // La zona è costruita: le mura, le torri e il cancello di destra si spostano (vedi ambiente.js), il vecchio cancello diventa un
  // passaggio e compaiono la segheria e lo sportello MOBILI. Si chiama alla fine dei lavori, oppure all'avvio se era già costruita.
  apriZona() {
    if (this.laboratorio) return;
    const { palizzata, muriZona } = this.ambiente;
    this.ambiente.apriZona();
    this.mura.apriZona();
    this.torrette.apriZona(MAPPA.torri);
    this.cancelli.interno = this.cancelli.destra;
    this.cancelli.interno.diventaPassaggio();
    this.cancelli.destra = new Cancello(this.radice, MAPPA.cancelli.destra, { normale: latoDelleMura(MAPPA.cancelli.destra) });
    this.fileMura = [...palizzata.file.filter((riga) => !riga.interno), ...palizzata.fileZona];
    this.laboratorio = new Laboratorio(this, this.stato.zona);
    this.ostacoliFissi.push(...muriZona, ...this.laboratorio.ostacoli);
    this.clienti.sportelli = { ...this.sportelli, mobili: this.laboratorio.sportello };
    this.prezziConAssi();
    // chi e che cosa si trovava lì: i lupi rimasti spariscono in una nuvola di neve, gli altri vanno verso le mura nuove...
    for (const lupo of this.lupiBase) {
      if ((lupo.vivo || lupo.inFuga) && dentroLaZona(lupo.x, lupo.z, 0.5)) {
        this.effetti.sbuffo(lupo.x, 0.5, lupo.z, 0xf4f8ff, 14, 3);
        lupo.vivo = false;
        lupo.inFuga = false;
        lupo.generazione += 1;
        lupo.gruppo.visible = false;
        lupo.gruppo.scale.setScalar(SCALA_LUPO * (lupo.gigante ? CONFIG.lupoGigante.grandezza : 1));
        if (lupo.gigante) suoni.impostaPaura(false);
      } else if (lupo.vivo) lupo.obiettivo = this.bersaglioVicino(lupo);
    }
    // ...la carne a terra va sul tavolo dello sportello CARNE...
    for (const drop of this.carneCadute) {
      if (drop.preso || !dentroLaZona(drop.x, drop.z, 0.8)) continue;
      drop.preso = true;
      this.radice.remove(drop.mesh);
      this.sportelli.carne.aggiungi(drop.quantita);
    }
    // ...e i cacciatori rientrano dal passaggio
    for (const cacciatore of this.cacciatori) cacciatore.zonaAperta(dentroLaZona(cacciatore.posizione.x, cacciatore.posizione.z, 0.6));
  }

  // Da adesso alcuni miglioramenti della difesa costano meno monete ma anche assi (conAssi in CONFIG). Quello che si stava già
  // pagando si finisce al prezzo di prima, solo con le monete.
  prezziConAssi() {
    const cerchio = this.cerchi.difesa;
    const salvato = this.stato.file.difesa ?? {};
    cerchio.livelli.forEach((livello, i) => {
      if (!livello.conAssi) return;
      const iniziato = i === cerchio.comprati && cerchio.pagato + cerchio.inArrivo > 0 && !Number.isFinite(salvato.assi);
      if (iniziato) return;
      Object.assign(livello, livello.conAssi);
      if (i === cerchio.comprati) cerchio.assiPagate = Math.min(livello.assi, Math.max(0, Number(salvato.assi) || 0));
    });
    cerchio.ridisegna();
    cerchio.aggiornaBarra();
  }

  // Il segantino o il falegname arriva a piedi dal cancello di destra e va al suo posto
  arrivaNellaZona(chiave) {
    const posto = chiave === 'segantino' ? MAPPA.zona.sega : MAPPA.zona.banco;
    this.arrivaALavorare(chiave, posto, () => {
      if (!this.personale.lavora(chiave)) return;
      if (chiave === 'segantino') this.laboratorio.nuovoSegantino();
      else this.laboratorio.nuovoFalegname();
    });
  }

  // Quanto si sente un rumore di lavori nel punto (x, z): 0 se il punto non si vede e il boscaiolo è lontano (più di 7 metri),
  // altrimenti da 1 (vicino) a 0,25 (lontano)
  ascoltoLavori(x, z) {
    const { posizione } = this.giocatore;
    const distanza = Math.hypot(posizione.x - x, posizione.z - z);
    const p = new THREE.Vector3(x, 1.5, z).project(this.telecamera);
    const visto = Math.abs(p.x) < 1.1 && Math.abs(p.y) < 1.1 && p.z < 1;
    if (!visto && distanza > 7) return 0;
    return THREE.MathUtils.clamp(1.15 - distanza / 18, 0.25, 1);
  }

  // Il miglioramento compare e il cerchio passa al prossimo acquisto
  // Se compare lontano o fuori dallo schermo, la telecamera va a vederlo (vedi aggiornaRegia).
  // nomeCerchio: 'difesa', 'economia' o un pavimento
  // daCantiere: arriva dalla fine di un cantiere: la telecamera sta già guardando (o non serve) e i teli si alzano adesso, quindi
  // le tappe del miglioramento partono tutte insieme, subito (solo quelle "extra", come il banco del cacciatore, vanno dopo)
  // silenzioso: il cantiere è finito durante una corsa (vedi finisceInCorsa): tutto subito e senza animazione, niente testi, suoni,
  // sbuffi né telecamera
  completaMiglioramento(nomeCerchio, { daCantiere = false, silenzioso = false } = {}) {
    const cerchio = this.cerchi[nomeCerchio];
    const livello = cerchio.livello;
    const nome = livello.catena ?? nomeCerchio; // la catena di quel livello (mura, torretta...) o il pavimento
    this.livelli[nome] += 1;
    cerchio.passaAlSuccessivo(nomeCerchio in CONFIG.file ? this.prossimoPasso(nomeCerchio) : undefined);
    const { x, z } = cerchio.posizione;
    if (silenzioso) {
      for (const tappa of this.tappeDelMiglioramento(nome, livello, false)) tappa.azione();
      this.salvaOra();
      return;
    }
    this.effetti.testo(x, 2.2, z, `${livello.nome}!`, 'buono');
    if (!(nomeCerchio in PAVIMENTI)) this.effetti.sbuffo(x, 0.4, z, 0x9be37a, 24, 3.5); // il pavimento ha il suo effetto, più sobrio
    if (daCantiere) this.suonoFineLavori();
    else suoni.suona('acquisto');
    const tappe = this.tappeDelMiglioramento(nome, livello);
    if (daCantiere) {
      for (const tappa of tappe) if (!tappa.extra) tappa.azione(); // il miglioramento vero: tutto insieme, adesso
    }
    const altre = daCantiere ? tappe.filter((tappa) => tappa.extra) : tappe;
    const daMostrare = altre.filter((tappa) => tappa.sempre || !tappa.punti.every((punto) => this.visibile(punto)));
    for (const tappa of altre) if (!daMostrare.includes(tappa)) tappa.azione();
    if (daMostrare.length > 0) this.mostraTappe(daMostrare, livello.nome); // se la telecamera sta già facendo il giro (quello del cantiere) vanno in coda
    this.salvaOra();
  }

  // ---------------- TUTORIAL ----------------

  // Il giocatore ha fatto qualcosa: se era il passaggio del tutorial, si va avanti.
  // Finito il tutorial (comprate le mura di pietra), quando la telecamera torna sul boscaiolo arriva la festa.
  completaTutorial(evento) {
    if (!this.tutorial.completa(evento)) return;
    this.festaDopoLaRegia = true;
    this.salvaOra();
  }

  // Fine del tutorial: grande schermata di festa. Il gioco aspetta il pulsante "Gioca";
  // poi tutti i cerchi si riaccendono con un saltello e le scintille.
  apriFesta() {
    this.festaDopoLaRegia = false;
    this.inFesta = true;
    this.joystick.spegni();
    this.schermate.mostraFesta(() => {
      this.inFesta = false;
      this.joystick.attivo = true;
      for (const cerchio of Object.values(this.cerchi)) {
        if (!cerchio.spento) continue;
        cerchio.spegni(false);
        if (cerchio.gruppo.visible) this.effetti.scintille(cerchio.posizione.x, 0.3, cerchio.posizione.z, 0xffe066, 10, 2);
      }
    });
  }

  // Dove punta la freccia del tutorial nel passaggio di adesso
  bersaglioTutorial() {
    const passo = this.tutorial.passo;
    if (passo === 0) return this.cancelli.corsa.centroZona;
    // senza legna sulla schiena, prima la freccia indica la catasta da cui prenderla
    if (passo === 1) return this.giocatore.ha('legna') ? this.sportelli.legna.zona : this.catasta.posizione;
    const cerchi = Object.values(this.cerchi).filter((cerchio) => cerchio.attivo);
    if (cerchi.length === 0) return this.giocatore.posizione;
    return cerchi.reduce((a, b) => (b.livello.prezzo < a.livello.prezzo ? b : a)).posizione; // il più economico
  }

  // Le "tappe" di un miglioramento appena comprato: dove compare (punto), come inquadrarlo (zoom),
  // quanto guardarlo (sosta) e cosa far comparire lì (azione, con l'animazione della costruzione).
  // punti = cosa deve vedersi (di solito solo "punto"); se si vede già tutto, la telecamera non si muove.
  // sempre = la telecamera ci va anche se il punto si vede (le mura fanno il giro di tutta la base).
  // Quello che non si vede (riparazione, venditori e cacciatore più svelti) funziona subito, senza tappe.
  // animato: falso per i miglioramenti che arrivano in silenzio durante una corsa (tutto compare subito, senza effetti)
  tappeDelMiglioramento(nome, livello, animato = true) {
    const comprati = this.livelli[nome];
    const tappa = (punto, azione, { zoom = 0.8, sempre = false, sosta = CONFIG.regia.sosta, punti = [punto] } = {}) => (
      { punto: punto.clone(), azione, zoom, sempre, sosta, punti }
    );
    if (nome === 'mura') {
      const tappe = [tappa(new THREE.Vector3(0, 0, 0), () => {
        this.mura.applicaLivello(comprati, animato);
        this.laboratorio?.casa.userData.imposta(comprati, animato); // la segheria è dello stesso materiale delle mura
      }, { zoom: 1.5, sempre: true, sosta: 2.4 })];
      // con le mura di pietra compare anche il banco del cacciatore
      if (!this.bancoAperto) {
        this.bancoAperto = true;
        tappe.push({ ...tappa(MAPPA.bancoCacciatore, () => this.banco.mostra(animato)), extra: true }); // non fa parte del cantiere: ha la sua inquadratura dopo
      }
      return tappe;
    }
    // Gruppo 9: la zona segheria e, un passo alla volta, i suoi lavoratori e miglioramenti
    if (nome === 'zona') {
      const Z = MAPPA.zona;
      if (comprati === PASSO_ZONA.espandi) return [tappa(Z.centro, () => this.apriZona(), { zoom: 1.4, sempre: true })];
      if (comprati === PASSO_ZONA.falegnameria) return [tappa(Z.falegnameria, () => this.laboratorio.apriFalegnameria(animato), { zoom: 0.9 })];
      const chiave = { [PASSO_ZONA.segantino]: 'segantino', [PASSO_ZONA.falegname]: 'falegname' }[comprati];
      if (!chiave) return []; // sedie, slitte, sega veloce e attrezzi: valgono subito
      const posto = chiave === 'segantino' ? Z.sega : Z.banco;
      return [tappa(posto, () => this.arrivaNellaZona(chiave), { sosta: durataArrivo(posto) + 0.6 })];
    }
    // La riparazione non ha cantiere: vale subito, con un piccolo effetto di ripristino lungo la palizzata
    if (nome === 'riparazione') {
      this.effettoRipristino();
      return [];
    }
    // Il pavimento non ha cantiere né telecamera: compare subito dopo il pagamento, con un'onda di pietra che si allarga dal cerchio
    // (dove sta il boscaiolo) fino a coprire tutta la base
    if (nome in PAVIMENTI) {
      this.pavimento.posa(PAVIMENTI[nome], this.cerchi[nome].posizione, true);
      return [];
    }
    if (nome === 'torretta') {
      this.torrette.imposta(comprati);
      const prima = CONFIG.miglioramenti.torretta[comprati - 2];
      const tappe = [];
      // le torri nuove spuntano dal basso...
      for (let i = prima?.torri ?? 0; i < livello.torri; i++) {
        tappe.push(tappa(this.torrette.torri[i].posizione, () => this.torrette.mostraTorre(i, animato)));
      }
      // ...e con "Potenzia arcieri" tutte le torri costruite cambiano insieme (arcieri, archi, parte alta):
      // la telecamera le inquadra tutte (alzandosi e allontanandosi quanto serve perché entrino nello schermo)
      if ((prima?.aspetto ?? 0) !== livello.aspetto) {
        const indici = this.torrette.torri.map((_, i) => i).filter((i) => i < livello.torri);
        const torri = indici.map((i) => this.torrette.torri[i].posizione);
        const centro = torri.reduce((a, b) => a.clone().add(b)).multiplyScalar(1 / torri.length);
        tappe.push(tappa(centro, () => indici.forEach((i) => this.torrette.aggiornaAspetto(i, animato)), {
          zoom: this.zoomPerVedere(torri, centro), punti: torri, sosta: 2.2,
        }));
      }
      return tappe;
    }
    // Gruppo 7: i lavoratori non hanno cantiere: dopo il pagamento arrivano a piedi da un cancello (vedi arrivaALavorare);
    // la telecamera resta a guardare finché non sono al loro posto
    const arrivo = (posto) => ({ sosta: durataArrivo(posto) + 0.6 });
    if (nome === 'aiutante') {
      if (this.aiutante) return [];
      const posto = this.catasta.posizione.clone().add(new THREE.Vector3(0, 0, 1));
      return [tappa(posto, () => this.arrivaALavorare('aiutante', posto, () => { if (this.personale.lavora('aiutante')) this.aiutante = this.creaAiutante(false); }), arrivo(posto))];
    }
    if (nome === 'cacciatore') {
      // "Cacciatore esperto" rende più svelti tutti e due (anche se uno è a casa: non lo fa tornare)
      if (comprati > 1) {
        for (const cacciatore of this.cacciatori) cacciatore.livello = livello;
        return [];
      }
      return [tappa(MAPPA.casaCacciatore, () => this.arrivaALavorare('cacciatore', MAPPA.casaCacciatore, () => { if (this.personale.lavora('cacciatore0')) this.nuovoCacciatore(livello, 0); }), arrivo(MAPPA.casaCacciatore))];
    }
    if (nome === 'secondoCacciatore') {
      // il secondo cacciatore lavora allo stesso banco, con la bravura del primo
      return [tappa(MAPPA.casaCacciatore, () => this.arrivaALavorare('cacciatore', MAPPA.casaCacciatore, () => { if (this.personale.lavora('cacciatore1')) this.nuovoCacciatore(this.livelloComprato('cacciatore'), 1); }), arrivo(MAPPA.casaCacciatore))];
    }
    if (nome === 'boscaioloSecondario') {
      // arriva a piedi, si ferma accanto alla catasta e parte subito per il suo primo giro
      if (this.secondario) return [];
      const posto = MAPPA.giroSecondario[0];
      return [tappa(posto, () => this.arrivaALavorare('secondario', posto, () => { if (this.personale.lavora('secondario')) this.secondario = this.creaSecondario(durataGiro(), false); }), arrivo(posto))];
    }
    // Gruppo 7: il venditore della legna (gratuito) sta allo sportello LEGNA, quello della carne allo sportello CARNE;
    // "Venditore svelto" e "esperto" non portano nessuno di nuovo: servono più in fretta i clienti di tutti e due
    if (nome === 'venditoreLegna' || (nome === 'venditore' && comprati === 1)) {
      const sportello = this.sportelli[nome === 'venditoreLegna' ? 'legna' : 'carne'];
      if (sportello.venditore) return [];
      // la telecamera guarda un po' più dentro la base, così la tettoia dello sportello non copre il venditore
      const posto = postoVenditore(sportello);
      return [tappa(posto.clone().add(new THREE.Vector3(0, 0, -3.5)), () => this.arrivaALavorare('venditore', posto, () => { if (nome === 'venditoreLegna' || this.personale.lavora('venditoreCarne')) this.venditori.push(this.creaVenditore(sportello, false)); }), arrivo(posto))];
    }
    if (nome === 'venditore') {
      this.personale.aggiornaRapidita();
      return [];
    }
    return [];
  }

  // Effetto sobrio di ripristino (la riparazione appena comprata): un'onda di piccole scintille verdi fa il giro della palizzata,
  // partendo dal cerchio della riparazione. Pochi punti (un palo ogni cinque), nessuna telecamera, nessun suono in più.
  effettoRipristino() {
    const origine = Math.atan2(MAPPA.miglioramenti.riparazione.z, MAPPA.miglioramenti.riparazione.x);
    const punti = [];
    this.mura.paliVisibili.forEach((palo, i) => {
      if (i % 5 !== 0) return;
      const d = Math.atan2(palo.position.z, palo.position.x) - origine;
      punti.push({ x: palo.position.x, z: palo.position.z, ritardo: (Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) / Math.PI) * 1.2 });
    });
    this.ripristino = { tempo: 0, punti };
  }

  aggiornaRipristino(dt) {
    const r = this.ripristino;
    if (!r) return;
    r.tempo += dt;
    r.punti = r.punti.filter((punto) => {
      if (r.tempo < punto.ritardo) return true;
      this.effetti.sbuffo(punto.x, 1.3, punto.z, 0x9be37a, 2, 1.1);
      return false;
    });
    if (r.punti.length === 0) this.ripristino = null;
  }

  // Un cacciatore nuovo, già al suo posto (arrivato a piedi)
  nuovoCacciatore(livello, numero) {
    const nuovo = new Cacciatore(this, livello, numero);
    nuovo.comparsa = 1;
    this.cacciatori.push(nuovo);
  }

  // Un lavoratore appena pagato arriva a piedi da un cancello (vedi arrivo.js): compare fuori dal cancello dopo un attimo,
  // cammina fino al suo posto e lì prende il suo posto il lavoratore vero (creaVero)
  arrivaALavorare(tipo, posto, creaVero) {
    this.arrivi.push(new ArrivoLavoratore(this.radice, this.effetti, tipo, posto, creaVero));
  }

  // I cacciatori combattono i lupi solo finché non ci sono tutte e quattro le torrette:
  // dopo ci pensano gli arcieri, e loro escono solo a raccogliere la carne rimasta a terra
  get cacciatoriCombattono() {
    return this.livelli.torretta < MAPPA.torri.length;
  }

  // Il livello comprato di una catena (null = non ancora comprato)
  livelloComprato(nome) {
    return CONFIG.miglioramenti[nome][this.livelli[nome] - 1] ?? null;
  }

  // All'avvio: ciò che era già stato comprato c'è subito, senza animazioni e senza spostare la telecamera.
  // La riparazione non ha bisogno di niente: si legge il suo livello a ogni fotogramma.
  ripristinaMiglioramenti() {
    this.mura.applicaLivello(this.livelli.mura, false);
    this.aiutante = this.livelli.aiutante > 0 && this.personale.lavora('aiutante') ? this.creaAiutante(false) : null;
    this.secondario = this.livelli.boscaioloSecondario > 0 && this.personale.lavora('secondario') ? this.creaSecondario(this.stato.secondarioMancano, false) : null;
    this.torrette.imposta(this.livelli.torretta);
    for (let i = 0; i < this.torrette.quanteTorri; i++) {
      this.torrette.mostraTorre(i, false);
      this.torrette.aggiornaAspetto(i, false);
    }
    const cacciatore = this.livelloComprato('cacciatore');
    if (cacciatore) {
      const quanti = this.livelli.secondoCacciatore > 0 ? 2 : 1;
      for (let i = 0; i < quanti; i++) {
        if (!this.personale.lavora('cacciatore' + i)) continue;
        const nuovo = new Cacciatore(this, cacciatore, i);
        nuovo.comparsa = 1;
        this.cacciatori.push(nuovo);
      }
    }
    // i venditori: quello della legna (gratuito) e quello della carne; "svelto" e "esperto" cambiano solo la rapidità dei clienti
    if (this.livelli.venditoreLegna > 0) this.venditori.push(this.creaVenditore(this.sportelli.legna, false));
    const venditore = this.livelloComprato('venditore');
    if (venditore) {
      if (this.personale.lavora('venditoreCarne')) this.venditori.push(this.creaVenditore(this.sportelli.carne, false));
      this.personale.aggiornaRapidita();
    }
    // Gruppo 9: la falegnameria, il segantino e il falegname
    if (this.livelli.zona >= PASSO_ZONA.falegnameria) this.laboratorio.apriFalegnameria(false);
    if (this.personale.comprato('segantino') && this.personale.lavora('segantino')) this.laboratorio.nuovoSegantino();
    if (this.personale.comprato('falegname') && this.personale.lavora('falegname')) this.laboratorio.nuovoFalegname();
    for (const [nome, tipo] of Object.entries(PAVIMENTI)) {
      if (this.livelli[nome] > 0) this.pavimento.posa(tipo, this.cerchi[nome].posizione, false);
    }
  }

  // Un venditore fermo dietro il bancone dello sportello, che passa la merce ai clienti
  creaVenditore(sportello, conAnimazione) {
    const venditore = new Venditore(this.radice, sportello);
    if (!conAnimazione) venditore.comparsa = 1;
    return venditore;
  }

  // ---------------- MURA CHE CEDONO E MURA CADUTE ----------------

  // Sotto il 25% della vita compare l'avviso "Le mura stanno cedendo! Riparale!" (al massimo uno ogni 30 secondi, con un
  // suono); a zero le mura cadono e la partita è persa (vedi CONFIG.muraAllarme)
  controllaMura(dt) {
    const A = CONFIG.muraAllarme;
    this.attesaAllarme = Math.max(0, this.attesaAllarme - dt);
    if (this.mura.ratio < A.sotto && this.attesaAllarme <= 0) {
      this.attesaAllarme = A.ogniSecondi;
      this.schermate.mostraAvviso('Le mura stanno cedendo! Riparale!', A.tempoAvviso);
      suoni.suona('allarmeMura');
    }
  }

  // Un morso del lupo gigante: toglie "dannoMorso" punti alle mura, ma in tutto (dall'arrivo a quando muore) mai più della parte
  // di vita massima indicata da CONFIG.lupoGigante.limiteDanno, qualunque sia il livello delle mura
  mordeIlGigante() {
    const G = CONFIG.lupoGigante;
    const massimo = this.mura.maxHp * G.limiteDanno;
    const danno = Math.min(G.dannoMorso, Math.max(0, massimo - this.dannoGigante));
    this.dannoGigante += danno;
    if (danno > 0) this.mura.danneggia(danno);
  }

  // ---------------- RIPARARE LE MURA CON LA LEGNA ----------------

  // Sotto il 25% della vita compare il grande cerchio verde, esattamente al centro della base (se la telecamera sta già
  // mostrando qualcos'altro aspetta che abbia finito): il boscaiolo ci passa sopra e deposita la legna che porta (un po'
  // alla volta, come negli altri cerchi). Quando c'è tutta la legna le mura tornano alla vita massima e il cerchio sparisce.
  // Resta finché le mura non sono riparate, anche se la vita risale sopra il 25%; la legna depositata resta nel cerchio.
  // Finché c'è, i cerchi e le scritte che si sovrappongono si rimpiccioliscono; quando sparisce tornano come prima.
  gestisceRiparazione(pos, dt) {
    const cerchio = this.cerchioMura;
    cerchio.aggiorna(dt);
    if (!this.riparazioneAperta && !this.regia && !this.inFesta && this.mura.ratio < CONFIG.muraAllarme.sotto) {
      this.apriRiparazione();
    } else if (this.riparazioneAperta && this.mura.hp >= this.mura.maxHp) {
      // le mura sono già al massimo (riparazione automatica o mura nuove): il cerchio sparisce e tiene la legna già messa
      this.riparazioneAperta = false;
      cerchio.nascondi(true);
    }
    const centro = MAPPA.riparazioneMura;
    for (const altro of Object.values(this.cerchi)) altro.sospendi(this.riparazioneAperta && altro.occupa(centro.x, centro.z, cerchio.raggio));
    if (!this.riparazioneAperta || this.regia || !cerchio.contiene(pos)) return;
    const rata = cerchio.prossimaRata(this.giocatore.carico.legna, dt);
    if (rata <= 0) return;
    const partenza = this.giocatore.cimaSchiena(new THREE.Vector3(), 'legna');
    const tolta = this.giocatore.togli('legna', rata);
    cerchio.inArrivo -= rata - tolta;
    if (tolta <= 0) return;
    this.inVolo.legna += tolta;
    this.effetti.lancia('legna', partenza, cerchio, 0, () => {
      this.inVolo.legna -= tolta;
      suoni.suona('legnaDeposito');
      if (cerchio.riceviRata(tolta)) this.riparaMuraConLaLegna();
    }, VOLO_CORTO);
  }

  // Il cerchio compare: "esplode" dal terreno con scintille e un suono. Se al centro della base non si vede bene, prima la
  // telecamera ci va dolcemente (CONFIG.muraAllarme.durataTelecamera) e poi torna sul boscaiolo
  apriRiparazione() {
    const centro = MAPPA.riparazioneMura;
    const azione = () => {
      this.riparazioneAperta = true;
      this.cerchioMura.nascondi(false, false, true);
      suoni.suona('cerchioRiparazione');
      this.effetti.sbuffo(centro.x, 0.3, centro.z, 0x9be37a, 40, 5);
      this.effetti.sbuffo(centro.x, 0.3, centro.z, 0xf4f8ff, 24, 4);
      this.effetti.scintille(centro.x, 0.5, centro.z, 0xb6ffa8, 14, 3);
    };
    if (this.visibile(centro)) {
      azione();
      return;
    }
    const r = this.cerchioMura.raggio;
    const punti = [new THREE.Vector3(centro.x + r, 0, centro.z), new THREE.Vector3(centro.x, 0, centro.z + r)];
    this.regia = {
      tappe: [{ punto: centro.clone(), azione, zoom: this.zoomPerVedere(punti, centro), sempre: false, sosta: CONFIG.muraAllarme.durataTelecamera, punti: [centro], senzaTesto: true }],
      indice: 0, tempo: 0, nome: 'Riparazione',
    };
  }

  // Tutta la legna è arrivata: le mura tornano alla vita massima (la barra risale piano) e il cerchio sparisce
  riparaMuraConLaLegna() {
    const cerchio = this.cerchioMura;
    this.mura.hp = this.mura.maxHp;
    cerchio.pagato = 0;
    cerchio.inArrivo = 0;
    cerchio.aggiornaBarra();
    cerchio.ridisegna();
    this.riparazioneAperta = false;
    cerchio.nascondi(true);
    suoni.suona('riparazioneMura');
    const { x, z } = cerchio.posizione;
    this.effetti.testo(x, 2.4, z, 'Mura riparate!', 'buono');
    this.effetti.sbuffo(x, 0.4, z, 0x9be37a, 24, 3.5);
    for (let i = 0; i < 8; i++) {
      const palo = this.mura.paliVisibili[Math.floor((i / 8) * this.mura.paliVisibili.length)];
      this.effetti.sbuffo(palo.position.x, 1.5, palo.position.z, 0x9be37a, 5, 1.5);
    }
  }

  // Le mura crollano: schegge e neve lungo tutta la palizzata, il suono del crollo e la schermata con "Ricomincia"
  cadonoLeMura() {
    this.muraCadute = true;
    suoni.impostaPaura(false); // anche con il lupo gigante in giro la musica inquietante si ferma
    this.joystick.spegni();
    this.chiudiRegia();
    suoni.suona('muraCadute');
    const pali = this.mura.paliVisibili;
    for (let i = 0; i < 10; i++) {
      const palo = pali[Math.floor((i / 10) * pali.length)];
      this.mura.colpisci(palo.position.x, palo.position.z, 2);
    }
    this.schermate.nascondiAvviso();
    setTimeout(() => this.schermate.mostraMuraCadute(() => this.ricomincia()), 1200);
  }

  // "Ricomincia": si perde tutto e si riparte con la base dell'inizio (il tutorial resta fatto, l'audio resta com'è).
  // Il salvataggio nuovo viene scritto e la pagina si ricarica; da adesso niente deve più sovrascriverlo.
  ricomincia() {
    this.salvaOra = () => {};
    ricominciaDaCapo(this.stato.avvisiVisti); // gli avvisi già visti non ricompaiono
    window.location.reload();
  }

  // ---------------- TELECAMERA SUL MIGLIORAMENTO ----------------

  // Quanto alzare e allontanare la telecamera (zoom) perché, guardando "centro", si vedano tutti questi punti
  zoomPerVedere(punti, centro) {
    const cfg = CONFIG.telecameraSegheria;
    const distanza = Math.hypot(cfg.altezza, cfg.distanzaDietro); // distanza dal punto guardato, con zoom 1
    const metaVerticale = Math.tan(THREE.MathUtils.degToRad(this.telecamera.fov) / 2);
    const metaOrizzontale = metaVerticale * this.telecamera.aspect;
    const MARGINE = 2.5;     // metri in più attorno a ogni punto (la torre è larga e alta)
    const RIEMPIMENTO = 0.7; // i punti stanno nella parte centrale dello schermo, non attaccati ai bordi
    let zoom = 0.8;
    for (const punto of punti) {
      zoom = Math.max(zoom,
        (Math.abs(punto.x - centro.x) + MARGINE) / (distanza * metaOrizzontale * RIEMPIMENTO),
        (Math.abs(punto.z - centro.z) + MARGINE) / (distanza * metaVerticale * RIEMPIMENTO));
    }
    return Math.min(zoom, 4.2); // con la zona segheria la base è larga 34 metri: sul telefono non troppo lontano
  }

  // Il punto si vede bene sullo schermo? (non troppo vicino ai bordi)
  visibile(punto) {
    const p = new THREE.Vector3(punto.x, 1, punto.z).project(this.telecamera);
    return Math.abs(p.x) < 0.8 && p.y > -0.8 && p.y < 0.7;
  }

  // La telecamera va dolcemente su ogni tappa (intanto il boscaiolo resta fermo), appena arriva fa partire
  // la costruzione, la guarda per un po' e passa alla tappa successiva; alla fine torna dolcemente sul boscaiolo
  aggiornaRegia(dt) {
    const r = this.regia;
    const cfg = CONFIG.regia;
    r.tempo += dt;
    const tappa = r.tappe[r.indice];
    if (tappa) {
      this.ambiente.segui(tappa.punto, dt, { zoom: tappa.zoom, libero: true, morbidezza: 3 });
      if (!tappa.fatta && r.tempo >= cfg.viaggio) {
        tappa.fatta = true;
        tappa.azione();
        if (!tappa.senzaTesto) this.effetti.testo(tappa.punto.x, 4, tappa.punto.z, `${r.nome}!`, 'buono');
      }
      if (r.tempo >= cfg.viaggio + tappa.sosta) {
        r.indice += 1;
        r.tempo = 0;
      }
    } else {
      this.ambiente.segui(this.giocatore.posizione, dt, { morbidezza: 3 });
      if (r.tempo >= cfg.ritorno) this.regia = null;
    }
  }

  // Chiude subito la regia (es. quando si rientra da una corsa): quello che non è ancora comparso compare adesso
  chiudiRegia() {
    if (!this.regia) return;
    for (const tappa of this.regia.tappe) {
      if (tappa.fatta) continue;
      tappa.fatta = true;
      tappa.azione();
    }
    this.regia = null;
  }

  // Riparazione automatica: le mura recuperano un po' di vita al secondo; ogni tanto una scintilla verde
  // spunta su un palo vicino al boscaiolo, così si vede che stanno guarendo
  riparaMura(dt) {
    const riparazione = this.livelloComprato('riparazione');
    if (!riparazione || this.mura.hp >= this.mura.maxHp) return;
    this.mura.ripara(riparazione.vitaAlSecondo * dt);
    this.attesaScintille -= dt;
    if (this.attesaScintille > 0) return;
    this.attesaScintille = 0.5;
    const pos = this.giocatore.posizione;
    const vicini = this.mura.paliVisibili.filter((palo) => Math.hypot(palo.position.x - pos.x, palo.position.z - pos.z) < 9);
    const palo = vicini[Math.floor(Math.random() * vicini.length)];
    if (palo) this.effetti.sbuffo(palo.position.x, 1.5, palo.position.z, 0x9be37a, 5, 1.5);
  }

  creaAiutante(conAnimazione) {
    const aiutante = new Aiutante(this.radice, this.catasta, this.sportelli.legna, this.effetti, this.inVolo);
    if (!conAnimazione) aiutante.comparsa = 1;
    return aiutante;
  }

  // mancano: secondi al suo ritorno alla catasta con la legna
  creaSecondario(mancano, conAnimazione) {
    return new BoscaioloSecondario(this.radice, this.catasta, this.effetti, this.inVolo, mancano, conAnimazione);
  }

  // ---------------- OGNI FOTOGRAMMA ----------------

  // ---------------- AVVISI DELLE NOVITÀ ----------------

  // La prima volta che compare una novità si chiede l'avviso (vedi src/avvisi.js): parte da solo appena si può, cioè quando
  // la telecamera non sta mostrando altro e non ci sono schermate aperte. Il gioco si ferma, la telecamera va sulla novità
  // e compare il riquadro; per aggiungere un avviso basta una riga in più qui sotto (e il testo in avvisi.js).
  // solo: il nome dell'unico avviso da controllare (null = tutti)
  controllaAvvisi(solo = null) {
    const avvisi = this.avvisi;
    if (avvisi.attivo || this.regia || this.inFesta || this.schermoNero || !this.tutorial.finito || this.stato.bentornato) return;
    const lupoNormale = this.lupiBase.find((lupo) => lupo.vivo && !lupo.gigante);
    // [nome, la novità c'è?, dove guardare, zoom della telecamera]: in ordine di importanza
    const cerchioLegna = this.cerchi.legna;
    const cantiere = this.cantieri[0]?.cantiere;
    const lab = this.laboratorio;
    const Z = MAPPA.zona;
    const { zona: cerchioZona, difesa } = this.cerchi;
    const venditoreCarne = this.sportelli.carne.venditore; // c'è solo dopo l'acquisto, quando è arrivato a piedi al suo posto
    const candidati = [
      // il primo cerchio dopo il tutorial: il venditore della legna (gratuito), quando è comparso del tutto
      ['venditoreLegna', cerchioLegna.livello && !cerchioLegna.fuori && cerchioLegna.presenza > 0.9, cerchioLegna.posizione, 1],
      ['lupoGigante', this.lupoGigante.vivo && this.attesaAvvisoGigante === null, this.lupoGigante, CONFIG.lupoGigante.zoomTelecamera],
      ['muraDanneggiate', this.riparazioneAperta && this.cerchioMura.comparso, MAPPA.riparazioneMura, 1], // aspetta che il cerchio verde sia comparso del tutto
      ['primoLupo', !!lupoNormale, lupoNormale, 0.85],
      // Gruppo 7: cantieri, catasta e venditore della carne
      ['primoCantiere', !!cantiere && cantiere.tempo > 0.5, cantiere?.centro, cantiere ? this.zoomCantiere(cantiere) : 1], // aspetta che il cantiere sia spuntato del tutto
      ['legnaInEsaurimento', this.livelli.venditoreLegna > 0 && this.catasta.inEsaurimento, this.catasta.posizione, 0.85],
      // ogni acquisto ha il suo avviso quando il lavoratore (o il miglioramento) è arrivato, non quando compare il cerchio del successivo
      ['aiutante', !!this.aiutante, this.catasta.posizione, 0.85],
      ['venditoreCarne', !!venditoreCarne, postoVenditore(this.sportelli.carne), 1],
      ['pavimento', this.livelli.pavimentoPietra > 0 && this.pavimento.finito, { x: 0, z: 0 }, 1.5],
      // Gruppo 8: verso la fine della prima giornata, prima dello schermo nero (la telecamera resta sul boscaiolo). Se in quel
      // momento si era in corsa e la giornata è già finita, compare verso la fine della giornata dopo
      ['giornata', this.giornata.frazione >= CONFIG.giornata.avvisoA, this.giocatore.posizione, 1],
      // il primo lavoratore a pagamento è al suo posto: compare il pulsante del personale; e chi non è stato pagato in tempo
      ['personale', LAVORATORI.some((chiave) => this.personale.oggetto(chiave)), this.giocatore.posizione, 1],
      ['pagaMancante', this.personale.elenco().some((voce) => voce.stato === 'casa'), this.giocatore.posizione, 1],
      // il primo lavoratore che si addormenta: la telecamera va da lui
      ['stanchezza', !!this.riposo.dormiente, this.riposo.dormiente?.oggetto.modello.position ?? this.giocatore.posizione, 0.85],
      // Gruppo 9: la zona segheria (il cerchio Espandi) e, quando ci sono, la segheria, la falegnameria e i loro lavoratori
      ['espandi', !lab && cerchioZona.attivo && cerchioZona.presenza > 0.9, cerchioZona.posizione, 1],
      ['segheria', !!lab && this.svelamenti.length === 0, Z.sega, 1],
      ['segantino', !!lab?.segantino, Z.sega, 0.85],
      ['falegnameria', !!lab?.falegnameriaAperta && lab.spunta >= 1, Z.banco, 0.9],
      ['falegname', !!lab?.falegname, Z.banco, 0.85],
      ['nuovoProdotto', !!lab && lab.prodotti.sedia + lab.prodotti.slitta > 0, Z.sportello, 0.9],
      ['primaVenditaMobili', !!lab && lab.soldi.valore > 0, Z.monete, 0.85],
      ['serviAssi', !!difesa.livello?.assi && difesa.attivo && difesa.presenza > 0.9, difesa.posizione, 1],
      ['laboratorioFermo', !!lab?.segantino && lab.fermoSenzaLegna, Z.sega, 0.9],
      ['scaffalePieno', !!lab && lab.pronti >= CONFIG.laboratorio.scaffale, Z.sportello, 0.9],
      // se è nella foresta si guarda il conto alla rovescia, accanto al cancello della corsa
      ['boscaioloSecondario', !!this.secondario, this.secondario?.visibile ? this.secondario.posizione : { x: MAPPA.cancelli.corsa.x + 3.6, z: MAPPA.cancelli.corsa.z }, 0.8],
    ];
    const comune = {
      alMostrare: () => {
        this.joystick.spegni();
        this.schermate.nascondiSuggerimento(); // il riquadro sta in basso, dove c'è il suggerimento dei primi passi
      },
      allaChiusura: () => { this.joystick.attivo = this.attiva; },
    };
    for (const [nome, presente, dove, zoom] of candidati) {
      if (presente && (!solo || nome === solo) && avvisi.chiedi(nome, { ...comune, punto: new THREE.Vector3(dove.x, 0, dove.z), zoom })) return;
    }
  }

  // Quanto allontanare la telecamera per vedere un cantiere: quello sulle mura deve far vedere tutta la palizzata e il cartello
  zoomCantiere(cantiere) {
    if (cantiere.tipo === 'torre' && cantiere.punti.length > 1) return this.zoomPerVedere(cantiere.punti, cantiere.centro); // tutte le torrette nello schermo
    if (cantiere.tipo === 'zona') {
      const Z = MAPPA.zona.mura;
      return Math.min(1.9, this.zoomPerVedere([{ x: Z.sinistra, z: Z.fondo }, { x: Z.destra, z: Z.fronte + 1 }], cantiere.centro));
    }
    if (cantiere.tipo !== 'mura') return cantiere.zoom;
    const M = MAPPA.mura;
    const punti = [{ x: M.sinistra - 1, z: M.fondo - 1 }, { x: M.destra + 1, z: M.fondo - 1 }, { x: M.sinistra - 1, z: M.fronte + 2 }, { x: M.destra + 1, z: M.fronte + 2 }];
    return Math.min(1.6, this.zoomPerVedere(punti, cantiere.centro)); // sul telefono (schermo stretto) non troppo lontano: si vedono i teli davanti e il cartello
  }

  // Il gioco è fermo: la telecamera va sulla novità (o torna sul boscaiolo) e aspetta il tocco che chiude il riquadro
  aggiornaAvviso(dt) {
    this.aggiornaHudGiornata(); // il pulsante del personale comincia a lampeggiare insieme al suo avviso
    this.avvisi.aggiorna(dt, (punto, zoom, passo, morbidezza) => {
      if (punto) {
        // la telecamera guarda un po' più in basso del punto, così la novità sta nella parte alta dello schermo, sopra il riquadro
        const guarda = new THREE.Vector3(punto.x, 0, punto.z + CONFIG.avvisi.spostamentoBase * Math.min(zoom, 1.2));
        this.ambiente.segui(guarda, passo, { zoom, libero: true, morbidezza });
      } else {
        this.ambiente.segui(this.giocatore.posizione, passo, { morbidezza });
      }
    });
  }

  aggiorna(dt) {
    if (this.muraCadute) return; // le mura sono cadute: tutto fermo, si aspetta "Ricomincia"
    if (this.avvisi.attivo) {
      // un avviso è in corso: il gioco sta fermo (si muove solo la telecamera)
      this.aggiornaAvviso(dt);
      return;
    }
    // mentre la telecamera guarda un miglioramento appena comprato il boscaiolo resta fermo
    const direzione = this.regia ? { x: 0, y: 0 } : this.joystick.leggi();
    if (!this.haCamminato && (direzione.x || direzione.y)) {
      this.haCamminato = true;
      this.schermate.nascondiSuggerimento();
    }
    // le mura bloccano sempre; le ante dei cancelli solo quando sono chiuse
    this.giocatore.ostacoli = [
      ...this.ostacoliFissi,
      ...(this.banco.visibile ? [this.banco.ostacolo] : []),
      ...Object.values(this.cancelli).flatMap((cancello) => cancello.ostacoli),
    ];
    this.giocatore.aggiorna(dt, direzione);
    const pos = this.giocatore.posizione;
    this.attaccoCooldown = Math.max(0, this.attaccoCooldown - dt);
    this.aggiornaColpo(dt);
    this.tempoGioco += dt;

    this.aggiornaLupi(dt);
    // le mura cadono appena i morsi le portano a zero (prima della riparazione automatica, che altrimenti le rimetterebbe in piedi)
    if (this.mura.hp <= 0) {
      this.cadonoLeMura();
      return;
    }
    this.torrette.aggiorna(dt, this.lupiBase, (lupo, danno) => this.colpisciLupo(lupo, danno));
    this.riparaMura(dt);
    this.mura.aggiorna(dt);
    this.schermate.aggiornaMura(this.mura.ratio);
    this.controllaMura(dt);
    this.gestisceRiparazione(pos, dt);
    this.controllaAvvisi();
    this.avanzaGiornata(dt);
    this.personale.aggiorna(dt);
    this.riposo.aggiorna(dt);
    this.aggiornaHudGiornata();

    // carne lasciata dai lupi (fuori dalle mura): si raccoglie passandoci sopra
    for (const drop of this.carneCadute) {
      const d = Math.hypot(pos.x - drop.x, pos.z - drop.z);
      if (d < 1.0 && !drop.preso) {
        drop.preso = true;
        this.radice.remove(drop.mesh);
        this.giocatore.aggiungi('carne', drop.quantita);
        suoni.suona('carneSchiena');
        this.giocatore.rimbalza(0xff9a8a, this.giocatore.cimaSchiena(new THREE.Vector3(), 'carne'));
        this.effetti.testo(drop.x, 1.8, drop.z, `+${drop.quantita} carne`, 'buono');
      }
    }
    this.carneCadute = this.carneCadute.filter((drop) => !drop.preso);

    this.aggiornaVisibilita(false);
    if (this.moneteInfinite) this.stato.soldi = Math.max(this.stato.soldi, MONETE_INFINITE);
    this.gestisceMiglioramenti(pos, dt);

    // --- Raccolta e scarico, un pezzo alla volta (nessun limite di carico) ---
    this.attesaRaccolta -= dt;
    if (this.attesaRaccolta <= 0) {
      let fatto = false;
      if (this.catasta.contiene(pos) && this.catasta.quantita > 0) {
        fatto = this.raccogli(this.catasta, 'legna');
      } else {
        // sul punto di deposito di uno sportello scarica solo la merce di quello sportello
        // (sul cerchio della sega, Gruppo 9, si lascia la legna da tagliare)
        const depositi = [...Object.values(this.sportelli), ...(this.laboratorio ? [this.laboratorio.depositoSega] : [])];
        const sportello = depositi.find((sp) => sp.vicino(pos) && this.giocatore.ha(sp.tipo));
        if (sportello) fatto = this.scarica(sportello);
      }
      if (fatto) this.attesaRaccolta = CONFIG.segheria.intervalloRaccolta;
      else this.trasferimento = null;
    }

    // --- Soldi nel cerchio delle monete tra i due sportelli ---
    if (this.soldi.valore > 0 && this.soldi.contiene(pos)) this.raccogliSoldi(this.soldi);
    const mobili = this.laboratorio?.soldi; // le monete dello sportello MOBILI
    if (mobili?.valore > 0 && mobili.contiene(pos)) this.raccogliSoldi(mobili);
    this.giocatore.impostaMonete(this.stato.soldi);

    // --- Tutto il resto ---
    for (const sportello of Object.values(this.sportelli)) sportello.aggiorna(dt);
    this.catasta.aggiorna(dt);
    this.aggiornaCantieri(dt);
    this.aggiornaRipristino(dt);
    for (const arrivo of this.arrivi) arrivo.aggiorna(dt); // i lavoratori che arrivano a piedi
    this.arrivi = this.arrivi.filter((arrivo) => !arrivo.finito);
    this.aiutante?.aggiorna(dt);
    this.secondario?.aggiorna(dt);
    this.laboratorio?.aggiorna(dt, this.regia ? null : pos);
    this.banco.aggiorna(dt);
    this.pavimento.aggiorna(dt);
    for (const cacciatore of this.cacciatori) cacciatore.aggiorna(dt);
    for (const venditore of this.venditori) venditore.aggiorna(dt);
    this.clienti.aggiorna(dt);
    this.effetti.aggiorna(dt);
    if (!this.tutorial.finito) {
      // il cerchio DIFESA (le mura di pietra) si accende (con un saltello) quando arriva il passaggio "Compra le mura!"
      this.cerchi.difesa.spegni(this.tutorial.passo < 2);
      this.tutorial.aggiorna(dt, this.bersaglioTutorial());
    }
    if (this.regia) this.aggiornaRegia(dt);
    else this.ambiente.segui(pos, dt);
    // la festa di fine tutorial arriva quando la telecamera è tornata sul boscaiolo e i lavori delle mura sono finiti
    if (this.festaDopoLaRegia && !this.regia && this.cantieri.length === 0) this.apriFesta();
    this.clienti.tuttiVendono = !this.tutorial.finito; // nel tutorial i clienti comprano anche senza venditore

    // Inizio più veloce: prima delle mura di pietra i clienti sono di più; dopo tornano piano piano al ritmo normale
    this.clienti.spinta = this.livelli.mura === 0 ? 1 : Math.max(0, this.clienti.spinta - dt / CONFIG.clienti.avvio.ritornoIn);

    // --- Cancelli: si aprono quando il boscaiolo si avvicina; da quello della corsa si parte ---
    // i cancelli dei lati si aprono anche per i cacciatori
    // (e per i lavoratori che arrivano a piedi)
    const cacciatori = [...this.cacciatori.map((cacciatore) => cacciatore.posizione), ...this.arrivi.filter((arrivo) => arrivo.inCammino).map((arrivo) => arrivo.posizione)];
    this.cancelli.foresta.aggiorna(dt, pos, cacciatori);
    this.cancelli.destra.aggiorna(dt, pos, cacciatori);
    // quando il boscaiolo si avvicina al cerchio CORSA la corsa si prepara in anticipo (se si allontana, la si butta)
    const zonaCorsa = this.cancelli.corsa.centroZona;
    const distanzaCorsa = Math.hypot(pos.x - zonaCorsa.x, pos.z - zonaCorsa.z);
    if (!this.vicinoAlCancello && distanzaCorsa < DISTANZA_PREPARA_CORSA) {
      this.vicinoAlCancello = true;
      this.alVicinoAlCancello(true);
    } else if (this.vicinoAlCancello && distanzaCorsa > DISTANZA_PREPARA_CORSA + 3) {
      this.vicinoAlCancello = false;
      this.alVicinoAlCancello(false);
    }
    // quello della corsa si apre anche per il boscaiolo secondario (ma la corsa la fa partire solo il giocatore)
    if (this.cancelli.corsa.aggiorna(dt, pos, this.secondario?.visibile ? [this.secondario.posizione] : [])) {
      this.cancelli.corsa.azzera();
      this.alPartenzaCorsa();
      return;
    }

    // --- Barra in alto ---
    this.schermate.aggiornaSegheria({
      soldi: this.stato.soldi,
      legna: this.catasta.quantita,
      carne: this.sportelli.carne.quantita,
    });

    // --- Salvataggio ogni tanto ---
    this.attesaSalvataggio -= dt;
    if (this.attesaSalvataggio <= 0) {
      this.salvaOra();
      this.attesaSalvataggio = OGNI_QUANTO_SALVARE;
    }
  }

  // Quante unità spostare a ogni volo: le pile grandi si spostano in pezzi più grossi,
  // così tutto passa in circa "voliPerTrasferimento" voli (deciso all'inizio del trasferimento)
  pezzoDelTrasferimento(chiave, totale) {
    if (this.trasferimento?.chiave !== chiave) {
      const unita = CONFIG.segheria.unitaPerPezzo;
      const pezzo = Math.max(unita, Math.ceil(totale / CONFIG.segheria.voliPerTrasferimento / unita) * unita);
      this.trasferimento = { chiave, pezzo };
    }
    return this.trasferimento.pezzo;
  }

  // Un pezzo vola dal deposito alla schiena del boscaiolo
  raccogli(deposito, tipo) {
    const partenza = deposito.cima();
    const quantita = deposito.prendiPezzo(this.pezzoDelTrasferimento(`raccogli-${tipo}`, deposito.quantita));
    if (quantita <= 0) return false;
    this.giocatore.chinati(); // si china a prendere il pezzo dalla catasta (e la catasta si abbassa)
    this.inVolo[tipo] += quantita;
    this.effetti.lancia(tipo, partenza, (v) => this.giocatore.cimaSchiena(v, tipo), 0, () => {
      this.inVolo[tipo] -= quantita;
      this.giocatore.aggiungi(tipo, quantita);
      suoni.suona(tipo === 'carne' ? 'carneSchiena' : 'legnaSchiena');
      this.giocatore.rimbalza(tipo === 'carne' ? 0xff9a8a : 0xffd27a, this.giocatore.cimaSchiena(new THREE.Vector3(), tipo));
    }, VOLO_CORTO);
    return true;
  }

  // Un pezzo di quel tipo vola dalla schiena alla pila dello sportello
  scarica(sportello) {
    const tipo = sportello.tipo;
    const partenza = this.giocatore.cimaSchiena(new THREE.Vector3(), tipo);
    const quantita = this.giocatore.togli(tipo, this.pezzoDelTrasferimento(`scarica-${tipo}`, this.giocatore.carico[tipo]));
    if (quantita <= 0) return false;
    if (tipo === 'legna') this.completaTutorial('legna');
    this.giocatore.chinati(); // si china a lasciare i tronchi: uno alla volta, cadono con un arco e rimbalzano sulla rastrelliera
    this.inVolo[tipo] += quantita;
    this.effetti.lancia(tipo, partenza, sportello, 0, () => {
      this.inVolo[tipo] -= quantita;
      sportello.aggiungi(quantita);
      suoni.suona(tipo === 'carne' ? 'carneDeposito' : 'legnaDeposito');
    }, VOLO_CADUTA);
    return true;
  }

  // Tutte le monete del cerchio volano verso il boscaiolo (divise in qualche mucchietto)
  raccogliSoldi(pila) {
    const totale = pila.prendiTutto();
    suoni.suona('monete');
    const mucchietti = Math.min(8, Math.max(1, Math.ceil(totale / (CONFIG.economia.soldiPerMoneta * 2))));
    let rimasti = totale;
    for (let i = 0; i < mucchietti; i++) {
      const parte = i === mucchietti - 1 ? rimasti : Math.floor(totale / mucchietti);
      rimasti -= parte;
      this.inVolo.soldi += parte;
      const partenza = pila.posizione.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.5, 0.2 + i * 0.05, (Math.random() - 0.5) * 0.4));
      const verso = (v) => this.giocatore.cimaSchiena(v, 'monete');
      this.effetti.lancia('soldi', partenza, verso, i * 0.05, () => {
        this.inVolo.soldi -= parte;
        this.stato.soldi += parte;
        this.giocatore.rimbalza(0xffe066);
      }, { durata: 0.35, altezza: 1.2, sbuffo: false });
    }
    this.effetti.testo(this.giocatore.posizione.x, 2.4, this.giocatore.posizione.z, `+${totale}`, 'buono', 'moneta');
  }

  // Scrive i progressi sul dispositivo
  salvaOra() {
    const s = this.stato;
    // ciò che è in volo (o in mano ai lavoratori) viene salvato "a casa" (catasta, tavolo della carne, tasca) per non perderlo mai
    // (anche la legna già messa nel cerchio per riparare le mura: ricaricando le mura sono di nuovo intere, quindi torna nella catasta)
    s.catasta = this.catasta.quantita + this.inVolo.legna + (this.aiutante?.carico ?? 0) + this.cerchioMura.pagato;
    s.tutorial = this.tutorial.passo;
    s.soldi = Math.round(s.soldi);
    s.schiena = { ...this.giocatore.carico };
    s.sportelli = {
      legna: this.sportelli.legna.quantita,
      carne: this.sportelli.carne.quantita + this.inVolo.carne + this.cacciatori.reduce((somma, cacciatore) => somma + cacciatore.carico, 0),
    };
    s.soldiATerra = this.soldi.valore + this.inVolo.soldi;
    s.miglioramenti = {};
    for (const [nome, comprati] of Object.entries(this.livelli)) s.miglioramenti[nome] = { comprati, pagato: 0 };
    // le monete già messe nei cerchi: per le file sono del prossimo acquisto della fila, per il pavimento del pavimento
    const pagato = (cerchio) => cerchio.pagato + cerchio.inArrivo;
    s.file = {};
    for (const fila of Object.keys(CONFIG.file)) s.file[fila] = { pagato: pagato(this.cerchi[fila]) };
    // Gruppo 9: le assi già messe nel cerchio DIFESA (scritte solo se il miglioramento le chiede: vedi prezziConAssi) e la zona segheria
    const { difesa } = this.cerchi;
    if (difesa.livello?.assi) s.file.difesa.assi = difesa.assiPagate + difesa.assiInArrivo;
    if (this.laboratorio) s.zona = this.laboratorio.dati();
    for (const nome of Object.keys(PAVIMENTI)) s.miglioramenti[nome].pagato = pagato(this.cerchi[nome]);
    s.secondarioMancano = this.secondario ? this.secondario.mancano : null;
    s.cantieri = this.cantieri.map((voce) => ({ cerchio: voce.cerchio, rimasto: voce.cantiere.rimasto, durata: voce.cantiere.durata }));
    // l'ora del salvataggio, per i guadagni di quando si è via: non torna mai indietro (vedi lavoroMentreVia)
    s.orologio = Math.max(Number(s.orologio) || 0, Date.now());
    salva(s);
  }

  disegna() {
    this.renderer.render(this.scena, this.telecamera);
  }
}
