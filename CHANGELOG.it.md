# Changelog — EnderStyle

Questo documento riepiloga l’evoluzione di EnderStyle dalla sua creazione. I primi commit sono stati ricostruiti a partire dai backup di sviluppo e inviati insieme. Le modifiche sono raggruppate per ambito, senza indicare la data di ogni singola modifica. Le voci di sviluppo non costituiscono versioni pubblicate.

## [1.0.0]

### Aggiunto
- Documentazione ed esempi in sette lingue; selettore di versioni stabili e anteprime.
- Configuratore dedicato: CSS, SCSS, JS/MJS e risorse selettive, temi personalizzati, due anteprime sincronizzate e opzioni Sass per componente.
- Primary e Secondary indipendenti, palette generata da Sass, toni globali o per zona: pieno, tenue, contorno, testo e vetro.
- Bandiere per continente, due formati, cinque dimensioni, forme riutilizzabili ed esempi immagine/classe; cinque dimensioni delle icone.
- Moduli e varianti: ScrollSpy, intervalli numerici, calendari, etichette, Kanban, anteprime, utilità, schede e moduli ampliati.
- Barre di scorrimento personalizzabili, forme globali, pulsante invisibile e modalità visiva combinata.

### Modificato
- Variabili Sass organizzate per funzione; nucleo autonomo, icone e carattere opzionali.
- Classi delle bandiere con prefisso es-; migrazione della sola versione corrente, con esempi prima/dopo.
- Sorgenti JavaScript formattati in modo uniforme; distribuzione JS classica ed ESM.

### Corretto
- Accessibilità, focus, tastiera, RTL, adattamento mobile e ciclo di vita dei componenti dinamici.
- Allineamento di pulsanti e collegamenti; colori e angoli di notifiche, schede, liste e fisarmoniche senza sovrapposizioni.

## [1.0.0-alpha.3]

### Aggiunto
- Navigazione durante lo scorrimento ScrollSpy nativa, con tre dimostrazioni, monitoraggio indipendente delle aree e collegamenti nativi.
- 13 nuovi motivi File e trasferimento, nelle versioni contorno e piena: 26 SVG originali.
- Campo HTML nativo per codici temporanei, con sei varianti visive e stati di validazione; nessuna trasmissione o verifica dell’autenticazione integrata.
- Utility di composizione e nuove utility responsive (allineamento, posizionamento logico, overflow, larghezze e raggi di arrotondamento), con scale SCSS configurabili.
- 17 ulteriori motivi originali per il tempo, il calendario e il meteo (34 SVG).
- Indicatori nativi di misurazione con soglie semantiche, sette varianti di indicatore e di dimensioni, distinti dalle barre di avanzamento.
- Timeline HTML native: sei varianti verticali, orizzontali, alternate e semantiche, con indicatori configurabili.
- 28 ulteriori motivi originali di comunicazione (e-mail, conversazioni, chiamate e trasmissione), 56 SVG.
- Valutazioni HTML native con pulsanti di opzione, varianti stella/cuore, formato compatto e sola lettura.
- Strutture ad albero native: sei varianti, elementi di collegamento, icone, link e caselle di controllo indipendenti.
- Campi numerici di quantità con incremento/decremento nativi, vincoli e otto varianti; modulo JavaScript autonomo e fallback HTML.
- 31 ulteriori motivi originali di commercio, pagamento e consegna, 62 SVG.
- Campi nativi di durata e anteprima calcolata in un’unità selezionata, con sette varianti e modulo autonomo.
- Selettori HTML nativi di data, ora, mese e settimana, otto dimostrazioni e documentazione delle dimensioni Sass.
- 38 ulteriori motivi originali di sviluppo e sistemi, 76 SVG.
- Pannelli ridimensionabili tramite tastiera, mouse e tocco, con sei varianti e modulo autonomo.
- Layout applicativi HTML a griglia responsive, sei varianti con navigazione e pannelli secondari.
- 32 motivi originali di utensili e manutenzione, 64 SVG, categoria dedicata.
- Filtro locale di elenchi, tabelle e schede insensibile agli accenti, cinque varianti e modulo autonomo.
- Schede statistiche native, sette varianti e dimensioni Sass configurabili.
- 37 ulteriori motivi originali di navigazione, azioni e modifica, 74 SVG.
- Selezione raggruppata di caselle di controllo native con stato indeterminato, filtro, ordinamento e sei varianti.
- Stati vuoti accessibili, sette varianti di layout e dimensioni Sass configurabili.
- 40 motivi originali di impresa e organizzazione, 80 SVG, categoria dedicata.
- Tabelle native con intestazioni, piè di tabella e colonne ancorati, sei varianti aggiuntive e direzione di lettura logica.
- Copia esplicita di testo e codice, cinque varianti e modulo autonomo con selezione manuale come fallback.
- 44 ulteriori motivi originali di viaggi, luoghi, trasporti e attività all’aperto, 88 SVG.
- Riepilogo accessibile della validazione nativa dei moduli, cinque varianti e modulo autonomo.
- Modifica in linea di campi HTML nativi, cinque varianti e modulo autonomo con conferma e annullamento.
- 46 ulteriori motivi originali di istruzione, scienze, matematica e astronomia, 92 SVG.

