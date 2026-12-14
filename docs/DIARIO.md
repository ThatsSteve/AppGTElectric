# Diario dell'app GT Electric

## 7 dicembre 2026, prima tornata
Richiesta: controllare l'app di Revive (cinque schermate ricevute), rispondere allo sviluppatore con kit e foto, ridisegnare l'interfaccia pensando a iPhone, Android e web app, accessibile, con animazioni legate ai gesti.

Fatto:
- `CONTROLLO-app-Revive.md`: difetti di funzionamento (contenuto sotto barra di stato e Dynamic Island, pulsanti sovrapposti), leggibilità, brand, dati da chiarire.
- `kit/`: Fraunces, `tokens.json`, guida in inglese.
- `foto-gt-electric/`: 51 originali copiati dall'archivio USB (29 "Amelie", 19 "Zeal01", 3 moduli batteria), 680 MB, esclusi da git. Stemma in calandra controllato a piena risoluzione: emblema Totem su Amelie e su Zeal01 (serie ritoccata `GTE17 @ Treviso/PS`); "Gaia" ha il tondo Alfa Romeo ed è rimasta fuori, come Armonia, Freia e Afrodite.
- `prototipo/`: cinque schermate (Car, Charge, Heating, Battery, Settings), dati simulati, barra in vetro, manifest e service worker per l'installazione come web app.
- `RISPOSTA-a-Dinar.md`.

Verifiche: nessuno sbordo orizzontale a 320 px anche con testo al massimo; nessun testo sotto 15 px; nessun comando sotto 44 px; console senza errori; viste a 320, 390 e 1440 px.

Aperto:
- Angoli vivi o arrotondati per comandi e vetro: decide il titolare.
- La cartella d'archivio chiama "GTE17" la vettura che il press kit e l'articolo chiamano "Zeal01" (n. 18): numero di telaio da confermare.
- Sulle foto dei moduli si legge il nome del fornitore delle celle: decidere se va bene mostrarlo.
- Prova su un iPhone vero (aree sicure, VoiceOver, testo grande di sistema) non fatta.
- Il vetro del prototipo è un'approssimazione web; quello di iOS 26 va fatto con il materiale di sistema.

## 7 dicembre 2026, seconda tornata: ridisegno
Richieste del titolare: l'app sembrava ancora generata e la foto occupava metà schermo; scorrendo l'interfaccia si rompeva; barra delle sezioni troppo alta e senza gli angoli di iPhone; impostazioni non tutte in vista e senza X; testo delle impostazioni troppo grande, servono più grandezze; tema chiaro e scuro; usare i componenti metallici e gli elementi Totem; simulazione realistica; metodo scientifico come regola della repo.

