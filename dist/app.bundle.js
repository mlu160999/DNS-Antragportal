// Generiert mit npm run build. Nur die Quellen in js/ bearbeiten.
"use strict";
{
// Quelle: js/config.js
       const ART = Object.freeze({ NEU: "neuanlage", AENDERUNG: "aenderung" });
       const TYPEN = Object.freeze(["A", "CNAME"]);
       const STATUS = Object.freeze({ ENTWURF: "Entwurf", EINGEREICHT: "Eingereicht", PRUEFUNG: "In Prüfung", GENEHMIGT: "Genehmigt", ABGELEHNT: "Abgelehnt" });
       const ROLLEN = Object.freeze({ ANTRAG: "Antragsteller/in", DNS: "DNS-Verantwortliche/r" });
       const USERS = Object.freeze([
  Object.freeze({id: "anna", name: "Anna (fiktiv)", role: ROLLEN.ANTRAG}),
  Object.freeze({id: "ben", name: "Ben (fiktiv)", role: ROLLEN.ANTRAG}),
  Object.freeze({id: "sam", name: "Sam (fiktiv)", role: ROLLEN.DNS})
]);
       const TRANSITIONS = Object.freeze({
  [STATUS.ENTWURF]: Object.freeze([STATUS.EINGEREICHT]),
  [STATUS.EINGEREICHT]: Object.freeze([STATUS.PRUEFUNG]),
  [STATUS.PRUEFUNG]: Object.freeze([STATUS.GENEHMIGT, STATUS.ABGELEHNT]),
  [STATUS.GENEHMIGT]: Object.freeze([]), [STATUS.ABGELEHNT]: Object.freeze([])
});
       const OPEN_STATUS = Object.freeze([STATUS.ENTWURF, STATUS.EINGEREICHT, STATUS.PRUEFUNG]);
       const SPEICHER = "dns-antragportal-v2";
       const LEGACY_SPEICHER = "dns-antragportal-entwuerfe-v1";
       const DNS_API = "https://dns.google/resolve";
       const FIELDS = Object.freeze(["art", "name", "typ", "alt", "wert", "grund"]);

// Quelle: js/model.js
                                                                                                      

// Eingaben prüfen
/** Vereinheitlicht DNS-Namen für Vergleiche (Kleinschreibung, ohne Schlusspunkt). */
       function normalisiereName(wert) {
  return typeof wert === "string" ? wert.trim().toLowerCase().replace(/\.$/, "") : "";
}

/** Prüft vollständige ASCII-Hostnamen für den begrenzten Umfang dieser Lernversion. */
       function istDnsName(wert) {
  const name = normalisiereName(wert);
  const teile = name.split(".");
  return name.length <= 253 && teile.length >= 2
    && /[a-z]/.test(teile[teile.length - 1])
    && teile.every(teil => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(teil));
}

/** Prüft vier dezimale IPv4-Oktette ohne mehrdeutige führende Nullen. */
       function istIpv4(wert) {
  const teile = wert.split(".");
  return teile.length === 4 && teile.every(teil =>
    /^(0|[1-9][0-9]{0,2})$/.test(teil) && Number(teil) <= 255);
}

/** Liefert Fehler nach Feldname; ein leeres Objekt bedeutet gültige Eingaben. */
       function pruefeAntrag(daten) {
  const fehler = {};
  if (!daten || !["art", "name", "typ", "alt", "wert", "grund"].every(key => typeof daten[key] === "string")) {
    return {name: "Unvollständige Angaben."};
  }
  if (!Object.values(ART).includes(daten.art)) fehler.art = "Bitte eine gültige Antragsart wählen.";
  if (!TYPEN.includes(daten.typ)) fehler.typ = "Bitte A oder CNAME wählen.";
  if (!istDnsName(daten.name)) fehler.name = "Vollständigen ASCII-Hostnamen ohne URL oder Pfad eingeben.";
  const pruefeWert = daten.typ === "A" ? istIpv4 : istDnsName;
  const hinweis = daten.typ === "A" ? "Gültige IPv4-Adresse eingeben." : "Gültigen Zielhostnamen eingeben.";
  if (!pruefeWert(daten.wert)) fehler.wert = hinweis;
  if (daten.art === ART.AENDERUNG) {
    if (!pruefeWert(daten.alt)) fehler.alt = hinweis;
    if (normalisiereName(daten.alt) === normalisiereName(daten.wert)) {
      fehler.wert = "Der neue Wert muss sich vom bisherigen Wert unterscheiden.";
    }
  }
  if (daten.typ === "CNAME" && normalisiereName(daten.name) === normalisiereName(daten.wert)) {
    fehler.wert = "Ein Alias darf nicht auf sich selbst zeigen.";
  }
  if (daten.grund.length < 10 || daten.grund.length > 500) fehler.grund = "Bitte 10 bis 500 Zeichen als Begründung eingeben.";
  return fehler;
}

// Anträge und Eigentum
/** Liefert ausschliesslich bekannte Demo-Identitäten. */
       function getUser(id) {
  const user = USERS.find(item => item.id === id);
  if (!user) throw new Error("Unbekannte Identität.");
  return user;
}

/** Prüft Eigentum und Entwurfsstatus auch unabhängig von der Oberfläche. */
       function requireOwnDraft(row, actorId) {
  const user = getUser(actorId);
  if (user.role !== ROLLEN.ANTRAG || !row || row.ownerId !== actorId
    || row.status !== STATUS.ENTWURF) throw new Error("Nur eigene Entwürfe sind bearbeitbar.");
}

/** Erstellt einen Verlaufseintrag mit verknüpftem Benutzer und Rolle. */
       function historyEntry(actorId, status, reason, at = new Date().toISOString()) {
  return { at, actorId, role: getUser(actorId).role, status, reason };
}

/** Bereitet unveränderlich einen validierten eigenen Entwurf vor. */
       function bereiteSpeicherungVor(liste, daten, id, actorId) {
  if (getUser(actorId).role !== ROLLEN.ANTRAG) throw new Error("Nur Antragstellende erfassen Entwürfe.");
  if (Object.keys(pruefeAntrag(daten)).length > 0) throw new Error("Ungültige Eingaben.");
  const vorher = id ? liste.find(item => item.id === id) : null;
  if (id) requireOwnDraft(vorher, actorId);
  const at = new Date().toISOString();
  const fields = Object.fromEntries(FIELDS.map(key => [key, daten[key].trim()]));
  const eintrag = {
    ...fields, name: normalisiereName(daten.name),
    wert: daten.typ === "CNAME" ? normalisiereName(daten.wert) : daten.wert.trim(),
    alt: daten.art === ART.AENDERUNG ? normalisiereName(daten.alt) : "",
    id: vorher ? vorher.id : crypto.randomUUID(), ownerId: actorId,
    status: STATUS.ENTWURF, erstelltAm: vorher ? vorher.erstelltAm : at, updatedAt: at,
    history: vorher ? vorher.history : [historyEntry(actorId, STATUS.ENTWURF, "Entwurf erstellt", at)]
  };
  return vorher ? liste.map(item => item.id === id ? eintrag : item) : [...liste, eintrag];
}

/** Löscht nur einen eigenen Entwurf; bearbeitete Anträge bleiben nachvollziehbar. */
       function entferneEntwurf(liste, id, actorId) {
  requireOwnDraft(liste.find(item => item.id === id), actorId);
  return liste.filter(item => item.id !== id);
}

// Statuswechsel, Sichtbarkeit und Auswertung
/** Antragstellende sehen eigene Daten; DNS sieht keine fremden Entwürfe. */
       function visibleRequests(rows, actorId) {
  const user = getUser(actorId);
  return rows.filter(row => user.role === ROLLEN.ANTRAG
    ? row.ownerId === actorId : row.status !== STATUS.ENTWURF);
}

/** Liefert erlaubte Übergänge für genau diesen Benutzer. */
       function allowedTransitions(row, actorId) {
  const user = getUser(actorId);
  if (!visibleRequests([row], actorId).length) return [];
  if (row.status === STATUS.ENTWURF && user.role !== ROLLEN.ANTRAG) return [];
  if (row.status !== STATUS.ENTWURF && user.role !== ROLLEN.DNS) return [];
  return TRANSITIONS[row.status] || [];
}

/** Wechselt nur erlaubte Zustände und protokolliert jede Änderung. */
       function changeStatus(rows, id, target, actorId, reason = '') {
  const row = rows.find(item => item.id === id);
  if (!row || !allowedTransitions(row, actorId).includes(target)) throw new Error('Statuswechsel nicht erlaubt.');
  const decision = [STATUS.GENEHMIGT, STATUS.ABGELEHNT].includes(target);
  if (typeof reason !== 'string' || (decision && (reason.trim().length < 10 || reason.trim().length > 500))) {
    throw new Error('Entscheidungsbegründung: 10 bis 500 Zeichen erforderlich.');
  }
  const at = new Date().toISOString();
  const updated = {...row, status: target, updatedAt: at,
    history: [...row.history, historyEntry(actorId, target, reason.trim(), at)]};
  return rows.map(item => item.id === id ? updated : item);
}

/** Kombiniert Status UND Art; sortiert nach Erstellungsdatum, ohne Mutation. */
       function filterRequests(rows, actorId, status = '', art = '', sort = 'desc') {
  return visibleRequests(rows, actorId)
    .filter(row => (!status || row.status === status) && (!art || row.art === art))
    .sort((a, b) => (Date.parse(a.erstelltAm) - Date.parse(b.erstelltAm)) * (sort === 'asc' ? 1 : -1)
      || a.id.localeCompare(b.id));
}

/** Offene sichtbare Anträge, unabhängig von den Listenfiltern. */
       function openCount(rows, actorId) {
  return visibleRequests(rows, actorId).filter(row => OPEN_STATUS.includes(row.status)).length;
}

// Gespeicherte Daten prüfen
function validDate(value) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value));
}