- Menu contestuali progressivi, cinque varianti e modulo autonomo con azioni HTML native e navigazione da tastiera.
- Utility per rappresentare tasti e scorciatoie, sei varianti HTML kbd, senza intercettazione globale.

- 46 motivi originali di salute, accessibilità e vita quotidiana, 92 SVG aggiuntivi.

- Palette di comandi locali, cinque varianti e modulo JavaScript autonomo con ricerca, focus da tastiera e fallback nativo.
- Elenchi ordinati riordinabili, cinque varianti e modulo autonomo con pulsanti accessibili, elementi fissi e mantenimento dei campi.

- 54 ulteriori motivi originali di sport, attività, tempo libero e creazione, 108 SVG.

- Selettori di colore HTML nativi con inserimento HEX sincronizzato, tavolozze e sei varianti.
- Elenchi di trasferimento con selezione multipla nativa, cinque varianti e modulo autonomo.

- 58 ulteriori motivi originali di piante, giardino e animali, 116 SVG.

- Campi di testo con contatore della lunghezza compatibile con maxlength e altezza adattiva, sette varianti e modulo autonomo.
- Elenchi descrittivi HTML nativi, sei varianti e dimensioni Sass configurabili.

- 69 ulteriori motivi originali di frutta, verdura, alimentazione, bevande e cucina, 138 SVG.

- Aree di scorrimento native orizzontali e verticali, sei varianti e modulo autonomo.
- Confronto progressivo di due illustrazioni con cursore HTML nativo, cinque varianti e modulo autonomo.

- 75 ulteriori motivi originali di sicurezza, riservatezza, infrastruttura e servizi, 150 SVG.

- Gallerie di immagini ingrandibili con dialogo HTML nativo, navigazione da tastiera e sei varianti.
- Utility native di navigazione tramite ancore, ritorno in alto, offset e link di salto, sei varianti.

- 67 ulteriori motivi originali di architettura, segnaletica e logistica, 134 SVG.

- Gruppi di campi HTML ripetibili con template nativo, limiti, etichette univoche e sei varianti.
- Campi di ricerca nativi con comando di cancellazione accessibile, sette varianti.

- 85 ulteriori motivi originali di ambiente, energia, industria e periferiche informatiche, 170 SVG.

- Campi condizionali HTML nativi con fieldset nascosti e disabilitati in base alla selezione, sei varianti.
- Selettori di file nativi con elenco di nomi e dimensioni, rimozione facoltativa, sei varianti.

- 98 ulteriori motivi originali di casa e domotica, cancelleria, dati e formati, 196 SVG. Raggiunto l’obiettivo di 2 100 SVG originali.

- 93 nuove opzioni Sass pubbliche: dimensioni di pulsanti, moduli, schede, navbar, menu a discesa, badge, avvisi, notifiche, avanzamento e caricamento. I valori predefiniti esistenti sono mantenuti.
- Riferimento Sass dettagliato e ricercabile nelle quattro lingue, 611 impostazioni pubbliche in totale; utility di posizionamento logico, allineamento, ordinamento e sovrapposizione.
- Caroselli: nove dimostrazioni, otto fisse e un unico configuratore. Tre tipi di indicatori (numeri, miniature, punti), otto ancoraggi interni/esterni sui quattro lati, modifica dinamica del tipo e della posizione senza ricreare i pulsanti né perdere la selezione.
- Controlli del carosello: frecce raggruppate o posizionate indipendentemente, visibilità separata di frecce/indicatori e opacità degli sfondi; didascalie interne o esterne, titolo e descrizione, sfondo e colori regolabili, testo con ombra o contorno. Due dimostrazioni con vere immagini banner 21:9.
- Documentazione corrente accessibile in FR/EN/ES/PT, 94 pagine di riferimento per lingua; 44 moduli JavaScript autonomi e 25 varianti di navbar.

