# DNS-Antragportal

**Projektverantwortliche:** Madalina Luca · **Klasse:** HF 25 A, gibb Bern  
**Gruppe:** DNS-Antragportal (Einzelprojekt)  


## 1. Geschäftsprozess und Umfang — A04

Das DNS-Antragportal digitalisiert die Erfassung und Freigabe von Anträgen für DNS-Einträge. Antragstellende erfassen eine Neuanlage oder Änderung als Entwurf und reichen sie zur Prüfung ein. Die DNS-verantwortliche Person prüft eingereichte Anträge und genehmigt sie oder lehnt sie mit einer Begründung ab. Status, Zuständigkeit und Verlauf bleiben im verwendeten Browser gespeichert und nachvollziehbar.

Die Anwendung unterstützt die Record-Typen A und CNAME. Ein separater öffentlicher DNS Lookup liest reale DNS-Antworten. Eine Genehmigung verändert **keine echten DNS-Einträge**; es gibt keine schreibende Verbindung zu einem DNS-Server.

## 2. Technik — A03

| Bereich | Eingesetzte Technik und Zweck |
| --- | --- |
| Oberfläche | HTML, externes CSS, Vanilla JavaScript; keine JavaScript- oder CSS-Frameworks. |
| Architektur | Sechs ES-Module in `js/`; bei HTTP werden sie direkt importiert. |
| Doppelklick | `boot.js` lädt das vorgebaute klassische Script `dist/app.bundle.js`. Dieses wird aus denselben Modulen erzeugt. |
| Speicherung | Browser-`localStorage`, Daten als JSON; keine externe Datenbank. |
| DNS Lookup | `fetch` zur JSON-Schnittstelle von Google Public DNS; Internetzugang erforderlich. |
| Lokaler HTTP-Start | Python `http.server` als reiner Dateiserver, nicht als fachliches Backend. |
| Build und JavaScript-Tests | Node.js/npm; Acorn 8.15.0 zur Syntaxanalyse. Nur Entwicklungswerkzeuge, nicht als Bibliothek in die Browseranwendung eingebunden. |
| Browserprüfungen | Python und Playwright; optional über `uv` ausgeführt, mit installiertem Chrome/Edge. |
| Nicht vorhanden | Eigenes Backend, echte Anmeldung, serverseitige Rechteprüfung, Mehrbenutzersynchronisation und Deployment. |


## 3. Start und Rollenwechsel — A02, A05

### 3.1 Schnellstart per Doppelklick

1. Den vollständigen Projektordner herunterladen und entpacken. Einzelne HTML- oder JS-Dateien reichen nicht.
2. `index.html` in Chrome oder Firefox öffnen. `boot.js` und `dist/app.bundle.js` müssen am vorgesehenen Ort liegen.
3. Unter «Person / Rolle» Anna, Ben oder Sam auswählen.
4. Einen Antrag erfassen oder die Beispiele gemäss Abschnitt 4 laden.

Für diesen Startweg sind weder Python noch Node.js/npm nötig. Das Bundle ist bereits enthalten. Doppelklick und vollständiger Browserneustart wurden automatisiert in isolierten Chrome- und Edge-Profilen geprüft. Zusätzlich habe ich die Anwendung auf einem anderen Rechner mit Kali Linux 2026.3 (Rolling Release) und Mozilla Firefox 140.15.0 ESR manuell getestet. Beim Doppelklick auf `index.html` öffnete sich die Anwendung in höchstens zwei Sekunden. Daten und Löschungen blieben nach Reload und erneutem Öffnen erhalten. Details stehen im Testprotokoll.

### 3.2 HTTP-Start mit echten ES-Modulen

Voraussetzung: installiertes Python und ein Browser. Ein Terminal im Projektordner öffnen, also in dem Ordner, der `index.html` enthält. Dort ausführen:

```text
python -m http.server 8766 --bind 127.0.0.1
```

Der Befehl stellt die Projektdateien nur über die lokale Adresse bereit. Er schreibt keine Antragsdaten. Das Terminal offen lassen und im Browser diese Adresse öffnen:

```text
http://127.0.0.1:8766/?v=3
```

Mit `Ctrl+C` im Serverterminal wird der Server beendet. Für einen bereits laufenden Server auf Port 8766 keinen zweiten Server starten. HTTP-Anfragen wie `GET /js/app.js` im Terminal sind Dateizugriffe, keine Bestätigung einer Antragsspeicherung.

### 3.3 Testpersonen und Rechte

Es gibt keine Passwörter und keine echten Testkonten. Der Selektor simuliert Personen und Rollen.

| Person / ID | Rolle | Sichtbarkeit und Aktionen |
| --- | --- | --- |
| Anna / `anna` | Antragsteller/in | Eigene Anträge sehen; eigene Entwürfe erstellen, bearbeiten, löschen und einreichen. |
| Ben / `ben` | Antragsteller/in | Gleiche Rechte wie Anna, aber für die eigenen Anträge. Damit wird die Trennung nach Eigentum demonstriert. |
| Sam / `sam` | DNS-Verantwortliche/r | Nicht mehr im Entwurf befindliche Anträge sehen, Prüfung starten und begründet entscheiden. Keine fremden Entwürfe bearbeiten. |