function validateHistory(row) {
  if (!Array.isArray(row.history) || !row.history.length) throw new Error('Verlauf fehlt.');
  let previous = null;
  let previousAt = row.erstelltAm;
  for (const entry of row.history) {
    const actor = getUser(entry.actorId);
    const initial = previous === null;
    if (!validDate(entry.at) || Date.parse(entry.at) < Date.parse(previousAt)
      || actor.role !== entry.role || typeof entry.reason !== 'string') throw new Error('Ungültiger Verlauf.');
    if (initial && entry.status !== STATUS.ENTWURF) throw new Error('Entwurf als Anfang fehlt.');
    if (!initial && !TRANSITIONS[previous]?.includes(entry.status)) throw new Error('Ungültiger Statusverlauf.');
    const ownerAction = initial || entry.status === STATUS.EINGEREICHT;
    if (ownerAction ? actor.id !== row.ownerId : actor.role !== ROLLEN.DNS) throw new Error('Ungültiger Akteur.');
    if ([STATUS.GENEHMIGT, STATUS.ABGELEHNT].includes(entry.status)
      && (entry.reason.trim().length < 10 || entry.reason.trim().length > 500)) throw new Error('Begründung fehlt.');
    previous = entry.status;
    previousAt = entry.at;
  }
  if (previous !== row.status || Date.parse(previousAt) > Date.parse(row.updatedAt)) throw new Error('Status inkonsistent.');
}