### Corretto
- Ripristino del focus delle palette di comandi senza sottrarre il focus assegnato intenzionalmente a un altro controllo.
- Rifinitura di otto motivi SVG dopo il confronto delle silhouette del catalogo completo.
- Chiusura dei menu contestuali soltanto dopo l’effettivo spostamento della loro ancora durante lo scorrimento.
- Identificativo del modulo delle preferenze distinto dalla relativa ancora nella documentazione.
- Revisione visiva integrale del catalogo dei 2 100 SVG originali: 1 050 motivi contorno/pieno, 36 categorie. Rifinitura di 27 motivi e rigenerazione dello sprite; controlli del ritaglio, delle silhouette e della leggibilità a diverse dimensioni e con vari temi.
- Ciclo di vita di dialoghi, menu, tooltip, notifiche, avvisi, schede, fisarmoniche, spoiler e caroselli: ripristino dello stato definito dall’autore, focus intenzionale, controlli disabilitati e reinizializzazione sicura durante le interazioni.
- Robustezza dei moduli HTML nativi: intervalli di date, gruppi condizionali e ripetibili, selezioni dinamiche, ricerca, password, quantità, durate, campi di file, validazione ed eventi interrotti in caso di distruzione.
- Tabelle, gruppi di selezione, elenchi riordinabili e di trasferimento: appartenenza dei controlli annidati, ordinamento, limiti, mutazioni dinamiche e ripristino del focus.
- Aree di scorrimento, confronto e gallerie di immagini, pannelli ridimensionabili: limiti nativi, reinizializzazione e controllo logico RTL, tastiera e focus.
- Temi, contrasti forzati, navigazione responsive, palette di comandi, copia di testo, filtraggio e modifica in linea: accessibilità migliorata e comportamento mantenuto durante gli aggiornamenti.
- Caroselli: posizionamento e didascalie verificati su dispositivi mobili e in RTL, controlli raggruppati quando un ancoraggio condiviso rischierebbe di causare una sovrapposizione; trasparenza dello sfondo senza attenuare i glifi.
- Rimosso l’indice duplicato delle categorie di icone sotto la ricerca e il pulsante ridondante del catalogo dei marchi; i menu laterali e la ricerca rimangono disponibili.

## [1.0.0-alpha.2]

### Aggiunto
- Notifiche Toast accessibili, fisarmoniche esclusive o multiple e moduli a più passaggi.
- Completamento automatico HTML nativo, selezione multipla filtrabile, caricamento di file e intervalli di date.
- Otto nuovi moduli ES indipendenti, stili compatibili con i temi e documentazione arricchita.
- Chip statici, selezionabili e rimovibili; etichette fluttuanti e campi password con visibilità configurabile.
- Organizzazione della documentazione in nove categorie, scala tipografica responsive, 21 varianti di paginazione, 10 navigazioni, 9 modelli di schede e 6 esempi di avanzamento, 9 modelli di badge e card, separazione degli avvisi e dei pannelli scorrevoli con varianti dedicate.
- Documentazione e ricerca disponibili in francese, inglese, spagnolo e portoghese; le versioni precedenti conservano le proprie lingue.

- Griglia CSS Grid con sei livelli responsive, colonne automatiche, griglie annidate, spaziature per asse, contenitori fluidi e adattivi; impostazioni Sass ampliate e sedici esempi.
- Venticinque varianti di navbar, di cui sei con controlli trasparenti e ricerca centrata, con indicazione facoltativa della scorciatoia Alt S.
- Guida Composer, integrazione Webpack e pagina Migrazione, in quattro lingue.
- Avvisi distinti dai toast, con ventitré dimostrazioni individuali; dieci varianti di notifica toast, di cui quattro con sfondo colorato invertito.
- Ancoraggi diagonali dei menu a discesa; varianti indipendenti di navigazione laterale e pannelli scorrevoli.