Der Rollenwechsel verändert die sichtbare Liste und die zulässigen Aktionen. Er ist **keine Sicherheitsgrenze** gegen Manipulation über die Entwicklerwerkzeuge.

### 3.4 Speicherung und Startprobleme

Die Daten liegen im jeweiligen Browserprofil, nicht in einer Datei im Projektordner. Doppelklick, `127.0.0.1`, `localhost` und andere Ports können getrennte Speicherbereiche verwenden. Deshalb beim Prüfen denselben Browser, dieselbe Adresse und denselben Startweg verwenden. Privates Browsen, das Löschen von Browserdaten oder das Verschieben einer lokal geöffneten Datei können die Verfügbarkeit beeinflussen.

Nach der Zusammenführung der Module wurde eine gemischte Ladung aus alten und neuen JavaScript-Dateien reproduziert. Dagegen tragen `boot.js` und die HTTP-Modulimporte gemeinsam die Kennung `?v=3`. Bei leerer Personenauswahl zuerst die obige Versionsadresse öffnen; keine gespeicherten Website-Daten löschen. Bleibt die Auswahl leer, die konkrete Fehlermeldung in den Browser-Entwicklerwerkzeugen unter «Console» prüfen. Wenn Formularwerte als `?art=...` in der Adresse erscheinen, ist dies keine erfolgreiche Speicherung durch die Anwendung.

## 4. Testdaten — A14

Der Button **«10 Demodatensätze ergänzen»** lädt insgesamt zehn erfundene Anträge mit den IDs `demo-1` bis `demo-10`. Sie verteilen sich auf die fünf Status, auf Anna und Ben sowie auf Neuanlage/Änderung und A/CNAME. Namen unter `example.org` und Beispieladressen werden verwendet; keine Unternehmensdaten.

Die Funktion `addDemo()` in `js/storage.js` ergänzt nur fehlende Demo-IDs. Ein erneuter Klick dupliziert vorhandene Demo-IDs nicht und überschreibt auch keine bereits bearbeiteten Beispiele. Nach dem Löschen eines Demoentwurfs kann dessen Beispiel durch einen späteren Klick wieder ergänzt werden. Aufgrund der Rollenfilter sind nicht alle zehn Datensätze gleichzeitig für jede Person sichtbar. Für einen unveränderten Beispielsatz sieht Anna fünf eigene Anträge, Ben fünf eigene Anträge und Sam acht Nicht-Entwürfe.

## 5. Datenmodell — A06

### 5.1 Person

| Feld | Bedeutung |
| --- | --- |
| `id` | Eindeutige feste Personen-ID: `anna`, `ben` oder `sam`. |
| `name` | Interner Anzeigename der erfundenen Person. |
| `role` | `Antragsteller/in` oder `DNS-Verantwortliche/r`. |

Die Personen sind zentral in `js/config.js` definiert. Es gibt keine Personenverwaltung.

### 5.2 Antrag

| Feld | Bedeutung |
| --- | --- |
| `id` | Eindeutige ID; neue Anträge erhalten `crypto.randomUUID()`, Beispiele feste Demo-IDs. |
| `ownerId` | Verweis auf `Person.id`; eine Person kann mehrere Anträge besitzen. |
| `art` | `neuanlage` oder `aenderung`; dies ist kein Status. |
| `name` | Beantragter vollständiger ASCII-DNS-Name. |
| `typ` | `A` oder `CNAME`. |
| `alt` | Bisheriger Wert bei Änderung; bei Neuanlage leer. Manuell eingegeben, nicht durch Lookup bestätigt. |
| `wert` | Gewünschte IPv4-Adresse oder gewünschter Zielhostname. |
| `grund` | Fachliche Begründung, 10 bis 500 Zeichen. |
| `status` | Aktueller Bearbeitungsstatus gemäss Abschnitt 6. |
| `erstelltAm` | Erstellungszeitpunkt als ISO-Zeitstempel. |
| `updatedAt` | Zeitpunkt der letzten gespeicherten Bearbeitung bzw. Statusänderung. |
| `history` | Eingebettete Liste der Erzeugungs- und Statusereignisse. |

### 5.3 Verlauf und Speicherformat

Ein Verlaufseintrag enthält `at` (Zeitpunkt), `actorId` (Verweis auf Person), `role`, `status` (Zielstatus) und `reason`. Eine Bearbeitung der Entwurfsfelder aktualisiert `updatedAt`, erzeugt aber keinen zusätzlichen Statuswechsel. Eine gelöschte eigene Entwurfsanfrage wird samt ihrem eingebetteten Verlauf entfernt.

Unter dem Schlüssel `dns-antragportal-v2` wird ein JSON-Objekt mit `version: 2`, `users` und `requests` gespeichert. `loadState()` prüft geladene Daten und ihre Beziehungen. `saveState()` validiert vor dem Schreiben. Erst nach erfolgreicher Speicherung übernimmt `app.js` den neuen Zustand und zeigt Erfolg an.

Ältere Daten unter `dns-antragportal-entwuerfe-v1` können ausdrücklich Anna oder Ben zugeordnet und übernommen werden. Der alte Schlüssel wird dabei nicht gelöscht. Bei nicht lesbaren oder inkonsistenten Daten sperrt die Anwendung das Schreiben, statt den vorhandenen Inhalt still zu überschreiben.