/** Prüft alte ownerlose Entwürfe ohne sie einer Person zuzuweisen. */
       function validateLegacy(rows) {
  if (!Array.isArray(rows)) throw new Error('Liste erwartet.');
  const ids = new Set();
  for (const row of rows) {
    if (!row || !FIELDS.every(key => typeof row[key] === 'string') || typeof row.id !== 'string'
      || !row.id || ids.has(row.id) || !validDate(row.erstelltAm)
      || row.status !== STATUS.ENTWURF || Object.keys(pruefeAntrag(row)).length) throw new Error('Ungültige Altdaten.');
    ids.add(row.id);
  }
  return rows;
}

/** Prüft Beziehungen, eindeutige IDs, Felder, Zeitpunkte und vollständigen Verlauf. */
       function validateRows(rows) {
  if (!Array.isArray(rows)) throw new Error('Liste erwartet.');
  const ids = new Set();
  for (const row of rows) {
    if (!row || typeof row.id !== 'string' || !row.id || ids.has(row.id)
      || getUser(row.ownerId).role !== ROLLEN.ANTRAG || Object.keys(pruefeAntrag(row)).length
      || !Object.values(STATUS).includes(row.status) || !validDate(row.erstelltAm)
      || !validDate(row.updatedAt) || Date.parse(row.updatedAt) < Date.parse(row.erstelltAm)) throw new Error('Ungültiger Datensatz.');
    validateHistory(row);
    ids.add(row.id);
  }
  return rows;
}


