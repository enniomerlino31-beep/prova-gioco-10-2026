// =====================================================================
//  SCHERMATE: tutto quello che si vede "sopra" il mondo 3D
//  - schermata iniziale e di fine corsa
//  - barra in alto della corsa (boscaioli, legna, carne, progresso)
//  - barra in alto della segheria (soldi, legna, carne) e suggerimenti
//  - il numero sopra la squadra e i testi volanti ("+12 legna", "-4")
// =====================================================================

import * as THREE from 'three';
import { formatta } from '../economia.js';
import { suoni } from '../motore/suoni.js';

const $ = (id) => document.getElementById(id);

export class Schermate {
  constructor(telecamera) {
    this.telecamera = telecamera;
    this.testi = []; // testi volanti attivi
    this._v = new THREE.Vector3();
  }

  // La telecamera da usare per i testi volanti (cambia tra corsa e segheria)
  impostaTelecamera(telecamera) {
    this.telecamera = telecamera;
  }

  // Collega i pulsanti alle azioni del gioco
  quandoGioca(funzione) {
    $('pulsante-inizia').addEventListener('click', funzione);
  }

  quandoFineCorsa(funzione) {
    $('pulsante-ricomincia').addEventListener('click', funzione);
  }

  // Toglie eventuali testi volanti rimasti dalla scena precedente
  pulisciTesti() {
    for (const t of this.testi) t.elemento.remove();
    this.testi = [];
  }

  mostraCorsa() {
    $('schermata-inizio').classList.add('nascosto');
    $('schermata-fine').classList.add('nascosto');
    $('hud-segheria').classList.add('nascosto');
    $('barra-mura').classList.add('nascosto');
    $('suggerimento-segheria').classList.add('nascosto');
    $('avviso-segheria').classList.add('nascosto');
    $('hud').classList.remove('nascosto');
    $('contatore-squadra').classList.remove('nascosto');
    this.pulisciTesti();
  }

  mostraSegheria(conSuggerimento) {
    $('schermata-inizio').classList.add('nascosto');
    $('schermata-fine').classList.add('nascosto');
    $('hud').classList.add('nascosto');
    $('contatore-squadra').classList.add('nascosto');
    $('hud-segheria').classList.remove('nascosto');
    $('barra-mura').classList.remove('nascosto');
    const suggerimento = $('suggerimento-segheria');
    suggerimento.classList.toggle('nascosto', !conSuggerimento);
    suggerimento.style.opacity = '1';
    this.pulisciTesti();
  }

  aggiornaMura(ratio) {
    const barra = $('barra-mura');
    const valore = $('barra-mura__valore');
    if (!barra || !valore) return;
    const ok = Math.max(0, Math.min(1, ratio));
    valore.style.width = `${Math.round(ok * 100)}%`;
    barra.classList.toggle('barra-mura--critica', ok < 0.35);
  }

  preparaAnteprimaBase() {
    const anteprima = $('base-preview');
    if (!anteprima || anteprima.dataset.caricata === 'true') return;
    const livelli = ['1', '2', '3'];
    const livello = livelli[Math.min(0, livelli.length - 1)];
    const url = `${import.meta.env.BASE_URL}base/base-livello-${livello}.webp`; // BASE_URL: nel gioco online l'indirizzo ha una sottocartella
    anteprima.dataset.caricata = 'true';
    anteprima.src = url;
  }

