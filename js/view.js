import { ART, STATUS, ROLLEN } from './config.js?v=3';
import { getUser, allowedTransitions } from './model.js?v=3';

const felder = ["art", "name", "typ", "alt", "wert", "grund"];

/** Zeigt eine Rückmeldung ohne HTML aus Benutzereingaben zu interpretieren. */
export function zeigeMeldung(text, fehler = false) {
  const element = document.querySelector("#meldung");
  element.textContent = text;
  element.classList.toggle("error", fehler);
}

/** Passt Eingabefelder an Antragsart und Record-Typ an. */
export function aktualisiereFormular() {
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
export function zeigeFeldfehler(fehler) {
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
export function fuelleFormular(eintrag) {
  for (const feld of felder) document.querySelector("#" + feld).value = eintrag[feld];
  aktualisiereFormular();
  document.querySelector("#formularTitel").textContent = "Entwurf bearbeiten";
  document.querySelector("#speichern").textContent = "Änderungen speichern";
  document.querySelector("#name").focus();
}

/** Setzt ausschliesslich das Formular zurück, nicht die gespeicherten Entwürfe. */
export function leereFormular() {
  document.querySelector("#antragForm").reset();
  document.querySelector("#formularTitel").textContent = "Neuen Entwurf erfassen";
  document.querySelector("#speichern").textContent = "Entwurf speichern";
  aktualisiereFormular();
}

/** Zeigt DNS-Antworten als Text inklusive Record-Typ und TTL in Sekunden. */
export function renderDns(records) {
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
export function renderRequests(rows, actorId, actions) {
  const container = document.querySelector('#antraege');
  container.replaceChildren();
  document.querySelector('#anzahl').textContent = 'Angezeigte Anträge: ' + rows.length;
  if (!rows.length) container.append(text('p', 'Keine sichtbaren Anträge für diese Auswahl. Eigenen Entwurf erfassen oder Filter ändern.'));
  for (const row of rows) container.append(createCard(row, actorId, actions));
}
