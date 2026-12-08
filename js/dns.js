import { DNS_API, TYPEN } from "./config.js?v=3";
import { istDnsName, normalisiereName } from "./model.js?v=3";

/** Fragt öffentliche DNS-Daten ab; liefert Antwortrecords oder eine leere Liste. */
export async function frageDnsAb(name, typ) {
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
