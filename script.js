// =====================================================
//  Mijn AI-huisdier
//  Twee AI's werken samen:
//  1. Teachable Machine herkent wat je laat zien (snel, elke frame)
//  2. Ollama geeft Pip een persoonlijkheid (traag, alleen na een actie)
// =====================================================

// ===== INSTELLINGEN: pas dit aan voor jouw model =====
// De namen zijn je klassen uit Teachable Machine, in kleine letters.
const ACTIES = {
  appel:         { meter: "honger",  wat: "Je geeft Pip een appel.",         effect: "🍎", animatie: "eet" },
  bal:           { meter: "plezier", wat: "Je speelt met Pip met een bal.",  effect: "⚽", animatie: "speelt" },
  tandenborstel: { meter: "schoon",  wat: "Je poetst de tanden van Pip.",    effect: "✨", animatie: "poetst" },
};

const DREMPEL = 0.9;       // hoe zeker moet het model zijn? (0 tot 1)
const VASTHOUDEN = 1000;   // hoe lang moet je het voorwerp laten zien? (ms)
const ERBIJ = 35;          // zoveel gaat een meter omhoog na een actie
const VOL = 90;            // vanaf hier weigert Pip
const AFNAME = 2;          // zoveel zakt elke meter per tik
const TIK = 4000;          // elke 4 seconden zakken de meters

// Reservezinnen voor als Ollama niet draait
const RESERVE = {
  appel: ["Mmm, lekker knapperig!", "Nom nom nom. Nog eentje?", "Appels zijn mijn lievelingseten!"],
  bal: ["Gooi nog een keer!", "Wiehoe, ik ben de snelste!", "Spelen is het allerleukste!"],
  tandenborstel: ["Mijn tanden glimmen weer!", "Dat kriebelt!", "Fris als een pepermuntje."],
  vol: ["Nee hoor, nu even niet.", "Ik heb echt genoeg gehad!", "Straks misschien weer."],
  honger: ["Mijn buik rommelt..."],
  plezier: ["Ik verveel me zo..."],
  schoon: ["Ik voel me een beetje vies..."],
};

// ===== De toestand van Pip =====
let meters = { honger: 60, plezier: 60, schoon: 60 };

// ===== Elementen op de pagina =====
const pip = document.querySelector("#pip");
const mond = document.querySelector("#mond");
const effectLaag = document.querySelector("#effect");
const ballon = document.querySelector("#ballon");
const labelTekst = document.querySelector("#label");
const zekerheidBalk = document.querySelector("#zekerheid");
const statusTekst = document.querySelector("#status");
const aiStatus = document.querySelector("#ai-status");

// =====================================================
//  1. Herkennen met Teachable Machine
// =====================================================
let model, webcam;
let webcamAan = false;

let gezienKlasse = null;   // welk voorwerp houd je nu vast?
let gezienSinds = null;    // sinds wanneer?
let wachtOpLeeg = false;   // na een actie: eerst het voorwerp weghalen

document.querySelector("#start").addEventListener("click", start);

async function start() {
  if (webcamAan) return; // al aan
  webcamAan = true;
  document.querySelector("#start").disabled = true;
  statusTekst.textContent = "Model laden...";

  try {
    model = await tmImage.load("model/model.json", "model/metadata.json");
  } catch (fout) {
    statusTekst.textContent = "Geen model gevonden. Zet je Teachable Machine-model in de map model/.";
    webcamAan = false;
    document.querySelector("#start").disabled = false;
    return;
  }

  webcam = new tmImage.Webcam(300, 300, true);
  await webcam.setup();
  await webcam.play();
  document.querySelector("#webcam").appendChild(webcam.canvas);
  statusTekst.textContent = "Laat een appel, bal of tandenborstel zien.";
  window.requestAnimationFrame(loop);
}

async function loop() {
  webcam.update();
  const voorspelling = await model.predict(webcam.canvas);
  verwerk(voorspelling);
  window.requestAnimationFrame(loop);
}

// Wordt elke frame aangeroepen met de voorspelling van het model
function verwerk(voorspelling) {
  // De klasse met de hoogste score
  let beste = voorspelling[0];
  for (const v of voorspelling) {
    if (v.probability > beste.probability) beste = v;
  }

  const klasse = beste.className.toLowerCase(); // "Appel" wordt "appel"
  labelTekst.textContent = beste.className;
  zekerheidBalk.style.width = Math.round(beste.probability * 100) + "%";

  const isActie = klasse in ACTIES && beste.probability >= DREMPEL;

  // Na een actie moet het voorwerp eerst uit beeld
  if (wachtOpLeeg) {
    if (!isActie) wachtOpLeeg = false;
    statusTekst.textContent = "Haal het voorwerp even weg.";
    return;
  }

  if (!isActie) {
    gezienKlasse = null;
    statusTekst.textContent = "Laat een appel, bal of tandenborstel zien.";
    return;
  }

  // Een nieuw voorwerp? Begin met tellen.
  if (klasse !== gezienKlasse) {
    gezienKlasse = klasse;
    gezienSinds = Date.now();
  }

  // Lang genoeg vastgehouden? Dan gebeurt er iets.
  if (Date.now() - gezienSinds >= VASTHOUDEN) {
    doeActie(gezienKlasse);
    gezienKlasse = null;
    wachtOpLeeg = true;
  } else {
    statusTekst.textContent = "Even vasthouden...";
  }
}

