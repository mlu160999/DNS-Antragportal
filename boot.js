/* HTTP: echte ES-Module. file: generiertes klassisches Bundle derselben Quellen. */
const script = document.createElement('script');
if (location.protocol === 'file:') {
  script.src = './dist/app.bundle.js';
} else {
  script.type = 'module';
  script.src = './js/app.js?v=3';
}
script.addEventListener('error', () => {
  document.querySelector('#meldung').textContent = 'Anwendung konnte nicht geladen werden. Vollständigen Ordner verwenden; Bundle neu bauen, falls es fehlt.';
});
document.head.append(script);
