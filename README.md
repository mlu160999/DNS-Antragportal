# DNS-Antragportal

**Projektverantwortliche:** Madalina Luca · **Klasse:** HF 25 A, gibb Bern  
**Gruppe:** DNS-Antragportal (Einzelprojekt) · **Dokumentationsstand:** 8. Dezember 2026  
**Status:** Arbeitsstand mit ausdrücklich offenen Abgabenachweisen; keine vollständige Abgabefreigabe.

Dieses README bündelt die Inhalte aus dem Blatt «Abgabe» des `Bewertungsraster_WEB1_Studierende.xlsx`. Die zusätzliche Word-Datei `docs/README-DNS-Antragportal-DE.docx` ist eine Lesekopie dieses Standes; für das Repository ist dieses README massgebend.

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

Bei der Dokumentationsprüfung verwendet: Node.js 22.23.2, npm 10.9.8 und Python 3.11.16. Dies sind beobachtete Werkzeugversionen, keine Aussage über zwingende Mindestversionen.

## 3. Start und Rollenwechsel — A02, A05

### 3.1 Schnellstart per Doppelklick

1. Den vollständigen Projektordner herunterladen und entpacken. Einzelne HTML- oder JS-Dateien reichen nicht.
2. `index.html` in Chrome öffnen. `boot.js` und `dist/app.bundle.js` müssen am vorgesehenen Ort liegen.
3. Unter «Person / Rolle» Anna, Ben oder Sam auswählen.
4. Einen Antrag erfassen oder die Beispiele gemäss Abschnitt 4 laden.

Für diesen Startweg sind weder Python noch Node.js/npm nötig. Das Bundle ist bereits enthalten. Doppelklick und vollständiger Browserneustart wurden in isolierten Chrome- und Edge-Profilen geprüft; Zusätzlich bestätigt Madalina den Doppelklick-Start auf einem anderen Rechner mit Kali Linux 2026.3 (Rolling Release) und Mozilla Firefox 140.15.0 ESR in höchstens zwei Sekunden sowie erhaltene Daten und Löschung nach Reload und erneutem Öffnen. Versionsangaben und Ergebnisse stammen aus ihrem manuellen Testbericht; Details im Testprotokoll.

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
| `name` | Interner Anzeigename der erfundenen Person. Im Auswahlfeld wird der Zusatz «(fiktiv)» ausgeblendet. |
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
| `docs/` | Spezifikation, UML, Lesekopie dieses README und Nachweise. |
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

Aktueller Prüflauf und Befehlsausgaben: `docs/nachweise/readme-test-run.json`. Weitere Berichte: `docs/nachweise/audit-results.json`, `docs/nachweise/g4-file/audit-results.json`, `docs/nachweise/g4-quality.json` und `docs/nachweise/cache-regression.json`. Die temporären Neustart-Ergebnisse entstehen unter `tests/results/final/` und werden durch `.gitignore` nicht automatisch mitgeliefert. Die Cache-Simulation wurde in einem separaten Entwicklungsprüfskript ausgeführt; dessen JSON-Ergebnis ist eine Zusatzdokumentation, kein im Repository eigenständig reproduzierbarer Bonus-Test.

## 9. Aufgabenverteilung und Eigenleistung — A07, A16

Es handelt sich um ein Einzelprojekt von Madalina Luca, nicht um eine Gruppenaufteilung. Die folgende Zuordnung beschreibt den dokumentierten Arbeitsstand und ist vor der Abgabe persönlich zu bestätigen.

