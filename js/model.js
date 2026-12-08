import { ART, TYPEN, STATUS, USERS, ROLLEN, FIELDS, TRANSITIONS, OPEN_STATUS } from './config.js?v=3';

// Eingaben prüfen
/** Vereinheitlicht DNS-Namen für Vergleiche (Kleinschreibung, ohne Schlusspunkt). */
export function normalisiereName(wert) {
  return typeof wert === "string" ? wert.trim().toLowerCase().replace(/\.$/, "") : "";
}

/** Prüft vollständige ASCII-Hostnamen für den begrenzten Umfang dieser Lernversion. */
export function istDnsName(wert) {
  const name = normalisiereName(wert);
  const teile = name.split(".");
  return name.length <= 253 && teile.length >= 2
    && /[a-z]/.test(teile[teile.length - 1])
    && teile.every(teil => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(teil));
}

/** Prüft vier dezimale IPv4-Oktette ohne mehrdeutige führende Nullen. */
export function istIpv4(wert) {
  const teile = wert.split(".");
  return teile.length === 4 && teile.every(teil =>
    /^(0|[1-9][0-9]{0,2})$/.test(teil) && Number(teil) <= 255);
}

/** Liefert Fehler nach Feldname; ein leeres Objekt bedeutet gültige Eingaben. */
export function pruefeAntrag(daten) {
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
export function getUser(id) {
  const user = USERS.find(item => item.id === id);
  if (!user) throw new Error("Unbekannte Identität.");
  return user;
}

/** Prüft Eigentum und Entwurfsstatus auch unabhängig von der Oberfläche. */
export function requireOwnDraft(row, actorId) {
  const user = getUser(actorId);
  if (user.role !== ROLLEN.ANTRAG || !row || row.ownerId !== actorId
    || row.status !== STATUS.ENTWURF) throw new Error("Nur eigene Entwürfe sind bearbeitbar.");
}

/** Erstellt einen Verlaufseintrag mit verknüpftem Benutzer und Rolle. */
export function historyEntry(actorId, status, reason, at = new Date().toISOString()) {
  return { at, actorId, role: getUser(actorId).role, status, reason };
}

/** Bereitet unveränderlich einen validierten eigenen Entwurf vor. */
export function bereiteSpeicherungVor(liste, daten, id, actorId) {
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
export function entferneEntwurf(liste, id, actorId) {
  requireOwnDraft(liste.find(item => item.id === id), actorId);
  return liste.filter(item => item.id !== id);
}

// Statuswechsel, Sichtbarkeit und Auswertung
/** Antragstellende sehen eigene Daten; DNS sieht keine fremden Entwürfe. */
export function visibleRequests(rows, actorId) {
  const user = getUser(actorId);
  return rows.filter(row => user.role === ROLLEN.ANTRAG
    ? row.ownerId === actorId : row.status !== STATUS.ENTWURF);
}

/** Liefert erlaubte Übergänge für genau diesen Benutzer. */
export function allowedTransitions(row, actorId) {
  const user = getUser(actorId);
  if (!visibleRequests([row], actorId).length) return [];
  if (row.status === STATUS.ENTWURF && user.role !== ROLLEN.ANTRAG) return [];
  if (row.status !== STATUS.ENTWURF && user.role !== ROLLEN.DNS) return [];
  return TRANSITIONS[row.status] || [];
}

/** Wechselt nur erlaubte Zustände und protokolliert jede Änderung. */
export function changeStatus(rows, id, target, actorId, reason = '') {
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
export function filterRequests(rows, actorId, status = '', art = '', sort = 'desc') {
  return visibleRequests(rows, actorId)
    .filter(row => (!status || row.status === status) && (!art || row.art === art))
    .sort((a, b) => (Date.parse(a.erstelltAm) - Date.parse(b.erstelltAm)) * (sort === 'asc' ? 1 : -1)
      || a.id.localeCompare(b.id));
}

/** Offene sichtbare Anträge, unabhängig von den Listenfiltern. */
export function openCount(rows, actorId) {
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
export function validateLegacy(rows) {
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
export function validateRows(rows) {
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

