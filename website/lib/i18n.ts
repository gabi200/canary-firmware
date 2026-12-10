export const LANGS = ["en", "ro", "de"] as const;
export type Lang = (typeof LANGS)[number];

export const isLang = (value: string): value is Lang => (LANGS as readonly string[]).includes(value);

const en = {
  meta: {
    title: "Canary · Early warning for every flat in the block",
    description:
      "Two small sensors for apartment blocks. The air sensor sounds its own alarm for carbon monoxide, gas and smoke; the water sensor shuts the water when it finds a leak.",
  },
  nav: {
    air: "Air",
    water: "Water",
    proof: "Proof",
    savings: "Savings",
    colours: "Colours",
    pilot: "Request a pilot",
    language: "Language",
    home: "Canary, back to top",
  },
  hero: {
    title: ["Early warning for", "every flat in the block."],
    sub: "Two small sensors. One watches the air, one watches the water. Each acts on its own, and together they tell the whole building.",
    more: "See how it works",
    air: "Air sensor",
    airLine: "Carbon monoxide, gas, smoke, presence.",
    water: "Water sensor",
    waterLine: "Finds the leak. Shuts the water.",
  },
  why: {
    // {n} slots take WHY_FIGURES in order
    lead: "More than {n} homes in Romania were hit by fire in 2025, about {n} a day. Fires injured {n} people and killed {n}.",
    turn: "A detector warns the room it hangs in. Everyone else finds out from the smoke.",
    punch: "Canary warns the building.",
  },
  air: {
    scenes: [
      { title: "Four sensors.", body: "Carbon monoxide, combustible gas, smoke and dust, presence." },
      { title: "One small box.", body: "A small computer inside reads every sensor, every second, and compares it with its alarm levels." },
      { title: "It warns on its own.", body: "Screen, light and buzzer are built in, so the alarm works even when the Wi-Fi is down." },
    ],
    features: [
      {
        key: "co",
        title: "Carbon monoxide.",
        body: "A dedicated cell measures the gas you can’t smell. It warns at 50 ppm and sounds the alarm at 100.",
      },
      {
        key: "gas",
        title: "Combustible gas.",
        body: "It picks up natural gas and LPG near the cooker or the boiler. The hub adjusts the reading for temperature and humidity.",
      },
      {
        key: "pm",
        title: "Smoke and dust.",
        body: "A laser counts smoke and dust particles in the air. It also measures temperature and humidity.",
      },
      {
        key: "radar",
        title: "Someone’s home.",
        body: "A 24 GHz radar notices a person in the room, even one sitting still. It never identifies who.",
      },
      {
        key: "alarm",
        title: "Sure before it sounds.",
        body: "A hazard must hold for 3 seconds before the buzzer sounds, so one puff of burnt toast doesn’t wake the block. It stops after 30 seconds of clean air.",
      },
    ],
  },
  proof: {
    title: "Tested with real smoke.",
    sub: "These are the sensor’s own readings, recorded during our tests.",
    tabs: { smoke: "Smoke", cooking: "Cooking", gas: "Gas" },
    captions: {
      smoke: "We burned a tissue under the sensor, in a room already at warning level. The alarm sounded 4 seconds after the smoke reached it.",
      cooking: "Seven minutes of cooking. The sensor stayed calm, with no false alarm.",
      gas: "We let out natural gas near the sensor. It showed a warning, then went quiet once the air cleared.",
    },
    axis: { pm: "Smoke level", gas: "Gas level", min: "min" },
    marks: {
      warnLevel: "Warning level",
      rise: "Smoke arrives",
      sounding: "Alarm sounds",
      cooking: "Cooking",
      gasOn: "Gas let out",
    },
    states: { calm: "Calm", warning: "Warning", sounding: "Alarm" },
    tooltip: { at: "at", s: "s" },
    table: "Show the readings as a table",
    tableHead: { t: "Second", v: "Reading", state: "Sensor showed" },
    footnote: "Recorded on 28 October and 1 November 2026, with the default alarm settings.",
  },
  film: {
    title: "The whole story in 90 seconds.",
    watch: "Watch the film",
    length: "1:30",
    label: "Canary product film",
    caption: "Product film, in English, with captions.",
    play: "Play the preview",
    pause: "Pause the preview",
  },
  offline: {
    title: "No Wi-Fi? Still loud.",
    body: "Each sensor decides on its own and sounds its own alarm. The building’s hub shows the bigger picture, but the alarm never waits for it.",
    points: [
      { title: "Alarm built in", body: "The sensor measures, decides and sounds the alarm by itself." },
      { title: "A backup link", body: "If the Wi-Fi goes down, the air sensor still reaches the hub over its own radio link." },
      { title: "A hub that keeps going", body: "The hub runs on three small computers. If one fails, the other two take over." },
    ],
  },
  water: {
    scenes: [
      { title: "Finds the leak.", body: "A probe under the slotted top is read 20 times a second." },
      { title: "Shuts the water.", body: "After one second of steady wet readings, it closes the water valve." },
      { title: "Stays shut.", body: "A dry floor doesn’t reopen it. The water comes back only after the floor is dry and someone confirms a reset." },
    ],
    chain: {
      title: "From a wet floor to a closed valve.",
      steps: [
        { name: "Probe", body: "Water through the top slots touches it." },
        { name: "Controller", body: "Waits one second to be sure." },
        { name: "Switch", body: "Tells the valve to close." },
        { name: "Valve", body: "Shuts the water and stays shut." },
      ],
      note: "Whether the valve stays shut during a power cut depends on the valve model you fit.",
    },
  },
  savings: {
    title: "What one leak can cost.",
    sub: "Pick a leak and how long it runs before someone finds it.",
    leak: "Burst hose",
    leaks: { tap: "Tap", washer: "Washing machine" },
    noticed: "Found after",
    presets: { hour: "1 hour", night: "A night", weekend: "A weekend" },
    without: "Without automatic shutoff",
    with: "With Canary",
    litres: "litres",
    bathtubs: "about {n} full bathtubs",
    lessThanTub: "less than one bathtub",
    note: "Estimate at {n} litres a minute, a published flow rate.",
    shutoff: "With Canary, the leak is confirmed in 1 second. We assume the valve takes 15 more to close.",
    facts: [
      {
        text: "Almost half of the home-insurance claims paid in Romania in 2025 were for broken indoor installations. The largest, over €42,000, was a burst water pipe.",
        source: "unsar",
      },
      {
        text: "At Allianz-Țiriac, the average home claim from January to September 2026 was almost 5,000 lei. Burst pipes and failed water installations caused the most claims.",
        source: "allianz",
      },
    ],
  },
  colours: {
    title: "Any colour you like.",
    sub: "Every enclosure is printed to order, so it can match the wall, the kitchen or the building.",
    nodes: { air: "Air sensor", water: "Water sensor" },
    inside: "Look inside",
    close: "Close the lid",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    home: "Reset view",
    swatches: {
      white: "Cold white",
      graphite: "Graphite",
      canary: "Canary yellow",
      sky: "Sky",
      sage: "Sage",
      coral: "Coral",
    },
    note: "PLA, printed to order. Six favourites shown; any filament colour on request.",
    drag: "Drag to turn it",
    insideTitle: "Take a look inside.",
    pick: "Tap a part to see what it does.",
    partsLabel: "Parts inside",
    parts: {
      air: {
        pm: {
          name: "Smoke and dust sensor",
          model: "Plantower PMS5003T",
          body: "A small fan pulls air past a laser that counts smoke and dust particles. It also reads temperature and humidity.",
        },
        co: {
          name: "Carbon monoxide sensor",
          model: "Winsen ZE03-CO",
          body: "An electrochemical cell measures carbon monoxide, the gas you can’t smell. It warns at 50 ppm and sounds the alarm at 100.",
        },
        gas: {
          name: "Combustible gas sensor",
          model: "MQ-5",
          body: "Picks up natural gas and LPG near the cooker or the boiler. The hub corrects the reading for temperature and humidity.",
        },
        radar: {
          name: "Presence radar",
          model: "HLK-LD2410, 24 GHz",
          body: "Notices a person in the room, even one sitting still, so rescuers know where to look. It never identifies who.",
        },
        oled: {
          name: "Screen",
          model: "0.96-inch OLED",
          body: "Shows the readings and, during an alarm, what is wrong. It works without Wi-Fi.",
        },
        esp: {
          name: "The brain",
          model: "ESP32-S3",
          body: "Reads every sensor every second, decides on its own when to sound the alarm, and reports to the building’s hub.",
        },
        alarm: {
          name: "Buzzer and light",
          model: "Active buzzer · RGB LED",
          body: "A hazard must last 3 seconds before the buzzer sounds. The light shows green, amber or red at a glance.",
        },
      },
      water: {
        esp: {
          name: "The brain",
          model: "ESP32-C3",
          body: "Reads the water probe 20 times a second and closes the valve after one second of steady wet readings, with or without Wi-Fi.",
        },
        relay: {
          name: "Valve switch",
          model: "5 V relay",
          body: "Switches the motorised valve on the water pipe. Once closed, it stays closed until someone confirms a reset.",
        },
        buzzer: {
          name: "Buzzer",
          model: "Active buzzer",
          body: "Beeps while there is a leak, and once at every start, so a dead buzzer gets noticed.",
        },
        switch: { name: "Power switch", model: "Rocker switch", body: "Turns the sensor on and off." },
        probe: {
          name: "Water probe",
          model: "Water-level sensor",
          body: "Sits under the slotted top. Water that runs through the slots and bridges its traces reads as a leak.",
        },
      },
    },
  },
  system: {
    title: "Bigger than one room.",
    sub: "Every sensor reports to a small hub inside the building. When something happens, the whole building knows.",
    steps: [
      { title: "Detect", body: "Sensors in every flat watch the air and the floor, day and night." },
      { title: "Alert", body: "The hub works out where it started and alerts residents’ phones and the dispatcher’s screen." },
      { title: "Evacuate", body: "Residents get steps that avoid the danger, from the building’s own plan." },
      { title: "Find who’s missing", body: "One tap says “I’m safe”. The unaccounted count drops in real time." },
    ],
    app: "Resident app, during a simulated gas alarm",
    console: "Operations console, same alarm",
    // Set only where the screenshots are not in the page's language.
    shots: "",
  },
  specs: {
    title: "Tech specs.",
    cols: { air: "Air sensor", water: "Water sensor" },
    rows: [
      { label: "Brain", air: "ESP32-S3 (16 MB flash, 8 MB PSRAM)", water: "ESP32-C3" },
      {
        label: "Senses",
        air: "Carbon monoxide (Winsen ZE03-CO) · Combustible gas (MQ-5) · Smoke and dust: PM1, PM2.5, PM10, plus temperature and humidity (Plantower PMS5003T) · Presence (HLK-LD2410, 24 GHz radar) · Input for a household gas detector",
        water: "Water-level probe under the slotted top, read 20 times a second",
      },
      { label: "Acts", air: "Buzzer · RGB light · 0.96-inch OLED screen, 128\u00a0×\u00a064", water: "Relay to the water valve, stays shut until reset · Buzzer" },
      { label: "Alarm", air: "Sounds after 3 s of hazard, stops after 30 s of clean air", water: "Closes the valve after 1 s of steady wet readings" },
      { label: "Power", air: "USB-C, 5 V", water: "USB-C, 5 V · On/off switch" },
      { label: "Without internet", air: "Alarm runs on the sensor", water: "Shutoff runs on the sensor" },
      { label: "Connects", air: "Wi-Fi and MQTT to the Canary hub · ESP-\u2060NOW fallback", water: "Wi-Fi and MQTT to the Canary hub · ESP-\u2060NOW fallback" },
      { label: "Updates", air: "Over the air, from a browser", water: "Over the air, from a browser" },
      { label: "Enclosure", air: "3D-printed PLA (eSUN PLA Basic), any colour", water: "3D-printed PLA (eSUN PLA Basic), any colour" },
      { label: "Stage", air: "Working prototype", water: "Working prototype" },
    ],
    hub: "The building hub: Raspberry Pi 5 (8 GB), one or three that cover for each other, with an AI\u00a0HAT+\u00a02 for incident summaries.",
  },
  cta: {
    title: "Bring Canary to your block.",
    sub: "We’re looking for homeowners’ associations to pilot the prototype. Tell us about your building.",
    button: "Request a pilot",
    mailSubject: "Canary pilot request",
    mailBody: "Building address:\nNumber of flats:\nYour role in the association:\nBest way to reach you:\n",
  },
  footer: {
    advisory:
      "Advisory monitoring & warning prototype. Does not replace certified life-safety alarms or emergency services.",
    sources: "Sources",
    source: "Source",
  },
  fallback: "3D view unavailable on this device. Showing a photo of the real prototype.",
};