| Bereich | Dokumentierter Beitrag |
| --- | --- |
| Projektidee und fachliche Entscheidungen | Madalina Luca: Auswahl des DNS-Antragportals, Neuanlage und Änderung, zwei Rollen, Lookup, lokale Nutzung und Doppelklick-Anforderung. |
| Rückmeldungen und Anforderungen | Madalina Luca: Fehler beim Speichern und Rollenwechsel gemeldet, Screenshots geliefert, Vereinfachung und Rasterkonformität verlangt. |
| Technische Umsetzung und Überarbeitung | Wesentliche Teile von HTML, CSS, JavaScript, Build und Tests wurden durch den KI-Assistenten erzeugt oder überarbeitet. |
| Testausführung und Dokumentationsentwürfe | Madalina: manuelle Browserprüfungen und Originalscreenshots zu Validator, Navigation, Prozess, Tastatur, Lighthouse, Bearbeitung/Löschung, Filtern, Validierung und Offline-DNS. KI-Assistent: getrennte frühere automatisierte Tests sowie Sichtprüfung, Zuordnung und Integration der gelieferten Nachweise; keine neuen Anwendungstests bei dieser Dokumentationsaktualisierung. |
| Eigene Programmieranteile und persönliche Abnahme | Noch von Madalina anhand konkreter Änderungen zu ergänzen bzw. zu bestätigen. Aus automatisierten Tests wird keine eigenständige Codebeherrschung abgeleitet. |

Vor der Abgabe muss Madalina alle Teile erklären und kleine Änderungen ohne KI durchführen können. Dieses README behauptet nicht, dass dieser Nachweis bereits erbracht wurde.

## 10. KI-Deklaration — A09

Verwendet wurde ein generativer KI-Assistent im Hermes Agent von Nous Research. Der Einsatz ging über Sprachkorrekturen hinaus: Er umfasste Codegenerierung, Strukturentscheidungen, Debugging, Testskripte und Dokumentation. Frühere automatisierte Prüfungen wurden mit KI-gesteuerten Werkzeugen ausgeführt. Davon getrennt hat Madalina die im Testprotokoll ausgewiesenen manuellen Prüfungen durchgeführt und Screenshots geliefert. Der Assistent hat die Nachweise gesichtet und dokumentiert, nicht diese manuellen Aktionen selbst ausgeführt.

| Bereich | KI eingesetzt? | Einsatz und Überprüfung |
| --- | --- | --- |
| HTML | Ja | Seiten- und Formularstruktur erzeugt/angepasst. Quelltext-, Label- und Strukturprüfungen; von Madalina gelieferter W3C-Nachweis für index.html mit boot.js?v=3 ohne Fehler: docs/nachweise/w3c-index-final.png. |
| CSS | Ja | Gestaltung und responsive Regeln erstellt/angepasst. Browserprüfungen bei 375/768/1280 px und vorhandener Lighthouse-Bericht; Endnachweise siehe Abschnitt 14. |
| JavaScript | Ja | Fachlogik, Speicher, Darstellung, DNS, Rollen, Cachekorrektur und vereinfachte Module erstellt/überarbeitet. Unit-, Browser-, Syntax-, Funktionslängen- und Neustartprüfungen. |
| Daten | Ja | Erfundenen Beispielsatz mit zehn Anträgen sowie Validierung/Migration erstellt. Tests auf eindeutige IDs, Konsistenz, Rechte und wiederholtes Laden. |
| Backend | Nein – keines implementiert | Python wird nur als lokaler Dateiserver eingesetzt. Kein fachliches Backend und keine Datenbank. |
| Tests und Build | Ja | Prüfskripte und Generator erstellt/überarbeitet. Fehlerfälle bewusst ausgelöst und danach erneut geprüft. |
| Dokumentation | Ja | User Stories, Zustandsdiagramm, Erklärungen und dieses README entworfen. Mit Raster, aktuellem Code und vorhandenen Ergebnissen abgeglichen; persönliche Schlusskontrolle noch offen. |

## 11. Spezifikation und Abweichungen — A08, A12

Massgebend ist `docs/User-Stories-DNS-Antragportal-DE.pdf`, Spezifikation v2: fünf Must-Stories (US-01 bis US-05), drei Should-Stories (US-06 bis US-08) und insgesamt 30 Akzeptanzkriterien. Could: keine zusätzliche Story für diese Abgabe eingeplant. Alle Musts und mindestens zwei der drei Shoulds müssen vollständig lauffähig sein. Die beschriebenen Funktionen sind im Code vorhanden; daraus wird keine vollständige AK-Abnahme abgeleitet. T01–T08 definieren die noch einzeln zu protokollierenden Abnahmeszenarien. Die gleichnamige DOCX-Datei ist die bearbeitbare Lesekopie.