Fatto:
- Struttura nuova: una sola area che scorre (`#scroller`), barra in alto e barra delle sezioni ferme. Il documento non scorre più (misurato: 0).
- Foto in testa sostituita dalla vettura vista dall'alto nel colore dell'esemplare (19% dell'altezza a 375 × 812), con cavo e anelli di calore che mostrano lo stato. Una sola fotografia in fondo alla schermata.
- Ghiera zigrinata come selettore del riscaldamento (si ruota, tasti meno e più equivalenti), targhetta TOTEM in barra, maniglia come presa del foglio, nella finitura dell'esemplare.
- Barra delle sezioni: capsula di vetro alta 54 px con lente che scorre; raggi concentrici dai token.
- Impostazioni come foglio con X in alto a sinistra, trascinabile, con scorrimento proprio; scala tipografica 11–44 px e sei grandezze di testo.
- Tema chiaro, scuro, automatico.
- Modello della vettura: tensione per cella in funzione della carica, rendimento del caricatore, curva in corrente continua, bilancio termico dell'abitacolo, fine ricarica per integrazione, grafico della potenza. Cinque esemplari dimostrativi.
- Pubblicazione: `sw.js` con precache e versione, manifest con icona maskable e scorciatoie, `_headers`.
- `METODO.md` dell'app e regola generale `.claude/metodo-scientifico.md`, importata in `CLAUDE.md`.
- Kit, token e risposta a Dinar aggiornati. `app.css` e `app.js` spostati in `prototipo/_archivio/`.

Verifiche (pannello Browser): scorrimento su tutte le schermate; foglio impostazioni aperto, scorso e chiuso con la X; tema chiaro e scuro; 320 px con testo al massimo senza sbordi; 1440 px a due colonne; nessun comando sotto 44 px; contrasti in `METODO.md`; nessun errore in console dalla versione nuova.

Aperto:
- "Tutti i modelli di Totem GT": interpretato come i diversi esemplari della GT Electric. GT Super e SP non hanno ricarica né batteria di trazione: da chiarire se serve un'app anche per loro.
- Finiture metalliche di Gaia, Freia e Armonia assunte; numero di telaio di Zeal01 (17 o 18) da confermare.
- Angoli arrotondati dell'app non ancora scritti tra le eccezioni di `brand/00-regole-vigenti.md`.
- Prova su un iPhone vero non fatta (aree sicure, VoiceOver, vibrazione).
- Nome del fornitore delle celle leggibile sulla foto dei moduli.

## 7 dicembre 2026, loghi nel kit
Richiesta: mettere nel kit anche i loghi.

Fatto: `kit/logos/` con il logotipo TOTEM bianco e nero (SVG ripuliti dagli attributi del vecchio sito, PNG ridisegnati a 2812 × 232 px trasparenti; quelli di `brand/assets/logo` erano piccoli), lo stemma con la fenice in positivo e negativo (da `Logo Fenice/`), il gagliardetto (favicon) e le icone dell'app, con una guida d'uso in inglese tratta da `brand/02-brand-imaging-guidelines.md`. Kit e messaggio a Dinar aggiornati. Controllati su un provino.

Aperto: lo stemma con la fenice è segnato in `studio/DIARIO.md` come da confermare dal titolare; l'icona definitiva dell'app non esiste ancora (quelle del prototipo sono provvisorie).

## 7 dicembre 2026, terza tornata: app definitiva in Expo
Richiesta: Dinar risponde che Revive costruisce le app native con Expo, che serrature e pressione gomme forse non sono disponibili, che la loro versione è ancora una bozza perché lavora al gateway, e chiede se semplificare l'app come il prototipo. Il titolare chiede il messaggio di risposta e un'app definitiva nello stesso stack: via la vista dall'alto renderizzata, via loghi e pezzi metallici (targhetta, maniglia, ghiera), una foto migliore, e comandi presi dalle foto vere delle manopole e delle levette della vettura, per l'artigianalità italiana.

Fatto:
- `totem-app/`: progetto Expo SDK 58 (TypeScript, Expo Router) con Car, Charge, Heating, Battery e Settings; un solo codice per iOS, Android e web.
- Contratto con la vettura (`src/vehicle/types.ts`) e modello simulato che lo implementa: Revive sostituisce solo il client.
- Fraunces in cinque tagli statici (Text, Small, Display, Figure, Italic) ricavati dal variabile con fontTools.
- Manopola della temperatura: ritaglio della foto `GIMS 2024 - @matteo_smn/WhatsApp Image 2024-03-02 at 13.36.30 (3).jpeg` (USB Totem), che ruota sulla scala blu e rossa della vettura, con trascinamento, tasti meno e più, azioni di accessibilità e tocco a ogni mezzo grado.
- Levetta: foto `Metalli_CNC_020_bronze-toggle-switches-houndstooth-panel.jpg`, cornice e paletta separate; la paletta sale per On e scende per Off, con lo stato scritto accanto. La zona sotto la paletta è ricostruita per interpolazione.
- Foto in testa: Amelie `_DSC1445` e Zeal01 `F10`, ritaglio 2:1 con carrozzeria intera (23% dello schermo a 390 × 844).
- Autonomia per stile di guida al posto delle modalità DNA (non verificate sulla GT Electric).
- `RISPOSTA-a-Dinar-2.md`, kit e token aggiornati, `totem-app/README.md` in inglese. Il prototipo web va in `_archivio/prototipo-web/`.

Verifiche nel pannello Browser (anteprima web di Expo): Car, Charge, Heating, Battery e Settings a 390 × 844; manopola trascinata fino a 28° con riscaldatore a 3 kW; levetta accesa; tema chiaro; cambio vettura; chiusura con la X; 320 px con testo al massimo senza sbordi; 1440 px in colonna centrata; console senza errori; `tsc` senza errori.

Aperto:
- Non provata su iPhone e Android veri (Expo Go o build di sviluppo): blur, aptica e foglio modale nativo vanno visti lì.
- Il modello Expo ha aggiunto `totem-app/.claude/settings.json`, che attiva il plugin "expo" di Claude per chi apre quella cartella: lasciato com'è, da decidere.
- Il blu e il rosso della scala del riscaldamento sono l'unico colore disegnato: ripresi dalla vettura, da confermare.
- Numero di telaio di Zeal01; icona definitiva dell'app; dati veri del gateway.

## 7 dicembre 2026, quarta tornata: apertura, comandi frontali, veste per vettura
Richiesta del titolare: i selettori erano in prospettiva e non corretti; cercare i file STEP delle parti usate per la brochure; in apertura "GT Electric" con il logo, immagine più grande con la batteria sopra e pulsanti ottimizzati; una veste dell'app per ogni vettura; la X delle impostazioni a destra come il pulsante che le apre; salto di qualità premium nelle animazioni, nell'identità e nell'interfaccia.

Fatto:
- File STEP: sul disco ci sono solo la monoscocca (`Chassis/TOTEM-MONOSCOCCA.step`) e la calandra (`Totem Condivisa/Ufficio Tecnico/File Disegni/Calandra GTE dx.step`); quelli dei comandi no. Ci sono invece i render CAD delle 72 parti in `GT Series/Brochure/Media Nuove Brochure/Componenti CAD/`.
- Manopola e levetta ricostruite in vista frontale dalla geometria di quelle parti (`058` comando HVAC indicatore, `051` mostrina HVAC, `052`–`055` interruttori), confrontate con il cruscotto vero (`Finiture_Interne_054`), e rese con `totem-app/tools/render_controls.py` (NumPy, senza IA generativa) in due finiture campionate dalle foto: bronzo ramato (Amelie) e bronzo chiaro (Zeal01). Le vecchie foto ritagliate sono in `totem-app/_archivio/img-v1/`.
- Apertura (`src/ui/Plate.tsx`): foto verticale dell'esemplare al 70% dell'altezza (Amelie `Post 3/23`, profilo tra i cipressi; Zeal01 `PS/F14`, profilo davanti al muro di Treviso), scritta GT Electric (`Loghi/gte-logo-white.png`) e nome in corsivo sul cielo, carica, autonomia, barra con limite e frase di stato sotto le ruote dove la foto sfuma nel nero. La foto si colloca da sola perché la vettura resti intera e mai coperta, su ogni schermo.
- Sotto la foto due comandi affiancati (Charge, Heating) che dicono che cosa fa l'auto e l'azione da fare, con un punto vivo mentre carica o scalda.
- Veste per vettura (`src/ui/skin.ts`): foto d'apertura, foto degli interni (Amelie `Post 3/21`, Zeal01 `PS/F29`) nella sezione "The making of", metallo dei comandi, vernice. Cornice sempre monocromatica.
- Impostazioni: X in alto a destra; scelta della vettura con due tavole fotografiche.
- Movimento: coreografia d'apertura una volta sola (foto che si assesta, scritta che si disegna, cifra e barra che arrivano, comandi che salgono), parallasse e allungamento della foto allo scorrimento, cambio vettura in dissolvenza, manopola che all'arrivo gira dal freddo alla temperatura impostata, levetta che scatta sul perno con vibrazione decisa. Con Riduci movimento tutto fermo.
- Firma TOTEM in fondo alla schermata Car. Regola dei loghi del kit aggiornata (prima: nessun logo nell'interfaccia).
- Token nuovi: `control` 112, `dot` 8, `wordmark` 140, voce `name` (corsivo 28). METODO: A1 e A2 rimisurati, A9 riscritto, A15 (veste) e A16 (si chiude dove si apre) nuovi.

Verifiche nel pannello Browser: Car, Heating e Settings a 375 × 812 (taglia scelta dal titolare nel pannello); vettura intera e mai coperta dalle cifre; comandi che finiscono a 695 px sopra la barra a 747; levetta su e giù; cambio a Zeal01 con comandi in bronzo chiaro; 1440 × 900 con foto in ritratto al centro; `tsc` senza errori; nessun errore in console nel caricamento attuale.

Aperto:
- Le viste frontali sono ricostruite dalle immagini CAD, non dai file STEP: se l'ufficio tecnico ha gli STEP di manopola e interruttori, si rifà il render con le quote vere.
- La finitura dei comandi di ciascun esemplare è dedotta dalle foto: da confermare.
- Non provata su telefoni veri.

## 7 dicembre 2026, quinta tornata: vista dall'alto interattiva, Climate, comandi in 3D
Richiesta del titolare: all'inizio una foto dello shooting che non prenda troppo spazio; sotto, la vista dall'alto resa interattiva (parti toccabili, chiusura centralizzata, sensori, le quattro pressioni ai lati); ricerca sulle app delle altre vetture, soprattutto supercar, e le funzioni utili; togliere la maniglia con il logo e tenere solo il logo Totem a sinistra; gerarchia migliore di impostazioni e menu; "Climate", non "Heating", con aria condizionata e riscaldamento; manopola e levetta ricreate in modo scenico, con tutta la logica interna; batteria più intuitiva, cose tecniche in basso con fibra di carbonio chiara o scura col tema; loghi Alfa ammessi nell'app interna; un identificativo per vettura e accesso solo alla propria; animazioni curate e pacchetti open source.

Fatto:
- La "maniglia" era nel vecchio prototipo HTML (porta 8102), avviato di nuovo dal pannello. La voce del pannello si chiama ora `app-prototipo-archiviato`; l'app vera è `app-expo` (porta 8103). In tutte le schermate dell'app Expo c'è solo la scritta TOTEM in alto a sinistra.
- Manopola e levetta modellate in 3D in Blender 5.3 (Cycles) dalla geometria delle parti CAD, metallo satinato anisotropo, luce di studio fissa, camera ortogonale, ombra morbida: 25 scatti della manopola e 9 della levetta per finitura (`tools/blender_controls.py`, `tools/build_sprites.py`). Nell'app la manopola mostra lo scatto giusto e gira solo del resto tra due scatti, quindi i riflessi restano fermi come sul metallo vero; finecorsa con vibrazione. Le versioni piatte sono in `totem-app/_archivio/img-v2/`.
- Climate (`src/app/(tabs)/climate.tsx`, la vecchia `heating.tsx` è in `_archivio/src-v4/`): pannello con luce morbida dall'alto, manopola sulla scala blu e rossa, levette A/C e REAR con le legende come sulla mostrina. Logica nel modello: riscalda sotto la temperatura, raffresca con il compressore sopra se A/C è acceso, altrimenti porta aria esterna (e dice che serve l'A/C se fuori fa più caldo), mantiene vicino al valore; con A/C acceso durante il riscaldamento il compressore deumidifica; lunotto per 15 minuti; sole sull'auto ferma; energia dalla presa durante la ricarica.
- Vista dall'alto (`src/ui/TopView.tsx`): render verticale nella vernice dell'esemplare; porte, cofano, baule, sportello di ricarica e abitacolo toccabili, con lo stato a parole sotto l'auto; l'abitacolo apre Climate, la presa apre Charge; lucchetto sul tetto (chiusura immediata, apertura con conferma, anello in attesa della risposta, luci che lampeggiano una o due volte, richiusura automatica dopo 45 s, rifiuto spiegato se una porta è aperta); quattro pressioni con temperatura accanto alle ruote, "Low" e bordo rosso sotto di 0,3 bar; nascoste se l'auto non ha sensori.
- Ricerca su 14 marchi (`RICERCA-app-supercar.md`). Aggiunti: "Where it is" con indicazioni a piedi e lampeggio, "Care" con tagliando e prenotazione all'atelier, notifiche con l'azione dentro, Privacy per spegnere la posizione, stati visibili di ogni comando.
- Apertura più bassa: foto al 52% dell'altezza (422 px su 812), con scritta, nome, carica e autonomia; barra del limite e stato sotto la foto.
- Batteria: in alto autonomia a parole, percentuale, kWh e il pacco disegnato come dodici moduli; "In short" con salute, temperatura e limite a parole; sotto, su fibra di carbonio twill 2×2 chiara o scura (`tools/build_top_carbon.py`), moduli, celle, tensione, corrente, potenza, 12 V.
- Impostazioni in ordine dalla vettura all'app: Your car (accesso di prova a tutte le vetture; il proprietario vede solo la sua, legata al telaio, `ACCESS` in `VehicleProvider.tsx`), Notifications, Privacy, Display, Demonstration (anche meteo, porta e baule aperti, gomma che perde aria, sensori assenti), About.
- Contratto (`types.ts`): `climate`, `body`, `tyres` (null se assenti), `location`, `service`, comandi di clima, chiusura, lampeggio, posizione; rifiuti con `Refused`.
- Pacchetto open source: `react-native-reanimated` 4.7.1 con `react-native-worklets` 0.13, installati con `npx expo install` (richiesta del titolare), per le dissolvenze della frase sotto l'auto.
- METODO: A1, A2, A9, A10 aggiornati; A17–A22 nuovi; ipotesi del climatizzatore, delle gomme e delle serrature; eccezione dei loghi Alfa per l'app interna. Kit, token, README e risposta a Dinar aggiornati.

Verifiche nel pannello Browser a 375 × 812: apertura, comandi che finiscono a 650 px sopra la barra a 746; vista dall'alto con pressione selezionata, conferma di apertura, attesa, lampeggio e lucchetto aperto; Climate con manopola trascinata a 24,5° ("Warming to 24.5°, ready in 11 min", compressore a 0,3 kW che deumidifica); Batteria e Impostazioni in tema scuro e chiaro; 1440 × 900 su Car e Climate. `tsc` senza errori, console senza errori. Tema rimesso su Auto.

Aperto:
- Da Revive: quali segnali di clima, porte, serrature e gomme espone davvero la vettura (domande nella risposta a Dinar).
- Pressioni consigliate, posizione della presa di ricarica, dati del climatizzatore: ipotesi da confermare (METODO).
- Le foto di Gaia, Freia e Armonia per aggiungerle alla prova: ci sono già le viste dall'alto, mancano le foto scelte.
- Chiedere se l'eccezione dei loghi Alfa per l'app interna va scritta anche in `brand/00-regole-vigenti.md`.
- Non provata su telefoni veri.

## 7 dicembre 2026, sesta tornata: Overview più pulita, Your car, levette e pubblicazione
Richiesta del titolare: impaginazione da sistemare, soprattutto su Zeal01 (la manopola copriva la scala); in alto il nome dell'auto, senza numero né vernice, con una frase sobria e affettuosa che la faccia sentire propria, poi GT Electric; home rimpaginata con caratteri un po' più piccoli e solo le cose vitali; all'inizio una ¾ anteriore pulita, senza maschere né testo sopra l'auto, che faccia parte dello sfondo, con percentuale e autonomia sopra l'immagine; foto e informazioni in un'altra scheda meno importante; l'immagine che "rimbalzava" scorrendo; icona delle impostazioni più elegante con un'animazione vera; levette più grandi che scattano, rimbalzano e restano ferme, muovendo solo la leva; tutto elegante ma pragmatico. Poi: progetto autosufficiente su GitHub (ThatsSteve/AppGTElectric) da provare sul telefono.

Fatto:
- Schede: Overview, Charge, Climate, Battery, Your car. Overview ha un'icona a quadrante; Your car l'auto di profilo.
- Overview (`src/app/(tabs)/index.tsx`):
  - in alto il nome in corsivo, la frase di benvenuto secondo l'ora e ciò che l'auto sta facendo (`welcome` in `src/ui/format.ts`), poi la scritta GT Electric nel colore del tema;
  - la ¾ anteriore 4:3 (Amelie `_DSC1607`, Zeal01 `PS/F2`, `tools/build_gallery.py`) a tutta larghezza, che sfuma nello sfondo per il 20% in alto e il 30% in basso e ai lati sugli schermi larghi;
  - carica e autonomia sul bordo basso della foto, sotto le ruote; poi barra, frase di stato, i due comandi, vista dall'alto, "Where it is";
  - la tavola con parallasse e allungamento (causa del rimbalzo) è in `totem-app/_archivio/src-v5/`.
- Your car (`src/app/(tabs)/car.tsx`):
  - galleria di 8 foto per vettura, intere, 2 colonne (3 sugli schermi larghi), che si apre a tutto schermo con Previous e Next (`src/ui/Gallery.tsx`);
  - The making of;
  - Specification, con i dati di `brand/06-product-lineup-and-heritage.md`;
  - Care.
  - "Range by driving style" è passato in Charge.
- Manopola: immagine al 70% del comando (prima 76%), archi e tacche spostati verso l'esterno: il disco e l'ombra non coprono più la scala. Verificato su Amelie e Zeal01, tema scuro e chiaro.
- Levetta:
  - rifatta in Blender a 17 posizioni (una ogni 5°), sprite da 288 px;
  - 68 px nelle righe, 96 px sul pannello del clima;
  - scatta oltre il punto morto, rimbalza di due fotogrammi sul fermo e si ferma;
  - il dado non si muove.
- Impostazioni: icona con due cursori sottili su linee sottili; al tocco i cursori scorrono con una molla, poi si aprono le impostazioni; al ritorno tornano al loro posto. Tratti delle icone a 1,4.
- Numeri di telaio a tre cifre (No. 016, No. 018) nelle impostazioni.
- Web:
  - `public/index.html` con meta per la schermata Home, `overscroll-behavior: none` (la pagina non rimbalza), icone e `manifest.json`;
  - `app.config.js` (percorso base da `EXPO_BASE_URL`);
  - `.github/workflows/pages.yml` (tsc, export, 404 di ripiego, GitHub Pages);
  - `tools/serve_pages.mjs` (prova locale come Pages, voce `app-pages-prova` porta 8104);
  - `tools/publish.py` (copia la cartella nel clone `Desktop/AppGTElectric` e invia).
- Pubblicato su https://github.com/ThatsSteve/AppGTElectric (pubblico, 96 file, 8 MB).
- METODO: A1, A2, A9, A10 aggiornati; A23, A24, A25 nuovi. Token, kit, README aggiornati.

Verifiche nel pannello Browser:
- a 375 × 812, Overview Amelie e Zeal01 in tema scuro e chiaro: i comandi finiscono a 718 px, sopra la barra a 746;
- Climate Zeal01 con levetta REAR provata;
- Your car con il visore e Next;
- 1440 × 900 su Overview e Your car;
- export con percorso `/AppGTElectric` servito come Pages: 14 risorse caricate, `/climate` aperto direttamente;
- `tsc` senza errori.

Aperto:
- Attivare Pages una volta nel repository (Settings, Pages, Source: GitHub Actions), poi provare dal telefono.
- Non provata su un telefono vero.
- Le domande della tornata precedente restano (segnali da Revive, ipotesi da confermare, eccezione Alfa nelle regole vigenti).

## 7 dicembre 2026, settima tornata: app vera, in sola lettura

Richiesta del titolare (con tre schermate del mockup di Revive, mandate solo per i parametri): rendere vera l'app con i soli sensori veri, tenendo il nostro disegno. Risposte alle domande: modalità di guida in sola lettura; nessun comando verso l'auto; niente sensori di porte e niente GPS.

Obiettivo: il proprietario legge in pochi secondi lo stato vero dell'auto, senza nulla che sembri un comando e non lo sia.

Fatto:
- Contratto (`src/vehicle/types.ts`) riscritto con i soli segnali veri: marcia, velocità, modalità con potenza e rigenerazione, carica, tensione e corrente del pacco, celle, caricatore (stato, connettore, AC o DC, kW, minuti al pieno), clima (riscaldatore, A/C, temperatura, potenza A/C). `VehicleClient` ha solo `getState` e `subscribe`. Elenco e segnali da chiedere a Revive in `METODO.md`.
- Tolti: lampeggio, chiusura e apertura, gomme, lunotto, porte e cofani con la vista dall'alto, posizione e "Where it is", programmazione oraria (Departure), limite di carica e potenza in casa, avvio e arresto di ricarica e clima, sessioni passate inventate, notifiche e privacy legate a queste funzioni. Codice superato in `totem-app/_archivio/src-v6/`.
- Modello (`simulated.ts`): giro di prova di 94 s in tempo reale con bilancio delle forze (massa, aria, rotolamento), limiti di potenza e rigenerazione per modalità (valori assunti, elencati), ricarica fino al pieno; il clima assorbe solo ad auto accesa.
- Overview: sotto foto, carica e frase di stato, il blocco dei dati live (P R N D con la marcia innestata, modalità, velocità, corrente in A, ricarica in kW) che apre Drive; due tessere in parole (Charger, Climate) che aprono le loro sezioni.
- Nuova sezione Drive al posto di Charge: pannello con marcia, velocità grande e misuratore della corrente con lo zero spostato (rigenerazione a sinistra, potenza a destra, tacche ai limiti della modalità); modalità con potenza e rigenerazione in % e in A; grafico degli ultimi 30 s con la scala scritta; letture dal vivo.
- Battery comprende la ricarica: stato, connettore, tipo, potenza, tempo al pieno, sessione, autonomia per stile, salute, moduli e celle.
- Climate in sola lettura: manopola alla temperatura impostata, levette HEATER e A/C nella posizione dell'auto (annunciate come immagini), potenza dell'A/C con barra.
- Schede: Overview, Battery, Drive, Climate, Your car (massimo cinque, nell'ordine dei blocchi di Overview).
- Impostazioni: notifiche "Charging complete" e "Charging stopped"; dimostrazione con stato dell'auto (Driving, Charging, Plugged, Parked), modalità, caricatore, clima e tempo; versione 1.2.
- METODO: obiettivo, segnali, A1, A7, A10, A12–A14, A21, A22 aggiornati; A17–A19 ritirati; A26, A27, A28 nuovi; tabella delle ipotesi rifatta. Kit, token, README e RICERCA aggiornati.

Verifiche nel pannello Browser:
- 375 × 812, Overview Amelie in guida: il blocco live finisce a 696 px, la barra comincia a 746 (A1); larghezza del documento 375;
- Drive, Climate, Battery in guida e in ricarica (in AC: 6,6 kW, pieno in 4 h 43 min dal 76%); Overview e Drive su Zeal01 in tema chiaro; 1440 × 900 su Overview e Drive;
- coerenza fisica: a 50 km/h costanti 15 A a 380 V, cioè circa 5,9 kW con il clima acceso;
- nessun errore in console; `tsc` senza errori.

Aperto:
- I valori assunti (modalità, massa, rigenerazione massima, curve di ricarica) vanno sostituiti con i dati di Revive; da chiedere anche temperatura del pacco e dell'abitacolo, batteria a 12 V, limite di carica.
- Il selettore fotografato in passato riportava RACE, SUN, NORMAL, RAIN, ICE, OFF: vale l'indicazione del titolare (Dynamic, Normal, Advanced Efficiency).
- A5 a 320 px con il testo più grande da ripetere; non provata su un telefono vero.
## 8 dicembre 2026, ottava tornata: fluidità, quadrante e sei schede

Richiesta del titolare, mentre provava l'app: non è fluida, sistemare le animazioni tenendo conto che Revive la costruisce in Expo per iOS e Android; poi le sue note (auto accesa o spenta, R N D senza P con manettino, quadrante della velocità, potenza fino a 1100 A e rigenerazione fino a 200 A, solo la carica senza autonomia, manettino DNA, sei schermate con Charging, pin del connettore, tensione, isolamento in Drive sotto marcia e corrente, Electromaps per le colonnine, pulsante rosso per scollegare il cavo).

Obiettivo: il proprietario legge lo stato vero dell'auto come sugli strumenti della vettura, e l'app scorre fluida su un telefono vero.

Fatto:
- Fluidità (A29). Causa: ogni mezzo secondo tutta l'app si ridisegnava (tutte le schede montate e le impostazioni), con barre animate in larghezza da JavaScript e cifre che scorrevano a ogni lettura. Ora le letture stanno in un archivio fuori da React e si aggiorna solo la schermata in vista (`liveWhileInView`); barre, pacco, manettini e lampada girano sul thread nativo, l'arco del quadrante con Reanimated; la cifra scorre solo sui valori fermi; aperture più brevi (schermata 220 ms).
- Contratto: `on`, marcia R N D, `isolationKohm`, `charger.pin` (locked, unlocked, error), scala 1100 A e 200 A. Modello: auto accesa solo nel giro di prova, in N da ferma; modalità 100/100, 70/60, 45/90; isolamento 2 800 kΩ; errore del pin attivabile dalla dimostrazione.
- Overview: carica senza autonomia, lampada di avviamento ("Car is on" / "Car is off"), frase di stato, blocco strumenti con quadrante (velocità al centro, corrente sull'arco da 200 A a 1100 A, tacche dei limiti della modalità) e i due manettini, tessere Charging e Climate.
- Drive: quadrante grande e manettini; letture nell'ordine chiesto (marcia, corrente, isolamento, poi velocità, potenza, tensione); modalità con potenza e rigenerazione in % e in A su 1100 e 200; ultimo mezzo minuto di corrente.
- Nuova scheda Charging: kW e carica, stato, connettore (Type 2 o CCS), pin, potenza, corrente, tensione della batteria, tempo al pieno, energia della sessione, "To release the cable, press the red button on the car.", grafico della sessione, Electromaps.
- Battery: carica e tensione del pacco in alto, autonomia per stile, salute, moduli e celle; la ricarica è passata a Charging. Codice precedente in `totem-app/_archivio/src-v6/battery-v8-prima.tsx`.
- Sei schede: Overview, Drive, Charging, Battery, Climate, Your car (A28, scostamento dichiarato dall'HIG).
- METODO: obiettivo, segnali, A1, A10, A20, A27, A28 aggiornati; A29 e A30 nuovi; ipotesi del modello aggiornate.

Verifiche nel pannello Browser:
- `tsc` senza errori; nessun errore nuovo in console (l'avviso `transform-origin` veniva dalla rotazione SVG del primo quadrante, sostituita con un arco tracciato lungo la scala);
- 375 × 812, Overview: quadrante fino a 731 px, manettino della modalità fino a 742, barra da 746 (A1); larghezza del documento 375; le sei etichette entrano nelle celle da 56 px;
- arco del quadrante animato anche nel browser (valori diversi tra due letture a 700 ms);
- Drive in guida, Charging in DC e in AC con errore del pin, Battery in ricarica; Zeal01 in tema chiaro a 1440 × 900; tema rimesso su Auto.

Aperto:
- Fluidità da misurare su un telefono vero (fotogrammi al secondo) con la build di Revive.
- Valori di Normal ed Efficiency, isolamento e segnale "acceso" da confermare con Revive.

## 8 dicembre 2026, nona tornata (avviata): file STEP dei comandi e della scocca

Richiesta del titolare: usare i file STEP dati in `app/` (comandi veri e scocca) per i tasti dell'app e per renderla più scenica; interfaccia più "liquid", piana, da app ufficiale; catalogare bene i file nella repo.

Fatto finora:
- I tredici file STEP sono in `app/cad/` (`comandi/`, `scocca/`), originali intatti, con il catalogo in `cad/README.md` (pezzo, corpi, facce, uso possibile) e lo script `cad/scan.py` che li legge come testo.
- Nessuna modifica all'app.

Fermo su: Blender 5.3 non importa gli STEP e l'installazione di un lettore (`gmsh`, nell'ambiente Python temporaneo) è stata bloccata dai permessi della sessione. Senza conversione in mesh non si possono rendere le viste dei comandi né la scocca.

Aperto: consenso all'installazione; conferma che la scocca "Super GT" va bene per l'app della GT Electric.

Seguito della nona tornata (stessa sera), dopo il consenso del titolare a installare `gmsh`:
- I dodici comandi convertiti in mesh (`cad/convert.py`) e resi in Blender (`totem-app/tools/blender_cad.py`, Cycles, vista frontale, bronzo ramato e bronzo chiaro, 7 px per mm); immagini e misure costruite da `tools/build_cad_assets.py` (`assets/img/cad/`, `src/ui/cad.json`).
- Nell'app (`src/ui/cad.tsx`): tasto Start con la fiamma nella sua mostrina al posto della lampada disegnata; manettino vero sulla mostrina D N A per la modalità e da solo per le marce; in Climate la piastra vera con manopola della temperatura, manopola della ventola e levetta A/C sulle loro sedi. Codice precedente in `_archivio/src-v6/climate-v8.tsx` e `ui-drive-v8.tsx`.
- METODO: A31 nuovo, ipotesi sui comandi aggiunte.

Verifiche: `tsc` senza errori; a 375 × 812 su Overview la modalità finisce a 737 px, la barra comincia a 746 (A1), larghezza 375; Overview, Drive e Climate guardate nel pannello Browser su Amelie in tema scuro; nessun errore in console.

Non fatto in questa tornata:
- Scocca: convertita solo in parte (assieme incompleto, ed è la GT Super), quindi non usata. Vedi `cad/README.md`.
- Ridisegno "liquid" e piano dell'interfaccia: non iniziato.
- Zeal01, tema chiaro e 1440 px non riguardati dopo l'inserimento dei pezzi; incisioni della piastra poco leggibili sul bronzo scuro; levetta A/C piccola a 375 px.

Correzione della nona tornata (stessa sera). Il titolare: non riesce a cliccare i bottoni e i pezzi non sono ben integrati nel disegno. Sue scelte: i comandi si muovono nella dimostrazione; metallo neutro con luce morbida.
- Pezzi resi di nuovo in alluminio satinato neutro, serie scura e chiara secondo il tema, luce più diffusa (`blender_cad.py`); tasto Start scuro da spento, nel suo rosso da acceso. Serie in bronzo in `_archivio/assets-cad-bronzo/`.
- Comandi toccabili (`src/ui/cad.tsx`, A32): Start accende e spegne (da accesa parte in N), manettino delle marce N, D, R, manettino della modalità, manopola della temperatura a mezzi gradi, manopola della ventola a tacche, levetta A/C. Agiscono sull'auto simulata (`simulated.ts`); in N e R l'auto sta ferma.
- Overview: il quadrante apre Drive, i manettini sono pulsanti a sé. Frasi di stato più brevi per folle e retromarcia.

Verifiche nel pannello Browser: `tsc` senza errori; a 375 × 812 ogni comando cambia lo stato (Start, marce, modalità, temperatura 21 → 22°, A/C, ventola 66%); Overview resta sopra la barra in ogni stato (737 contro 746); aree toccabili da 44 px in su; tema chiaro su Climate e 1440 × 900 su Overview guardati; tema rimesso su Auto.

Aperto: incisioni della piastra poco leggibili nel tema scuro; scocca e ridisegno "liquid" ancora da fare; Zeal01 non riguardata (i pezzi ora non cambiano più con la vettura).

## 8 dicembre 2026, nona tornata, la plancia

Richiesta del titolare: i comandi tornano nel trim vero della vettura, la leva sinistra del clima era decentrata, i comandi devono essere protagonisti, come un proseguimento dell'abitacolo, in un'app modernissima e ottimizzata per lo spazio.

- Pezzi resi di nuovo nel metallo di ciascuna vettura (bronzo ramato per Amelie, bronzo chiaro per Zeal01), piastra del clima nel satinato scuro del cruscotto (`blender_cad.py`). Serie in alluminio in `_archivio/assets-cad-alluminio/`.
- Sedi della piastra corrette: `build_cad_assets.py` scartava male l'arco inciso e lo prendeva per una sede; ora tiene solo i fori tondi. Manopole e levette centrate.
- Plancia nuova (`src/ui/plancia.tsx`, A33): lastra scura in entrambi i temi con il quadrante e i tre comandi in fila (Start, marce, modalità), stesso diametro. Overview e Drive la usano; in Climate la piastra sta sulla stessa lastra, larga quanto la colonna.
- Overview più compatta: logo GT Electric sulla riga del nome, foto 16:10 con la vettura intera, Start tolto dalla foto e portato sulla plancia.
- Versioni precedenti in `_archivio/src-v6/` (`index-v9`, `drive-v9`, `climate-v9`, `ui-cad-v9-alluminio`).

Verifiche nel pannello Browser: `tsc` senza errori; Overview a 375 × 812 con i comandi fino a 735 px (barra a 746); Drive e Climate guardati; tema chiaro e 1440 × 900 su Overview; tema rimesso su Auto.

Aperto: Zeal01 non riguardata nel browser; incisioni della piastra poco leggibili; scocca ancora da usare.

## 9 dicembre 2026, decima tornata, gli oblò

Richiesta del titolare (appunti e quattro schizzi, `app/20261209_*.jpg`): l'app si apre su Drive con due oblò (velocità e ampere), Start, marce e D N A disegnati, barra della batteria; Live readings a richiesta; regolazioni per modalità; Charging con la batteria e gli avvisi; Climate con un oblò caldo/freddo; My car con il nome del cliente; quattro vetture. Risposte alle domande: l'app comanda clima e regolazioni delle modalità; al centro dell'oblò del clima l'aria impostata; foto di Gaia e Armonia dall'archivio.

- Contratto (`types.ts`): corrente per modalità in ampere con i limiti di ogni modalità, pulsante 400 V, temperature di batteria e motore, 12 V, caricatore monofase e CCS, clima con Heat 0/1/2 e aria dell'A/C, nome del proprietario; quattro comandi (`setHeat`, `setAc`, `setAcPower`, `setLimits`). Scala della potenza portata a 1200 A.
- Strumenti nuovi (`src/ui/gauges.tsx`, A35) e comandi disegnati (`src/ui/controls.tsx`, A36).
- Schermate: Drive è la prima (`(tabs)/index.tsx`, A34); `modes.tsx` per le modalità; Charging assorbe Battery (celle a richiesta, nessuna autonomia, nessuna trama di carbonio) con gli avvisi e il bilanciamento annuale; Climate con oblò e tre comandi; My car unisce Overview e Your car.
- Vetture: Gaia e Armonia aggiunte con foto dal sito (viste dove si vede solo il quadrifoglio), `assets/img/*-gaia.jpg`, `*-armonia.jpg`. Armonia senza foto d'interni.
- Impostazioni: quattro vetture, marcia nella dimostrazione, preset del clima tolto.
- Archiviati in `totem-app/_archivio/src-v10/`: Overview, Battery, plancia, `cad.tsx`, `ui/drive.tsx`, `Knob.tsx` e le versioni precedenti dei file riscritti.

Verifiche nel pannello Browser: `tsc` senza errori, console senza errori; 375 × 812 e 360 × 640 con tutto Drive sopra la barra (misure in A34); comandi provati (A36); stato di ricarica, quattro vetture, tema chiaro, 1440 × 900 guardati; tema rimesso su Auto.

Aperto: ipotesi elencate in METODO ("Ipotesi della decima tornata"); "layout diversi per ogni modalità" reso come pannello proprio di ogni modalità e tacche sull'oblò della corrente; Electromaps resta un collegamento; gli asset dei pezzi CAD non più usati restano in `assets/img/cad`.

## 9 dicembre 2026, undicesima tornata, i quadranti veri

Richiesta del titolare, con la fotografia dei quadranti stampati della vettura: strumenti con più carattere e numeri grandi e staccati dalla grafica; pezzi veri insieme alla grafica; Drive come cruscotto a tutto schermo su ogni telefono; logo al centro; via saluto, "Normal mode" e riga di stato da Drive; solo "Amps"; Heat 1 a metà; tasti più grandi; barra della batteria rifatta; rimando fisso alle modalità; My car con solo saluto, "Your Totem" e nome, foto grande intera; riquadro di sviluppo in fondo a My car; animazioni più curate.

- `gauges.tsx` riscritto sul modello dei quadranti veri (A37). Fine scala della velocità da 240 a 200 km/h (ipotesi).
- `controls.tsx`: tornano i pezzi resi dai file STEP per Start, marce e D N A, dentro la grafica bianca; batteria a barrette (A38).
- Drive riempie lo schermo; due tasti sotto la lastra, Drive modes e Live readings.
- Climate: quadrante più grande, tasti del riscaldamento grandi.
- My car: testata ridotta, fotografia verticale intera; `ui/Development.tsx` con vettura e simulazione, tolte dalle impostazioni.
- Movimento: ingresso a scalare dei blocchi (`Enter` in `parts.tsx`), impostazioni e modalità si aprono in 220 ms.
- Versioni precedenti in `totem-app/_archivio/src-v11/`; schizzi spostati in `app/appunti/`.

Verifiche: `tsc` senza errori; nessun errore in console; Drive guardato a 360 × 640, 375 × 667, 390 × 844, 430 × 932 e 1440 × 900, tema chiaro e scuro; Climate con Heat 1; My car con Amelie e Gaia; modalità e impostazioni aperte.

Aperto: fine scala della velocità (il quadrante vero arriva a 160 e oltre); a 360 × 640 i due tasti sotto la lastra scorrono di 17 px; le animazioni di apertura dei pannelli vanno guardate su un telefono vero.

## 9 dicembre 2026, dodicesima tornata, semicerchi e test

Richiesta del titolare, con due schermate: quadranti solo a semicerchio, numeri che non si compenetrano e verifiche vere; tornare ai comandi stilizzati (Start, leva a T, D N A) con più carattere; tasti invertiti (Live readings a sinistra, Drive modes a destra) e mai sotto la barra; animazioni eleganti; clima più chiaro; My car con titolo sopra la foto di tre quarti e galleria al tocco; icone su misura; batteria sempre in basso; avvisi accanto agli indicatori.

- `gauges.tsx` a semicerchio e `tools/overlap.js` (A39). Sul quadrante del clima le tacche del riscaldamento sono "1" e "2": "Heat 1" finiva sulla fascia.
- `controls.tsx`: comandi disegnati con profondità, batteria, `Reveal` (A40). I pezzi resi dai file STEP restano per la levetta dell'A/C e degli interruttori.
- `Screen.tsx`: `dock` per la batteria; `TabBar.tsx`: icone nuove, lente senza rimbalzo.
- Drive, Charging (lettura della marcia con il suo avviso, avviso del blocco sotto il blocco), Climate (tasti "Heat 1" e "Heat 2", potenza A/C che si apre), My car (fotografia `open`, galleria a tutto schermo al tocco), impostazioni ("Totem" e nome, proprietario).
- Versioni precedenti in `totem-app/_archivio/src-v12/`.

Verifiche: `tsc` senza errori; test di sovrapposizione a zero difetti sui sei formati (A39); schermate guardate a 390 × 844 con "Reduce movement" attivo, poi rimesso com'era.

Aperto: le animazioni non sono state viste in movimento (anteprima in secondo piano); Gaia ha solo una vista di tre quarti posteriore e Armonia solo il profilo; fine scala della velocità 200 km/h ancora ipotesi; modalità chiaro e 1440 px non riguardati in questa tornata.

## 9 dicembre 2026, tredicesima tornata, Battery, una lancetta, la scheda della vettura

Richiesta del titolare: icona del clima riconoscibile; My car con le ruote dell'icona più larghe; la scheda Charging diventa Battery con la sua icona; una sola lancetta nel clima (blu a destra con l'A/C, rossa a sinistra con Heat 1 e 2); batteria a tutta larghezza con tacche e icona viva; Battery meno monotona; nessuna riga sotto i titoli delle schede; tasti di Drive più sottili e quadranti più distanziati; tasti Heater un po' più bassi; My car con solo il saluto e il nome grande centrato; al posto di "The making of" una pagina con tutte le foto e la configurazione; comandi nel metallo di ogni vettura; Drive rossa in Dynamic e blu in Advanced Efficiency; nella demo comandi che si toccano.

- A41–A45 in `METODO.md`. Nuovi file: `src/ui/glyphs.tsx`, `src/ui/build.ts`, `src/app/build.tsx`, foto in `assets/img/car/amelie` e `assets/img/car/zeal01` (ridotte dalle originali di `app/foto-gt-electric`).
- I comandi disegnati (leva, puntatore D N A) prendono già il metallo di ogni vettura da `skin.ts`; le levette restano nei due metalli resi (bronzo e oro).
- Versioni precedenti in `totem-app/_archivio/src-v13/`.

Verifiche: `tsc` senza errori; `tools/overlap.js` a zero difetti in Drive e Climate a 360 × 640, 375 × 667, 360 × 800, 390 × 844, 412 × 915, 430 × 932; Drive, Battery, Climate (Heat 1 spegne l'A/C, lancetta rossa), My car e la pagina della vettura guardate a 390 × 844.

Aperto: telaio di Zeal01 (17 o 18), di Gaia e di Armonia da confermare; finiture di Gaia e Armonia lette dalle foto; Amelie: l'articolo mette lo humidor nell'abitacolo, le foto nel bagagliaio (nella scheda scritto senza luogo); animazioni da vedere su un telefono.

## 9 dicembre 2026, quattordicesima tornata, DIN, comandi in metallo, prove al tocco

Richiesta del titolare: carattere DIN per numeri e lettere degli strumenti; Start sempre bianco con il centro e la fiamma rossi e una luce tenue all'accensione; leva a T in metallo con la marcia inserita più grande; D N A dal pezzo originale con le lettere leggibili; batteria come linea, più spessa nel tratto carico, riserva rossa, cifra rossa in riserva, fulmine; in Battery il blocco della spina in primo piano, icone della presa dell'auto, la marcia tolta e il consiglio sugli indicatori; stati di prova al tocco, documentati per gli altri agenti; clima regolabile trascinando sul quadrante, potenza dell'A/C in gradi, interruttore A/C vero e più grande; animazioni più fluide.

- A46–A50 in `METODO.md`; sezione "Prove (solo dimostrazione)" in `README.md`.
- Carattere: D-DIN (Datto, SIL OFL 1.1) in `totem-app/assets/fonts/`, licenza in `D-DIN-OFL.txt`. È un'eccezione alla regola del carattere unico, chiesta dal titolare e limitata agli strumenti.
- Nuovi metodi di prova dell'auto simulata: `demoSetSoc`, `demoSetBatteryC`.
- Versioni precedenti in `totem-app/_archivio/src-v14/`.

Verifiche: `tsc` senza errori; `tools/overlap.js` (ora legge solo la batteria e i tasti della schermata in vista) a zero difetti in Drive e Climate a 360 × 640, 375 × 667, 360 × 800, 390 × 844, 412 × 915, 430 × 932; ciclo del blocco (staccata, collegata, in ricarica, errore) letto sulla pagina; trascinamento sul quadrante del clima fino a Heat 2; console senza errori.

Aperto: animazioni da vedere su un telefono (nel pannello le schermate arrivano in ritardo); selettori nel metallo oro (Zeal01, Armonia) non riguardati; la riserva al 10 % è un'ipotesi da confermare con Revive.

## 9 dicembre 2026, quindicesima tornata, le righe come cursore, comandi disegnati, l'accensione

Richiesta del titolare: selettore della marcia meno banale, solo barra e T nel metallo, D N R al centro con la marcia leggibile a colpo d'occhio; niente riquadro arrotondato attorno al cruscotto; icona delle impostazioni senza cerchio; batteria con riserva rossa, carica bianca, linea fine e percentuale grande; un'animazione d'accensione che faccia pensare al fuoco, sobria; D N A solo con il selettore centrale, disegnato, e così tutti i comandi; nei quadranti le righe grandi come cursore principale, con il rosso di fondo scala che non copre le tacche; Live readings come pagina con i dati di guida in alto e un tasto per chiudere; Advanced Efficiency regolabile, sottomenu solo "Power" e "Regen brake", pagina centrata; in Battery collare della presa più largo, niente salti di pagina, celle sempre aperte, bilanciamento come nota tenue; in Climate cifra che non si rimpicciolisce, animazione a contatore, pressione prolungata, manopola A/C, niente "On, level 2"; in My car via la sezione Care, nome sulla foto, icona con la sagoma della Totem.

- A51–A61 in `METODO.md`, con le ipotesi della tornata; `README.md` aggiornato (comandi disegnati, funzioni, Care tolta).
- `gauges.tsx` riscritto: disco di righe con finestra per la cifra, settore acceso, blocchi rossi tra le tacche, corsa delle righe all'accensione. `controls.tsx`: `GearSlot`, `ModeDial`, `AcKnob`, `BatteryBar` nuovi, niente più immagini. `parts.tsx`: `DriveLight` al posto di `Stage`. `kit.tsx`: `Odo`, `Stepper` con pressione prolungata.
- Nuova pagina `src/app/readings.tsx`; `modes.tsx` riscritto; `types.ts`: `setLimits` per le tre modalità e `POWER_CAP_A` (cambia il contratto con Revive).
- Ricerca sull'animazione d'accensione: non esiste una norma, solo la pratica dei costruttori (animazione d'avvio che finisce prima della marcia, avvertenze sulla distrazione, possibilità di spegnerla). Fonti in A53.
- Fotografia dei quadranti stampati salvata in `appunti/quadranti-originali-20261209.webp`.
- Versioni precedenti in `totem-app/_archivio/src-v15/`.

Verifiche: `tsc` senza errori; `tools/overlap.js` (ora controlla anche la cifra nella sua finestra) a zero difetti in Drive e Climate a 360 × 640, 375 × 667, 360 × 800, 390 × 844, 412 × 915, 430 × 932; Drive senza scorrimento a 360 × 640; accensione fotografata in tre momenti; Battery misurata nei quattro stati del blocco e con il 400 V acceso e spento (riquadro e riquadri fermi); cifra del clima 105 × 50 px a 21.5°, 21.0°, 20.5°; pressione prolungata da 20.5° a 23.0° in 1 s; tema chiaro visto in Drive e My car; console senza errori nuovi.

Aperto: animazioni da vedere su un telefono; metalli oro e champagne (Zeal01, Gaia, Armonia) non riguardati con i comandi disegnati; il nome dietro la carrozzeria richiede fotografie scontornate; 800 A per Advanced Efficiency è un'ipotesi; pagine Live readings e Drive modes non riguardate a 360 × 640.

## 9 dicembre 2026, sedicesima tornata, quadranti di sole righe, il selettore grande, la luce per modalità

Richiesta del titolare dopo aver visto la quindicesima: via la zona nera rettangolare dei quadranti, le righe devono essere tutto lo strumento e la scala sta fuori; marcia e selettori più grandi e più spessi, riconoscibili; diciture più grandi; luce di sfondo diversa per modalità e più viva; in Drive modes il selettore in testa; in Battery sopra il blocco (con un'icona che si capisca) e la spina sotto, sopra la barra; DIN per i tasti di Drive e per Off, Heat 1, Heat 2; titoli di sezione più grandi e spessi; fulmine dell'icona Battery centrato; nome della vettura più piccolo e a tinta unita; The making of con le sole fotografie principali, in una sezione a parte.

Fatto (principi A62–A72 in `METODO.md`):
- `gauges.tsx`: quadranti rifatti sullo schizzo. Le righe partono dal mozzo attorno alla cifra e arrivano al bordo, tacche e numeri fuori, segno sopra la cifra degli ampere.
- `controls.tsx`: marcia con barra spessa e leva orizzontale nel metallo della vettura, D N R in colonna; selettore D N A e manopola dell'A/C più grandi, con anello fine e corona di tacche; diciture a 20 pt.
- `parts.tsx`: `DriveLight` con brace, onda al cambio, scintille e luce che segue la corrente.
- `modes.tsx`: `ModeDial` in testa; la pagina segue la modalità.
- `glyphs.tsx` e `charging.tsx`: `ChargeLock`; riga della spina sopra la barra (`dockNote` in `Screen.tsx`).
- `kit.tsx`: opzione `din` di `Button` e `Segmented`; voce `title` con il taglio nuovo `Fraunces-Title` (ricavato con fonttools dal variabile in `Fraunces/`).
- `TabBar.tsx`: fulmine centrato. `car.tsx`, `build.ts`, `build.tsx`: nome sopra la fotografia, sezione The making of, nove fotografie.
- Versione precedente in `totem-app/_archivio/src-v16/`.

Verifiche: `tsc` senza errori; `tools/overlap.js` (aggiornato alla nuova geometria) a zero difetti in Drive e Climate a 360 × 640, 375 × 667, 360 × 800, 390 × 844, 412 × 915, 430 × 932; Drive senza scorrimento a 360 × 640 e i due tasti in DIN non troncati; viste a 390 × 844 Drive nelle tre modalità, Drive modes, Battery nei quattro stati, Climate, My car, The making of; tema chiaro visto in Drive, My car e Battery.

Trovato e corretto durante la verifica: il nome sulla fotografia finiva sul tetto della vettura (regola: mai testo sulla carrozzeria), ora sta sopra la fotografia; le scintille di Dynamic salivano sopra i quadranti, ora si fermano al 45 % dell'altezza; "LIVE READINGS" si troncava a 360 px.

Aperto: animazioni da vedere su un telefono; il cambio di modalità dall'app non esiste nel contratto (solo dimostrazione); le nove fotografie sono una mia scelta; Zeal01, Gaia e Armonia non riguardate in My car in questa tornata.

## 9 dicembre 2026, diciassettesima tornata, la seconda grafica "cruscotto" e la repo per chi sviluppa

Richiesta del titolare: chiusa la grafica attuale, pensarne una seconda che esalti i metalli e gli interruttori analogici, disegnata nello stile dei selettori, con la stessa gerarchia, per sentirsi quasi dentro la macchina; poterle confrontare dalle impostazioni di sviluppo; repo leggibile da altri agenti e dagli sviluppatori del back-end (che cosa fa ogni tasto, quale grafica è in uso, che cosa è solo estetica o prova).

Fatto (principi A73–A76):
- `totem-app/src/ui/dash.tsx`: la grafica Dashboard. Piastre scure con bordo in metallo smussato, viti a brugola, cornice ad arco dei quadranti, tasti con ghiera, tasto attivo in metallo, carbonio a spina di pesce sul fondo, "vettura 16" inciso sulla piastra dei comandi. Forme prese dalla fotografia della console di Amelie; tutto disegnato, nel metallo della vettura in mostra.
- `prefs.tsx`: preferenza `look`, predefinita `modern`. `Development.tsx`: voce Interface con Modern e Dashboard.
- Innesti: `kit.tsx` (gruppi, tasti, segmenti, più e meno), `TabBar.tsx`, `Screen.tsx` e le quattro pagine, `gauges.tsx`, Drive, Battery, Drive modes, My car. Con `modern` non cambia niente.
- `totem-app/CONTROLS.md` (nuovo, in inglese): per ogni comando che cosa mostra, che cosa fa con l'auto vera, che cosa fa nella dimostrazione; i quattro comandi veri; le due grafiche; che cosa è solo estetica; come togliere la grafica non scelta.
- `totem-app/README.md`: struttura e regole riscritte sullo stato attuale (erano ferme alle prime tornate).
- Versione precedente in `totem-app/_archivio/src-v17/`.

Verifiche: `tsc` senza errori; con Dashboard `tools/overlap.js` a zero difetti in Drive sui sei formati e in Climate a 360 × 640 e 430 × 932; Drive senza scorrimento a 360 × 640; viste a 390 × 844 Drive, Battery, Climate, Drive modes, My car; tema chiaro visto in Drive e Climate; l'interruttore in Development cambia la grafica subito e la ricorda.

Trovato e corretto: a 360 px le diciture toccavano il bordo della piastra (comandi ora distribuiti dentro la piastra); l'incisione era poco leggibile sulla piastra chiara.

Aperto: Dashboard vista solo nell'anteprima web e solo con il bronzo di Amelie; resa del motivo a carbonio e dei bordi a quattro colori da controllare su iPhone e Android; il titolare sceglie la grafica.

## 9 dicembre 2026, ritocco, la leva della marcia centrata

Il titolare: la leva orizzontale a T della marcia era spostata troppo a sinistra. Sporgeva di 0,40·S a sinistra della barra e di 0,13·S a destra. Ora è centrata, 0,26·S per lato, come la leva sulla piastra vera (`assets/img/car/amelie/dsc1506.jpg`). La barra è passata da 0,77 a 0,68 della larghezza del comando, così la leva resta dentro il suo spazio. File: `totem-app/src/ui/controls.tsx`, `GearSlot`; principio A64 aggiornato.

Verifiche: `tsc` senza errori; viste a 390 × 844 le tre marce D, N, R in Modern; vista a 360 × 640 la grafica Dashboard, con D N R staccate dalla leva e tutto dentro la piastra.


## 9 dicembre 2026, ritocco, quadranti più larghi, niente redline e niente segni

Il titolare: togliere la redline in fondo a destra dei quadranti, ridurre di poco il selettore della marcia, togliere i segni + e − degli ampere (il colore dice se è accelerazione o recupero), dare ai quadranti più spazio orizzontale su ogni formato.

- Zona rossa a fondo scala tolta dal tachimetro e dall'amperometro; segno + o − tolto dall'amperometro e da Live readings. Resta il colore: rosso quando il motore assorbe, blu quando recupera.
- Marcia disegnata a 0,86 dello spazio degli altri comandi, centrata, diciture allineate.
- Quadranti fino a 8 px dai bordi dello schermo (12 px con la cornice Dashboard), al massimo 440 px; tra i due quadranti di Drive 8 px invece di 20; la scala ingrandita dell'8 % per riempire il riquadro. A 390 × 844 il quadrante passa da 342 a 352 px e i numeri occupano da 32 a 366 px (prima da 37 a 361); a 430 × 932 il quadrante è 414 px.
- File: `totem-app/src/ui/gauges.tsx`, `controls.tsx`, `src/app/(tabs)/index.tsx`, `climate.tsx`, `readings.tsx`, `tools/overlap.js` (costanti nuove). Principi A62 e A64 aggiornati, nuovo A77.

Verifiche: `tsc` senza errori; `tools/overlap.js` a zero difetti in Drive e Climate a 360 × 640, 375 × 667, 360 × 800, 390 × 844, 412 × 915, 430 × 932 con Modern, e con Dashboard in Drive sui sei formati e in Climate a 360 × 640, 412 × 915, 430 × 932; Drive senza scorrimento su tutti.

Trovato e corretto: con Dashboard a 360 × 640 il quadrante è piccolo, i numeri restano al corpo minimo e il "180" usciva di un pixel dal riquadro; ora i numeri sono tenuti dentro.

Aperto: visto solo nell'anteprima web.

## 9 dicembre 2026, diciottesima tornata, animazioni rapide e pacchetto per gli sviluppatori

Il titolare: le animazioni sono macchinose e poco reattive; poi rendere la repo comprimibile e inviabile agli sviluppatori, con tutti i file md necessari, e scrivere il messaggio da mandare con le modifiche.

Obiettivo: ogni tocco ha una risposta che si vede subito e finisce presto; le luci continue non tolgono tempo ai tocchi; Revive riceve un solo archivio che si installa e si capisce da solo.

Misurato prima, sulla versione pubblicata a 390 × 844:
- Drive fermo: circa 2 800 riscritture di stile al secondo su 50 elementi (scintille, respiro della brace e dello Start, tre livelli di luce a tutto schermo) e circa 5 600 attributi SVG al secondo (arco e ago dei quadranti riscritti a ogni fotogramma, anche gli attributi che non cambiano). Climate e My car: circa 290 al secondo (punto dell'avviso e presa che respira).
- Durate dal tocco alla quiete: cambio scheda 560 ms, pressione 380 ms, leva della marcia 560 ms, apertura di My car 1400 ms, sweep d'accensione 1550 ms, attese di 110 ms prima delle impostazioni e di 250 ms prima del conteggio. Curve lente all'inizio (`MOVE`) su risposte a un tocco.

Fatto (principio A78; A40, A53, A63 e A64 aggiornati):
- Token `motion` in `theme.ts` (tap 90, quick 220, move 300, show 600 ms) e curva `arrive`, gli stessi in `kit/tokens.json`. Tutte le durate dell'app li usano; tolte le attese.
- `src/ui/loop.ts` (nuovo): sul telefono le luci continue restano `Animated` con il driver nativo; sul web diventano animazioni CSS (react-native-web le accetta solo da `StyleSheet.create`, quindi sono compilate una volta e tenute).
- Sul web la luce della corrente, l'arco e l'ago dei quadranti seguono ogni lettura con una transizione CSS di 500 ms; lo sweep d'accensione è fatto di due transizioni.
- Pacchetto: `tools/files.py` (elenco unico dei file che escono dalla repo), `tools/pack.py` (crea `TotemGTElectric-app-<data>.zip` sul Desktop, con `docs/` che contiene METODO, DIARIO e token), `tools/publish.py` usa lo stesso elenco. `CHANGELOG.md` nuovo (in inglese, le modifiche dal 7 dicembre); `README.md` aggiornato (Node, `npm ci`, pacchetto, regole del movimento, `docs/`).
- Messaggio per Dinar in `RISPOSTA-a-Dinar-3.md`.
- Versione precedente in `totem-app/_archivio/src-v18/`.

Misurato dopo: Drive fermo 16 scritture al secondo (da circa 8 400); Climate e My car 0; Battery 39, solo le etichette dei dati. Sweep d'accensione misurato sull'ago: fondo scala a 440 ms, lettura a 1040 ms. `tsc` senza errori; `tools/overlap.js` a zero in Drive e Climate sui sei formati con Modern, e con Dashboard a 360 × 640 e 390 × 844; Drive senza scorrimento; tema chiaro visto in Drive; nessun errore nuovo in console.

Aperto: misure solo nell'anteprima web su computer; fluidità da vedere su iPhone e Android con una build di rilascio. Lucchetto e spina in ricarica hanno ancora i loro cicli in `Animated` anche sul web (girano solo durante la ricarica o un errore).

## 14 dicembre 2026, diciannovesima tornata, rifinitura di quadranti, Climate e My car

Il titolare: etichette della barra in basso un po' più grandi; nessuno stacco tra la riserva rossa e la carica; righe dei quadranti non omogenee, stesso numero per km/h e ampere; in Climate righe irregolari e potenza dell'A/C schiacciata in mezzo; in My car via numero di telaio e vernice (solo nelle impostazioni), saluto e nome più grandi e uniti alla foto, via la maschera attorno alla foto; in The making of solo il numero di fotografie.

Misurato prima (390 × 844): righe dei quadranti a passo non intero (3,13 px a km/h e ampere, calcolato dalla formula precedente), con un numero di righe che cambiava con la grandezza del quadrante, e quindi antialiasing diverso riga per riga; etichette delle schede a 11 px; 3 px tra riserva e carica; potenza dell'A/C con titolo, valore a 36 px e potenza a 15 px.

Fatto (principio A79):
- `gauges.tsx`: 14 righe su ogni quadrante (`LINES`), a passo intero, ciascuna sul mezzo pixel, contate dal bordo esterno; il mozzo tiene il resto.
- `theme.ts` e `kit/tokens.json`: `type.tab` da 11 a 12 px.
- `controls.tsx`: barra della batteria in un pezzo, la riserva rossa entra nel bianco.
- `kit.tsx` e `climate.tsx`: `Stepper` senza titolo, valore a `type.fig` (44 px) e potenza a `type.t3` (20 px).
- `car.tsx`: tolte le quattro sfumature sulla foto, saluto in corsivo a 22 px nel colore del nome, nome fino a 0,21 della larghezza, foto a 8 px sotto il nome; tolta la riga "No. 016, in Lagoon Teal" (resta in Settings); The making of mostra "9 photographs".
- Versione precedente in `totem-app/_archivio/src-v19/`.

Misurato dopo: 14 righe su tutti i quadranti, passo 3 px a 390 e 430 px, 2 px a 360 px e in Dashboard, 4 px a 768 px, 3 px a 1280 px in Climate; tasti di Drive sopra la batteria a 360 × 640, 390 × 844, 430 × 932 e 768 × 1024; etichette dentro le schede; `tsc` senza errori; nessun errore in console.

Aperto: il bordo superiore della foto di My car ora è netto: da guardare con il titolare su tutte e quattro le auto.

## 14 dicembre 2026, ventesima tornata, una sola grafica e pacchetto finale

Il titolare: la versione con la prova degli elementi metallici non serve più, non si prende quella strada; sistemare la repo per l'invio con gli ultimi ritocchi.

Fatto (principio A80):
- Tolta la grafica Dashboard: `src/ui/dash.tsx` spostato in `totem-app/_archivio/dash.tsx`; tolti `useLook`, `Carbon`, `Screws`, `Binnacle`, `Engraving`, `ON_METAL` da tutte le schermate e dai controlli, la preferenza `look` e la voce Interface di Development.
- Tolti gli import inutilizzati e il componente `Tint` (mai usato): `tsc --noEmit --noUnusedLocals` ora è pulito.
- README (app e progetto), CONTROLS, CHANGELOG (Round 20) e `RISPOSTA-a-Dinar-3.md` aggiornati: niente più seconda grafica, archivio con la data del 14 dicembre, i ritocchi della diciannovesima tornata nel messaggio.
- Versione precedente in `totem-app/_archivio/src-v20/`.

Verificato: Drive, Battery, Drive modes e My car a 390 × 844 uguali a prima con Modern; nessun errore in console; archivio estratto in una cartella vuota con `npm ci`, `tsc` ed export web riusciti.