## 6. Statusmodell — A06

| Ausgang | Aktion | Ziel | Berechtigung / Bedingung |
| --- | --- | --- | --- |
| Noch kein Antrag | Entwurf speichern | Entwurf | Antragsteller/in, gültige Eingaben. |
| Entwurf | Bearbeiten und speichern | Entwurf | Nur Eigentümer/in; ID und Erstellungszeit bleiben erhalten. Kein Statuswechsel. |
| Entwurf | Einreichen | Eingereicht | Nur Eigentümer/in in der Rolle Antragsteller/in. |
| Eingereicht | Prüfung starten | In Prüfung | Nur DNS-Verantwortliche/r. |
| In Prüfung | Genehmigen | Genehmigt | Nur DNS-Verantwortliche/r; Begründung mit 10–500 Zeichen. |
| In Prüfung | Ablehnen | Abgelehnt | Nur DNS-Verantwortliche/r; Begründung mit 10–500 Zeichen. |
| Entwurf | Löschen bestätigen | Datensatz entfernt | Nur Eigentümer/in; Löschen ist kein zusätzlicher Status. |

Genehmigt und Abgelehnt sind abschliessend. Es gibt kein Zurückziehen und keine Wiedereröffnung. Andere Statusübergänge werden in der Fachlogik abgewiesen. Sowohl Neuanlage als auch Änderung durchlaufen dieses Modell. Eine neue gewünschte Änderung wird als neuer Antrag erfasst.

Zustandsdiagramm: `docs/DNS-Zustandsdiagramm-DE.pdf`; bearbeitbare Diagrammquelle: `docs/DNS-Zustandsdiagramm.puml`.

## 7. Ordner- und Modulstruktur — A13

| Datei / Ordner | Verantwortung und Zusammenhang |
| --- | --- |
| `index.html`, `style.css` | Seitenstruktur und gemeinsames responsives Design. |
| `boot.js` | Wählt ES-Module bei HTTP oder das vorgebaute Bundle bei Doppelklick. |
| `js/config.js` | Zentrale Konstanten für Rollen, Personen, Status, Speicher und API. |
| `js/model.js` | Validierung, Erfassung/Bearbeitung/Löschung, Rechte, Statuswechsel, Datenkonsistenz, Filter und Statistik; kein DOM und kein direkter Speicher-/Netzwerkzugriff. |
| `js/storage.js` | Lesen/Schreiben von localStorage, explizite Altübernahme und Bereitstellung der Beispieldaten. Verwendet Prüfungen aus `model.js`. |
| `js/view.js` | Formulare, Karten, Meldungen, Verlauf und DNS-Ergebnisse über DOM-Methoden darstellen. |
| `js/dns.js` | Öffentliche DNS-Abfrage, Antwortprüfung und Timeout; verwendet Namensvalidierung aus `model.js`. |
| `js/app.js` | Ereignisse und Anwendungszustand koordinieren; ruft Fachlogik, Speicherung, API und Darstellung auf. |
| `build.js`, `dist/app.bundle.js` | Buildwerkzeug und erzeugte Doppelklick-Version; Bundle nicht manuell bearbeiten. |
| `tests/` | Fachlogik-, Build-, Qualitäts- und Browsertests. |
| `docs/` | Spezifikation, UML-Diagramme, Mockup und Testnachweise. |
| `package.json`, `package-lock.json` | Befehle und festgelegte Entwicklungsabhängigkeit. |
| `.gitignore` | Schliesst installierte Pakete, temporäre Testergebnisse und alte Backups aus. |

Ablauf beim Speichern: `app.js` liest das Formular, `model.js` prüft und bereitet die Änderung vor, `storage.js` speichert sie, danach aktualisiert `app.js` den Zustand und `view.js` die Anzeige. Bei einem Speicherfehler bleiben die Eingaben erhalten. Bei einem DNS-Fehler erscheint eine Rückmeldung; die Antragsdaten werden dadurch nicht geändert.

## 8. Entwicklung und Tests

Die folgenden Befehle werden im Projektordner ausgeführt. Sie benötigen Node.js/npm; `npm ci` lädt die in der Lockdatei festgelegten Pakete nach `node_modules/` und verändert keine Browserdaten.

```text
npm ci
npm run build
npm test
npm run check:quality
```

`npm run build` erzeugt `dist/app.bundle.js` neu und führt die Qualitätsprüfung aus. `npm test` prüft Fachlogik, Speicherung, Build und Struktur. `npm run check:quality` prüft eigene aktive JavaScript-/HTML-Dateien, einschliesslich Bundle und Testwerkzeugen, und schreibt `docs/nachweise/g4-quality.json`. Drittanbieterpakete, historische Backups und generierte Lighthouse-Reports gehören nicht zum eigenen Quellcode dieser Prüfung.

Nach Änderungen an Modulen das Bundle neu erzeugen und beide Startwege testen. Bei einer neuen ausgelieferten HTTP-Version die Kennung `?v=3` in `index.html`, `boot.js` und allen Modulimporten gemeinsam ersetzen. Der Build verwendet die feste Reihenfolge der sechs bekannten Module und direkte benannte Imports/Exporte ohne Alias; er ist kein allgemeiner Bundler.

Für die vorhandenen Browserprüfungen werden zusätzlich Python, uv sowie installierte Chrome-/Edge-Browser benötigt:

```text
uv run --with playwright python tests/file_start_test.py
uv run --with playwright python tests/rubric_audit.py
uv run --with playwright python tests/rubric_audit.py --file
```

Die Tests verwenden isolierte Browserprofile, nicht das persönliche Profil. `file_start_test.py` prüft Chrome und Edge einschliesslich vollständigem Neustart. `rubric_audit.py` startet für HTTP selbst einen lokalen Testserver; `--file` prüft die Doppelklick-Variante. Der Audit schreibt auch dann einen Ergebnisbericht, wenn einzelne Prüfungen «false» ergeben; daher immer die Einzelergebnisse und nicht nur den Prozess-Exitcode lesen.

**Vorhandene Ergebnisse:** 24 JavaScript-Tests bestanden; die aktualisierten HTTP- und file-Audits enthalten jeweils 27 bestandene Prüfungen. Der separate Start-/Neustarttest enthält 18 bestandene Prüfungen. Der reproduzierte Altmodul-Fall wurde nach der Cachekorrektur mit erhaltener Testaufzeichnung und erfolgreicher neuer Speicherung geprüft. Dies bestätigt nicht automatisch alle Akzeptanzkriterien oder die persönliche Beherrschung des Codes.


## 9. Aufgabenverteilung und Eigenleistung — A07, A16

Es handelt sich um ein Einzelprojekt, nicht um eine Gruppenaufteilung. Die folgende Zuordnung beschreibt den dokumentierten Arbeitsstand und ist vor der Abgabe persönlich zu bestätigen.

| Bereich | Dokumentierter Beitrag |
| --- | --- |
| Projektidee und fachliche Entscheidungen | Madalina Luca: Auswahl des DNS-Antragportals, Neuanlage und Änderung, zwei Rollen, Lookup, lokale Nutzung und Doppelklick-Anforderung. |
| Rückmeldungen und Anforderungen | Madalina Luca: Fehler beim Speichern und Rollenwechsel gemeldet, Screenshots geliefert, Vereinfachung und Rasterkonformität verlangt. |
| Technische Umsetzung und Überarbeitung | Wesentliche Teile von HTML, CSS, JavaScript, Build und Tests wurden durch den KI-Assistenten erzeugt oder überarbeitet. |
| Testausführung und Dokumentationsentwürfe | Madalina: manuelle Browserprüfungen und Originalscreenshots zu Validator, Navigation, Prozess, Tastatur, Lighthouse, Bearbeitung/Löschung, Filtern, Validierung und Offline-DNS. KI-Assistent: getrennte frühere automatisierte Tests sowie Sichtprüfung, Zuordnung und Integration der gelieferten Nachweise; keine neuen Anwendungstests bei dieser Dokumentationsaktualisierung. |
| Eigene Programmieranteile und persönliche Abnahme | Madalina Luca: CSS-Sternenhintergrund aus einem externen Generator übernommen, die Farben an das Projekt angepasst und als .bg-stars in style.css integriert. In index.html die Klasse am body ergänzt und den Stylesheet-Verweis auf style.css?v=4 geändert. Darstellung manuell per Doppelklick und über http://127.0.0.1:8766/?v=3 geprüft. Der Generatorcode wird nicht als vollständig selbst verfasster CSS-Code ausgegeben. Weitere eigene Beiträge: Einrichtung der Testumgebung und funktionale Browserprüfungen. |


## 10. KI-Deklaration — A09

Verwendet wurde ein generativer KI-Assistent im Hermes Agent.

| Bereich | KI eingesetzt? | Einsatz und Überprüfung |
| --- | --- | --- |
| HTML | Ja | Seiten- und Formularstruktur KI-gestützt erzeugt/angepasst. Quelltext-, Label- und Strukturprüfungen; erneuter W3C-Nachweis von Madalina für index.html mit style.css?v=4 und body class="bg-stars" ohne Fehler/Warnungen: [w3c-index-sternenhintergrund.png](docs/nachweise/w3c-index-sternenhintergrund.png). |
| CSS | Ja | Ursprüngliche Gestaltung und responsive Regeln KI-gestützt erstellt/angepasst. Den Sternenhintergrund hat Madalina von CSSBackgrounds.com übernommen, farblich angepasst und selbst integriert. Danach erneute manuelle Prüfung bei 375 px und Lighthouse Accessibility 100; aktuelle Nachweise in Abschnitt 14. Frühere Prüfungen bei 768/1280 px werden nicht als neue Tests ausgegeben. |
| JavaScript | Ja | Fachlogik, Speicher, Darstellung, DNS, Rollen, Cachekorrektur und vereinfachte Module erstellt/überarbeitet. Unit-, Browser-, Syntax-, Funktionslängen- und Neustartprüfungen. |
| Daten | Ja | Erfundenen Beispielsatz mit zehn Anträgen sowie Validierung/Migration erstellt. Tests auf eindeutige IDs, Konsistenz, Rechte und wiederholtes Laden. |
| Backend | Nein – keines implementiert | Python wird nur als lokaler Dateiserver eingesetzt. Kein fachliches Backend und keine Datenbank. |
| Tests und Build | Ja | Prüfskripte und Generator erstellt/überarbeitet. Fehlerfälle bewusst ausgelöst und danach erneut geprüft. |
| Dokumentation | Ja | User Stories, Zustandsdiagramm, Erklärungen und dieses README entworfen. Mit Raster, aktuellem Code und vorhandenen Ergebnissen abgeglichen; persönliche Schlusskontrolle noch offen. |