`docs/DNS-Zustandsdiagramm-DE.pdf` beschreibt den unveränderten Lebenszyklus; seine Referenzen zeigen jetzt auf `js/config.js`, `js/model.js`, `js/storage.js` und `js/app.js`. Die Trennung zwischen WEB-Pflichtabgabe und zusätzlichen DTR-Diagrammen steht in `docs/Lieferumfang-WEB-DTR-DE.pdf` (mit DOCX-Lesekopie). Das Zustandsdiagramm wird gemeinsam verwendet. Die zusätzlichen DTR-Diagramme liegen unter `docs/dtr/`: ein Use-Case-Diagramm, zwei Aktivitätsdiagramme und ein Sequenzdiagramm. Sammeldatei: `docs/dtr/DTR-UML-DNS-Antragportal-DE.pdf`; Erklärung: `docs/dtr/DTR-UML-Erklaerung-DE.docx`. Die Diagramme wurden gegen den aktuellen Quellcode abgeglichen; sie ersetzen keine Funktionsprüfung oder Lehrerfreigabe.

| Punkt | Einordnung / Begründung |
| --- | --- |
| Mindestumfang der Stories | Fünf Must und drei Should erreichen den tabellierten Umfang einer Zweiergruppe. Für dieses Einzelprojekt enthält die Rastertabelle keine eigene Mindestzahl; Lehrerbestätigung bleibt offen. Gruppengrösse bezeichnet Studierende, nicht Demoidentitäten. |
| Should-/Could-Spezifikation | US-06 Filter/Sortierung, US-07 DNS Lookup und US-08 offene Anträge zählen sind Should. Keine Could-Zusatzfunktion eingeplant. Keine ungeprüfte Behauptung einer erreichten Should-Quote; Abnahme je AK bleibt erforderlich. |
| Früheres Helpdesk-Konzept | Die aktuelle Umsetzung ist ein DNS-Antragportal. Frühere Helpdesk-Canvas-Aussagen sind damit nicht automatisch aktualisiert oder erfüllt. Die DTR-Unterlagen müssen konsistent abgeglichen werden. |
| Rollen | Zwei Rollen sind umgesetzt. Anna und Ben sind zwei Personen derselben Rolle, keine zusätzliche dritte Rolle. Die separate DTR-Rollenanforderung wird dadurch nicht automatisch erfüllt. |
| Anmeldung und Sicherheit | Bewusst lokale Simulation statt echter Anmeldung. Keine serverseitige Zugriffssicherung. |
| DNS-Änderung | Es wird ein Antrag genehmigt, keine technische DNS-Änderung ausgeführt. Der Lookup ist eine unabhängige Leseoperation. |
| ES-Module / Doppelklick | Architektur bleibt modular; nur die Doppelklick-Ausführung nutzt das erzeugte klassische Script. Der alternative Startweg ist ausdrücklich dokumentiert. |
| Mockup | Ein verbindliches finales Mockup wurde für diesen Abgleich nicht nachgewiesen. Deshalb wird keine vollständige Übereinstimmung mit einem Mockup behauptet. |

Die beschriebenen Einschränkungen sind keine behaupteten Genehmigungen der Lehrperson. Die Stories, der genehmigte Projektumfang und die übrigen DTR-Diagramme sind vor Abgabe abzugleichen.

## 12. Datenschutz und Grenzen — A15

Nur erfundene Personen-, Antrags- und Kundendaten verwenden. Es werden keine Passwörter oder Zugangstoken gespeichert und keine Produktivsysteme eines Betriebs angesprochen. Die Demoidentitäten sind keine echten Beschäftigten.

Ein DNS Lookup sendet den eingegebenen öffentlichen Namen und den Record-Typ an Google Public DNS. Deshalb keine internen Firmennamen eingeben. Die gespeicherten Anträge werden nicht als Liste an diesen Dienst übertragen. Ohne Internet kann der Lookup scheitern; die lokale Antragsverwaltung ist davon getrennt. Die Speicherung ist weder verschlüsselte Archivierung noch ein Backup- oder Synchronisationsdienst.

## 13. Quellen, Lizenzen und Bonus — A10, A11

### 13.1 Quellen und Fremdkomponenten