// Quelle: js/storage.js
                                                                                        
                                                                                     

/** Lädt v2 oder meldet ausdrücklich nötige Migration; schreibt niemals beim Laden. */
       function loadState(store = localStorage) {
  const text = store.getItem(SPEICHER);
  if (text !== null) {
    const data = JSON.parse(text);
    if (data.version !== 2 || JSON.stringify(data.users) !== JSON.stringify(USERS)) throw new Error('Unbekanntes Datenmodell.');
    return { rows: validateRows(data.requests), migrationRequired: false, legacy: [] };
  }
  const old = store.getItem(LEGACY_SPEICHER);
  const legacy = old === null ? [] : validateLegacy(JSON.parse(old));
  return { rows: [], migrationRequired: legacy.length > 0, legacy };
}

/** Validiert und speichert vor dem Austausch des UI-Zustands. */
       function saveState(rows, store = localStorage) {
  validateRows(rows);
  store.setItem(SPEICHER, JSON.stringify({ version: 2, users: USERS, requests: rows }));
}

/** Explizite Übernahme alter Entwürfe; Originalschlüssel bleibt unberührt. */
       function migrateLegacy(rows, ownerId) {
  if (getUser(ownerId).role !== ROLLEN.ANTRAG) throw new Error('Antragsteller als Eigentümer wählen.');
  return validateLegacy(rows).map(row => ({...row, ownerId, updatedAt: row.erstelltAm,
    history: [historyEntry(ownerId, STATUS.ENTWURF, 'Explizit übernommener Altentwurf', row.erstelltAm)]}));
}

// Freiwillig geladene Beispieldaten
const demoStatuses = [STATUS.ENTWURF, STATUS.EINGEREICHT, STATUS.PRUEFUNG, STATUS.GENEHMIGT, STATUS.ABGELEHNT];

function demoRecord(index) {
  const ownerId = index < 5 ? 'anna' : 'ben';
  const status = demoStatuses[index % 5];
  const erstelltAm = new Date(Date.UTC(2026, 10, index + 1, 9)).toISOString();
  const path = [STATUS.ENTWURF, STATUS.EINGEREICHT, STATUS.PRUEFUNG];
  const steps = path.slice(0, Math.min(index % 5 + 1, 3));
  if ([STATUS.GENEHMIGT, STATUS.ABGELEHNT].includes(status)) steps.push(status);
  const typ = index % 2 ? 'CNAME' : 'A';
  return { id: 'demo-' + (index + 1), ownerId, status,
    art: index % 2 ? ART.AENDERUNG : ART.NEU, name: 'dienst' + (index + 1) + '.example.org', typ,
    alt: index % 2 ? 'bisher.example.org' : '',
    wert: typ === 'A' ? '192.0.2.' + (index + 10) : 'ziel.example.org',
    grund: 'Fiktiver Schulungsantrag für den Beispieldienst ' + (index + 1) + '.',
    erstelltAm, updatedAt: erstelltAm,
    history: steps.map((step, i) => historyEntry(i < 2 ? ownerId : 'sam', step,
      i > 2 ? 'Fiktive Entscheidung nach fachlicher Prüfung.' : 'Fiktiver Prozessschritt', erstelltAm))
  };
}