// Testknoppen: doen alsof het model iets herkent
for (const knop of document.querySelectorAll(".test")) {
  knop.addEventListener("click", () => {
    labelTekst.textContent = knop.dataset.klasse + " (test)";
    doeActie(knop.dataset.klasse);
  });
}

// =====================================================
//  2. Het huisdier reageert
// =====================================================
function doeActie(klasse) {
  const actie = ACTIES[klasse];

  // Meter al vol? Dan weigert Pip.
  if (meters[actie.meter] >= VOL) {
    animeer("weigert");
    reageer(actie.wat + " Maar die meter is al helemaal vol.", RESERVE.vol);
    return;
  }

  meters[actie.meter] = Math.min(100, meters[actie.meter] + ERBIJ);
  toonMeters();
  animeer(actie.animatie);
  toonEffect(actie.effect);
  reageer(actie.wat, RESERVE[klasse]);
}

function animeer(naam) {
  pip.classList.remove("eet", "speelt", "poetst", "weigert");
  void pip.offsetWidth; // trucje: zo start de animatie opnieuw
  pip.classList.add(naam);
  setTimeout(() => pip.classList.remove(naam), 1500);
}

function toonEffect(teken) {
  const t = document.createElementNS("http://www.w3.org/2000/svg", "text");
  t.setAttribute("x", 140);
  t.setAttribute("y", 60);
  t.textContent = teken;
  effectLaag.appendChild(t);
  setTimeout(() => t.remove(), 1300);
}

function toonMeters() {
  for (const naam in meters) {
    const balk = document.querySelector("#" + naam);
    balk.style.width = meters[naam] + "%";
    balk.classList.toggle("laag", meters[naam] < 25);
  }
  toonStemming();
}

function toonStemming() {
  const laagste = Math.min(meters.honger, meters.plezier, meters.schoon);
  let stemming = "blij";
  if (meters.schoon < 25) stemming = "vies";
  else if (laagste < 25) stemming = "verdrietig";

  pip.classList.remove("blij", "verdrietig", "vies");
  pip.classList.add(stemming);

  const monden = {
    blij: "M86 124 Q100 138 114 124",
    verdrietig: "M86 132 Q100 120 114 132",
    vies: "M84 128 Q92 122 100 128 Q108 134 116 128",
  };
  mond.setAttribute("d", monden[stemming]);
}

// Elke tik zakken de meters een beetje
setInterval(() => {
  for (const naam in meters) {
    meters[naam] = Math.max(0, meters[naam] - AFNAME);
  }
  toonMeters();
  klaagSoms();
}, TIK);

// Is een meter laag? Dan zeurt Pip af en toe.
let laatsteKlacht = 0;
function klaagSoms() {
  if (Date.now() - laatsteKlacht < 30000) return;
  const gebeurtenissen = {
    honger: "Pip heeft al heel lang niets gegeten.",
    plezier: "Er heeft al heel lang niemand met Pip gespeeld.",
    schoon: "Pip is al heel lang niet gepoetst.",
  };
  for (const naam in gebeurtenissen) {
    if (meters[naam] < 25) {
      laatsteKlacht = Date.now();
      reageer(gebeurtenissen[naam], RESERVE[naam]);
      return;
    }
  }
}

// =====================================================
//  3. Praten met Ollama (via huisdier.php)
// =====================================================
let aiBezig = false;

async function reageer(gebeurtenis, reservezinnen) {
  if (aiBezig) return; // Pip is nog aan het nadenken
  aiBezig = true;
  ballon.classList.add("denkt");
  ballon.textContent = "Pip denkt na...";
  const begin = performance.now();

  try {
    const antwoord = await fetch("huisdier.php", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ gebeurtenis, meters }),
    });
    if (!antwoord.ok) throw new Error("Geen AI");
    const data = await antwoord.json();
    if (!data.tekst) throw new Error("Leeg antwoord");

    zeg(data.tekst);
    const seconden = ((performance.now() - begin) / 1000).toFixed(1);
    aiStatus.textContent = "Antwoord in " + seconden + " s.";
  } catch (fout) {
    zeg(kies(reservezinnen));
    aiStatus.textContent = "Ollama is niet bereikbaar: Pip gebruikt reservezinnen.";
  }
  aiBezig = false;
}

function zeg(tekst) {
  // Een taalmodel praat soms te lang: knip het af.
  if (tekst.length > 160) tekst = tekst.slice(0, 157) + "...";
  ballon.classList.remove("denkt");
  ballon.textContent = tekst;
}

function kies(lijst) {
  return lijst[Math.floor(Math.random() * lijst.length)];
}

toonMeters();