| Quelle / Bestandteil | Verwendung und Lizenzangabe |
| --- | --- |
| `Bewertungsraster_WEB1_Studierende.xlsx` | Primäre Schulvorgabe: «Abgabe», «Grundlagen DTR II», «Raster Produkt», «Raster Fachgespräch». Nicht als Bestandteil dieses Repositories vorausgesetzt. |
| `User_Stories (1).pdf`, `UML Diagramme - Spezifikaiton.pdf` | Schulische Vorgaben für Stories und UML; keine Bibliotheken der Anwendung. |
| Acorn 8.15.0 | Syntaxparser für Build/Qualität. MIT-Lizenz; installiertes Original unter `node_modules/acorn/LICENSE`, Bezug über `package-lock.json`. Quelle Q1. |
| Playwright für Python | Browserautomatisierung der Tests. Apache License 2.0; keine Einbindung in den Anwendungscode. Quelle Q2. |
| Google Public DNS JSON API | Externer Lesedienst und API-Dokumentation, keine kopierte Codebibliothek. Anbieterbedingungen sind von der Lizenz der eigenen Anwendung zu unterscheiden. Quelle Q3. |
| Python `http.server` | Standardbibliothekswerkzeug zum lokalen Start; kein eigener Produktivserver. Quelle Q4. |
| Bilder, Icons, Schriften | In der Weboberfläche keine externen Bild-/Iconpakete oder Webfonts. CSS nutzt die lokal verfügbare Systemschrift. Die Dokumentationsbilder sind Projektdiagramme und Nachweisaufnahmen. |
| KI-generierter bzw. KI-überarbeiteter Code | Offenlegung in Abschnitt 10; keine Behauptung einer vollständig selbst geschriebenen Implementierung. |

Offizielle Nachschlagequellen, geprüft am 7. Dezember 2026:

- Q1: `https://github.com/acornjs/acorn/blob/8.15.0/acorn/LICENSE`
- Q2: `https://github.com/microsoft/playwright-python/blob/main/LICENSE`
- Q3: `https://developers.google.com/speed/public-dns/docs/doh/json`
- Q4: `https://docs.python.org/3/library/http.server.html`

Für den eigenen Projektcode wurde mit diesem README keine zusätzliche Open-Source-Lizenz festgelegt. Drittanbieter-Lizenztexte werden nicht verändert; installierte Pakete werden nicht als eigene Arbeit ausgegeben.

### 13.2 Bonus

Als mögliche Zusatzleistung **X3 – automatisierte Tests** sind die Tests unter `tests/` dokumentiert. Sie sind lokal ausführbar; für eine Bonusbewertung müssen sie im eingereichten Repository liegen und im Fachgespräch erklärt werden können. Ob Bonuspunkte vergeben werden, entscheidet ausschliesslich die Lehrperson. Keine Beanspruchung von X1 (Backend), X2 (echte Anmeldung), X4 (Deployment) oder X5.

## 14. Nachweis Basisanforderungen — A17

«Ja» bedeutet: mit dem aktuellen Code bzw. dem genannten Nachweis belegt. «Nein» bedeutet: noch nicht vollständig überprüft oder ein vorgeschriebener Nachweis fehlt; es bedeutet nicht zwingend einen nachgewiesenen Programmfehler. Diese konservative Selbsteinschätzung ersetzt die Bewertung durch die Lehrperson nicht.

Die Tabelle enthält alle Prüfpunkte G1.1–G5.5. Frühere automatisierte Browseraudits und manuelle Nachweise von Madalina werden getrennt ausgewiesen. Am 8. Dezember 2026 wurden die gelieferten Bilder unverändert integriert, nicht sämtliche Tests neu ausgeführt. Originalzuordnung und Prüfsummen: `docs/nachweise/manuelle-tests-index.json`; Erläuterungen und Bilder: `docs/Testprotokoll-DNS-Antragportal-DE.pdf` (mit DOCX-Lesekopie).