export type Dict = typeof en;

const ro: Dict = {
  meta: {
    title: "Canary · Avertizare timpurie pentru fiecare apartament din bloc",
    description:
      "Doi senzori mici pentru blocuri. Senzorul de aer își declanșează singur alarma la monoxid de carbon, gaz și fum; senzorul de apă închide alimentarea când găsește o scurgere.",
  },
  nav: {
    air: "Aer",
    water: "Apă",
    proof: "Dovezi",
    savings: "Economii",
    colours: "Culori",
    pilot: "Solicită un pilot",
    language: "Limba",
    home: "Canary, înapoi sus",
  },
  hero: {
    title: ["Avertizare timpurie pentru", "fiecare apartament din bloc."],
    sub: "Doi senzori mici. Unul veghează aerul, celălalt apa. Fiecare acționează singur, iar împreună anunță tot blocul.",
    more: "Vezi cum funcționează",
    air: "Senzorul de aer",
    airLine: "Monoxid de carbon, gaz, fum, prezență.",
    water: "Senzorul de apă",
    waterLine: "Găsește scurgerea. Închide apa.",
  },
  why: {
    lead: "Peste {n} de locuințe din România au fost afectate de incendii în 2025, cam {n} pe zi. Incendiile au rănit {n} de oameni și au ucis {n}.",
    turn: "Un detector avertizează doar camera în care stă. Ceilalți află de la fum.",
    punch: "Canary avertizează tot blocul.",
  },
  air: {
    scenes: [
      { title: "Patru senzori.", body: "Monoxid de carbon, gaz combustibil, fum și praf, prezență." },
      { title: "O singură cutie mică.", body: "Un calculator mic citește fiecare senzor în fiecare secundă și îl compară cu pragurile de alarmă." },
      { title: "Avertizează singur.", body: "Ecranul, lumina și buzzerul sunt încorporate, așa că alarma funcționează și când pică Wi-Fi-ul." },
    ],
    features: [
      {
        key: "co",
        title: "Monoxid de carbon.",
        body: "O celulă dedicată măsoară gazul pe care nu-l simți. Avertizează la 50 ppm și declanșează alarma la 100.",
      },
      {
        key: "gas",
        title: "Gaz combustibil.",
        body: "Simte gazul natural și GPL-ul lângă aragaz sau centrală. Hubul ajustează citirea după temperatură și umiditate.",
      },
      {
        key: "pm",
        title: "Fum și praf.",
        body: "Un laser numără particulele de fum și praf din aer. Măsoară și temperatura și umiditatea.",
      },
      {
        key: "radar",
        title: "E cineva acasă.",
        body: "Un radar de 24 GHz observă o persoană în cameră, chiar și una nemișcată. Nu identifică niciodată pe nimeni.",
      },
      {
        key: "alarm",
        title: "Sigur, înainte să sune.",
        body: "Pericolul trebuie să persiste 3 secunde înainte să sune buzzerul, ca o felie de pâine arsă să nu trezească tot blocul. Se oprește după 30 de secunde de aer curat.",
      },
    ],
  },
  proof: {
    title: "Testat cu fum adevărat.",
    sub: "Sunt citirile senzorului, înregistrate în timpul testelor noastre.",
    tabs: { smoke: "Fum", cooking: "Gătit", gas: "Gaz" },
    captions: {
      smoke: "Am ars un șervețel sub senzor, într-o cameră deja la nivel de avertizare. Alarma a sunat la 4 secunde după ce fumul a ajuns la el.",
      cooking: "Șapte minute de gătit. Senzorul a rămas liniștit, fără nicio alarmă falsă.",
      gas: "Am eliberat gaz natural lângă senzor. A afișat avertizare și a revenit la liniște după aerisire.",
    },
    axis: { pm: "Nivelul de fum", gas: "Nivelul de gaz", min: "min" },
    marks: {
      warnLevel: "Prag de avertizare",
      rise: "Ajunge fumul",
      sounding: "Sună alarma",
      cooking: "Gătit",
      gasOn: "Gaz eliberat",
    },
    states: { calm: "Liniște", warning: "Avertizare", sounding: "Alarmă" },
    tooltip: { at: "la", s: "s" },
    table: "Arată citirile ca tabel",
    tableHead: { t: "Secunda", v: "Citire", state: "Senzorul a afișat" },
    footnote: "Înregistrat pe 28 octombrie și 1 noiembrie 2026, cu setările implicite de alarmă.",
  },
  film: {
    title: "Toată povestea în 90 de secunde.",
    watch: "Vezi filmul",
    length: "1:30",
    label: "Filmul de prezentare Canary",
    caption: "Film de prezentare, în engleză, cu subtitrare.",
    play: "Pornește previzualizarea",
    pause: "Oprește previzualizarea",
  },
  offline: {
    title: "Fără Wi-Fi? Sună oricum.",
    body: "Fiecare senzor decide singur și își declanșează propria alarmă. Hubul din clădire arată imaginea de ansamblu, dar alarma nu-l așteaptă niciodată.",
    points: [
      { title: "Alarmă încorporată", body: "Senzorul măsoară, decide și declanșează alarma singur." },
      { title: "O legătură de rezervă", body: "Dacă pică Wi-Fi-ul, senzorul de aer ajunge la hub prin propria legătură radio." },
      { title: "Un hub care merge mai departe", body: "Hubul rulează pe trei calculatoare mici. Dacă unul cade, celelalte două preiau." },
    ],
  },
  water: {
    scenes: [
      { title: "Găsește scurgerea.", body: "O sondă sub capacul cu fante e citită de 20 de ori pe secundă." },
      { title: "Închide apa.", body: "După o secundă de citiri constante de „ud”, închide electrovalva." },
      { title: "Rămâne închisă.", body: "O podea uscată nu redeschide apa. Apa revine doar după ce podeaua e uscată și cineva confirmă resetarea." },
    ],
    chain: {
      title: "De la podeaua udă la robinetul închis.",
      steps: [
        { name: "Sondă", body: "Apa care trece prin fantele capacului o atinge." },
        { name: "Controler", body: "Așteaptă o secundă, ca să fie sigur." },
        { name: "Comutator", body: "Îi spune electrovalvei să se închidă." },
        { name: "Electrovalvă", body: "Oprește apa și rămâne închisă." },
      ],
      note: "Dacă electrovalva rămâne închisă și la o pană de curent depinde de modelul montat.",
    },
  },
  savings: {
    title: "Cât poate costa o singură scurgere.",
    sub: "Alege scurgerea și cât curge până o descoperă cineva.",
    leak: "Furtun spart",
    leaks: { tap: "Racord robinet", washer: "Mașină de spălat" },
    noticed: "Descoperită după",
    presets: { hour: "1 oră", night: "O noapte", weekend: "Un weekend" },
    without: "Fără oprire automată",
    with: "Cu Canary",
    litres: "litri",
    bathtubs: "cam {n} căzi pline",
    lessThanTub: "mai puțin de o cadă",
    note: "Estimare la {n} litri pe minut, un debit publicat.",
    shutoff: "Cu Canary, scurgerea e confirmată într-o secundă. Presupunem încă 15 secunde până se închide electrovalva.",
    facts: [
      {
        text: "Aproape jumătate din daunele plătite în 2025 din asigurările facultative de locuințe au venit din avarii ale instalațiilor interioare. Cea mai mare, de peste 42.000 de euro, a fost o țeavă de apă spartă.",
        source: "unsar",
      },
      {
        text: "La Allianz-Țiriac, despăgubirea medie pentru o locuință în ianuarie–septembrie 2026 a fost de aproape 5.000 de lei. Cele mai multe daune au venit din conducte sparte și instalații de apă defecte.",
        source: "allianz",
      },
    ],
  },
  colours: {
    title: "Orice culoare vrei.",
    sub: "Fiecare carcasă e printată la comandă, ca să se potrivească cu peretele, bucătăria sau blocul.",
    nodes: { air: "Senzor de aer", water: "Senzor de apă" },
    inside: "Vezi înăuntru",
    close: "Închide capacul",
    zoomIn: "Mărește",
    zoomOut: "Micșorează",
    home: "Poziția inițială",
    swatches: {
      white: "Alb rece",
      graphite: "Grafit",
      canary: "Galben Canary",
      sky: "Bleu",
      sage: "Salvie",
      coral: "Coral",
    },
    note: "PLA, printat la comandă. Șase favorite; orice culoare de filament, la cerere.",
    drag: "Trage ca să-l rotești",
    insideTitle: "Privește înăuntru.",
    pick: "Atinge o piesă ca să vezi ce face.",
    partsLabel: "Piesele din interior",
    parts: {
      air: {
        pm: {
          name: "Senzor de fum și praf",
          model: "Plantower PMS5003T",
          body: "Un ventilator mic trage aerul pe lângă un laser care numără particulele de fum și praf. Citește și temperatura și umiditatea.",
        },
        co: {
          name: "Senzor de monoxid de carbon",
          model: "Winsen ZE03-CO",
          body: "O celulă electrochimică măsoară monoxidul de carbon, gazul pe care nu-l simți. Avertizează la 50 ppm și declanșează alarma la 100.",
        },
        gas: {
          name: "Senzor de gaz combustibil",
          model: "MQ-5",
          body: "Simte gazul natural și GPL-ul lângă aragaz sau centrală. Hubul corectează citirea după temperatură și umiditate.",
        },
        radar: {
          name: "Radar de prezență",
          model: "HLK-LD2410, 24 GHz",
          body: "Observă o persoană în cameră, chiar și una nemișcată, ca salvatorii să știe unde să caute. Nu identifică niciodată pe nimeni.",
        },
        oled: {
          name: "Ecran",
          model: "OLED de 0,96 inchi",
          body: "Arată citirile și, în timpul unei alarme, ce nu e în regulă. Funcționează fără Wi-Fi.",
        },
        esp: {
          name: "Creierul",
          model: "ESP32-S3",
          body: "Citește fiecare senzor în fiecare secundă, decide singur când să declanșeze alarma și raportează hubului din clădire.",
        },
        alarm: {
          name: "Buzzer și lumină",
          model: "Buzzer activ · LED RGB",
          body: "Pericolul trebuie să dureze 3 secunde înainte să sune buzzerul. Lumina arată dintr-o privire verde, galben sau roșu.",
        },
      },
      water: {
        esp: {
          name: "Creierul",
          model: "ESP32-C3",
          body: "Citește sonda de apă de 20 de ori pe secundă și închide electrovalva după o secundă de citiri constante de „ud”, cu sau fără Wi-Fi.",
        },
        relay: {
          name: "Comutatorul electrovalvei",
          model: "Releu de 5 V",
          body: "Comandă electrovalva motorizată de pe țeava de apă. Odată închisă, rămâne închisă până când cineva confirmă resetarea.",
        },
        buzzer: {
          name: "Buzzer",
          model: "Buzzer activ",
          body: "Piuie cât timp există o scurgere și o dată la fiecare pornire, ca un buzzer defect să fie observat.",
        },
        switch: { name: "Întrerupător", model: "Întrerupător basculant", body: "Pornește și oprește senzorul." },
        probe: {
          name: "Sonda de apă",
          model: "Senzor de nivel al apei",
          body: "Stă sub capacul cu fante. Apa care trece prin fante și leagă traseele sondei e citită ca scurgere.",
        },
      },
    },
  },
  system: {
    title: "Mai mare decât o cameră.",
    sub: "Fiecare senzor raportează unui hub mic din clădire. Când se întâmplă ceva, tot blocul află.",
    steps: [
      { title: "Detectează", body: "Senzorii din fiecare apartament citesc aerul și podeaua, zi și noapte." },
      { title: "Alertează", body: "Hubul află de unde a pornit și alertează telefoanele locatarilor și ecranul dispecerului." },
      { title: "Evacuează", body: "Locatarii primesc pași care ocolesc pericolul, din planul clădirii." },
      { title: "Află cine lipsește", body: "O atingere spune „Sunt în siguranță”. Numărul celor negăsiți scade în timp real." },
    ],
    app: "Aplicația pentru locatari, la o alarmă de gaz simulată",
    console: "Consola de operațiuni, aceeași alarmă",
    shots: "",
  },
  specs: {
    title: "Specificații tehnice.",
    cols: { air: "Senzor de aer", water: "Senzor de apă" },
    rows: [
      { label: "Creier", air: "ESP32-S3 (16 MB flash, 8 MB PSRAM)", water: "ESP32-C3" },
      {
        label: "Simte",
        air: "Monoxid de carbon (Winsen ZE03-CO) · Gaz combustibil (MQ-5) · Fum și praf: PM1, PM2,5, PM10, plus temperatură și umiditate (Plantower PMS5003T) · Prezență (HLK-LD2410, radar de 24 GHz) · Intrare pentru un detector de gaz casnic",
        water: "Sondă de nivel al apei, sub capacul cu fante, citită de 20 de ori pe secundă",
      },
      { label: "Acționează", air: "Buzzer · Lumină RGB · Ecran OLED de 0,96 inchi, 128\u00a0×\u00a064", water: "Releu către electrovalvă, rămâne închisă până la resetare · Buzzer" },
      { label: "Alarmă", air: "Sună după 3 s de pericol, se oprește după 30 s de aer curat", water: "Închide electrovalva după 1 s de citiri constante de „ud”" },
      { label: "Alimentare", air: "USB-C, 5 V", water: "USB-C, 5 V · Întrerupător pornit/oprit" },
      { label: "Fără internet", air: "Alarma rulează pe senzor", water: "Oprirea rulează pe senzor" },
      { label: "Conectare", air: "Wi-Fi și MQTT către hubul Canary · rezervă ESP-\u2060NOW", water: "Wi-Fi și MQTT către hubul Canary · rezervă ESP-\u2060NOW" },
      { label: "Actualizări", air: "Prin aer, din browser", water: "Prin aer, din browser" },
      { label: "Carcasă", air: "PLA printat 3D (eSUN PLA Basic), orice culoare", water: "PLA printat 3D (eSUN PLA Basic), orice culoare" },
      { label: "Stadiu", air: "Prototip funcțional", water: "Prototip funcțional" },
    ],
    hub: "Hubul din clădire: Raspberry Pi 5 (8 GB), unul sau trei care se înlocuiesc unul pe altul, cu un AI\u00a0HAT+\u00a02 pentru rezumatele incidentelor.",
  },
  cta: {
    title: "Adu Canary în blocul tău.",
    sub: "Căutăm asociații de proprietari care să testeze prototipul. Spune-ne despre clădirea ta.",
    button: "Solicită un pilot",
    mailSubject: "Cerere pilot Canary",
    mailBody: "Adresa blocului:\nNumărul de apartamente:\nRolul tău în asociație:\nCum te putem contacta:\n",
  },
  footer: {
    advisory:
      "Prototip de monitorizare și avertizare, cu rol consultativ. Nu înlocuiește alarmele certificate și nici serviciile de urgență.",
    sources: "Surse",
    source: "Sursa",
  },
  fallback: "Vizualizarea 3D nu e disponibilă pe acest dispozitiv. Afișăm o fotografie a prototipului real.",
};