/** Ergänzt zehn fiktive Beispiele ausdrücklich und idempotent, ohne Überschreiben. */
       function addDemo(rows) {
  const ids = new Set(rows.map(row => row.id));
  return [...rows, ...Array.from({length: 10}, (_, index) => demoRecord(index)).filter(row => !ids.has(row.id))];
}

// Quelle: js/view.js
                                                      
                                                             

const felder = ["art", "name", "typ", "alt", "wert", "grund"];

/** Zeigt eine Rückmeldung ohne HTML aus Benutzereingaben zu interpretieren. */
       function zeigeMeldung(text, fehler = false) {
  const element = document.querySelector("#meldung");
  element.textContent = text;
  element.classList.toggle("error", fehler);
}

/** Passt Eingabefelder an Antragsart und Record-Typ an. */
       function aktualisiereFormular() {
  const aenderung = document.querySelector("#art").value === ART.AENDERUNG;
  const ipv4 = document.querySelector("#typ").value === "A";
  document.querySelector("#altGruppe").hidden = !aenderung;
  document.querySelector("#alt").disabled = !aenderung;
  document.querySelector("#alt").required = aenderung;
  document.querySelector("#wertLabel").textContent = ipv4 ? "Gewünschte IPv4-Adresse" : "Gewünschter Zielhostname";
  document.querySelector("#wert").placeholder = ipv4 ? "192.0.2.10" : "ziel.example.org";
  zeigeFeldfehler({});
}

/** Zeigt feldbezogene Fehler und setzt den Fokus auf das erste ungültige Feld. */
       function zeigeFeldfehler(fehler) {
  for (const feld of felder) {
    document.querySelector("#" + feld + "Fehler").textContent = fehler[feld] || "";
    document.querySelector("#" + feld).setAttribute("aria-invalid", String(Boolean(fehler[feld])));
  }
  const erstes = Object.keys(fehler)[0];
  if (erstes) document.querySelector("#" + erstes).focus();
}

function textElement(tag, text) {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
}

/** Lädt einen bestehenden Entwurf in das Formular. */
       function fuelleFormular(eintrag) {
  for (const feld of felder) document.querySelector("#" + feld).value = eintrag[feld];
  aktualisiereFormular();
  document.querySelector("#formularTitel").textContent = "Entwurf bearbeiten";
  document.querySelector("#speichern").textContent = "Änderungen speichern";
  document.querySelector("#name").focus();
}

/** Setzt ausschliesslich das Formular zurück, nicht die gespeicherten Entwürfe. */
       function leereFormular() {
  document.querySelector("#antragForm").reset();
  document.querySelector("#formularTitel").textContent = "Neuen Entwurf erfassen";
  document.querySelector("#speichern").textContent = "Entwurf speichern";
  aktualisiereFormular();
}

/** Zeigt DNS-Antworten als Text inklusive Record-Typ und TTL in Sekunden. */
       function renderDns(records) {
  const liste = document.querySelector("#lookupErgebnis");
  liste.replaceChildren();
  for (const record of records) {
    const typ = record.type === 1 ? "A" : record.type === 5 ? "CNAME" : String(record.type);
    liste.append(textElement("li", record.name + " · " + typ + " · " + record.data + " · TTL: " + record.TTL + " s"));
  }
}

// Antragskarten und ihre Bedienelemente
function text(tag, value) {
  const node = document.createElement(tag);
  node.textContent = value;
  return node;
}

function button(label, action) {
  const node = text('button', label);
  node.type = 'button';
  node.className = 'secondary';
  node.addEventListener('click', action);
  return node;
}

function appendDecision(card, row, targets, actions) {
  const id = 'decision-' + row.id;
  const label = text('label', 'Entscheidungsbegründung (10–500 Zeichen)');
  label.htmlFor = id;
  const input = document.createElement('textarea');
  input.id = id;
  input.maxLength = 500;
  input.setAttribute('aria-describedby', id + '-error');
  const error = text('p', '');
  error.id = id + '-error';
  error.className = 'field-error';
  card.append(label, input, error);
  for (const target of targets) card.append(button(target, () => {
    const reason = input.value.trim();
    const valid = reason.length >= 10 && reason.length <= 500;
    error.textContent = valid ? '' : 'Bitte 10 bis 500 Zeichen als Entscheidungsbegründung eingeben.';
    input.setAttribute('aria-invalid', String(!valid));
    if (!valid) { input.focus(); return; }
    actions.transition(row.id, target, reason);
  }));
}

