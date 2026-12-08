export const ART = Object.freeze({ NEU: "neuanlage", AENDERUNG: "aenderung" });
export const TYPEN = Object.freeze(["A", "CNAME"]);
export const STATUS = Object.freeze({ ENTWURF: "Entwurf", EINGEREICHT: "Eingereicht", PRUEFUNG: "In Prüfung", GENEHMIGT: "Genehmigt", ABGELEHNT: "Abgelehnt" });
export const ROLLEN = Object.freeze({ ANTRAG: "Antragsteller/in", DNS: "DNS-Verantwortliche/r" });
export const USERS = Object.freeze([
  Object.freeze({id: "anna", name: "Anna (fiktiv)", role: ROLLEN.ANTRAG}),
  Object.freeze({id: "ben", name: "Ben (fiktiv)", role: ROLLEN.ANTRAG}),
  Object.freeze({id: "sam", name: "Sam (fiktiv)", role: ROLLEN.DNS})
]);
export const TRANSITIONS = Object.freeze({
  [STATUS.ENTWURF]: Object.freeze([STATUS.EINGEREICHT]),
  [STATUS.EINGEREICHT]: Object.freeze([STATUS.PRUEFUNG]),
  [STATUS.PRUEFUNG]: Object.freeze([STATUS.GENEHMIGT, STATUS.ABGELEHNT]),
  [STATUS.GENEHMIGT]: Object.freeze([]), [STATUS.ABGELEHNT]: Object.freeze([])
});
export const OPEN_STATUS = Object.freeze([STATUS.ENTWURF, STATUS.EINGEREICHT, STATUS.PRUEFUNG]);
export const SPEICHER = "dns-antragportal-v2";
export const LEGACY_SPEICHER = "dns-antragportal-entwuerfe-v1";
export const DNS_API = "https://dns.google/resolve";
export const FIELDS = Object.freeze(["art", "name", "typ", "alt", "wert", "grund"]);
