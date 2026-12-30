# Mijn AI-huisdier (voorbeeld)

Een virtueel huisdier dat reageert op wat je aan de camera laat zien.
Twee AI's werken samen:

1. **Teachable Machine** herkent het voorwerp. Snel: elke frame.
2. **Ollama (llama3.2)** geeft Pip een persoonlijkheid. Traag: alleen na een actie.

| Laat zien | Wat er gebeurt |
| --- | --- |
| appel | Pip eet: de meter Eten gaat omhoog |
| bal | Pip speelt: de meter Plezier gaat omhoog |
| tandenborstel | Pip wordt gepoetst: de meter Schoon gaat omhoog |

De meters zakken langzaam. Is een meter laag, dan wordt Pip verdrietig (of vies) en gaat hij zeuren.
Is een meter al vol, dan weigert Pip.

## Starten

1. Train in Teachable Machine (Image) vier klassen: `appel`, `bal`, `tandenborstel` en `niets`.
   Hoofdletters maken niet uit.
2. Exporteer het model (Tensorflow.js, Download) en zet de drie bestanden in de map `model/`.
3. Start Ollama en controleer dat `llama3.2` er is (`ollama list`).
4. Open de map via je PHP-server (Docker) en ga naar `http://localhost/...`.
5. Klik op **Start camera**.

Geen model of geen Ollama? Onder **Testen zonder camera** staan knoppen die doen alsof er iets herkend is.
Draait Ollama niet, dan praat Pip met reservezinnen.

## De bestanden

| Bestand | Wat staat erin |
| --- | --- |
| `index.html` | De pagina: het huisdier, de camera en de testknoppen |
| `style.css` | Opmaak en animaties (GLU-kleuren) |
| `script.js` | Herkennen, de meters en praten met Ollama |
| `huisdier.php` | De persoonlijkheid van Pip (systeemprompt) |
| `ai.php` | Praat met Ollama (hetzelfde als in het starterproject) |

## Aanpassen

- **Andere voorwerpen:** pas `ACTIES` bovenin `script.js` aan.
- **Andere persoonlijkheid:** pas `$systeem` in `huisdier.php` aan.
- **Moeilijker of makkelijker:** pas `DREMPEL`, `VASTHOUDEN`, `ERBIJ`, `AFNAME` en `TIK` aan.
- **PHP zonder Docker:** zet in `ai.php` de URL op `http://localhost:11434/api/chat`.

## Waar zit het AI-leren?

- **Drempel en vasthouden:** het model moet 1 seconde minstens 90% zeker zijn. Wat gebeurt er bij 0,7?
- **Eerst weghalen:** na een actie moet het voorwerp uit beeld. Waarom is de klasse `niets` nodig?
- **Snelheid:** onder de camera staat hoe lang Ollama over een antwoord deed. Vergelijk dat met de herkenning.
- **Uitvoer controleren:** een taalmodel praat soms te lang; `zeg()` knipt het antwoord af.
- **Veilige prompt:** `huisdier.php` laat van de meters alleen getallen door in de prompt.
- **Terugvaloptie:** zonder Ollama werkt het spel nog, met reservezinnen.