function appendActions(card, row, actorId, actions) {
  if (row.status === STATUS.ENTWURF && row.ownerId === actorId && getUser(actorId).role === ROLLEN.ANTRAG) {
    card.append(button('Bearbeiten', () => actions.edit(row.id)), button('Löschen', () => actions.remove(row.id)));
  }
  const targets = allowedTransitions(row, actorId);
  if (row.status === STATUS.PRUEFUNG && targets.length) appendDecision(card, row, targets, actions);
  else for (const target of targets) card.append(button(target === STATUS.EINGEREICHT ? 'Einreichen' : 'Prüfung starten',
    () => actions.transition(row.id, target, '')));
}

function createCard(row, actorId, actions) {
  const card = document.createElement('article');
  card.className = 'entry';
  card.dataset.id = row.id;
  card.append(text('h3', row.name));
  card.append(text('p', (row.art === ART.NEU ? 'Neuanlage' : 'Änderung') + ' · ' + row.typ + ' · ' + row.status));
  card.append(text('p', 'ID: ' + row.id + ' · Eigentümer: ' + getUser(row.ownerId).name));
  if (row.art === ART.AENDERUNG) card.append(text('p', 'Bisher: ' + row.alt));
  card.append(text('p', 'Gewünscht: ' + row.wert), text('p', 'Begründung: ' + row.grund));
  card.append(text('p', 'Erstellt: ' + new Date(row.erstelltAm).toLocaleString('de-CH')));
  const history = document.createElement('details');
  history.append(text('summary', 'Statusverlauf (' + row.history.length + ')'));
  const list = document.createElement('ol');
  for (const entry of row.history) list.append(text('li', new Date(entry.at).toLocaleString('de-CH')
    + ' · ' + entry.status + ' · ' + getUser(entry.actorId).name + ' · ' + entry.role + ' · ' + entry.reason));
  history.append(list);
  card.append(history);
  appendActions(card, row, actorId, actions);
  return card;
}

/** Rendert nur vorab berechtigte/gefilterte Datensätze als sicheren Text. */
       function renderRequests(rows, actorId, actions) {
  const container = document.querySelector('#antraege');
  container.replaceChildren();
  document.querySelector('#anzahl').textContent = 'Angezeigte Anträge: ' + rows.length;
  if (!rows.length) container.append(text('p', 'Keine sichtbaren Anträge für diese Auswahl. Eigenen Entwurf erfassen oder Filter ändern.'));
  for (const row of rows) container.append(createCard(row, actorId, actions));
}

// Quelle: js/dns.js
                                                 
                                                              

/** Fragt öffentliche DNS-Daten ab; liefert Antwortrecords oder eine leere Liste. */
       async function frageDnsAb(name, typ) {
  if (!istDnsName(name) || !TYPEN.includes(typ)) throw new Error("Ungültige DNS-Abfrage.");
  const url = new URL(DNS_API);
  url.searchParams.set("name", normalisiereName(name));
  url.searchParams.set("type", typ);
  url.searchParams.set("edns_client_subnet", "0.0.0.0/0");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const antwort = await fetch(url, { signal: controller.signal, credentials: "omit" });
    if (!antwort.ok) throw new Error("DNS-Dienst meldet HTTP " + antwort.status + ".");
    const daten = await antwort.json();
    if (daten.Status === 3) throw new Error("Der DNS-Name existiert nicht (NXDOMAIN).");
    if (daten.Status !== 0) throw new Error("DNS-Abfrage fehlgeschlagen (Status " + daten.Status + ").");
    if (daten.Answer === undefined) return [];
    if (!Array.isArray(daten.Answer) || !daten.Answer.every(record =>
      typeof record.name === "string" && typeof record.data === "string"
      && Number.isInteger(record.type) && Number.isFinite(record.TTL))) {
      throw new Error("Unerwartetes Antwortformat des DNS-Dienstes.");
    }
    return daten.Answer;
  } catch (fehler) {
    if (fehler.name === "AbortError") throw new Error("Zeitüberschreitung. Bitte erneut versuchen.");
    if (fehler instanceof TypeError) throw new Error("DNS-Dienst nicht erreichbar. Internetverbindung prüfen.");
    throw fehler;
  } finally {
    clearTimeout(timer);
  }
}