| ID | Anforderung | Erfüllt | Nachweis / offene Arbeit |
| --- | --- | --- | --- |
| G1.1 | W3C-Validator: 0 Fehler | Ja | E01: `docs/nachweise/w3c-index-final.png` zeigt index.html ohne Fehler/Warnungen; boot.js?v=3 ist im validierten Quelltext sichtbar. Gelieferte Prüfung von Madalina, kein neuer Validatorlauf bei der Integration. |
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
| G3.2 | Kein horizontaler Seitenscroll bei 375 px | Ja | `docs/nachweise/index-375.png` und Audit «No page overflow 375». |
| G3.3 | Sinnvoller Layoutwechsel durch Media Query | Ja | `style.css`: Hauptlayout ab 800 px zweispaltig, Filter ab 1000 px dreispaltig. |
| G3.4 | Navigation bei 375 px vollständig bedienbar | Ja | E02: `docs/nachweise/navigation-375-madalina.png`; Madalina bestätigt alle drei Navigationslinks bei 375 px erfolgreich benutzt zu haben. Aufnahme plus manueller Testbericht. |
| G3.5 | Listen auf Mobilgeräten lesbar | Ja | `docs/nachweise/index-375.png`; Karten statt breiter Tabelle, overflow-wrap für Antragsinhalte. |
| G4.1 | Konsole ohne eigene Fehler nach komplettem Prozess | Ja | E03: `docs/nachweise/console-prozessdurchlauf.png` zeigt test537.example.com bis Genehmigt mit vier Verlaufseinträgen, Keep log und ohne sichtbare Konsolenfehler. Madalina bestätigt den vollständigen fehlerfreien Durchlauf. |
| G4.2 | const/let, keine Inline-Handler | Ja | `docs/nachweise/g4-quality.json`: 0 verbotene Deklarationen, 0 Inline-Handler; Audit prüft auch den geladenen DOM. Bundle eingeschlossen. |
| G4.3 | Nur === und !== | Ja | Syntaxprüfung der eigenen aktiven JS-Dateien: keine losen Vergleichsoperatoren; ergänzender Nachweis `docs/nachweise/readme-static-check.json`. |
| G4.4 | Keine Funktion über 40 Zeilen | Ja | `docs/nachweise/g4-quality.json`: Maximum 32 physische Zeilen; benannte, anonyme und Arrow-Funktionen einschliesslich Bundle geprüft. |
| G4.5 | Benutzereingaben sicher darstellen | Ja | `js/view.js` verwendet textContent/createElement; statischer Audit findet keine innerHTML-Verwendung im Anwendungscode. |
| G5.1 | Lighthouse Accessibility mindestens 80 | Ja | E04: `docs/nachweise/lighthouse-accessibility.png` zeigt die lokale Startseite mit Accessibility 100/100. Aufnahme von Madalina in Incognito; kein Persistenz- oder Konsolenfehlernachweis und kein neuer Lauf bei der Integration. |
| G5.2 | Kernprozess vollständig nur mit Tastatur | Ja | Manueller Test durch Madalina bestätigt: Angaben per Tastatur erfassen und speichern, Einreichen, Wechsel zu Sam, Prüfung starten und abschliessende Entscheidung ohne Maus erfolgreich durchgeführt. Grundlage: persönliche Testbestätigung; kein neu ausgeführter automatisierter Test. |
| G5.3 | Sichtbarer Fokus | Ja | `style.css`: :focus-visible und #meldung:focus; Audit «Decision focus visible». Keine ersatzlose Entfernung der Outline. |
| G5.4 | Alternativen für informative Bilder/Icons | Ja | Keine informativen Bilder oder unbeschrifteten Iconbuttons in der aktuellen Weboberfläche. |
| G5.5 | Sichtbare Rückmeldung nach Aktionen | Ja | `zeigeMeldung()`, Feldfehler, Statusanzeige und Lookup-Rückmeldung; erfolgreiche Speicherung und Statuswechsel im Browseraudit geprüft. |

### 14.1 Manuelle Funktionsnachweise und Grenzen

Die folgenden Ergebnisse dokumentieren Madalinas gemeldete Tests und die zugehörigen Bilder. «Teilweise» ist keine behauptete Fehlfunktion. Lehrer-Stichproben bleiben vorbehalten; insbesondere wird keine vollständige U1-Abnahme aus einzelnen Screenshots abgeleitet. Details, Szenarien T01–T08 und alle 18 eingebetteten Bilder: `docs/Testprotokoll-DNS-Antragportal-DE.pdf`; editierbare Kopie: `docs/Testprotokoll-DNS-Antragportal-DE.docx`.

