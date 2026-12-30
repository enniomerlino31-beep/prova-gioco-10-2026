// =====================================================================
//  AVVISI DELLE NOVITÀ (mini tutorial)
//  La PRIMA volta che compare una novità (il primo lupo, le prime mura rovinate, l'orso...):
//   1. il gioco si ferma;
//   2. la telecamera va con calma sulla novità;
//   3. compare un riquadro con un titolo e una o due frasi cortissime;
//   4. un tocco chiude il riquadro, la telecamera torna sul boscaiolo (o sulla squadra) e il gioco riparte.
//  Ogni avviso compare UNA VOLTA SOLA: è segnato come "visto" nel salvataggio (stato.avvisiVisti), anche
//  quando si ricomincia dopo la caduta delle mura. Con ?avvisi nell'indirizzo (solo in locale) si rivedono tutti.
//
//  PER AGGIUNGERE UN NUOVO AVVISO:
//   1. scrivi titolo e testo qui sotto, in AVVISI;
//   2. nel punto del gioco in cui la novità compare chiama  avvisi.chiedi('nome', { punto, zoom, ... })
//      (nella base si fa in Segheria.controllaAvvisi, nella corsa in Corsa.controllaAvvisi).
//   chiedi() non fa niente se l'avviso è già stato visto o se ce n'è un altro in corso: si può richiamare a ogni
//  fotogramma finché la novità c'è, parte da solo appena si può.
//  Il gioco che ospita l'avviso (base o corsa) deve fermarsi finché avvisi.attivo è vero e, a ogni fotogramma,
//  chiamare avvisi.aggiorna(dt, muoviTelecamera) (vedi Segheria.aggiornaAvviso e Corsa.aggiornaAvviso).
// =====================================================================

import { CONFIG } from './config.js';
import { suoni } from './motore/suoni.js';

// I testi sono cortissimi e d’impatto: un titolo e al massimo due frasi brevi. I numeri si prendono da config.js. 'ritornoAssenza' non ha la telecamera: il suo testo compare dentro
// la schermata "Bentornato!" (vedi Segheria.apriBentornato).
export const AVVISI = {
  primoLupo: {
    titolo: 'Arrivano i lupi!',
    testo: 'Colpiscili con l’ascia e raccogli la carne.',
  },
  muraDanneggiate: {
    titolo: 'Le mura cedono!',
    testo: `Porta ${CONFIG.muraAllarme.legnaRiparazione} legna nel cerchio verde.`,
  },
  lupoGigante: {
    titolo: 'Il lupo gigante!',
    testo: 'È fortissimo. Difendi le mura!',
  },
  primaCorsa: {
    titolo: 'Scegli la porta!',
    testo: 'Azzurra: più boscaioli. Rossa: meno.',
  },
  orsoCorsa: {
    titolo: 'L’orso gigante!',
    testo: 'Più siete, più è facile batterlo.',
  },
  scalinata: {
    titolo: 'Sali più che puoi!',
    testo: 'Ogni gradino aumenta il bottino.',
  },
  boscaioloSecondario: {
    titolo: 'Un nuovo boscaiolo!',
    testo: 'Porta legna da solo, anche a gioco chiuso.',
  },
  // --- Gruppo 7: nuova economia ---
  venditoreLegna: {
    titolo: 'Assumi il venditore!',
    testo: 'È gratis e vende la tua legna.',
  },
  primoCantiere: {
    titolo: 'Lavori in corso!',
    testo: 'Tra poco sarà tutto pronto.',
  },
  aiutante: {
    titolo: 'Ecco l’aiutante!',
    testo: 'Porta la legna allo sportello per te.',
  },
  pavimento: {
    titolo: 'Pavimento nuovo!',
    testo: 'La tua base è più bella.',
  },

  legnaInEsaurimento: {
    titolo: 'Poca legna!',
    testo: 'Fai una corsa per prenderne altra.',
  },
  venditoreCarne: {
    titolo: 'Ora vendi la carne!',
    testo: 'Ci pensa lui, allo sportello CARNE.',
  },
  // --- Gruppo 8: giornata e personale ---
  giornata: {
    titolo: 'La giornata sta per finire!',
    testo: 'La paga dei lavoratori parte da sola.',
  },
  personale: {
    titolo: 'La tua squadra!',
    testo: 'Tocca il pulsante che lampeggia.',
  },
  pagaMancante: {
    titolo: 'Monete finite!',
    testo: 'Chi non è pagato va a casa. Richiamalo dal menu.',
  },
  stanchezza: {
    titolo: 'Si è addormentato!',
    testo: 'Toccalo per svegliarlo.',
  },
  // --- Gruppo 9: segheria e falegnameria ---
  espandi: {
    titolo: 'Nuovo spazio!',
    testo: 'Allarga la base: avrai la segheria.',
  },
  segheria: {
    titolo: 'Ecco la segheria!',
    testo: 'Porta legna alla sega: diventa assi.',
  },
  serviAssi: {
    titolo: 'Ora servono le assi!',
    testo: 'Sul cerchio partono da sole dalla pila.',
  },
  segantino: {
    titolo: 'Il segantino!',
    testo: 'Prende la legna e fa le assi da solo.',
  },
  falegnameria: {
    titolo: 'La falegnameria!',
    testo: 'Con le assi costruisci cose da vendere.',
  },
  falegname: {
    titolo: 'Il falegname!',
    testo: 'Costruisce tutto lui, senza di te.',
  },
  nuovoProdotto: {
    titolo: 'Nuovo prodotto!',
    testo: 'Si vende a un prezzo più alto.',
  },
  primaVenditaMobili: {
    titolo: 'Prima vendita!',
    testo: 'Le monete sono accanto allo sportello MOBILI.',
  },
  laboratorioFermo: {
    titolo: 'La sega è ferma!',
    testo: 'Serve più legna nella catasta.',
  },
  scaffalePieno: {
    titolo: 'Scaffale pieno!',
    testo: 'Aspetta i clienti: poi si riparte.',
  },
  ritornoAssenza: {
    titolo: 'Bentornato!',
    testo: 'Ecco cosa hai guadagnato.',
  },
};