// Quelle: js/app.js
                                                                                
                                                                                                                                                                     
                                                                                                                                              
                                          
                                                        

let laeuft = false;

async function starteLookup(event) {
  event.preventDefault();
  if (laeuft) return;
  const feld = document.querySelector("#lookupName");
  const status = document.querySelector("#lookupStatus");
  const fehler = document.querySelector("#lookupFehler");
  renderDns([]);
  status.textContent = "";
  fehler.textContent = "";
  feld.setAttribute("aria-invalid", "false");
  if (!istDnsName(feld.value)) {
    fehler.textContent = "Vollständigen öffentlichen ASCII-Hostnamen eingeben.";
    feld.setAttribute("aria-invalid", "true");
    feld.focus();
    return;
  }
  laeuft = true;
  document.querySelector("#lookupButton").disabled = true;
  status.textContent = "DNS-Abfrage läuft …";
  status.classList.remove("error");
  try {
    const records = await frageDnsAb(feld.value, document.querySelector("#lookupTyp").value);
    renderDns(records);
    status.textContent = records.length ? "Abfrage abgeschlossen. Antwortrecords: " + records.length : "Keine Antwortrecords für diese Abfrage vorhanden.";
  } catch (error) {
    status.textContent = error.message;
    status.classList.add("error");
  } finally {
    laeuft = false;
    document.querySelector("#lookupButton").disabled = false;
  }
}

/** Verbindet das separate Lookup-Formular mit der asynchronen DNS-Abfrage. */
function initialisiereLookup() {
  document.querySelector("#lookupForm").addEventListener("submit", starteLookup);
}

// Antragsformular und Anwendungszustand
let rows = [];
let legacy = [];
let actorId = USERS[0].id;
let editingId = null;
let blocked = false;
let migrationRequired = false;
let busy = false;
const query = selector => document.querySelector(selector);

function refresh() {
  const requester = getUser(actorId).role === ROLLEN.ANTRAG;
  query('#antragFelder').disabled = blocked || migrationRequired || !requester;
  query('#demoButton').disabled = blocked || migrationRequired;
  query('#migrateButton').disabled = blocked || !requester;
  query('#migration').hidden = !migrationRequired;
  query('#roleInfo').textContent = getUser(actorId).role + (requester
    ? ': nur eigene Anträge; nur eigene Entwürfe bearbeiten/löschen.' : ': eingereichte Anträge prüfen; keine fremden Entwürfe.');
  query('#statistik').textContent = 'Offene sichtbare Anträge (ohne Listenfilter): ' + openCount(rows, actorId);
  const filtered = filterRequests(rows, actorId, query('#statusFilter').value, query('#artFilter').value, query('#sortOrder').value);
  renderRequests(filtered, actorId, {edit: editDraft, remove: removeDraft, transition});
}

function resetForm() {
  editingId = null;
  leereFormular();
}

function commit(next, message) {
  if (blocked || migrationRequired) throw new Error('Schreibzugriff gesperrt.');
  saveState(next);
  rows = next;
  refresh();
  zeigeMeldung(message);
  query('#meldung').focus();
}

function editDraft(id) {
  try {
    const row = rows.find(item => item.id === id);
    requireOwnDraft(row, actorId);
    editingId = id;
    fuelleFormular(row);
    zeigeMeldung('Eigener Entwurf geladen; noch nichts verändert.');
  } catch (error) { zeigeMeldung(error.message, true); }
}