| Kriterium | Teststand | Nachweis / Grenze |
| --- | --- | --- |
| U2.2 | Manuelle Beispiele bestätigt | E06/E07: direkter Sprung zu Genehmigt und Wiedereröffnung laut Madalina nicht möglich. Aktive Rolle im Ausschnitt nicht sichtbar; Bilder allein beweisen die Logiksperre nicht. Ergänzend prüft changeStatus() allowedTransitions(). |
| U2.3 | Geprüfte Rollentrennung manuell bestätigt | Madalina hat die Formulierung ausdrücklich geklärt: Sam sieht keine Entwürfe; Ben sieht nur seine eigenen. Zusammen mit den dokumentierten Rollenaktionen bestätigt dies den geprüften Rollenablauf. |
| U2.4 | Verlauf belegt | E03 zeigt den manuellen Prozess mit Zeitpunkten, Personen und Rollen; E07/E08 ergänzen Ansichten. Demoereignisse werden nicht als neu ausgeführte Testschritte ausgegeben. |
| U2.5 | Bestanden, manuell | E08 plus ausdrückliche Bestätigung von Madalina: Die Aufnahme erfolgte nach Reload; Daten und Statusverlauf blieben korrekt. |
| U3.2 | Erstellen, Bearbeiten, Löschen und Abbrechen bestätigt | E09/E11 plus Bericht: Bearbeitung ohne Duplikat; nach OK gelöscht; Cancel erhält den Entwurf. Madalina bestätigt zusätzlich US-04: Nach Löschung mit OK und F5 bleibt der Antrag gelöscht. |
| U3.3 | Bestanden, manuell | E10: kombinierter Filter. Madalina bestätigt korrekte Erstellungsdaten-Reihenfolge bei Neueste zuerst und Älteste zuerst. |
| U3.4 | Zahlenvergleich und Aktualisierung bestätigt | E16: fünf offene Anträge gezählt und angezeigt. E18: nach Ablehnung eines offenen Antrags laut Madalina jetzt vier offene Anträge. Madalina bestätigt zusätzlich US-08: Bei reinem Filterwechsel mit derselben Person und unveränderten Daten bleibt die offene Statistik unverändert. |
| U3.5 | Erfolg, Lade- und Fehlerzustand belegt | E05: reale DNS-Antwort; E15: Offlinefehler; E17: DNS-Abfrage läuft … und visuell deaktivierter Abfragebutton. |
| U4.1 / U4.2 | Geprüfte Negativbeispiele bestanden | E12/E13: ungültige IPv4, zu kurze Begründung und identischer alter/neuer Wert. Feldfeedback sichtbar; keine Speicherung laut Madalina. Lehrer-Stichprobe nicht vorweggenommen. |
| U4.3 | Bestanden, manuell | Frühere ausdrückliche Bestätigung: schnelles doppeltes Absenden erzeugt genau einen Datensatz. Kein separater Screenshot behauptet. |
| U4.4 | Leere Filterliste bestanden | E14: 0 Treffer mit verständlicher Hilfestellung; kein Nachweis beschädigter Speicherdaten. |
| U4.5 | Offline-DNS-Szenario bestanden | E15: Netz deaktiviert, google.com abgefragt, Meldung DNS-Dienst nicht erreichbar. Internetverbindung prüfen. Kein Nachweis sämtlicher Speicherfehler oder eines erneuten Online-Versuchs. |

## 15. Noch offene Abgabepunkte