## 11. Spezifikation und Abweichungen — A08, A12

Massgebend ist `docs/User-Stories-DNS-Antragportal-DE.pdf`, Spezifikation v3: fünf Must-Stories (US-01 bis US-05), drei Should-Stories (US-06 bis US-08) und eine optionale Could-Story (US-09: Antrag als PDF exportieren). US-01 bis US-08 enthalten unverändert 30 Akzeptanzkriterien; US-09 ergänzt zwei weitere. US-09 ist nicht umgesetzt und nicht Bestandteil des aktuellen Lieferumfangs. Alle Musts und mindestens zwei der drei Shoulds müssen vollständig lauffähig sein. Die Funktionen von US-01 bis US-08 sind im Code vorhanden; daraus wird keine vollständige AK-Abnahme abgeleitet. T01–T08 beschreiben die Abnahmeszenarien. Bereits bestätigte Ergebnisse und verbleibende Nachweisgrenzen sind im Testprotokoll dokumentiert. Für die nicht implementierte US-09 wird kein bestandener Test behauptet.

`docs/DNS-Zustandsdiagramm-DE.pdf` beschreibt den unveränderten Lebenszyklus; seine Referenzen zeigen jetzt auf `js/config.js`, `js/model.js`, `js/storage.js` und `js/app.js`. Das Zustandsdiagramm wird gemeinsam verwendet. Die zusätzlichen DTR-Diagramme liegen unter `docs/dtr/`: ein Use-Case-Diagramm, zwei Aktivitätsdiagramme und ein Sequenzdiagramm. Sammeldatei: `docs/dtr/DTR-UML-DNS-Antragportal-DE.pdf`. Die Diagramme wurden gegen den aktuellen Quellcode abgeglichen; sie ersetzen keine Funktionsprüfung.

| Punkt | Einordnung / Begründung |
| --- | --- |
| Mindestumfang der Stories | Fünf Must und drei Should erreichen den tabellierten Umfang einer Zweiergruppe. Für dieses Einzelprojekt enthält die Rastertabelle keine eigene Mindestzahl; Lehrerbestätigung bleibt offen. Gruppengrösse bezeichnet Studierende, nicht Demoidentitäten. |
| Should-/Could-Spezifikation | US-06 Filter/Sortierung, US-07 DNS Lookup und US-08 offene Anträge zählen sind Should. US-09 (PDF-Export) ist als optionale Could-Erweiterung spezifiziert, nicht umgesetzt und nicht Bestandteil des aktuellen Lieferumfangs. Keine ungeprüfte Behauptung einer erreichten Should-Quote; Abnahme je AK bleibt erforderlich. |
| Früheres Helpdesk-Konzept | Die aktuelle Umsetzung ist ein DNS-Antragportal. Frühere Helpdesk-Canvas-Aussagen sind damit nicht automatisch aktualisiert oder erfüllt. Die DTR-Unterlagen müssen konsistent abgeglichen werden. |
| Rollen | Zwei Rollen sind umgesetzt. Anna und Ben sind zwei Personen derselben Rolle, keine zusätzliche dritte Rolle. Die separate DTR-Rollenanforderung wird dadurch nicht automatisch erfüllt. |
| Anmeldung und Sicherheit | Bewusst lokale Simulation statt echter Anmeldung. Keine serverseitige Zugriffssicherung. |
| DNS-Änderung | Es wird ein Antrag genehmigt, keine technische DNS-Änderung ausgeführt. Der Lookup ist eine unabhängige Leseoperation. |
| ES-Module / Doppelklick | Architektur bleibt modular; nur die Doppelklick-Ausführung nutzt das erzeugte klassische Script. Der alternative Startweg ist ausdrücklich dokumentiert. |
| Mockup | Ein nachträglich erstelltes Mockup liegt unter `docs/dtr/DNS-Antragportal-Mockup-DE.pdf`. Es dokumentiert den aktuellen Aufbau der Oberfläche und wurde nach der Implementierung erstellt. Ein ursprünglicher Entwurf vor der Implementierung ist in diesem Repository nicht dokumentiert. Die schematische Darstellung ist kein pixelgenauer Screenshot und kein Nachweis eines früheren Entwurfs. Nach Erstellung des Mockups wurde der Seitenhintergrund durch ein CSS-Sternenmuster ersetzt. Diese rein visuelle Abweichung betrifft weder Formulare noch Rollen oder Prozesslogik. |

Die beschriebenen Einschränkungen sind keine behaupteten Genehmigungen der Lehrperson. Die Stories, der genehmigte Projektumfang und die übrigen DTR-Diagramme sind vor Abgabe abzugleichen.

## 12. Datenschutz und Grenzen — A15

Nur erfundene Personen-, Antrags- und Kundendaten verwenden. Es werden keine Passwörter oder Zugangstoken gespeichert und keine Produktivsysteme eines Betriebs angesprochen. Die Demoidentitäten sind keine echten Beschäftigten.