  // Messaggio del tutorial in alto (testo null = nasconde tutto). Se il punto del mondo da raggiungere
  // è fuori dallo schermo, una freccia sul bordo indica da che parte andare.
  mostraTutorial(testo, passo, totale, punto) {
    const riquadro = $('tutorial');
    const freccia = $('tutorial-freccia');
    if (!testo) {
      riquadro.classList.add('nascosto');
      freccia.classList.add('nascosto');
      return;
    }
    const scritta = `${passo}/${totale} ${testo}`;
    if (riquadro.dataset.scritta !== scritta) {
      riquadro.dataset.scritta = scritta;
      riquadro.innerHTML = `<span class="tutorial__passo">${passo}/${totale}</span>${testo}`;
    }
    riquadro.classList.remove('nascosto');

    const schermo = this.proietta(punto);
    const larghezza = window.innerWidth;
    const altezza = window.innerHeight;
    const margine = 36;
    const fuori = schermo.x < margine || schermo.x > larghezza - margine || schermo.y < margine || schermo.y > altezza - margine;
    freccia.classList.toggle('nascosto', !fuori);
    if (!fuori) return;
    // la freccia sta sul bordo, sulla linea che va dal centro dello schermo al punto, e punta verso di lui
    const angolo = Math.atan2(schermo.y - altezza / 2, schermo.x - larghezza / 2);
    const finoAlBordo = Math.min(
      (larghezza / 2 - margine) / Math.max(1e-6, Math.abs(Math.cos(angolo))),
      (altezza / 2 - margine) / Math.max(1e-6, Math.abs(Math.sin(angolo)))
    );
    const x = larghezza / 2 + Math.cos(angolo) * finoAlBordo;
    const y = altezza / 2 + Math.sin(angolo) * finoAlBordo;
    freccia.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${angolo}rad)`;
  }

  // Avviso grande al centro dello schermo per qualche secondo (es. "Arriva il lupo gigante!")
  mostraAvviso(testo, secondi) {
    const avviso = $('avviso-segheria');
    avviso.textContent = testo;
    avviso.classList.remove('nascosto');
    avviso.style.animation = 'none';
    void avviso.offsetWidth; // trucco per far ripartire l'animazione da capo
    avviso.style.animation = '';
    avviso.style.animationDuration = `${secondi}s`;
    clearTimeout(this.timerAvviso);
    this.timerAvviso = setTimeout(() => avviso.classList.add('nascosto'), secondi * 1000);
  }

  nascondiAvviso() {
    clearTimeout(this.timerAvviso);
    $('avviso-segheria').classList.add('nascosto');
  }

  // ---- Gruppo 8: giornata e personale ----

  // Lo schermo nero di fine giornata: sale, resta fermo, scende. "paga" è il testo sotto "Giorno N" (vuoto = niente riga).
  // nero: { entrata, fermo, uscita } in secondi (CONFIG.giornata.nero); alla fine chiama allaFine.
  mostraGiorno(giorno, paga, nero, allaFine) {
    const schermo = $('schermata-giorno');
    $('giorno-titolo').textContent = `Giorno ${giorno}`;
    $('giorno-paga').textContent = paga;
    $('giorno-paga').classList.toggle('nascosto', !paga);
    const totale = nero.entrata + nero.fermo + nero.uscita;
    schermo.style.animationDuration = `${totale}s`;
    schermo.classList.remove('nascosto', 'in-corso');
    void schermo.offsetWidth; // trucco per far ripartire l'animazione da capo
    schermo.classList.add('in-corso');
    clearTimeout(this.timerGiorno);
    this.timerGiorno = setTimeout(() => {
      schermo.classList.remove('in-corso');
      schermo.classList.add('nascosto');
      allaFine();
    }, totale * 1000);
  }

  // Sotto l'ingranaggio: l'etichetta del giorno (solo nella base, dopo il tutorial)
  // lampeggia: il pulsante attira l'attenzione finché non viene toccato la prima volta
  mostraPersonaleHud(visibile, conPulsante = false, lampeggia = false) {
    $('personale-hud').classList.toggle('nascosto', !visibile);
    $('pulsante-personale').classList.toggle('nascosto', !conPulsante);
    $('pulsante-personale').classList.toggle('lampeggia', lampeggia);
  }

  // Il testo "Giorno N" e la barretta che si riempie (si scrive solo quando cambia qualcosa: nessun peso)
  aggiornaGiorno(giorno, frazione) {
    const testo = `Giorno ${giorno}`;
    if (this.giornoMostrato !== testo) {
      this.giornoMostrato = testo;
      $('giorno-numero').textContent = testo;
    }
    const percento = Math.round(frazione * 100);
    if (this.giornoPercento !== percento) {
      this.giornoPercento = percento;
      $('giorno-barra-valore').style.width = `${percento}%`;
    }
  }

  // "Le mura sono cadute!": la partita è persa; il pulsante "Ricomincia" chiama alRicomincia
  mostraMuraCadute(alRicomincia) {
    this.nascondiAvviso();
    $('schermata-mura').classList.remove('nascosto');
    $('pulsante-mura').onclick = () => {
      $('schermata-mura').classList.add('nascosto');
      alRicomincia();
    };
  }

  // Festa di fine tutorial: "Ottimo lavoro!" con stelline e coriandoli che cadono.
  // Quando si preme "Gioca" la schermata si chiude e viene chiamata alGioca.
  mostraFesta(alGioca) {
    const schermata = $('schermata-festa');
    const coriandoli = $('coriandoli');
    lanciaCoriandoli(coriandoli);
    suoni.suona('festa');
    $('avviso-segheria').classList.add('nascosto');
    schermata.classList.remove('nascosto');
    $('pulsante-festa').onclick = () => {
      schermata.classList.add('nascosto');
      coriandoli.innerHTML = '';
      alGioca();
    };
  }

  // "Bentornato!": quanto tempo si è stati via, quanta legna ha portato il boscaiolo secondario e quante monete
  // si sono guadagnate. guadagno: { secondi, legna, monete }; alRaccogli: quando si preme "Raccogli"
  // spiegazione: solo la prima volta (avviso "ritornoAssenza"), una frase che spiega come funziona; altrimenti null
  mostraBentornato(guadagno, alRaccogli, spiegazione = null) {
    const schermata = $('schermata-bentornato');
    const coriandoli = $('coriandoli-bentornato');
    lanciaCoriandoli(coriandoli);
    suoni.suona('festa');
    $('bentornato-tempo').textContent = spiegazione
      ? `Sei stato via ${durataInParole(guadagno.secondi)}. ${spiegazione}`
      : `Mentre eri via (${durataInParole(guadagno.secondi)}) la tua segheria ha continuato a lavorare.`;
    const riga = (nome, valore, classe = '') => `<div class="dato ${classe}"><span>${nome}</span><span>${valore}</span></div>`;
    $('bentornato-dati').innerHTML =
      (guadagno.legna > 0 ? riga('<span class="hud-icon hud-icon--log hud-icon--mini"></span> Legna del boscaiolo secondario', `+${formatta(guadagno.legna)}`) : '') +
      riga('<span class="hud-icon hud-icon--coin hud-icon--mini"></span> Monete guadagnate', `+${formatta(guadagno.monete)}`, 'totale');
    $('avviso-segheria').classList.add('nascosto');
    schermata.classList.remove('nascosto');
    $('pulsante-bentornato').onclick = () => {
      schermata.classList.add('nascosto');
      coriandoli.innerHTML = '';
      alRaccogli();
    };
  }

  // Il suggerimento in basso svanisce quando il giocatore inizia a camminare
  nascondiSuggerimento() {
    const suggerimento = $('suggerimento-segheria');
    suggerimento.style.opacity = '0';
    setTimeout(() => suggerimento.classList.add('nascosto'), 700);
  }

  aggiornaSegheria({ soldi, legna, carne }) {
    this.aggiornaContatore('sg-soldi', soldi);
    this.aggiornaContatore('sg-legna', legna);
    this.aggiornaContatore('sg-carne', carne);
  }

  mostraFine(risultato) {
    $('hud').classList.add('nascosto');
    $('contatore-squadra').classList.add('nascosto');
    const dati = $('fine-dati');
    const riga = (nome, valore, classe = '') => `<div class="dato ${classe}"><span>${nome}</span><span>${valore}</span></div>`;

    const icona = (nome) => `<span class="hud-icon hud-icon--${nome} hud-icon--mini"></span>`;
    if (risultato.vinto) {
      $('fine-titolo').textContent = risultato.orsoSconfitto ? `Orso livello ${risultato.livelloOrso} sconfitto!` : 'Arrivati alla segheria!';
      $('fine-messaggio').textContent =
        risultato.moltiplicatore >= 10 ? 'Che scalata! Il bottino si moltiplica.' : risultato.orsoSconfitto ? 'Che fatica! Più boscaioli arrivano all’orso, più in alto si sale.' : 'Buona corsa! Con più boscaioli si sale più in alto.';
      const legnaMoltiplicata = risultato.legnaFinale;
      dati.innerHTML =
        riga(`${icona('axe')} Boscaioli arrivati`, risultato.boscaioliArrivati) +
        riga(`${icona('log')} Legna sul carro`, risultato.legna) +
        riga(`${icona('meat')} Carne sul carro`, risultato.carne) +
        riga(`${icona('mountain')} Gradino raggiunto`, `x${risultato.moltiplicatore}`) +
        (risultato.carneOrso > 0 ? riga(`${icona('meat')} Carne dell’orso (non moltiplicata)`, `+${risultato.carneOrso} carne`) : '') +
        (risultato.bonusLegna > 0 ? riga(`${icona('log')} Bonus prima corsa`, `+${risultato.bonusLegna} legna`) : '') +
        riga('Bottino totale', `${legnaMoltiplicata + (risultato.bonusLegna ?? 0)} legna · ${risultato.carneFinale} carne`, 'totale');
    } else if (risultato.orsoVince) {
      $('fine-titolo').textContent = `L’orso livello ${risultato.livelloOrso} ha vinto!`;
      $('fine-messaggio').textContent =
        'I boscaioli sono finiti prima dell’orso: non si sale la scalinata. Porti a casa SOLO la legna raccolta con gli alberi, senza moltiplicatori e senza carne. Alla prossima corsa c’è di nuovo lui, allo stesso livello: scegli porte migliori!';
      dati.innerHTML =
        riga(`${icona('log')} Legna portata a casa (solo dagli alberi)`, risultato.legnaPortata) +
        riga(`${icona('meat')} Carne persa`, risultato.carnePersa) +
        riga('Bottino totale', `${risultato.legnaPortata} legna · 0 carne`, 'totale');
    } else {
      $('fine-titolo').textContent = 'Squadra sconfitta!';
      $('fine-messaggio').textContent =
        'Tutti i boscaioli sono caduti: il carico è andato perso. Scegli porte migliori ed evita rocce e lupi! Torna alla segheria e riprova.';
      dati.innerHTML =
        riga(`${icona('log')} Legna persa`, risultato.legnaPersa) + riga(`${icona('meat')} Carne persa`, risultato.carnePersa);
    }
    $('schermata-fine').classList.remove('nascosto');
  }

  // Aggiorna la barra in alto e il numero sopra la squadra
  aggiornaCorsa({ boscaioli, legna, carne, progresso, posizioneContatore }) {
    $('hud-boscaioli').textContent = boscaioli;
    this.aggiornaContatore('legna', legna);
    this.aggiornaContatore('carne', carne);
    $('hud-progresso').style.width = `${Math.round(progresso * 100)}%`;
    $('contatore-squadra').textContent = boscaioli;
    this.posizionaContatore(posizioneContatore);
  }

  // Mette il numero dei boscaioli sopra la squadra, nel punto dello schermo dove la telecamera la mostra adesso.
  // Va richiamata anche quando la corsa è ferma ma la telecamera si muove (avvisi delle novità): il numero sta attaccato alla squadra.
  posizionaContatore(posizione) {
    this.telecamera.updateMatrixWorld(); // la telecamera può essersi mossa un attimo fa
    const schermo = this.proietta(posizione);
    const contatore = $('contatore-squadra');
    contatore.style.transform = `translate(${schermo.x}px, ${schermo.y}px) translate(-50%, -100%)`;
    contatore.style.visibility = this._v.z > 1 ? 'hidden' : ''; // la squadra è dietro la telecamera: il numero non si vede (non deve comparire a specchio)
  }

  // Scrive un valore (legna, carne, soldi...); se è aumentato, il contatore fa un "pulse"
  aggiornaContatore(nome, valore) {
    const numero = $(`hud-${nome}`);
    const precedente = Number(numero.dataset.valore ?? 0);
    if (numero.dataset.valore !== undefined && precedente === valore) return;
    const aumentato = numero.dataset.valore !== undefined && valore > precedente;
    numero.dataset.valore = String(valore);
    numero.textContent = formatta(valore);
    if (aumentato) {
      const pillola = $(`pillola-${nome}`);
      pillola.classList.remove('pulse');
      void pillola.offsetWidth; // trucco per far ripartire l'animazione da capo
      pillola.classList.add('pulse');
    }
  }

  // Mostra un testo che sale e svanisce in un punto del mondo 3D
  // icona: 'moneta' = dopo il numero c'è l'icona della moneta (tutto quello che è soldi nel gioco è monete);
  // il resto del testo, se c'è, va dopo l'icona (es. "+2" moneta "mancia")
  testoVolante(x, y, z, testo, tipo = 'buono', icona = null) {
    const elemento = document.createElement('div');
    elemento.className = `testo-volante ${tipo}`;
    if (icona === 'moneta') {
      const [numero, ...resto] = testo.split(' ');
      elemento.append(numero);
      const moneta = document.createElement('span');
      moneta.className = 'hud-icon hud-icon--coin';
      elemento.append(moneta);
      if (resto.length) elemento.append(resto.join(' '));
    } else {
      elemento.textContent = testo;
    }
    $('testi-mondo').appendChild(elemento);
    this.testi.push({ elemento, posizione: new THREE.Vector3(x, y, z), vita: 0 });
  }

  // Da chiamare a ogni fotogramma: muove i testi volanti
  aggiorna(dt) {
    for (const t of this.testi) {
      t.vita += dt;
      t.posizione.y += dt * 1.5;
      const schermo = this.proietta(t.posizione);
      const scala = t.vita < 0.15 ? 0.6 + t.vita * 3 : 1.05;
      t.elemento.style.transform = `translate(${schermo.x}px, ${schermo.y}px) translate(-50%, -50%) scale(${scala})`;
      t.elemento.style.opacity = String(Math.max(0, 1 - Math.max(0, t.vita - 0.7) / 0.5));
    }
    this.testi = this.testi.filter((t) => {
      if (t.vita > 1.2) {
        t.elemento.remove();
        return false;
      }
      return true;
    });
  }

  // Trasforma un punto del mondo 3D nella posizione sullo schermo (in pixel)
  proietta(punto) {
    this._v.copy(punto).project(this.telecamera);
    return {
      x: (this._v.x * 0.5 + 0.5) * window.innerWidth,
      y: (-this._v.y * 0.5 + 0.5) * window.innerHeight,
    };
  }
}

// Fa cadere i coriandoli colorati nel contenitore (per le schermate di festa)
function lanciaCoriandoli(contenitore) {
  contenitore.innerHTML = '';
  const colori = ['#ffd23f', '#ff6b6b', '#4fc3f7', '#7ee07e', '#ff9a1f', '#c38bff', '#ffffff'];
  for (let i = 0; i < 60; i++) {
    const pezzo = document.createElement('div');
    pezzo.className = 'coriandolo';
    pezzo.style.left = `${Math.random() * 100}%`;
    pezzo.style.background = colori[i % colori.length];
    pezzo.style.animationDuration = `${2.2 + Math.random() * 2}s`;
    pezzo.style.animationDelay = `${Math.random() * 1.2}s`;
    pezzo.style.setProperty('--deriva', `${(Math.random() - 0.5) * 160}px`);
    pezzo.style.setProperty('--giri', `${(Math.random() - 0.5) * 1440}deg`);
    contenitore.appendChild(pezzo);
  }
}

// Un tempo in parole: 4380 secondi → "1 ora e 13 minuti"
function durataInParole(secondi) {
  const minutiTotali = Math.max(1, Math.round(secondi / 60));
  const ore = Math.floor(minutiTotali / 60);
  const minuti = minutiTotali % 60;
  const parteOre = ore === 1 ? '1 ora' : `${ore} ore`;
  const parteMinuti = minuti === 1 ? '1 minuto' : `${minuti} minuti`;
  if (ore === 0) return parteMinuti;
  return minuti === 0 ? parteOre : `${parteOre} e ${parteMinuti}`;
}