- A01: Lokales Git-Repository im Projektordner mit Branch main eingerichtet. Remote-Repository, Veröffentlichung, Linkübermittlung und Lesezugriff der Lehrperson sind noch offen. Ein lokales Repository allein erfüllt A01 noch nicht.
- A02: Start auf einem anderen Rechner manuell bestätigt: Kali Linux 2026.3 (Rolling Release), Mozilla Firefox 140.15.0 ESR, Doppelklick in höchstens zwei Sekunden. Demodaten nach explizitem Laden sichtbar; Daten und Löschung bleiben nach Reload und erneutem Öffnen erhalten. Keine Probleme laut Madalina. Details und Testgrenzen im Testprotokoll.
- A07/A16: Eigene Programmieranteile und Aufgabenangaben persönlich bestätigen; Erklärbarkeit ohne Hilfsmittel üben.
- A08/A12/U1: Spezifikation v2 ist priorisiert und enthält prüfbare AK sowie T01–T08. Zusätzliche DTR-UML-Diagramme liegen unter `docs/dtr/` vor. Offen bleiben die vollständige AK-Abnahme, Bestätigung des Einzelarbeitsumfangs, Abgleich mit Canvas/Mockup und persönliche Erklärung der Modelle; Zuordnung siehe `docs/Lieferumfang-WEB-DTR-DE.pdf`.
- A17: Die gelieferten Pflichtaufnahmen sind unter docs/nachweise integriert und in Abschnitt 14 referenziert. Bei späteren Codeänderungen Aktualität erneut prüfen; diese Dokumentation ist keine Bewertungszusage.
- Sortierrichtungen, sichtbare DNS-Ladephase, Abbrechen des Löschdialogs und Statistikaktualisierung nach Ablehnung sind bestätigt. Rollenklärung, allgemeiner Reload und Zahlenvergleich waren bereits bestätigt. Auch Reload nach Löschung (US-04) und reine Filterunabhängigkeit der Statistik (US-08) sind von Madalina ausdrücklich als bestanden bestätigt; diese beiden Punkte sind nicht mehr offen.
- Doppelklick und Offline-DNS wurden manuell bestätigt; nicht erneut als fehlende Tests führen. UI-Verhalten bei lokalen Speicherfehlern/beschädigten Daten ist davon getrennt und nicht durch den DNS-Ausfall bewiesen.
- Die letzte Cachekorrektur ist isoliert getestet. Die persönliche Abnahme im regulären Browserprofil von Madalina ist noch zu bestätigen.

## 16. Repository-Inhalt und Zuordnung zum Raster

In das spätere Repository gehören die Anwendung mit `js/`, `dist/`, `boot.js`, `build.js`, `package.json`, `package-lock.json`, `.gitignore`, dieses README, aktuelle Tests und die relevanten Dokumente/Nachweise. `node_modules/`, temporäre Testprofile und `tests/results/` werden nicht aufgenommen. Die historische Sicherung im benachbarten Ordner `DNS-Antragportal-Archiv` gehört nicht zur aktiven Anwendung und nicht zur vorgesehenen Abgabe.

| Rasterinhalt | Stelle in diesem README |
| --- | --- |
| A03 Technik | Abschnitt 2 |
| A04 Projekt und Prozess | Kopfbereich und Abschnitt 1 |
| A05 Start und Rollen | Abschnitt 3 |
| A06 Daten und Status | Abschnitte 5 und 6 |
| A07 Aufgabenverteilung | Abschnitt 9; persönliche Bestätigung offen |
| A08 Abweichungen | Abschnitt 11 |
| A09 KI-Deklaration | Abschnitt 10 |
| A10 Quellen und Lizenzen | Abschnitt 13.1 |
| A11 Bonus | Abschnitt 13.2 |
| A12 Spezifikation | Abschnitt 11; User-Stories-DNS-Antragportal-DE.pdf v2, DNS-Zustandsdiagramm-DE.pdf und Lieferumfang-WEB-DTR-DE.pdf in docs; Einzelarbeitsbestätigung und vollständige AK-Abnahme offen |
| A13 Struktur | Abschnitt 7 |
| A14 Testdaten | Abschnitt 4 |
| A15 Datenschutz | Abschnitt 12 |
| A17 Nachweis Basisanforderungen | Abschnitt 14 und docs/nachweise; manuelle Testberichte und Grenzen zusätzlich in Testprotokoll-DNS-Antragportal-DE.pdf |

Das Erstellen dieses README erfüllt nicht automatisch Repository-Abgabe, persönliche Eigenleistung, vollständige Spezifikation oder fehlende technische Nachweise. Die Original-Schulunterlagen wurden nicht verändert.