### Modificato e corretto
- Tema chiaro più delicato, schede più compatte, avanzamento animato senza interruzioni del motivo e paginazione armonizzata.
- Navbar del sito trasparente, indicazione della pagina attiva tramite il colore del testo e selettore della lingua con bandiere arrotondate.
- Documentazione classificata per utilizzo, esempi con codice copiabile e cronologia delle versioni mantenuta.
- Pubblicazione controllata tramite GitHub Actions: npm mediante publisher attendibile, sincronizzazione Packagist a partire dai tag.

## [1.0.0-alpha.1]

### Corretto
- Archivi GitHub e Composer alleggeriti: esclusione del codice sorgente del sito, degli esempi e degli strumenti di sviluppo.
- Ricostruzione della documentazione versionata a partire dai sorgenti Git esatti, indipendentemente dagli archivi di distribuzione.
- Accessi npm e CDN verificati e gestiti per versione.

## [1.0.0-alpha.0] — Prima versione preliminare

### Aggiunto
- Navbar completa e responsive: scelta di posizioni e forme, loghi, menu a discesa in quattro direzioni, ricerca, navigazione laterale e pannelli scorrevoli.
- Temi chiaro, scuro, di sistema ed Ender, con memorizzazione della scelta e variabili personalizzabili.
- Catalogo di icone SVG originali (344 file, 172 pittogrammi con varianti contorno e piena), categorizzazione, ricerca e catalogo dei marchi distinto.
- Documentazione armonizzata a tutta larghezza, sommari richiudibili, ricerca globale e locale, evidenziazione della sintassi multilinguaggio, esempi con codice copiabile e gallerie autonome.
- Pagina iniziale di presentazione e canali di distribuzione previsti, senza link fittizi a una versione ufficiale.
- Elenchi, avatar (rotondi, quadrati, arrotondati, esagonali e ottagonali), pulsanti, skeleton di caricamento, tooltip, popover, spoiler, tabelle ordinabili, media e caroselli configurabili.
- Moduli JavaScript ES nativi e import map, in aggiunta al bundle classico.
- Tipografia configurabile in SCSS e CSS: caratteri di sistema predefiniti, Shrine Sans facoltativa con licenza distinta, utilizzata nella documentazione ufficiale.

### Modificato e corretto
- Generatore statico interno e preparazione del sito GitHub Pages, con filtraggio delle procedure di collaudo interne e verifica dei link.
- Documentazione versionata e selettore delle versioni; archivio di distribuzione dedicato, indipendente dal codice sorgente del sito.
- Sito bilingue francese/inglese, indice Docs per categoria, selettore della lingua, breadcrumb e indice di ricerca derivato dalle pagine effettivamente generate.
- 39 pagine per lingua, documentazione di griglia, utility e menu a discesa arricchita, anteprima locale HTTP con tipi MIME dei moduli nativi.
- Sincronizzazione della raccolta di bandiere SVG flag-icons 7.10.0 con mantenimento della relativa licenza MIT e della provenienza.
- Documentazione interna mantenuta a livello locale; documentazione pubblica separata nel sito.
- Aggiornamento di sicurezza di Terser alla versione 5.51.3 (strumento di minificazione per lo sviluppo).
- Riorganizzazione dei sorgenti SCSS, armonizzazione dei componenti e ottimizzazione degli esempi, della navigazione e del focus.
- Correzione degli SVG della lente d’ingrandimento, della chiave e della mano; verifica visiva delle varianti.
- Carosello automatico facoltativo, rispetto delle preferenze per il movimento ridotto, pausa e ripresa, correzioni di compatibilità con i browser.

### Base e primi componenti
- Base HTML5, SCSS e JavaScript nativo, griglia configurabile (12 colonne per impostazione predefinita), temi e componenti di base.
- Moduli, pulsanti, navigazione, tabelle, dialoghi, schede, avanzamento, paginazione, messaggi interattivi e utility.
- CSS e JavaScript compilati e minificati; dimostrazione Odyssey e archivi di collaudo locale.
- Configurazione delle bandiere e prime verifiche automatizzate dei componenti e del browser.

### Cronologia iniziale

- Backup e consolidamento delle modifiche locali esistenti prima dell’organizzazione in più repository. Questa fase segna la ripresa attestata del lavoro sui sorgenti.

- Aggiunta dei file CSS di distribuzione e delle risorse SVG delle bandiere.

- Aggiornamento del README e creazione della documentazione francese.

- Creazione del repository EnderStyle e primo commit.