Ein DNS Lookup sendet den eingegebenen öffentlichen Namen und den Record-Typ an Google Public DNS. Deshalb keine internen Firmennamen eingeben. Die gespeicherten Anträge werden nicht als Liste an diesen Dienst übertragen. Ohne Internet kann der Lookup scheitern; die lokale Antragsverwaltung ist davon getrennt. Die Speicherung ist weder verschlüsselte Archivierung noch ein Backup- oder Synchronisationsdienst.

## 13. Quellen, Lizenzen und Bonus — A10, A11

### 13.1 Quellen und Fremdkomponenten

| Quelle / Bestandteil | Verwendung und Lizenzangabe |
| --- | --- |
| `User_Stories (1).pdf`, `UML Diagramme - Spezifikaiton.pdf` | Schulische Vorgaben für Stories und UML; keine Bibliotheken der Anwendung. |
| Acorn 8.15.0 | Syntaxparser für Build/Qualität. MIT-Lizenz; installiertes Original unter `node_modules/acorn/LICENSE`, Bezug über `package-lock.json`. Quelle Q1. |
| Playwright für Python | Browserautomatisierung der Tests. Apache License 2.0; keine Einbindung in den Anwendungscode. Quelle Q2. |
| Google Public DNS JSON API | Externer Lesedienst und API-Dokumentation, keine kopierte Codebibliothek. Anbieterbedingungen sind von der Lizenz der eigenen Anwendung zu unterscheiden. Quelle Q3. |
| Python `http.server` | Standardbibliothekswerkzeug zum lokalen Start; kein eigener Produktivserver. Quelle Q4. |
| CSS-Sternenhintergrund | CSSBackgrounds.com / Visiwig LLC, Muster «Stars»: https://cssbackgrounds.com/patterns/stars/. CSS-Variante von Madalina übernommen, farblich angepasst und integriert; keine Tailwind-Abhängigkeit. Nutzungshinweis im Seitenfuss: «Free for personal and commercial use. No attribution required.» Keine benannte MIT-Lizenz behauptet; Quellenangabe erfolgt zur Transparenz. |
| Bilder, Icons, Schriften | In der Weboberfläche keine externen Bild-/Iconpakete oder Webfonts. CSS nutzt die lokal verfügbare Systemschrift. Die Dokumentationsbilder sind Projektdiagramme und Nachweisaufnahmen. |
| KI-generierter bzw. KI-überarbeiteter Code | Offenlegung in Abschnitt 10; keine Behauptung einer vollständig selbst geschriebenen Implementierung. |

Offizielle Nachschlagequellen, geprüft am 7. Dezember 2026:

- Q1: `https://github.com/acornjs/acorn/blob/8.15.0/acorn/LICENSE`
- Q2: `https://github.com/microsoft/playwright-python/blob/main/LICENSE`
- Q3: `https://developers.google.com/speed/public-dns/docs/doh/json`
- Q4: `https://docs.python.org/3/library/http.server.html`

Für den eigenen Projektcode wurde mit diesem README keine zusätzliche Open-Source-Lizenz festgelegt. Drittanbieter-Lizenztexte werden nicht verändert; installierte Pakete werden nicht als eigene Arbeit ausgegeben.

### 13.2 Bonus

Keine

## 14. Nachweis Basisanforderungen — A17

**Änderungsstand Sternenhintergrund:** Madalina hat nach der CSS-Anpassung erneut index.html mit dem Nu HTML Checker geprüft: keine Fehler und keine Warnungen; im validierten Quelltext sind style.css?v=4 und body class="bg-stars" sichtbar. Sie bestätigt die erneute manuelle Prüfung bei 375 px sowie die Darstellung per Doppelklick und HTTP. Der neue Lighthouse-Nachweis zeigt Accessibility 100, Performance 72, Best Practices 96 und SEO 90 sowie einen Hinweis auf leistungsmindernde Chrome-Erweiterungen. Die beiden unveränderten Originalaufnahmen sind [w3c-index-sternenhintergrund.png](docs/nachweise/w3c-index-sternenhintergrund.png) und [lighthouse-375-sternenhintergrund.png](docs/nachweise/lighthouse-375-sternenhintergrund.png). Die zweite Aufnahme zeigt 375 × 811 px und den oberen Seitenbereich, nicht die gesamte Seite; die Bedienbarkeit ist zusätzlich durch Madalinas Testbericht bestätigt. Der sichtbare DevTools-Fehlerzähler zeigt zwei nicht näher identifizierte Meldungen; diese Aufnahme ist kein neuer Nachweis einer fehlerfreien Konsole. Frühere Prozess-/Konsolennachweise bleiben getrennt erhalten. Die bisherigen 24 JavaScript-Tests und der HTTP-Dateivergleich wurden bei dieser reinen Dokumentationsaktualisierung nicht erneut ausgeführt. Die neuen Aufnahmen ergänzen die historischen Nachweise und das bestehende Testprotokoll; sie sind nicht nachträglich in dessen 18 Bilder eingerechnet.


«Ja» bedeutet: mit dem aktuellen Code bzw. dem genannten Nachweis belegt. «Nein» bedeutet: noch nicht vollständig überprüft oder ein vorgeschriebener Nachweis fehlt; es bedeutet nicht zwingend einen nachgewiesenen Programmfehler. Diese konservative Selbsteinschätzung ersetzt die Bewertung durch die Lehrperson nicht.