const $ = (id) => document.getElementById(id);

export class Avvisi {
  // stato: il salvataggio (ci si scrive stato.avvisiVisti); salva: funzione che lo scrive sul dispositivo
  constructor(stato, salva) {
    this.stato = stato;
    this.salva = salva;
    this.corrente = null;       // l'avviso in corso: { id, punto, zoom, fase, tempo, ... } (null = nessuno)
    this.vistiInProva = new Set(); // le prove (?orso...) non toccano la partita salvata: lì gli avvisi si ricordano solo finché la pagina resta aperta
    this.schermata = $('schermata-novita');
    // un tocco sul riquadro (o Invio) lo chiude, ma non subito dopo che è comparso
    this.schermata.addEventListener('click', () => this.chiudi());
    window.addEventListener('keydown', (evento) => {
      if (evento.key === 'Enter') this.chiudi();
    });
  }

  // Il gioco deve restare fermo
  get attivo() {
    return this.corrente !== null;
  }

  visto(id, prova = false) {
    return prova ? this.vistiInProva.has(id) : this.stato.avvisiVisti.includes(id);
  }

  segna(id, prova = false) {
    if (this.visto(id, prova)) return;
    if (prova) this.vistiInProva.add(id);
    else this.stato.avvisiVisti.push(id);
  }

  // Vuole mostrare l'avviso "id". Se è già stato visto o ce n'è un altro in corso non fa niente (restituisce false).
  //  punto: dove guarda la telecamera (un Vector3 del mondo; la telecamera della corsa guarda solo la distanza z)
  //  zoom: quanto lontano guardare (come nella telecamera del gioco che lo ospita)
  //  prova: è una prova (?orso...), non si salva
  //  alMostrare / allaChiusura: funzioni chiamate quando compare e quando si è chiuso del tutto (es. per spegnere e riaccendere il joystick)
  chiedi(id, { punto, zoom = 1, prova = false, alMostrare = () => {}, allaChiusura = () => {} }) {
    if (this.corrente || this.visto(id, prova) || !AVVISI[id]) return false;
    this.corrente = { id, punto, zoom, prova, alMostrare, allaChiusura, fase: 'viaggio', tempo: 0, apertoAlle: 0 };
    return true;
  }

  // Come chiedi(), ma senza telecamera: restituisce subito il testo (e segna l'avviso come visto) oppure null se non va mostrato.
  // Serve a chi mostra l'avviso dentro un'altra schermata (la schermata "Bentornato!").
  consuma(id) {
    if (this.corrente || this.visto(id) || !AVVISI[id]) return null;
    this.segna(id);
    this.salva();
    return AVVISI[id];
  }

  // Da chiamare a ogni fotogramma mentre l'avviso è attivo.
  // muoviTelecamera(punto, zoom, dt, morbidezza): porta la telecamera sul punto; punto = null vuol dire "torna sul boscaiolo (o sulla squadra)"
  aggiorna(dt, muoviTelecamera) {
    const a = this.corrente;
    if (!a) return;
    const C = CONFIG.avvisi;
    a.tempo += dt;
    if (a.fase === 'viaggio') {
      muoviTelecamera(a.punto, a.zoom, dt, C.morbidezza);
      if (a.tempo >= C.viaggio) this.apri();
    } else if (a.fase === 'attesa') {
      muoviTelecamera(a.punto, a.zoom, dt, C.morbidezza);
    } else {
      muoviTelecamera(null, 1, dt, C.morbidezza);
      if (a.tempo >= C.ritorno) {
        this.corrente = null;
        a.allaChiusura();
      }
    }
  }

  // La telecamera è arrivata: compare il riquadro e l'avviso conta come visto
  apri() {
    const a = this.corrente;
    const testi = AVVISI[a.id];
    a.fase = 'attesa';
    a.tempo = 0;
    a.apertoAlle = performance.now();
    this.segna(a.id, a.prova);
    if (!a.prova) this.salva();
    $('novita-titolo').textContent = testi.titolo;
    $('novita-testo').textContent = testi.testo;
    $('avviso-segheria').classList.add('nascosto'); // la scritta grande (es. "Le mura stanno cedendo!") lascia il posto al riquadro
    this.schermata.classList.remove('nascosto');
    suoni.suona('acquisto');
    a.alMostrare();
  }

  // Un tocco: chiude il riquadro e comincia il ritorno della telecamera
  chiudi() {
    const a = this.corrente;
    if (!a || a.fase !== 'attesa' || performance.now() - a.apertoAlle < CONFIG.avvisi.attesaTocco * 1000) return;
    this.schermata.classList.add('nascosto');
    suoni.suona('clic');
    a.fase = 'ritorno';
    a.tempo = 0;
  }
}
