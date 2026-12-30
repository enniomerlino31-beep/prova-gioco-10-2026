// =====================================================================
//  CONFIGURAZIONE DEL GIOCO
//  Qui ci sono TUTTI i numeri che puoi cambiare per regolare il gioco.
//  Cambia un numero, salva il file e il gioco nel browser si ricarica da solo.
//  Le distanze sono in "metri" del mondo 3D (un boscaiolo è alto circa 1 metro).
// =====================================================================

// Gruppo 9: a che passo della fila ZONA (CONFIG.file.zona) si arriva comprando ogni cosa: è comprata quando i passi fatti sono almeno questi
export const PASSO_ZONA = { espandi: 1, segantino: 2, falegnameria: 3, falegname: 4, sedie: 5, segaVeloce: 6, slitte: 7, attrezzi: 8 };

export const CONFIG = {
  // ---------------- PISTA ----------------
  pista: {
    larghezza: 10,          // larghezza della pista su cui corre la squadra (metri)
    lunghezza: 600,         // lunghezza della corsa prima della salita finale (metri)
    inizioOggetti: 35,      // a che distanza dalla partenza compaiono i primi oggetti (metri)
    margineFinale: 25,      // spazio libero prima della salita finale (metri)
  },

  // ---------------- SQUADRA DI BOSCAIOLI ----------------
  squadra: {
    boscaioliIniziali: 8,       // quanti boscaioli partono all'inizio della corsa
    velocitaBase: 13,           // velocità in avanti con il carro vuoto (metri al secondo)
    velocitaLaterale: 14,       // velocità massima a destra/sinistra con il carro vuoto (metri al secondo)
    massimoVisibili: 120,       // quanti omini al massimo vengono disegnati (oltre, aumenta solo il numero)
    dimensioneOmino: 1.3,       // grandezza di ogni boscaiolo (1 = alto circa 1,3 metri)
    distanzaTraOmini: 0.55,     // spazio tra un omino e l'altro nella formazione (metri)
    larghezzaMassimaFolla: 3.3, // la formazione non diventa mai più larga di così: se gli omini sono tanti si allunga all'indietro (metri)
    raggioCollisioneOmino: 0.2, // "ingombro" di ogni omino per gli urti: un po' più piccolo di quello che si vede (metri)
    // Movimento a destra/sinistra nella corsa: dolce ma sempre pronto al dito
    rispostaLaterale: 24,       // quanto in fretta la squadra segue il dito (più alto = più preciso e immediato, più basso = più morbido); 24 = ci mette circa 0,1 secondi
    inclinazioneLaterale: 0.022, // quanto si inclinano nella direzione in cui vanno (radianti per ogni metro al secondo di velocità)
    inclinazioneMassima: 0.3,   // inclinazione massima (radianti, 0.3 = circa 17 gradi)
    ritardoOnda: 0.035,         // secondi di ritardo in più per ogni fila: il gruppo segue il primo come un'onda (0 = tutti rigidi insieme)
    ondaMassima: 0.55,          // di quanto, al massimo, una fila può restare indietro rispetto alla squadra (metri)
  },

  // ---------------- CONTROLLI ----------------
  controlli: {
    sensibilitaDito: 1.4,       // quanto si sposta la squadra trascinando il dito (1 = larghezza schermo = larghezza pista)
    velocitaTastiera: 12,       // velocità dello spostamento con le frecce/A-D (metri al secondo)
  },

  // ---------------- GRAFICA ----------------
  grafica: {
    pixelMassimi: 1.5,   // dettaglio massimo dello schermo (pixel disegnati per ogni punto): 1 = leggero, 2 = nitido, il telefono ne ha spesso 3
  },

  // ---------------- AUDIO ----------------
  audio: {
    volumeEffetti: 0.5,         // volume generale degli effetti (0-1); ogni effetto ha poi il suo, in motore/suoni.js
    volumeMusica: 0.15,         // volume generale della musica (0-1)
    musicaSottoEffetti: 0.4,    // la musica non supera mai questa parte del volume degli effetti (così sta sempre sotto)
    pausaGrida: 3.5,            // secondi minimi tra due grida dei boscaioli nella corsa
    colpiTaglio: 0.2,           // secondi minimi tra due colpi d'ascia sentiti mentre si taglia un albero (tanti boscaioli = colpi più fitti, ma mai sotto questo)
    gridaCorsa: [5, 9],         // ogni quanti secondi (da-a, a caso) i boscaioli gridano mentre corrono
  },

  // ---------------- CARRO E CARICO ----------------
  carro: {
    distanzaDallaSquadra: 0.3,   // spazio tra l'ultimo boscaiolo e la punta del timone del carro (metri)
    larghezzaIniziale: 1.8,      // larghezza del carro vuoto (metri)
    crescitaMassima: 1.0,        // di quanto può ingrandirsi al massimo (1.0 = diventa largo il doppio)
    caricoPerCrescita: 150,      // con questo carico (legna + carne) il carro è cresciuto di circa 2/3 del massimo
    pesoPerLegna: 1,             // quanto pesa ogni unità di legna
    pesoPerCarne: 1.5,           // quanto pesa ogni unità di carne
    forzaPerBoscaiolo: 10,       // quanto peso "regge" ogni boscaiolo senza rallentare troppo
    rallentamentoMassimo: 0.55,  // con un carico enorme la velocità in avanti scende fino a perdere il 55%
    perditaAgilitaMassima: 0.35, // con un carico enorme lo spostamento laterale perde AL MASSIMO il 35% (si riesce sempre a schivare)
    prontezzaCarro: 10,          // quanto velocemente il carro segue la squadra di lato (più alto = più preciso)
    riduzioneCollisione: 0.8,    // gli urti del carro contano solo sull'80% della sua larghezza (perdona i colpi di striscio)
    legnaPerTronco: 8,           // ogni quanta legna compare un tronco in più sulla pila del carro (prima 4; la pila è piena a 36 tronchi = 288 legna e poi smette di crescere)
    tronchiMassimi: 36,          // tronchi disegnati al massimo; oltre, la pila diventa "cataste" più grosse
    carnePerPezzo: 4,            // ogni quanta carne compare un pezzo in più sul carro
    pezziCarneMassimi: 12,       // pezzi di carne disegnati al massimo sul carro
    caricoPersoSuRoccia: 0.2,    // quando il carro urta una roccia perde questa parte del carico (0.2 = 20%)
    caricoPersoSuAlbero: 0.1,    // quando il carro urta un albero in piedi perde questa parte del carico (0.1 = 10%)
  },

  // ---------------- OGGETTI CHE VOLANO SUL CARRO ----------------
  volo: {
    durata: 0.65,            // quanti secondi impiega un tronco (o la carne) a volare fino al carro
    altezzaArco: 4,          // quanto sale l'arco del volo (metri)
    tronchiPerAlbero: 3,     // quanti tronchi volano da ogni albero abbattuto
    intervallo: 0.12,        // pausa tra un tronco e il successivo (secondi)
  },

  // ---------------- PORTE CON I NUMERI ----------------
  porte: {
    numeroCoppie: 10,        // quante coppie di porte ci sono in ogni corsa (prima 7), distribuite lungo tutta la corsa
    sommaMinima: 4,          // porta "+": numero minimo all'inizio della corsa
    sommaMassima: 20,        // porta "+": numero massimo all'inizio della corsa
    sottrazioneMinima: 3,    // porta "-": numero minimo all'inizio della corsa
    sottrazioneMassima: 12,  // porta "-": numero massimo all'inizio della corsa
    crescitaSomme: 4,        // alla fine della corsa le somme "+" sono (1 + questo) volte più grandi: le porte buone sono più generose nella seconda metà
    crescitaSottrazioni: 3,  // lo stesso per le sottrazioni "-" (così scegliere male costa sempre, anche con squadre grandi)
    probabilitaX2: 0.25,     // probabilità che la porta buona sia "x2"
    probabilitaX3: [0.06, 0.14],   // probabilità di "x3": all'inizio e alla fine della corsa (cresce piano piano)
    probabilitaX4: [0, 0.08],     // probabilità di "x4": dopo il 35% della corsa, fino a questo valore alla fine
    probabilitaX5: [0, 0.04],     // probabilità di "x5": dopo il 60% della corsa, fino a questo valore alla fine
    probabilitaDiviso: 0.3,  // probabilità che la porta cattiva sia "÷2" invece di "-"
    probabilitaDueBuone: 0.2,// probabilità che entrambe le porte siano buone (ma diverse)
    coppieRosse: 2,          // quante coppie (su 10) hanno tutte e due le porte rosse: una toglie un numero fisso, l'altra divide (mai la prima coppia, mai nella prima corsa)
    rosseMinimo: 10,         // la porta rossa "-" di queste coppie: numero fisso all'inizio della corsa...
    rosseMassimo: 120,       // ...e alla fine (cresce con la corsa, arrotondato a numeri tondi)
    rosseDiviso3: 0.4,       // probabilità che la porta rossa che divide sia "÷3" invece di "÷2"
  },

  // ---------------- ALBERI ----------------
  alberi: {
    resistenza: 14,          // "vita" di un albero: colpi d'ascia necessari per abbatterlo
    forzaAscia: 1,           // colpi d'ascia al secondo di ogni boscaiolo
    tempoMinimoTaglio: 0.25, // anche con tantissimi boscaioli il taglio dura almeno questi secondi
    legnaPerAlbero: 10,      // legna che finisce sul carro per ogni albero abbattuto (Gruppo 7: la legna arriva più lentamente; prima 12, per un po' 16)
    raggio: 0.9,             // ingombro di un albero (metri)
  },

  // ---------------- ROCCE ----------------
  rocce: {
    raggioCollisione: 0.75,  // ingombro della roccia per gli urti (quella disegnata è larga circa 1,1 m di raggio)
    // Ogni omino che tocca davvero la roccia viene eliminato: un colpo di striscio costa pochi omini.
  },

  // ---------------- LUPI ----------------
  lupi: {
    lupiPerBrancoMinimo: 2,      // lupi minimi in un branco
    lupiPerBrancoMassimo: 4,     // lupi massimi in un branco
    boscaioliPerLupo: 3,         // boscaioli eliminati da ogni lupo che combatte con la squadra
    carnePerLupo: 2,             // carne lasciata da ogni lupo sconfitto
    dimensione: 1.5,             // grandezza del lupo disegnato (1 = lungo circa 1,1 metri)
    raggioCollisione: 0.55,      // ingombro di un lupo per gli urti, un po' più piccolo di quello disegnato (metri)
    probabilitaCorrono: 0.5,     // probabilità che il branco corra incontro alla squadra invece di stare fermo
    velocita: 5,                 // velocità dei lupi che corrono incontro (metri al secondo)
    distanzaAttivazione: 40,     // a che distanza dalla squadra i lupi iniziano a correre (metri)
    caricoRubatoDalCarro: 0.1,   // se un lupo raggiunge il carro ruba questa parte del carico (0.1 = 10%)
  },

  // ---------------- GENERAZIONE DEL LIVELLO ----------------
  livello: {
    distanzaMinimaSezioni: 20, // distanza minima tra un gruppo di oggetti e il successivo (metri): tempo per reagire
    distanzaMassimaSezioni: 26,// distanza massima tra un gruppo di oggetti e il successivo (metri)
    pesoAlberi: 8,           // quanto spesso escono file di alberi (più alto = più spesso)
    pesoRocce: 2,            // quanto spesso escono rocce
    pesoLupi: 2,             // quanto spesso escono branchi di lupi
    pesoMisto: 2,            // quanto spesso escono alberi insieme a rocce o lupi
    margineLibero: 0.8,      // spazio in più lasciato nel passaggio libero, oltre alla larghezza di squadra e carro (metri)
    seme: 0,                 // 0 = livello diverso ogni volta; un altro numero = sempre lo stesso livello
  },

  // ---------------- SALITA FINALE ----------------
  salita: {
    moltiplicatori: Array.from({ length: 20 }, (_, i) => i + 1), // moltiplicatore di ogni gradino, dal basso verso l'alto: da x1 a x20 (prima fino a x10)
    altezzaGradino: 0.5,     // altezza di ogni gradino (metri; prima 0,7, ora i gradini sono 20)
    profonditaGradino: 4.5,  // lunghezza di ogni gradino (metri)
    velocita: 8,             // velocità della squadra in salita (metri al secondo; prima 6, ora i gradini sono 20)
    costoBase: 14,           // boscaioli che restano indietro sul primo gradino (stanchi!) con un carro vuoto (in origine 2; per un po' 2,5)
    crescitaCosto: 0.20,     // ogni gradino costa questa parte in più del precedente (0.20 = +20%; in origine 0.35, che a 20 gradini era impossibile; per un po' 0.23)
    pesoRiferimento: 600,    // con questo peso sul carro ogni gradino costa il doppio (prima 150: con tanta legna dagli alberi i gradini sarebbero stati impossibili)
  },

  // ---------------- ORSO GIGANTE (fine corsa) ----------------
  // Alla fine della corsa, davanti alla scalinata, c'è l'orso. Lo scontro è automatico: i boscaioli corrono da lui a ondate, ognuno che lo colpisce
  // gli toglie 1 punto di vita e sparisce; ogni zampata ne fa volare via qualcuno. Se l'orso cade si sale la scalinata, se finiscono i boscaioli si perde.
  orso: {
    vita: 300,               // punti di vita dell'orso al livello 1 (un boscaiolo che lo colpisce ne toglie 1; prima 200)
    crescitaVita: 0.08,      // a ogni livello ha questa parte di vita in più (0.08 = +8%; prima 0.12): livello 2 = 324, 3 = 350, 5 = 408, 10 = 600
    livelloMassimoForza: 25, // oltre questo livello la vita non cresce più
    corseSaltate: [3, 5],    // dopo che è stato sconfitto non compare per un numero di corse a caso tra questi due (si va dritti alla scalinata)
    carne: 100,              // unità di carne in più nel bottino quando viene sconfitto (NON moltiplicate dalla scalinata)
    grandezza: 2.8,          // quanto è grande il modello (il lupo gigante è circa 1,6 metri di lunghezza, l'orso circa 5 e alto 6 quando si alza)
    distanzaScontro: 15,     // a che distanza dall'orso si ferma la squadra (metri)
    distanzaOrso: 3,         // quanto prima dell'inizio della scalinata sta l'orso (metri)
    tempoRuggito: 2.6,       // secondi in cui, appena arrivata la squadra, si alza sulle zampe di dietro e ruggisce (scritta "Orso livello N")
    ondate: 13,              // in quante ondate arrivano i boscaioli per portargli via tutta la vita (più ondate = scontro più lungo)
    pausaOndate: 0.4,        // secondi tra un'ondata e la successiva: durata dello scontro = ondate x pausa (circa 5-6 secondi, più la corsa verso di lui)
    velocitaAttacco: 15,     // velocità dei boscaioli che corrono da lui (metri al secondo)
    zampata: [0.8, 1.2],     // secondi tra una zampata e la successiva, a caso tra questi due
    boscaioliPerZampata: 0.025,  // ogni zampata fa volare via questa parte della vita massima dell'orso in boscaioli (prima 0.018, poi 0.03): livello 1 = 8, livello 5 = 11, livello 10 = 15
    zampataMinimo: 7,        // ...ma mai meno di questi (prima 3)
    gridaScontro: [1.8, 3.2],   // ogni quanti secondi (da-a, a caso) i boscaioli gridano mentre combattono (le grida e il loro volume sono in motore/suoni.js)
    boscaioliGridaFolla: 100,   // da questo numero di boscaioli in su le grida sono spesso quelle di gruppo, più piene
    schiantoOgni: 4,         // ogni quanti attacchi l'orso si alza sulle zampe di dietro e batte a terra con tutte e due le zampe: colpo più forte, onda di neve
    schiantoForza: 2,        // lo schianto fa volare via questo numero di volte i boscaioli di una zampata
    furiaSotto: 0.3,         // sotto questa parte di vita (0.3 = 30%) l'orso diventa furioso: occhi più luminosi, ruggito...
    furiaVelocita: 0.6,      // ...e attacca più spesso (il tempo tra un attacco e l'altro si moltiplica per questo)
    rallentatore: [0.5, 0.25], // il colpo finale va al rallentatore: [secondi veri, velocità del tempo (0.25 = quattro volte più lento)]
    tremitoTelecamera: [0.3, 0.7], // quanto trema la telecamera a ogni zampata e a ogni schianto (metri)
    semicerchio: 1.35,       // i boscaioli attaccano l'orso da più lati: da -1,35 a +1,35 radianti (circa 77 gradi) rispetto al suo davanti
    raggioAttacco: [2.9, 3.6], // a che distanza dal centro dell'orso colpiscono (metri)
    saltatori: 0.35,         // parte dei boscaioli che gli salta addosso con l'ascia alzata
    passiOrso: 2.2,          // velocità con cui l'orso fa qualche passo avanti e indietro (metri al secondo)
    pausaDopo: 2.4,          // secondi dalla caduta dell'orso (cade, sprofonda nella neve) prima che la squadra salga la scalinata
    zoomTelecamera: 1.15,    // quanto è lontana la telecamera durante lo scontro (1 = come nella corsa)
    visibiliMassimi: 40,     // boscaioli disegnati in corsa verso l'orso o in volo, tutti insieme (ognuno può valere più boscaioli veri)
  },

  // ---------------- TUTORIAL ----------------
  tutorial: {
    legnaPrimaCorsa: 150,        // la prima corsa vinta del tutorial porta a casa almeno questa legna (con un bonus, se serve)
  },

  // ---------------- SEGHERIA (la base) ----------------
  segheria: {
    legnaIniziale: 30,           // legna già nella catasta alla primissima partita (per provare subito a vendere)
    velocitaBoscaiolo: 6,        // velocità del boscaiolo che cammina (metri al secondo)
    dimensioneBoscaiolo: 1.6,    // grandezza del boscaiolo nella segheria
    pezziVisibiliSchiena: 8,     // pezzi disegnati al massimo in ogni colonna sulla schiena (il carico NON ha limiti: sopra c'è il numero vero)
    unitaPerPezzo: 5,            // quante unità di legna (o carne) vale ogni pezzo trasportato
    intervalloRaccolta: 0.1,     // secondi tra un pezzo e l'altro quando raccoglie o scarica
    voliPerTrasferimento: 12,    // una pila grande si sposta in circa questi voli (pezzi più "grossi"), così non serve aspettare minuti
    velocitaAiutante: 2.4,       // velocità dell'aiutante che porta la legna dalla catasta allo sportello (metri al secondo; Gruppo 7: prima 3)
    raggioRaccolta: 1.5,         // quanto vicino alla catasta (o alla pila di soldi) bisogna stare (metri)
    raggioSportello: 1.2,        // quanto vicino al punto di deposito di uno sportello bisogna stare per scaricare (metri)
    tempoCancello: 1.0,          // secondi da passare sul sentiero per partire per una nuova corsa
    raggioJoystick: 55,          // quanto si può spostare il pomello del joystick (pixel)
    pezziMassimiSportello: 24,   // pezzi che si vedono al massimo sulla rastrelliera (legna) o sul tavolo (carne) di uno sportello
    hpMura: 360,                 // punti vita delle mura di legno (con i miglioramenti diventano di più: pietra 800, metallo 1500)
    dannoMura: 1.1,               // danno che un lupo fa alle mura ogni secondo (il lupo gigante invece morde a colpi: vedi lupoGigante)
    // Vita dei lupi in "punti": un lupo normale ne ha 15. L'ascia ne toglie 5 (servono 3 colpi),
    // una freccia quanti ne dice il livello della torretta (3 = 5 frecce, 5 = 3 frecce, 8 = 2 frecce).
    hpLupo: 15,                  // punti di vita di un lupo normale
    dannoAscia: 5,               // punti tolti da un colpo d'ascia (del boscaiolo o del cacciatore) a un lupo normale
    raggioAttaccoLupo: 2.4,      // distanza massima per colpire un lupo con l'ascia
    attaccoCooldown: 0.45,        // secondi tra un colpo e il successivo
    velocitaLupo: 1.2,           // velocità dei lupi intorno alla base
    // I lupi arrivano solo dopo aver comprato le mura di pietra. Da lì arrivano pochi lupi deboli
    // (vedi "lupiDeboli"); ogni torretta comprata apre un lato (prima il sinistro, poi il destro),
    // da cui arrivano lupi normali a gruppi, sempre di più col passare del tempo (i numeri qui sotto
    // valgono per ogni lato, e ogni lato ha il suo orologio che parte quando si compra la torretta).
    primoLupo: 6,                // dopo quanti secondi arriva il primo lupo (di un lato appena aperto, o dei lupi deboli)
    intervalloLupiMinimo: 7,     // secondi minimi tra un gruppo di lupi e il successivo (per lato)
    intervalloLupiMassimo: 11,   // secondi massimi tra un gruppo di lupi e il successivo (per lato)
    lupiInsiemeInizio: 2,        // quanti lupi di un lato ci possono essere insieme quando il lato si apre...
    lupiInsiemeMassimo: 6,       // ...e al massimo, col passare del tempo
    unLupoInPiuOgni: 70,         // ogni quanti secondi un lato può avere un lupo in più insieme
    lupiPerGruppoInizio: 1.6,    // i lupi arrivano a gruppi: all'inizio in media 1,6 per gruppo (1 o 2)...
    lupiPerGruppoFine: 3.2,      // ...e poi in media 3,2 (gruppi di 3 o 4)
    gruppiCresconoIn: 300,       // in quanti secondi (da quando il lato si è aperto) i gruppi passano da piccoli a grandi
    calmaIniziale: 180,          // per questi secondi dopo l'apertura di un lato i suoi lupi sono più lenti e più radi
    velocitaLupiInizio: 0.55,    // all'inizio i lupi camminano a questa parte della loro velocità (0.55 = poco più della metà)
    intervalloLupiInizio: 1.6,   // all'inizio il tempo tra un lupo e l'altro è 1,6 volte più lungo
    // Dopo le mura di pietra, prima delle torrette: pochi lupi deboli e lenti, da tutte le parti,
    // che il boscaiolo batte con l'ascia mentre mette da parte i soldi per le torrette
    lupiDeboli: {
      intervalloMinimo: 13,      // secondi minimi tra un lupo e il successivo
      intervalloMassimo: 19,     // secondi massimi
      insieme: 2,                // quanti ce ne possono essere al massimo insieme
      vita: 10,                  // punti di vita (un lupo normale ne ha 15): bastano 2 colpi d'ascia
      velocita: 0.5,             // camminano a metà della velocità di un lupo normale
    },
    dannoGiocatore: 0.5,          // danno molto basso se il lupo sfiora il boscaiolo
    carneLupoMinima: 1,          // unità di carne lasciate da un lupo normale: da questa...
    carneLupoMassima: 2,         // ...a questa (a caso)
  },

  // ---------------- LUPO GIGANTE ----------------
  // Ogni 2-3 minuti arriva un lupo grande il doppio, con il pelo più scuro e una grande barra della vita sopra la testa.
  // Morde le mura ogni 0,5-0,8 secondi e ogni morso toglie 8 punti, ma in tutto non toglie mai più del 25% della vita massima
  // delle mura (legno 90, pietra 200, metallo 375): poi i suoi morsi non fanno più danno finché non muore.
  // Ha 400 punti di vita: un colpo d'ascia ne toglie 6 (servono 67 colpi), una freccia quanti ne toglie a un lupo
  // normale (3 = 134 frecce; con "Potenzia arcieri" 5 = 80 frecce, con "Potenzia arcieri 2" 8 = 50 frecce).
  // Con il boscaiolo che colpisce con l'ascia (circa 8 punti al secondo, non sempre vicino) e le due torrette del
  // suo lato con "Potenzia arcieri" (circa 8 punti al secondo) servono circa 25 secondi di combattimento.
  // Il primo arriva 2-3 minuti dopo l'acquisto della prima torretta.
  lupoGigante: {
    ogniMinimo: 120,         // secondi minimi tra un lupo gigante e il successivo
    ogniMassimo: 180,        // secondi massimi tra un lupo gigante e il successivo
    vita: 400,               // punti di vita (un lupo normale ne ha 15)
    dannoAscia: 6,           // punti tolti da un colpo d'ascia (del boscaiolo o del cacciatore)
    grandezza: 2,            // quanto è più grande di un lupo normale
    velocita: 1.5,           // va verso le mura a questa parte della velocità di un lupo normale (1,5 = una volta e mezza; prima 0,5)
    intervalloMorso: [0.5, 0.8], // secondi tra un suo morso alle mura e il successivo, a caso tra questi due (prima 1,1-1,7 come i lupi normali)
    dannoMorso: 8,           // punti di vita tolti alle mura da ogni suo morso (prima in media circa 4,6 a morso: 3,3 al secondo)
    limiteDanno: 0.25,       // in tutto il suo attacco, dall'arrivo a quando muore, non toglie mai più di questa parte della vita massima
                             // delle mura (0,25 = 25%, per ogni livello delle mura; il danno dei lupi normali non conta)
    carne: 10,               // unità di carne che lascia quando muore...
    pezziCarne: 5,           // ...divise in questi pezzi sparsi a terra
    tempoAvviso: 2.6,        // secondi in cui resta la scritta "Arriva il lupo gigante!"
    ululato: 2.6,            // secondi in cui, appena arrivato, si ferma a ululare con la testa al cielo
    sostaTelecamera: 2.6,    // secondi in cui la telecamera lo guarda quando arriva (poi torna sul boscaiolo)
    zoomTelecamera: 0.85,    // quanto è vicina la telecamera quando lo guarda (più basso = più vicina)
  },

  // ---------------- MURA CHE CEDONO ----------------
  // Sotto questa parte di vita compare l'avviso "Le mura stanno cedendo! Riparale!" (al massimo una volta ogni tot secondi).
  // A zero vita le mura cadono: la partita è persa e compare "Le mura sono cadute!" con il pulsante "Ricomincia".
  muraAllarme: {
    sotto: 0.25,             // sotto il 25% della vita delle mura
    ogniSecondi: 30,         // al massimo un avviso ogni 30 secondi
    tempoAvviso: 3,          // secondi in cui resta la scritta
    // Alla stessa soglia compare al centro della base il grande cerchio verde per riparare le mura con la legna:
    // il boscaiolo ci porta questa quantità di legna (prima la riparazione si comprava solo con le monete: 100 monete
    // = 50 legna, perché la legna vale 2 monete l'una) e le mura tornano alla vita massima. Resta finché le mura non sono riparate.
    legnaRiparazione: 50,
    raggioCerchio: 3,        // grandezza del cerchio verde (un cerchio normale è 1,2): è il più grande della base
    durataTelecamera: 2,     // secondi in cui la telecamera guarda il cerchio quando compare (poi torna sul boscaiolo; se il cerchio si vede già bene non si muove)
  },

  // ---------------- CLIENTI ----------------
  clienti: {
    // Gruppo 7, economia più lenta: i clienti arrivano più di rado (prima 1,2-2,2 secondi), comprano un po' meno
    // (prima 5-15 unità) e ogni acquisto dura di più (prima 0,7 e 0,3 secondi). Senza il venditore di quello sportello
    // non viene nessun cliente (vedi Clienti.vende), tranne durante il tutorial.
    intervalloMinimo: 2.2,       // secondi minimi tra l'arrivo di un cliente e il successivo
    intervalloMassimo: 3.2,      // secondi massimi tra l'arrivo di un cliente e il successivo
    filaPerSportello: 5,         // quanti clienti al massimo aspettano in fila davanti allo sportello LEGNA
    filaCarne: 3,                // quanti clienti al massimo aspettano in fila davanti allo sportello CARNE
    velocita: 2.8,               // velocità dei clienti che camminano (metri al secondo)
    acquistoMinimo: 5,           // unità minime che compra un cliente
    acquistoMassimo: 13,         // unità massime che compra un cliente
    tempoAcquisto: 1.0,          // secondi che il cliente aspetta allo sportello prima di iniziare a comprare
    intervalloPezzi: 0.4,        // secondi tra un pezzo e l'altro che il cliente prende dal bancone
    probabilitaMobili: 0.25,     // Gruppo 9: probabilità che un cliente vada allo sportello MOBILI (solo se c'è un prodotto pronto)
    filaMobili: 3,               // quanti clienti al massimo aspettano in fila davanti allo sportello MOBILI
    probabilitaCarne: 0.2,       // probabilità che un cliente voglia carne invece di legna (la carne ha meno clienti)
    // Inizio più veloce: finché non si comprano le mura di pietra i clienti arrivano più spesso, comprano
    // di più e più in fretta: tornando dalla prima corsa con la fila vuota, si incassano circa 250 monete
    // nei primi 30 secondi (al ritmo normale circa 240, provato). Dopo l'acquisto tornano piano piano al
    // ritmo normale, in "ritornoIn" secondi.
    avvio: {
      intervalloMinimo: 1.1,     // secondi minimi tra un cliente e il successivo (normale 1,2)
      intervalloMassimo: 1.9,    // secondi massimi (normale 2,2)
      acquistoMinimo: 6,         // unità minime che compra un cliente (normale 5)
      acquistoMassimo: 15,       // unità massime
      rapidita: 1.1,             // aspettano e prendono i pezzi un po' più in fretta
      ritornoIn: 90,             // secondi per tornare al ritmo normale dopo l'acquisto
    },
  },

  // ---------------- MIGLIORAMENTI DELLA BASE ----------------
  // Le "catene" qui sotto dicono cosa fa ogni livello. I cerchi a terra però seguono le "file"
  // (vedi "file" più giù): DIFESA (un cerchio) ed ECONOMIA (due cerchi); ogni cerchio mostra solo il suo
  // prossimo acquisto, nell'ordine scritto lì. Il pavimento ha il suo cerchio.
  miglioramenti: {
    // --- Difesa ---
    // Gruppo 7: i livelli che migliorano le MURA o le TORRETTE hanno un "cantiere" (secondi di lavori sulla cosa migliorata dopo
    // il pagamento, vedi CONFIG.cantieri): pochi secondi per i primi, fino a 45-50 per i più importanti; nel frattempo la
    // costruzione funziona al livello vecchio. Tutto il resto non ha cantiere: la riparazione e il pavimento valgono subito, e i
    // livelli che assumono un lavoratore (o lo migliorano) fanno arrivare il lavoratore a piedi da un cancello (CONFIG.lavoratori.arrivo).
    // I prezzi sono pensati per arrivare al boscaiolo secondario in circa 15-20 minuti (il primo acquisto dopo circa 1 minuto).
    mura: [
      { nome: 'Mura di pietra', prezzo: 250, icona: 'pietra', hpMura: 800, cantiere: 6 },       // rocce appuntite alla base, verso fuori (passaggio del tutorial: prezzo e cantiere bassi)
      { nome: 'Rinforzo in metallo', prezzo: 450, icona: 'metallo', hpMura: 1500, cantiere: 45, conAssi: { prezzo: 300, assi: 30 } }, // assi di ferro con i bulloni tra i pali. conAssi (Gruppo 9): il prezzo per chi ha la zona segheria, meno monete ma anche assi
    ],
    riparazione: [ // le mura recuperano vita da sole, lentamente (vita al secondo)
      { nome: 'Riparazione', prezzo: 250, icona: 'martello', vitaAlSecondo: 0.8 },
      { nome: 'Riparazione veloce', prezzo: 350, icona: 'martello', vitaAlSecondo: 1.6 },
      { nome: 'Riparazione esperta', prezzo: 700, icona: 'martello', vitaAlSecondo: 3.2 },
    ],
    // Torri di legno sulle mura con un arciere che tira frecce ai lupi: due torri per lato (quattro in tutto),
    // poi "Potenzia arcieri" per tutte. torri = quante torri ci sono (nell'ordine di MAPPA.torri).
    // danno = punti di vita tolti da ogni freccia (un lupo normale ne ha 15); ricarica = secondi tra una freccia e l'altra;
    // gittata = fin dove tira, in metri dalla linea delle mura del SUO lato (dentro e fuori); ogni arciere copre
    // tutto il suo lato da un angolo all'altro, ma mai l'altra metà della base (il centro è a 11,2 metri dalle mura);
    // aspetto = arcieri, archi, frecce e parte alta delle torri (0 stoffa, 1 cuoio e scudi blu, 2 metallo e oro);
    // la parte bassa delle torri invece segue il materiale delle mura (legno, pietra, metallo)
    torretta: [
      { nome: 'Torretta sinistra 1', prezzo: 250, icona: 'torre', torri: 1, ricarica: 1.6, gittata: 8, danno: 3, aspetto: 0, cantiere: 8 }, // 5 frecce per lupo
      { nome: 'Torretta destra 1', prezzo: 250, icona: 'torre', torri: 2, ricarica: 1.6, gittata: 8, danno: 3, aspetto: 0, cantiere: 10 },
      { nome: 'Torretta sinistra 2', prezzo: 400, icona: 'torre', torri: 3, ricarica: 1.6, gittata: 8, danno: 3, aspetto: 0, cantiere: 15 },
      { nome: 'Torretta destra 2', prezzo: 400, icona: 'torre', torri: 4, ricarica: 1.6, gittata: 8, danno: 3, aspetto: 0, cantiere: 20 },
      { nome: 'Potenzia arcieri', prezzo: 800, icona: 'arco', torri: 4, ricarica: 1.2, gittata: 9, danno: 5, aspetto: 1, cantiere: 35, conAssi: { prezzo: 500, assi: 60 } },     // 3 frecce per lupo
      { nome: 'Potenzia arcieri 2', prezzo: 1500, icona: 'arcoOro', torri: 4, ricarica: 0.8, gittata: 10, danno: 8, aspetto: 2, cantiere: 50, conAssi: { prezzo: 1000, assi: 90 } }, // 2 frecce per lupo
    ],
    // --- Lavoratori ---
    aiutante: [
      { nome: 'Aiutante', prezzo: 250, icona: 'ascia' }, // porta da solo la legna dalla catasta allo sportello
    ],
    // i cacciatori combattono i lupi (finché non ci sono tutte e quattro le torrette) e portano la carne allo sportello CARNE:
    // il primo esce dal cancello di sinistra, il secondo da quello di destra; "Cacciatore esperto" vale per tutti e due
    cacciatore: [
      { nome: 'Cacciatore', prezzo: 250, icona: 'cacciatore', ricarica: 0.9, velocita: 3.2 },          // ricarica = secondi tra un colpo e l'altro
      { nome: 'Cacciatore esperto', prezzo: 500, icona: 'cacciatore', ricarica: 0.5, velocita: 4.2 },
    ],
    secondoCacciatore: [ // lavora allo stesso banco del primo e difende il lato destro
      { nome: 'Secondo cacciatore', prezzo: 300, icona: 'cacciatore' },
    ],
    // Gruppo 7: la merce si vende solo se c'è il venditore di quello sportello (senza, si accumula soltanto).
    // Il VENDITORE DELLA LEGNA è gratuito ed è il primo cerchio in assoluto dopo il tutorial (non si paga: basta stare sul
    // cerchio qualche istante); gli altri cerchi compaiono solo dopo di lui.
    venditoreLegna: [
      { nome: 'Venditore della legna', etichetta: 'Venditore legna', prezzo: 1, gratis: true, icona: 'venditore' },
    ],
    // Il VENDITORE DELLA CARNE compare dopo l'aiutante e si paga. I due livelli dopo di lui servono i clienti (di tutti e
    // due gli sportelli) più in fretta: rapidita = quante volte più veloce (1 = ritmo normale)
    venditore: [
      { nome: 'Venditore della carne', etichetta: 'Venditore carne', prezzo: 250, icona: 'venditore', rapidita: 1 },
      { nome: 'Venditore svelto', prezzo: 450, icona: 'venditore', rapidita: 2 },
      { nome: 'Venditore esperto', prezzo: 900, icona: 'venditore', rapidita: 3 },
    ],
    // fa le corse da solo e porta la legna alla catasta (quanta e ogni quanto: vedi "lavoratori" più giù);
    // è l'ultimo acquisto: il suo cerchio compare solo quando è stato comprato tutto il resto
    boscaioloSecondario: [
      { nome: 'Boscaiolo secondario', prezzo: 5000, icona: 'secondario' },
    ],
    // --- La zona segheria e falegnameria (Gruppo 9) --- (i numeri delle lavorazioni sono in "laboratorio" più giù)
    zona: [
      { nome: 'Espandi', etichetta: 'Espandi', prezzo: 1500, icona: 'segheria', cantiere: 45 }, // la zona nuova a destra, con le sue mura e la segheria
      { nome: 'Segantino', prezzo: 250, icona: 'segantino' },          // prende la legna dalla catasta e la sega da solo
      { nome: 'Falegnameria', prezzo: 600, icona: 'falegnameria' },    // si costruiscono i fasci di legna e apre lo sportello MOBILI
      { nome: 'Falegname', prezzo: 300, icona: 'falegname' },          // costruisce da solo
      { nome: 'Sedie', prezzo: 400, icona: 'sedia' },
      { nome: 'Sega veloce', prezzo: 600, icona: 'segaVeloce' },
      { nome: 'Slitte', prezzo: 800, icona: 'slitta' },
      { nome: 'Attrezzi migliori', etichetta: 'Attrezzi', prezzo: 800, icona: 'attrezzi' }, // la falegnameria lavora più in fretta
    ],
    // --- Pavimento della base (solo aspetto) ---
    pavimentoPietra: [
      { nome: 'Pavimento in pietra', etichetta: 'Pietra', prezzo: 250, icona: 'pavimento' }, // etichetta: scritta sopra il cerchio; niente cantiere: compare subito dopo il pagamento
    ],
    // Il pagamento: tutti i livelli (lavoratori e costruzioni) si pagano in questi secondi stando sul cerchio, in 12 voli di monete,
    // qualunque sia il prezzo (era a goccia nel Gruppo 7, poi ripristinato). Non c'entra con la durata dei cantieri.
    tempoPagamento: 1.5,
    tempoGratis: 1.2,        // il cerchio gratuito (venditore della legna) si riempie in questi secondi stando sopra
  },

  // ---------------- SEGHERIA E FALEGNAMERIA (Gruppo 9) ----------------
  // La sega trasforma la legna in assi; con le assi la falegnameria costruisce i prodotti, che si vendono allo sportello MOBILI.
  // Le due lavorazioni vanno avanti se c'è il lavoratore al suo posto, oppure se il boscaiolo sta sul cerchio.
  laboratorio: {
    legnaPerTronco: 5,       // unità di legna che servono per un taglio...
    assiPerTronco: 3,        // ...e assi che ne escono
    tempoTaglio: 4,          // secondi di un taglio
    tempoTaglioVeloce: 2.5,  // secondi di un taglio con "Sega veloce"
    assiMassime: 100,        // assi pronte al massimo: poi la sega si ferma
    riservaCatasta: 50,      // il segantino lascia sempre almeno questa legna nella catasta (per lo sportello LEGNA)
    caricoSegantino: 40,     // unità di legna che porta al massimo a ogni viaggio
    caricoFalegname: 20,     // assi che porta al massimo dalla pila al banco
    velocita: 3.2,           // velocità dei due lavoratori (metri al secondo)
    scaffale: 12,            // prodotti pronti al massimo: poi la falegnameria si ferma
    prodotti: {              // assi che servono, secondi per costruirlo, monete a cui si vende
      fascio: { nome: 'Fascio di legna', assi: 2, tempo: 5, prezzo: 20 },
      sedia: { nome: 'Sedia', assi: 4, tempo: 10, prezzo: 60 },
      slitta: { nome: 'Slitta', assi: 10, tempo: 25, prezzo: 180 },
    },
    rapiditaAttrezzi: 1.5,   // con "Attrezzi migliori" si costruisce questo numero di volte più in fretta
    parteOffline: 1 / 3,     // a gioco chiuso: parte della legna del boscaiolo secondario che diventa fasci di legna (con segantino e falegname)
  },

  // ---------------- CANTIERI ----------------
  // Pagato un miglioramento parte un cantiere nel posto del cerchio: un cartello "Lavori in corso" con una barra che si riempie.
  // Solo alla fine arriva il lavoratore o il miglioramento. La durata di ogni cantiere è in "cantiere" di ogni livello
  // (CONFIG.miglioramenti). Il cantiere va avanti anche con il gioco chiuso (come il boscaiolo secondario).
  cantieri: {
    ognuno: 1,               // quanto sono lunghi i cantieri in generale (moltiplica tutte le durate: 1 = come scritte, 0.5 = metà)
  },

  // ---------------- LA CATASTA ----------------
  // La legna delle corse e del boscaiolo secondario si accumula nella catasta, che NON ha limite (nessuno aspetta mai).
  // Sopra c'è un contatore con il numero. Il disegno cresce fino a "pezziDisegnati" pezzi (ognuno vale "unitaPerPezzo" unità,
  // vedi CONFIG.segheria): oltre, la catasta non cresce più e aumenta solo il numero.
  catasta: {
    pezziDisegnati: 36,      // altezza massima del disegno (36 pezzi = 7 file di 5, circa 2 metri)
    esaurimentoPezzi: 10,    // sotto questi pezzi (meno di 10 pezzi = meno di 50 unità) la catasta è "in esaurimento": l'icona lampeggia
  },

  // ---------------- LE FILE DI CERCHI ----------------
  // Ogni fila è un solo cerchio a terra che mostra il prossimo acquisto: [catena, livello] (il livello parte da 0).
  // Comprato un passo, nello stesso cerchio compare il successivo. La fila ECONOMIA ha due cerchi, "economia"
  // (aiutante e venditore) e "caccia" (i due cacciatori), che compaiono insieme con le mura di pietra e vanno
  // avanti a coppie: prima Aiutante e Cacciatore, comprati tutti e due Venditore e Secondo cacciatore, poi i
  // potenziamenti (quando sono stati assunti tutti e quattro). Vedi aggiornaVisibilita in segheria.js.
  // Il cerchio "secondario" (anche lui della fila ECONOMIA) è l'ultimo: compare solo quando sono finite tutte le
  // altre file (DIFESA ed ECONOMIA, potenziamenti compresi) ed è stato comprato il pavimento.
  // Il pavimento compare (con il suo cerchio) solo quando sono stati assunti aiutante, venditore e cacciatore.
  // Il cerchio "legna" (Gruppo 7) è il primo in assoluto dopo il tutorial: il venditore della legna, gratuito. Finché non è
  // comprato tutti gli altri cerchi restano nascosti (vedi aggiornaVisibilita).
  file: {
    legna: [
      ['venditoreLegna', 0], // Venditore della legna (gratuito)
    ],
    difesa: [
      ['mura', 0],        // Mura di pietra (è il passaggio del tutorial)
      ['torretta', 0],    // Torretta sinistra 1
      ['torretta', 1],    // Torretta destra 1
      ['torretta', 2],    // Torretta sinistra 2
      ['torretta', 3],    // Torretta destra 2
      ['riparazione', 0], // Riparazione 1
      ['mura', 1],        // Rinforzo in metallo
      ['riparazione', 1], // Riparazione 2
      ['torretta', 4],    // Potenzia arcieri 1
      ['torretta', 5],    // Potenzia arcieri 2
      ['riparazione', 2], // Riparazione 3
    ],
    economia: [
      ['aiutante', 0],    // Aiutante
      ['venditore', 0],   // Venditore della carne
      ['venditore', 1],   // Venditore svelto
      ['venditore', 2],   // Venditore esperto
    ],
    caccia: [
      ['cacciatore', 0],  // Cacciatore (il suo banco compare già dopo le mura di pietra)
      ['secondoCacciatore', 0], // Secondo cacciatore
      ['cacciatore', 1],  // Cacciatore esperto
    ],
    secondario: [
      ['boscaioloSecondario', 0], // Boscaiolo secondario
    ],
    // Gruppo 9: compare con le quattro torrette e tutti i lavoratori assunti (vedi aggiornaVisibilita). Non serve per il secondario.
    // L'ordine conta: vedi PASSO_ZONA in cima a questo file
    zona: [
      ['zona', 0],        // Espandi (con la segheria)
      ['zona', 1],        // Segantino
      ['zona', 2],        // Falegnameria (fasci di legna)
      ['zona', 3],        // Falegname
      ['zona', 4],        // Sedie
      ['zona', 5],        // Sega veloce
      ['zona', 6],        // Slitte
      ['zona', 7],        // Attrezzi migliori
    ],
  },

  // ---------------- IMPRONTE NELLA NEVE ----------------
  impronte: {
    massimo: 160,            // impronte visibili al massimo insieme (le più vecchie spariscono prima)
    durata: 5,               // secondi prima che un'impronta sparisca del tutto...
    sbiadisce: 2.5,          // ...e negli ultimi secondi (questi) sbiadisce piano piano
  },

  // ---------------- LAVORATORI E TORRETTE ----------------
  lavoratori: {
    velocitaFreccia: 16,     // velocità delle frecce degli arcieri (metri al secondo)
    raggioColpoCacciatore: 1.2, // da quanto vicino il cacciatore colpisce un lupo (metri)
    caricoMassimo: 15,       // unità di legna che l'aiutante porta al massimo a ogni viaggio (Gruppo 7: prima 20)
    caricoCacciatore: 30,    // unità di carne che ogni cacciatore porta al massimo a ogni viaggio
    // Boscaiolo secondario: ogni "minutiSecondario" minuti torna dalla foresta con "legnaSecondario" unità di legna
    // (anche durante le corse e quando il gioco è chiuso). Gruppo 7: prima 40 unità ogni 5 minuti (circa 960 monete
    // all'ora vendute tutte); adesso 15 unità ogni 3 minuti, cioè circa 600 monete all'ora.
    minutiSecondario: 3,
    legnaSecondario: 15,
    velocitaSecondario: 3.2, // metri al secondo, mentre va e torna dalla foresta con la slitta
    // Gruppo 7: un lavoratore appena pagato arriva a piedi da un cancello (niente cantiere): compare fuori dal cancello dopo
    // "ritardo" secondi (con il tempo che la telecamera impiega ad arrivare sono 2-3 secondi dal pagamento) e cammina fino al
    // suo posto a "velocita" metri al secondo
    arrivo: { ritardo: 1.6, velocita: 3.2 },
  },

  // ---------------- LA GIORNATA (Gruppo 8) ----------------
  // Il tempo scorre nella base e durante le corse (non con avvisi, menu e festa; non durante il tutorial). A fine giornata si
  // pagano i lavoratori e compare per un attimo lo schermo nero con "Giorno N". Da offline la giornata NON avanza.
  giornata: {
    durata: 270,             // secondi di una giornata (4 minuti e mezzo)
    avvisoA: 0.8,            // l'avviso "La giornata sta per finire!" compare a questa parte della prima giornata (0.8 = 80%)
    nero: { entrata: 0.5, fermo: 1.0, uscita: 0.5 }, // lo schermo nero: dissolvenza in entrata, fermo, dissolvenza in uscita (secondi)
  },

  // ---------------- IL PERSONALE: PAGA E STANCHEZZA (Gruppo 8) ----------------
  // Paga al giorno scelta dall'utente (opzione "media", massimo 185 al giorno, 240 con segantino e falegname). Il venditore della legna è gratuito: niente paga,
  // non si licenzia. Gli arcieri non sono personale (fanno parte delle torrette).
  personale: {
    paghe: {
      aiutante: 25,
      cacciatore: [25, 40],      // livello "Cacciatore", "Cacciatore esperto" (vale per tutti e due)
      venditore: [25, 40, 60],   // "Venditore della carne", "svelto", "esperto"
      segantino: 25,             // Gruppo 9
      falegname: 30,
      secondario: 20,
    },
    margine: 30,             // secondi "in attesa di paga": chi non viene pagato resta al lavoro e viene pagato con le prime monete; poi va a casa
    // Stanchezza: dopo "lavoro" secondi (a caso tra i due numeri) di lavoro un lavoratore in base (non il boscaiolo secondario)
    // sbadiglia per "sbadiglio" secondi e poi dorme al suo posto, finché non lo si sveglia (tocco, avvicinandosi o dal menu) o
    // comincia una nuova giornata. Mai più di uno addormentato alla volta.
    stanchezza: { lavoro: [150, 210], sbadiglio: 5, raggioRisveglio: 1.7, raggioTocco: 56, imbarazzo: 2 }, // imbarazzo: secondi di faccia rossa dopo il risveglio
  },

  // ---------------- GUADAGNI MENTRE SI È VIA ----------------
  // Quando si riapre il gioco, la base ha continuato a lavorare: il boscaiolo secondario ha portato la legna
  // e aiutante e venditori l'hanno venduta (non più in fretta di come succede giocando). I lupi non fanno danni.
  offline: {
    minimoMinuti: 2,         // sotto questi minuti di assenza non succede niente
    massimoOre: 24,          // oltre queste ore non succede più niente (né legna né vendite)
    passo: 10,               // il calcolo va avanti a passi di questi secondi
  },

  // ---------------- TELECAMERA SUI MIGLIORAMENTI ----------------
  // Quando si compra qualcosa che compare lontano (o fuori dallo schermo) la telecamera va a vederlo
  regia: {
    viaggio: 1.0,            // secondi per arrivare sul punto (poi parte l'animazione della costruzione)
    sosta: 1.8,              // secondi fermi a guardare la costruzione
    ritorno: 1.2,            // secondi per tornare sul boscaiolo
  },

  // ---------------- AVVISI DELLE NOVITÀ ----------------
  // La prima volta che compare una novità il gioco si ferma, la telecamera la mostra e un riquadro la spiega (vedi src/avvisi.js)
  avvisi: {
    viaggio: 1.4,            // secondi per portare la telecamera sulla novità (poi compare il riquadro)
    ritorno: 1.0,            // secondi per tornare sul boscaiolo o sulla squadra (poi il gioco riparte)
    morbidezza: 2.2,         // quanto in fretta la telecamera raggiunge il punto (più basso = più con calma)
    spostamentoBase: 2.4,    // nella base la telecamera guarda questi metri più in basso della novità (per zoom 1), così la novità sta sopra il riquadro
    spostamentoCorsa: 3,     // lo stesso nella corsa (metri)
    attesaTocco: 0.6,        // secondi dopo i quali un tocco chiude il riquadro (evita di chiuderlo per sbaglio con il dito ancora giù)
    avvisoOrso: 28,          // in corsa: l'avviso dell'orso compare quando la squadra è a questa distanza dal punto dove si ferma davanti a lui (metri)
  },

  // ---------------- ECONOMIA ----------------
  economia: {
    prezzoLegna: 2,              // monete per ogni unità di legna venduta
    prezzoCarne: 5,              // monete per ogni unità di carne venduta
    probabilitaMancia: 0.15,     // con i venditori, probabilità che un cliente lasci una mancia (0.15 = 15%)
    manciaMinima: 1,             // monete della mancia: da questa...
    manciaMassima: 3,            // ...a questa (a caso)
    soldiPerMoneta: 5,           // nel cerchio delle monete: ogni quante monete guadagnate se ne vede una in più nella pila
    moneteMassime: 60,           // monete disegnate al massimo nella pila
  },

  // ---------------- TELECAMERA DELLA SEGHERIA ----------------
  telecameraSegheria: {
    altezza: 15,             // quanto sta in alto la telecamera (metri)
    distanzaDietro: 10,      // quanto sta dietro al boscaiolo (metri)
    angoloTelefono: 58,      // ampiezza della visuale con lo schermo in verticale (gradi)
    angoloComputer: 45,      // ampiezza della visuale con lo schermo orizzontale (gradi)
  },

  // ---------------- TELECAMERA ----------------
  telecamera: {
    altezza: 15,             // quanto sta in alto la telecamera (metri)
    distanzaDietro: 14,      // quanto sta dietro alla squadra (metri)
    guardaAvanti: 8,         // quanto più avanti della squadra guarda (metri)
    angoloTelefono: 62,      // ampiezza della visuale con lo schermo in verticale (gradi)
    angoloComputer: 50,      // ampiezza della visuale con lo schermo orizzontale (gradi)
    allontanamentoCarro: 0.35, // quanto si allontana la telecamera quando il carro cresce (0 = mai)
  },
};