Die Tabelle enthält alle Prüfpunkte G1.1–G5.5. Frühere automatisierte Browseraudits und manuelle Nachweise von Madalina werden getrennt ausgewiesen. Am 8. Dezember 2026 wurden die gelieferten Bilder unverändert integriert, nicht sämtliche Tests neu ausgeführt. Originalzuordnung und Prüfsummen: `docs/nachweise/manuelle-tests-index.json`; Erläuterungen und Bilder: `docs/Testprotokoll-DNS-Antragportal-DE.pdf`.

| ID | Anforderung | Erfüllt | Nachweis / offene Arbeit |
| --- | --- | --- | --- |
| G1.1 | W3C-Validator: 0 Fehler | Ja | Neuer manueller Nachweis nach der Hintergrundänderung: [w3c-index-sternenhintergrund.png](docs/nachweise/w3c-index-sternenhintergrund.png), index.html ohne Fehler/Warnungen; style.css?v=4 und body class="bg-stars" sichtbar. Historischer Nachweis E01 bleibt erhalten. |
| G1.2 | Genau ein main/h1, richtige Überschriftenfolge | Ja | `index.html`: ein main, ein h1, h2 für Abschnitte; `js/view.js`: h3 für Karten. Audit «One main and h1». |
| G1.3 | Mindestens vier semantische Elementarten | Ja | `index.html` und `js/view.js`: header, nav, main, section, form, article und footer. |
| G1.4 | Verknüpfte Labels und passende Felder | Ja | `index.html`; dynamische Entscheidungsfelder in `appendDecision()` in `js/view.js`. Audit prüft die statischen Labels. |
| G1.5 | Aktionen über button/a, keine div/span-Klickhandler | Ja | Navigation als a, Aktionen als button; Quelltext `index.html`, `js/app.js`, `js/view.js`. |
| G2.1 | Nur externe Stylesheets, kein style= | Ja | `style.css` eingebunden; statischer Audit `inline_style: 0`. |
| G2.2 | Mindestens fünf verwendete Custom Properties | Ja | `style.css`, :root und Verwendungen für Farben, Abstand und Radius. |
| G2.3 | Grid/Flexbox statt float/absolutem Seitenlayout | Ja | `style.css`: .layout/.filters mit Grid, nav/.actions mit Flexbox. |
| G2.4 | Kein !important | Ja | `style.css`; statischer Audit `important: false`. |
| G2.5 | Konsistente Komponenten | Ja | Gemeinsame Regeln für .card, .entry, button, input/select/textarea; mobile und Desktop-Aufnahmen im Nachweisordner. |
| G3.1 | Viewport-Meta-Tag | Ja | `index.html`: width=device-width, initial-scale=1. |
| G3.2 | Kein horizontaler Seitenscroll bei 375 px | Ja | Erneute manuelle 375-px-Prüfung von Madalina als erfolgreich bestätigt. Aktuelle Teilansicht: [lighthouse-375-sternenhintergrund.png](docs/nachweise/lighthouse-375-sternenhintergrund.png) (375 × 811 px). Ergänzend historisch: docs/nachweise/index-375.png und Audit «No page overflow 375». |
| G3.3 | Sinnvoller Layoutwechsel durch Media Query | Ja | `style.css`: Hauptlayout ab 800 px zweispaltig, Filter ab 1000 px dreispaltig. |
| G3.4 | Navigation bei 375 px vollständig bedienbar | Ja | Madalina bestätigt die erneute erfolgreiche Prüfung bei 375 px nach der CSS-Anpassung. Aktuelle Aufnahme: [lighthouse-375-sternenhintergrund.png](docs/nachweise/lighthouse-375-sternenhintergrund.png); drei Navigationslinks sichtbar. Frühere ausdrückliche Bedienprüfung und E02: docs/nachweise/navigation-375-madalina.png bleiben erhalten. |
| G3.5 | Listen auf Mobilgeräten lesbar | Ja | Erneute manuelle 375-px-Prüfung von Madalina bestätigt; die neue Aufnahme zeigt nur den oberen Seitenbereich, nicht die Antragsliste. Ergänzend bisheriger Nachweis docs/nachweise/index-375.png; Karten statt breiter Tabelle, overflow-wrap für Antragsinhalte. |
| G4.1 | Konsole ohne eigene Fehler nach komplettem Prozess | Ja | E03: `docs/nachweise/console-prozessdurchlauf.png` zeigt test537.example.com bis Genehmigt mit vier Verlaufseinträgen, Keep log und ohne sichtbare Konsolenfehler.|
| G4.2 | const/let, keine Inline-Handler | Ja | `docs/nachweise/g4-quality.json`: 0 verbotene Deklarationen, 0 Inline-Handler; Audit prüft auch den geladenen DOM. Bundle eingeschlossen. |
| G4.3 | Nur === und !== | Ja | Syntaxprüfung der eigenen aktiven JS-Dateien: keine losen Vergleichsoperatoren; ergänzender Nachweis `docs/nachweise/readme-static-check.json`. |
| G4.4 | Keine Funktion über 40 Zeilen | Ja | `docs/nachweise/g4-quality.json`: Maximum 32 physische Zeilen; benannte, anonyme und Arrow-Funktionen einschliesslich Bundle geprüft. |
| G4.5 | Benutzereingaben sicher darstellen | Ja | `js/view.js` verwendet textContent/createElement; statischer Audit findet keine innerHTML-Verwendung im Anwendungscode. |
| G5.1 | Lighthouse Accessibility mindestens 80 | Ja | Neuer manueller Lighthouse-Lauf nach der Hintergrundänderung: [lighthouse-375-sternenhintergrund.png](docs/nachweise/lighthouse-375-sternenhintergrund.png) mit Accessibility 100/100; Performance 72, Best Practices 96, SEO 90. Hinweis auf Chrome-Erweiterungen betrifft Performance. Kein neuer Konsolen- oder Persistenznachweis; historischer Nachweis E04 bleibt erhalten. |
| G5.2 | Kernprozess vollständig nur mit Tastatur | Ja | Manueller Test bestätigt: Angaben per Tastatur erfassen und speichern, Einreichen, Wechsel zu Sam, Prüfung starten und abschliessende Entscheidung ohne Maus erfolgreich durchgeführt. |
| G5.3 | Sichtbarer Fokus | Ja | `style.css`: :focus-visible und #meldung:focus; Audit «Decision focus visible». Keine ersatzlose Entfernung der Outline. |
| G5.4 | Alternativen für informative Bilder/Icons | Ja | Keine informativen Bilder oder unbeschrifteten Iconbuttons in der aktuellen Weboberfläche. |
| G5.5 | Sichtbare Rückmeldung nach Aktionen | Ja | `zeigeMeldung()`, Feldfehler, Statusanzeige und Lookup-Rückmeldung; erfolgreiche Speicherung und Statuswechsel im Browseraudit geprüft. |

