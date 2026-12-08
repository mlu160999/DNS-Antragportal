import { ART, SPEICHER, LEGACY_SPEICHER, USERS, ROLLEN, STATUS } from './config.js?v=3';
import { validateRows, validateLegacy, getUser, historyEntry } from './model.js?v=3';

/** Lädt v2 oder meldet ausdrücklich nötige Migration; schreibt niemals beim Laden. */
export function loadState(store = localStorage) {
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
export function saveState(rows, store = localStorage) {
  validateRows(rows);
  store.setItem(SPEICHER, JSON.stringify({ version: 2, users: USERS, requests: rows }));
}

/** Explizite Übernahme alter Entwürfe; Originalschlüssel bleibt unberührt. */
export function migrateLegacy(rows, ownerId) {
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
export function addDemo(rows) {
  const ids = new Set(rows.map(row => row.id));
  return [...rows, ...Array.from({length: 10}, (_, index) => demoRecord(index)).filter(row => !ids.has(row.id))];
}
