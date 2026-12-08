import test from 'node:test';
import assert from 'node:assert/strict';
import * as logic from '../js/model.js';
import * as storage from '../js/storage.js';
import { SPEICHER, LEGACY_SPEICHER } from '../js/config.js';
import { istDnsName, istIpv4, pruefeAntrag, bereiteSpeicherungVor, entferneEntwurf, filterRequests, visibleRequests, openCount, validateRows } from '../js/model.js';

// logic.test.js
{
const basis = { art: "neuanlage", name: "host.example.org", typ: "A", alt: "", wert: "192.0.2.10", grund: "Fiktiver Test für das Schulprojekt." };
test("IPv4 rejects out-of-range and ambiguous values", () => {
  assert.equal(istIpv4("192.0.2.10"), true);
  for (const value of ["256.1.1.1", "1.2.3", "01.2.3.4", "1.2.3.-1"]) assert.equal(istIpv4(value), false);
});
test("ASCII hostname validation", () => {
  assert.equal(istDnsName("HOST.example.org."), true);
  for (const value of ["https://example.org", "-host.example.org", "host..org", "localhost"]) assert.equal(istDnsName(value), false);
});
test("Neuanlage needs no previous value", () => assert.deepEqual(pruefeAntrag(basis), {}));
test("Änderung requires valid and different previous value", () => {
  assert.ok(pruefeAntrag({ ...basis, art: "aenderung" }).alt);
  assert.ok(pruefeAntrag({ ...basis, art: "aenderung", alt: basis.wert }).wert);
  assert.deepEqual(pruefeAntrag({ ...basis, art: "aenderung", alt: "192.0.2.9" }), {});
});
test("CNAME rejects self-target and equivalent change", () => {
  assert.ok(pruefeAntrag({ ...basis, typ: "CNAME", wert: "HOST.example.org." }).wert);
  assert.ok(pruefeAntrag({ ...basis, typ: "CNAME", art: "aenderung", alt: "TARGET.example.org.", wert: "target.example.org" }).wert);
});
test("Create/edit preserve ID and do not mutate source", () => {
  const source = [];
  const created = bereiteSpeicherungVor(source, basis, null, "anna");
  assert.equal(source.length, 0);
  assert.equal(created.length, 1);
  const edited = bereiteSpeicherungVor(created, { ...basis, wert: "192.0.2.11" }, created[0].id, "anna");
  assert.equal(edited[0].id, created[0].id);
  assert.equal(edited[0].erstelltAm, created[0].erstelltAm);
  assert.equal(created[0].wert, "192.0.2.10");
  assert.equal(entferneEntwurf(edited, edited[0].id, "anna").length, 0);
});
test("Unknown IDs and non-drafts cannot be changed", () => {
  assert.throws(() => bereiteSpeicherungVor([], basis, "missing", "anna"));
  assert.throws(() => entferneEntwurf([], "missing", "anna"));
  assert.throws(() => entferneEntwurf([{ id: "x", status: "Genehmigt", ownerId: "anna" }], "x", "anna"));
});
}

// workflow.test.js
{
const data = {art:'neuanlage', name:'host.example.org', typ:'A', alt:'', wert:'192.0.2.10', grund:'Fiktive Testbegründung'};
test('owner-bound draft forbids another requester and responsible user', () => {
  const rows = logic.bereiteSpeicherungVor([], data, null, 'anna');
  assert.equal(rows[0].ownerId, 'anna');
  assert.throws(() => logic.bereiteSpeicherungVor(rows, data, rows[0].id, 'ben'));
  assert.throws(() => logic.bereiteSpeicherungVor([], data, null, 'sam'));
});
test('workflow enforces transitions, role, reason and history', async () => {
  const { changeStatus } = await import('../js/model.js');
  let rows = logic.bereiteSpeicherungVor([], data, null, 'anna');
  const id = rows[0].id;
  assert.throws(() => changeStatus(rows,id,'Eingereicht','ben',''));
  assert.throws(() => changeStatus(rows,id,'Genehmigt','sam','Freigabe begründet'));
  rows = changeStatus(rows,id,'Eingereicht','anna','');
  assert.throws(() => changeStatus(rows,id,'In Prüfung','anna',''));
  rows = changeStatus(rows,id,'In Prüfung','sam','');
  assert.throws(() => changeStatus(rows,id,'Genehmigt','sam',''));
  rows = changeStatus(rows,id,'Genehmigt','sam','Fachlich geprüft und korrekt.');
  assert.equal(rows[0].history.length,4);
  assert.equal(rows[0].history.at(-1).role,'DNS-Verantwortliche/r');
  assert.throws(() => changeStatus(rows,id,'Abgelehnt','sam','Nicht zulässig.'));
});
}

// storage.test.js
{
const data = {art:'neuanlage',name:'host.example.org',typ:'A',alt:'',wert:'192.0.2.10',grund:'Fiktiver Testantrag'};
const memory = () => { const map=new Map(); return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)}; };
test('v2 validated roundtrip and explicit ownerless migration', () => {
 const store=memory();
 const rows=bereiteSpeicherungVor([],data,null,'anna');
 storage.saveState(rows,store);
 assert.deepEqual(storage.loadState(store).rows,rows);
 const legacy=memory();
 const old=[{...data,id:'old',status:'Entwurf',erstelltAm:'2026-01-01T00:00:00.000Z'}];
 legacy.setItem(LEGACY_SPEICHER,JSON.stringify(old));
 assert.equal(storage.loadState(legacy).migrationRequired,true);
 assert.equal(storage.loadState(legacy).rows.length,0);
 assert.equal(storage.migrateLegacy(old,'ben')[0].ownerId,'ben');
 assert.throws(()=>storage.migrateLegacy(old,'sam'));
 assert.equal(legacy.getItem(SPEICHER),null);
});
test('malformed, duplicate and invalid ownership are rejected without overwrite', () => {
 const store=memory(); store.setItem(SPEICHER,'{broken');
 assert.throws(()=>storage.loadState(store)); assert.equal(store.getItem(SPEICHER),'{broken');
 const row=bereiteSpeicherungVor([],data,null,'anna')[0];
 for(const rows of [[row,row],[{...row,ownerId:'sam'}],[{...row,status:'unknown'}],[{...row,history:[]}]]) {
  assert.throws(()=>storage.saveState(rows,store));
 }
});
}

// demo.test.js
{
test('explicit demo is idempotent, preserves existing data, and filters statistics scope',async()=>{
 const {addDemo}=await import('../js/storage.js');
 const rows=addDemo([]);
 assert.equal(rows.length,10); validateRows(rows);
 assert.deepEqual(addDemo(rows),rows);
 assert.equal(new Set(rows.map(r=>r.status)).size,5);
 assert.equal(visibleRequests(rows,'anna').length,5);
 assert.equal(visibleRequests(rows,'sam').length,8);
 assert.equal(openCount(rows,'anna'),3); assert.equal(openCount(rows,'sam'),4);
 const filtered=filterRequests(rows,'sam','In Prüfung','aenderung','asc');
 assert.ok(filtered.every(r=>r.status==='In Prüfung'&&r.art==='aenderung'));
 const asc=filterRequests(rows,'sam','','','asc');
 assert.deepEqual(asc.map(r=>r.erstelltAm),asc.map(r=>r.erstelltAm).sort());
 const existing={...rows[0],grund:'Eigene Änderung bleibt bestehen.'};
 assert.equal(addDemo([existing]).find(r=>r.id===existing.id).grund,existing.grund);
});
}