### 14.1 Manuelle Funktionsnachweise und Grenzen

Die folgenden Ergebnisse dokumentieren gemeldete Tests und die zugehörigen Bilder. Details, Szenarien T01–T08 und alle 18 eingebetteten Bilder: `docs/Testprotokoll-DNS-Antragportal-DE.pdf`; 

| Kriterium | Teststand | Nachweis / Grenze |
| --- | --- | --- |
| U2.2 | Manuelle Beispiele bestätigt | E06/E07: direkter Sprung zu Genehmigt und Wiedereröffnung nicht möglich. Aktive Rolle im Ausschnitt nicht sichtbar; Bilder allein beweisen die Logiksperre nicht. Ergänzend prüft changeStatus() allowedTransitions(). |
| U2.3 | Geprüfte Rollentrennung manuell bestätigt | Sam sieht keine Entwürfe; Ben sieht nur seine eigenen. |
| U2.4 | Verlauf belegt | E03 zeigt den manuellen Prozess mit Zeitpunkten, Personen und Rollen; E07/E08 ergänzen Ansichten.  |
| U2.5 | Bestanden, manuell | E08: Die Aufnahme erfolgte nach Reload; Daten und Statusverlauf blieben korrekt. |
| U3.2 | Erstellen, Bearbeiten, Löschen und Abbrechen bestätigt | E09/E11 plus Bericht: Bearbeitung ohne Duplikat; nach OK gelöscht; Cancel erhält den Entwurf. US-04: Nach Löschung mit OK und F5 bleibt der Antrag gelöscht. |
| U3.3 | Bestanden, manuell | E10: kombinierter Filter. Korrekte Erstellungsdaten-Reihenfolge bei Neueste zuerst und Älteste zuerst. |
| U3.4 | Zahlenvergleich und Aktualisierung bestätigt | E16: fünf offene Anträge gezählt und angezeigt. E18: nach Ablehnung eines offenen Antrags jetzt vier offene Anträge. US-08: Bei reinem Filterwechsel mit derselben Person und unveränderten Daten bleibt die offene Statistik unverändert. |
| U3.5 | Erfolg, Lade- und Fehlerzustand belegt | E05: reale DNS-Antwort; E15: Offlinefehler; E17: DNS-Abfrage läuft … und visuell deaktivierter Abfragebutton. |
| U4.1 / U4.2 | Geprüfte Negativbeispiele bestanden | E12/E13: ungültige IPv4, zu kurze Begründung und identischer alter/neuer Wert. Feldfeedback sichtbar; keine Speicherung. Lehrer-Stichprobe nicht vorweggenommen. |
| U4.3 | Bestanden, manuell | Frühere ausdrückliche Bestätigung: schnelles doppeltes Absenden erzeugt genau einen Datensatz. Kein separater Screenshot behauptet. |
| U4.4 | Leere Filterliste bestanden | E14: 0 Treffer mit verständlicher Hilfestellung; kein Nachweis beschädigter Speicherdaten. |
| U4.5 | Offline-DNS-Szenario bestanden | E15: Netz deaktiviert, google.com abgefragt, Meldung DNS-Dienst nicht erreichbar. Internetverbindung prüfen. Kein Nachweis sämtlicher Speicherfehler oder eines erneuten Online-Versuchs. |


## 15. Repository-Inhalt und Zuordnung zum Raster

In das Repository gehören die Anwendung mit `js/`, `dist/`, `boot.js`, `build.js`, `package.json`, `package-lock.json`, `.gitignore`, dieses README, aktuelle Tests und die relevanten Dokumente/Nachweise.  