function removeDraft(id) {
  if (!window.confirm('Diesen eigenen Entwurf endgültig löschen?')) return;
  try {
    commit(entferneEntwurf(rows, id, actorId), 'Entwurf gelöscht.');
    if (editingId === id) resetForm();
  } catch (error) { zeigeMeldung('Löschen fehlgeschlagen: ' + error.message, true); }
}

function transition(id, target, reason) {
  try {
    commit(changeStatus(rows, id, target, actorId, reason), 'Status gespeichert: ' + target + '. Keine echte DNS-Änderung.');
    if (editingId === id) resetForm();
  } catch (error) { zeigeMeldung('Statuswechsel fehlgeschlagen: ' + error.message, true); }
}

function saveDraft(event) {
  event.preventDefault();
  if (busy || blocked || migrationRequired) return;
  const data = Object.fromEntries(new FormData(query('#antragForm')));
  for (const key of Object.keys(data)) data[key] = data[key].trim();
  data.alt = data.alt || '';
  const errors = pruefeAntrag(data);
  zeigeFeldfehler(errors);
  if (Object.keys(errors).length) { zeigeMeldung('Bitte die markierten Felder prüfen.', true); return; }
  busy = true;
  query('#speichern').disabled = true;
  try {
    commit(bereiteSpeicherungVor(rows, data, editingId, actorId), 'Entwurf gespeichert. Keine echten DNS-Einträge verändert.');
    resetForm();
  } catch (error) { zeigeMeldung('Speichern fehlgeschlagen. Eingaben bleiben erhalten. ' + error.message, true); }
  finally { setTimeout(() => { busy = false; query('#speichern').disabled = false; }, 500); }
}

function migrate() {
  if (blocked || !migrationRequired) return;
  if (!window.confirm('Alle Altentwürfe ausdrücklich ' + getUser(actorId).name + ' zuordnen?')) return;
  try {
    const next = migrateLegacy(legacy, actorId);
    saveState(next);
    rows = next;
    migrationRequired = false;
    refresh();
    zeigeMeldung('Altentwürfe ausdrücklich übernommen. Alter Speicher unverändert.');
  } catch (error) { zeigeMeldung('Übernahme fehlgeschlagen: ' + error.message, true); }
}

function initializeControls() {
  for (const user of USERS) {
    const displayName = user.name.replace(' (fiktiv)', '');
    query('#userSelect').add(new Option(displayName + ' – ' + user.role, user.id));
  }
  for (const status of Object.values(STATUS)) query('#statusFilter').add(new Option(status, status));
  query('#userSelect').addEventListener('change', () => {
    actorId = query('#userSelect').value;
    resetForm();
    refresh();
    zeigeMeldung('Demo-Identität gewechselt: ' + getUser(actorId).name);
  });
  for (const id of ['statusFilter', 'artFilter', 'sortOrder']) query('#' + id).addEventListener('change', () => {
    refresh(); zeigeMeldung('Liste gefiltert und sortiert; Statistik bleibt ungefiltert.');
  });
  query('#demoButton').addEventListener('click', () => {
    try { commit(addDemo(rows), 'Demodaten ergänzt; vorhandene Einträge nicht überschrieben.'); }
    catch (error) { zeigeMeldung('Demodaten fehlgeschlagen: ' + error.message, true); }
  });
  query('#migrateButton').addEventListener('click', migrate);
  query('#antragForm').addEventListener('submit', saveDraft);
  for (const id of ['art', 'typ']) query('#' + id).addEventListener('change', aktualisiereFormular);
  query('#abbrechen').addEventListener('click', () => { resetForm(); zeigeMeldung('Formular zurückgesetzt. Gespeicherte Daten unverändert.'); });
}

function start() {
  initializeControls();
  aktualisiereFormular();
  try {
    const loaded = loadState();
    rows = loaded.rows;
    legacy = loaded.legacy;
    migrationRequired = loaded.migrationRequired;
  } catch (error) {
    blocked = true;
    zeigeMeldung('Speicher nicht lesbar. Schreiben zum Schutz Ihrer Daten gesperrt; nichts überschrieben. ' + error.message, true);
  }
  refresh();
  initialisiereLookup();
}
start();

}
