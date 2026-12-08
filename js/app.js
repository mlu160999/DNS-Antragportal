import { loadState, saveState, migrateLegacy, addDemo } from './storage.js?v=3';
import { bereiteSpeicherungVor, entferneEntwurf, getUser, requireOwnDraft, changeStatus, filterRequests, openCount, pruefeAntrag, istDnsName } from './model.js?v=3';
import { aktualisiereFormular, zeigeFeldfehler, zeigeMeldung, fuelleFormular, leereFormular, renderRequests, renderDns } from './view.js?v=3';
import { frageDnsAb } from './dns.js?v=3';
import { USERS, STATUS, ROLLEN } from './config.js?v=3';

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