/* Terms follow the resident app's German (RPISoftware/mobile/lib/l10n/app_de.arb): Luftsensor, Wassersensor, Hub, WLAN, Leitstelle, Warnschwelle. */
const de: Dict = {
  meta: {
    title: "Canary · Frühwarnung für jede Wohnung im Haus",
    description:
      "Zwei kleine Sensoren für Mehrfamilienhäuser. Der Luftsensor schlägt bei Kohlenmonoxid, Gas und Rauch selbst Alarm; der Wassersensor sperrt bei einem Leck das Wasser ab.",
  },
  nav: {
    air: "Luft",
    water: "Wasser",
    proof: "Tests",
    savings: "Ersparnis",
    colours: "Farben",
    pilot: "Pilot anfragen",
    language: "Sprache",
    home: "Canary, nach oben",
  },
  hero: {
    title: ["Frühwarnung für", "jede Wohnung im Haus."],
    sub: "Zwei kleine Sensoren. Einer überwacht die Luft, der andere das Wasser. Jeder reagiert für sich, und gemeinsam sagen sie dem ganzen Haus Bescheid.",
    more: "So funktioniert es",
    air: "Luftsensor",
    airLine: "Kohlenmonoxid, Gas, Rauch, Anwesenheit.",
    water: "Wassersensor",
    waterLine: "Findet das Leck. Sperrt das Wasser ab.",
  },
  why: {
    lead: "In Rumänien waren 2025 mehr als {n} Wohnungen von Bränden betroffen, etwa {n} pro Tag. Die Brände verletzten {n} Menschen und töteten {n}.",
    turn: "Ein Melder warnt den Raum, in dem er hängt. Alle anderen merken es erst am Rauch.",
    punch: "Canary warnt das ganze Haus.",
  },
  air: {
    scenes: [
      { title: "Vier Sensoren.", body: "Kohlenmonoxid, brennbares Gas, Rauch und Staub, Anwesenheit." },
      { title: "Ein kleines Gehäuse.", body: "Ein kleiner Computer darin liest jede Sekunde jeden Sensor aus und vergleicht die Werte mit seinen Alarmschwellen." },
      { title: "Warnt von selbst.", body: "Display, Licht und Summer sind eingebaut. So funktioniert der Alarm auch, wenn das WLAN ausfällt." },
    ],
    features: [
      {
        key: "co",
        title: "Kohlenmonoxid.",
        body: "Eine eigene Messzelle misst das Gas, das Sie nicht riechen können. Bei 50 ppm warnt sie, bei 100 ppm schlägt sie Alarm.",
      },
      {
        key: "gas",
        title: "Brennbares Gas.",
        body: "Der Sensor erkennt Erdgas und Flüssiggas am Herd oder an der Gastherme. Der Hub korrigiert den Messwert nach Temperatur und Luftfeuchtigkeit.",
      },
      {
        key: "pm",
        title: "Rauch und Staub.",
        body: "Ein Laser zählt Rauch- und Staubpartikel in der Luft. Dazu misst er Temperatur und Luftfeuchtigkeit.",
      },
      {
        key: "radar",
        title: "Jemand ist da.",
        body: "Ein 24-GHz-Radar bemerkt, wenn jemand im Raum ist, auch wenn die Person still sitzt. Wer es ist, erkennt es nie.",
      },
      {
        key: "alarm",
        title: "Erst sicher, dann laut.",
        body: "Eine Gefahr muss 3 Sekunden anhalten, bevor der Summer ertönt. So weckt ein angebrannter Toast nicht das ganze Haus. Nach 30 Sekunden sauberer Luft verstummt er.",
      },
    ],
  },
  proof: {
    title: "Getestet mit echtem Rauch.",
    sub: "Das sind die Messwerte des Sensors selbst, aufgezeichnet bei unseren Tests.",
    tabs: { smoke: "Rauch", cooking: "Kochen", gas: "Gas" },
    captions: {
      smoke: "Wir haben unter dem Sensor ein Taschentuch verbrannt, in einem Raum, der schon auf Warnstufe war. Der Alarm ertönte 4 Sekunden, nachdem der Rauch beim Sensor ankam.",
      cooking: "Sieben Minuten Kochen. Der Sensor blieb ruhig, ohne Fehlalarm.",
      gas: "Wir haben neben dem Sensor Erdgas ausströmen lassen. Er zeigte eine Warnung und wurde wieder ruhig, sobald die Luft sauber war.",
    },
    axis: { pm: "Rauchwert", gas: "Gaswert", min: "Min." },
    marks: {
      warnLevel: "Warnschwelle",
      rise: "Rauch kommt an",
      sounding: "Alarm ertönt",
      cooking: "Kochen",
      gasOn: "Gas strömt aus",
    },
    states: { calm: "Ruhig", warning: "Warnung", sounding: "Alarm" },
    tooltip: { at: "bei", s: "s" },
    table: "Messwerte als Tabelle zeigen",
    tableHead: { t: "Sekunde", v: "Messwert", state: "Sensor zeigte" },
    footnote: "Aufgezeichnet am 28. Oktober und 1. November 2026, mit den Standardeinstellungen für den Alarm.",
  },
  film: {
    title: "Die ganze Geschichte in 90 Sekunden.",
    watch: "Film ansehen",
    length: "1:30",
    label: "Canary-Produktfilm",
    caption: "Produktfilm auf Englisch, mit deutschen Untertiteln.",
    play: "Vorschau abspielen",
    pause: "Vorschau anhalten",
  },
  offline: {
    title: "Kein WLAN? Trotzdem laut.",
    body: "Jeder Sensor entscheidet für sich und schlägt selbst Alarm. Der Hub im Haus zeigt das Gesamtbild, aber der Alarm wartet nie auf ihn.",
    points: [
      { title: "Alarm eingebaut", body: "Der Sensor misst, entscheidet und schlägt selbst Alarm." },
      { title: "Eine Ersatzverbindung", body: "Fällt das WLAN aus, erreicht der Luftsensor den Hub trotzdem über eine eigene Funkverbindung." },
      { title: "Ein Hub, der weiterläuft", body: "Der Hub läuft auf drei kleinen Computern. Fällt einer aus, übernehmen die anderen zwei." },
    ],
  },
  water: {
    scenes: [
      { title: "Findet das Leck.", body: "Eine Sonde unter dem geschlitzten Deckel wird 20-mal pro Sekunde ausgelesen." },
      { title: "Sperrt das Wasser ab.", body: "Misst die Sonde eine Sekunde lang durchgehend Nässe, schließt der Sensor das Wasserventil." },
      { title: "Bleibt zu.", body: "Ein trockener Boden öffnet es nicht wieder. Das Wasser kommt erst zurück, wenn der Boden trocken ist und jemand das Zurücksetzen bestätigt." },
    ],
    chain: {
      title: "Vom nassen Boden zum geschlossenen Ventil.",
      steps: [
        { name: "Sonde", body: "Wasser, das durch die Schlitze im Deckel läuft, berührt sie." },
        { name: "Steuerung", body: "Wartet eine Sekunde, um sicher zu sein." },
        { name: "Schalter", body: "Gibt dem Ventil den Befehl zu schließen." },
        { name: "Ventil", body: "Sperrt das Wasser ab und bleibt zu." },
      ],
      note: "Ob das Ventil bei einem Stromausfall geschlossen bleibt, hängt vom Ventilmodell ab, das Sie einbauen.",
    },
  },
  savings: {
    title: "Was ein einziges Leck kosten kann.",
    sub: "Wählen Sie ein Leck und wie lange es läuft, bis jemand es bemerkt.",
    leak: "Geplatzter Schlauch",
    leaks: { tap: "Wasserhahn", washer: "Waschmaschine" },
    noticed: "Bemerkt nach",
    presets: { hour: "1 Stunde", night: "1 Nacht", weekend: "1 Wochenende" },
    without: "Ohne automatisches Absperren",
    with: "Mit Canary",
    litres: "Liter",
    bathtubs: "etwa {n} volle Badewannen",
    lessThanTub: "weniger als eine Badewanne",
    note: "Schätzung mit {n} Litern pro Minute, einem veröffentlichten Durchflusswert.",
    shutoff: "Mit Canary steht das Leck nach 1 Sekunde fest. Wir nehmen an, dass das Ventil weitere 15 Sekunden zum Schließen braucht.",
    facts: [
      {
        text: "Fast die Hälfte der Schäden, die Wohngebäudeversicherungen 2025 in Rumänien bezahlt haben, ging auf defekte Installationen im Haus zurück. Der größte, über 42.000 €, war ein geplatztes Wasserrohr.",
        source: "unsar",
      },
      {
        text: "Bei Allianz-Țiriac in Rumänien lag die durchschnittliche Entschädigung für eine Wohnung von Januar bis September 2026 bei fast 5.000 Lei. Die meisten Schäden kamen von geplatzten Rohren und defekten Wasserinstallationen.",
        source: "allianz",
      },
    ],
  },
  colours: {
    title: "Jede Farbe, die Sie möchten.",
    sub: "Jedes Gehäuse wird auf Bestellung gedruckt und passt so zur Wand, zur Küche oder zum Haus.",
    nodes: { air: "Luftsensor", water: "Wassersensor" },
    inside: "Innen ansehen",
    close: "Deckel schließen",
    zoomIn: "Vergrößern",
    zoomOut: "Verkleinern",
    home: "Ansicht zurücksetzen",
    swatches: {
      white: "Kaltweiß",
      graphite: "Graphit",
      canary: "Kanariengelb",
      sky: "Himmelblau",
      sage: "Salbei",
      coral: "Koralle",
    },
    note: "PLA, auf Bestellung gedruckt. Hier sechs Favoriten; jede Filamentfarbe auf Anfrage.",
    drag: "Zum Drehen ziehen",
    insideTitle: "Ein Blick ins Innere.",
    pick: "Tippen Sie auf ein Bauteil, um zu sehen, was es tut.",
    partsLabel: "Bauteile im Inneren",
    parts: {
      air: {
        pm: {
          name: "Rauch- und Staubsensor",
          model: "Plantower PMS5003T",
          body: "Ein kleiner Lüfter zieht Luft an einem Laser vorbei, der Rauch- und Staubpartikel zählt. Er misst auch Temperatur und Luftfeuchtigkeit.",
        },
        co: {
          name: "Kohlenmonoxidsensor",
          model: "Winsen ZE03-CO",
          body: "Eine elektrochemische Zelle misst Kohlenmonoxid, das Gas, das Sie nicht riechen können. Bei 50 ppm warnt sie, bei 100 ppm schlägt sie Alarm.",
        },
        gas: {
          name: "Sensor für brennbares Gas",
          model: "MQ-5",
          body: "Erkennt Erdgas und Flüssiggas am Herd oder an der Gastherme. Der Hub korrigiert den Messwert nach Temperatur und Luftfeuchtigkeit.",
        },
        radar: {
          name: "Anwesenheitsradar",
          model: "HLK-LD2410, 24 GHz",
          body: "Bemerkt eine Person im Raum, auch wenn sie still sitzt. So wissen Rettungskräfte, wo sie suchen müssen. Wer es ist, erkennt es nie.",
        },
        oled: {
          name: "Display",
          model: "0,96-Zoll-OLED",
          body: "Zeigt die Messwerte und bei einem Alarm, was nicht stimmt. Es funktioniert ohne WLAN.",
        },
        esp: {
          name: "Das Gehirn",
          model: "ESP32-S3",
          body: "Liest jede Sekunde jeden Sensor aus, entscheidet selbst, wann der Alarm ertönt, und meldet an den Hub des Gebäudes.",
        },
        alarm: {
          name: "Summer und Licht",
          model: "Aktiver Summer · RGB-LED",
          body: "Eine Gefahr muss 3 Sekunden anhalten, bevor der Summer ertönt. Das Licht zeigt auf einen Blick Grün, Gelb oder Rot.",
        },
      },
      water: {
        esp: {
          name: "Das Gehirn",
          model: "ESP32-C3",
          body: "Liest die Wassersonde 20-mal pro Sekunde aus und schließt das Ventil, wenn sie eine Sekunde lang durchgehend Nässe misst, mit oder ohne WLAN.",
        },
        relay: {
          name: "Ventilschalter",
          model: "5-V-Relais",
          body: "Schaltet das Motorventil an der Wasserleitung. Einmal geschlossen, bleibt es zu, bis jemand das Zurücksetzen bestätigt.",
        },
        buzzer: {
          name: "Summer",
          model: "Aktiver Summer",
          body: "Piept, solange ein Leck besteht, und einmal bei jedem Start. So fällt ein defekter Summer auf.",
        },
        switch: { name: "Ein-/Aus-Schalter", model: "Wippschalter", body: "Schaltet den Sensor ein und aus." },
        probe: {
          name: "Wassersonde",
          model: "Wasserstandssensor",
          body: "Liegt unter dem geschlitzten Deckel. Läuft Wasser durch die Schlitze und verbindet ihre Leiterbahnen, gilt das als Leck.",
        },
      },
    },
  },
  system: {
    title: "Größer als ein Raum.",
    sub: "Jeder Sensor meldet an einen kleinen Hub im Gebäude. Wenn etwas passiert, weiß es das ganze Haus.",
    steps: [
      { title: "Erkennen", body: "Sensoren in jeder Wohnung überwachen Luft und Boden, Tag und Nacht." },
      { title: "Alarmieren", body: "Der Hub ermittelt, wo es angefangen hat, und alarmiert die Telefone der Bewohner und den Bildschirm der Leitstelle." },
      { title: "Evakuieren", body: "Die Bewohner bekommen Hinweise aus dem Plan des Gebäudes, die sie an der Gefahr vorbeiführen." },
      { title: "Fehlende finden", body: "Ein Tippen meldet „Ich bin in Sicherheit“. Die Zahl der Bewohner ohne Rückmeldung sinkt in Echtzeit." },
    ],
    app: "Bewohner-App bei einem simulierten Gasalarm",
    console: "Betriebskonsole beim selben Alarm",
    shots: "Bildschirmfotos aus der englischen Version.",
  },
  specs: {
    title: "Technische Daten.",
    cols: { air: "Luftsensor", water: "Wassersensor" },
    rows: [
      { label: "Prozessor", air: "ESP32-S3 (16 MB Flash, 8 MB PSRAM)", water: "ESP32-C3" },
      {
        label: "Erkennt",
        air: "Kohlenmonoxid (Winsen ZE03-CO) · Brennbares Gas (MQ-5) · Rauch und Staub: PM1, PM2,5, PM10, dazu Temperatur und Luftfeuchtigkeit (Plantower PMS5003T) · Anwesenheit (HLK-LD2410, 24-GHz-Radar) · Eingang für einen Haushalts-Gasmelder",
        water: "Wasserstandssonde unter dem geschlitzten Deckel, 20-mal pro Sekunde ausgelesen",
      },
      { label: "Reagiert mit", air: "Summer · RGB-Licht · 0,96-Zoll-OLED-Display, 128\u00a0×\u00a064", water: "Relais zum Wasserventil, bleibt bis zum Zurücksetzen zu · Summer" },
      { label: "Alarm", air: "Ertönt nach 3 s Gefahr, verstummt nach 30 s sauberer Luft", water: "Schließt das Ventil nach 1 s durchgehend nasser Messwerte" },
      { label: "Stromversorgung", air: "USB-C, 5 V", water: "USB-C, 5 V · Ein-/Aus-Schalter" },
      { label: "Ohne Internet", air: "Alarm läuft auf dem Sensor", water: "Absperren läuft auf dem Sensor" },
      { label: "Verbindung", air: "WLAN und MQTT zum Canary-Hub · ESP-\u2060NOW als Reserve", water: "WLAN und MQTT zum Canary-Hub · ESP-\u2060NOW als Reserve" },
      { label: "Updates", air: "Drahtlos, über den Browser", water: "Drahtlos, über den Browser" },
      { label: "Gehäuse", air: "3D-gedrucktes PLA (eSUN PLA Basic), jede Farbe", water: "3D-gedrucktes PLA (eSUN PLA Basic), jede Farbe" },
      { label: "Stand", air: "Funktionsfähiger Prototyp", water: "Funktionsfähiger Prototyp" },
    ],
    hub: "Der Hub im Gebäude: Raspberry Pi 5 (8 GB), einer oder drei, die sich gegenseitig vertreten, mit einem AI\u00a0HAT+\u00a02 für Zusammenfassungen von Vorfällen.",
  },
  cta: {
    title: "Holen Sie Canary in Ihr Haus.",
    sub: "Wir suchen Eigentümergemeinschaften, die den Prototyp testen. Erzählen Sie uns von Ihrem Gebäude.",
    button: "Pilot anfragen",
    mailSubject: "Canary-Pilotanfrage",
    mailBody: "Adresse des Gebäudes:\nAnzahl der Wohnungen:\nIhre Rolle (z. B. Verwaltungsbeirat, Hausverwaltung):\nSo erreichen wir Sie am besten:\n",
  },
  footer: {
    advisory:
      "Prototyp zur Überwachung und Warnung mit Hinweischarakter. Ersetzt weder zertifizierte Melder noch Feuerwehr und Rettungsdienst.",
    sources: "Quellen",
    source: "Quelle",
  },
  fallback: "3D-Ansicht auf diesem Gerät nicht verfügbar. Sie sehen ein Foto des echten Prototyps.",
};

export const DICTS: Record<Lang, Dict> = { en, ro, de };

/** Replaces each {n} with the next value, in order. */
export function fill(template: string, values: (string | number)[]) {
  let i = 0;
  return template.replace(/\{n\}/g, () => String(values[i++] ?? ""));
}

const LOCALES: Record<Lang, string> = { en: "en-GB", ro: "ro-RO", de: "de-DE" };

export const numberFormat = (lang: Lang, value: number, digits = 0) =>
  new Intl.NumberFormat(LOCALES[lang], { maximumFractionDigits: digits }).format(value);
