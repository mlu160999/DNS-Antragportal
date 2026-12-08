"""Regression: file:// startup, demo, save, full browser restart. Isolated profiles only."""
import json
import os
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'tests/results/final'
OUT.mkdir(parents=True, exist_ok=True)
results = []
def check(name, ok, detail=''):
    results.append({'test': name, 'pass': bool(ok), 'detail': detail})
    assert ok, name + ': ' + str(detail)
with sync_playwright() as p:
    try:
        for channel in ['chrome', 'msedge']:
            profile = tempfile.mkdtemp(prefix='dns-file-test-', dir=os.environ.get('TMPDIR'))
            ctx = p.chromium.launch_persistent_context(profile, channel=channel, headless=True)
            page = ctx.pages[0]
            errors = []
            page.on('pageerror', lambda error: errors.append(str(error)))
            page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
            page.goto((ROOT/'index.html').as_uri())
            page.wait_for_timeout(900)
            check(channel + ' file startup populates identities', page.locator('#userSelect option').count() == 3, errors)
            check(channel + ' clean display names', page.locator('#userSelect option').all_text_contents() == ['Anna – Antragsteller/in', 'Ben – Antragsteller/in', 'Sam – DNS-Verantwortliche/r'])
            page.locator('#demoButton').click()
            def data():
                return page.evaluate("JSON.parse(localStorage.getItem('dns-antragportal-v2'))")
            saved = data()
            print('STORAGE SHAPE', type(saved).__name__)
            rows = saved if isinstance(saved, list) else saved.get('rows', saved.get('requests', []))
            check(channel + ' demo adds ten records', len(rows) == 10, str(saved)[:150])
            page.locator('#demoButton').click()
            check(channel + ' repeated demo keeps ten records', len(data() if isinstance(data(),list) else data().get('rows',data().get('requests',[]))) == 10)
            page.locator('#name').fill('restart.example.org')
            page.locator('#wert').fill('192.0.2.88')
            page.locator('#grund').fill('Fiktiver Test für vollständigen Browserneustart.')
            page.locator('#speichern').click()
            page.wait_for_timeout(600)
            snapshot = page.evaluate("localStorage.getItem('dns-antragportal-v2')")
            check(channel + ' own request saved', 'restart.example.org' in snapshot)
            page.locator('#userSelect').select_option('sam')
            check(channel + ' DNS identity selectable', page.locator('#antragFelder').evaluate('(el) => el.disabled'))
            check(channel + ' no JavaScript or loading errors', not errors, errors)
            ctx.close()
            ctx = p.chromium.launch_persistent_context(profile, channel=channel, headless=True)
            page = ctx.pages[0]
            page.goto((ROOT/'index.html').as_uri())
            page.wait_for_timeout(600)
            check(channel + ' full browser restart preserves all records', page.evaluate("localStorage.getItem('dns-antragportal-v2')") == snapshot)
            check(channel + ' restored own record visible', 'restart.example.org' in page.locator('#antraege').inner_text())
            page.screenshot(path=str(OUT/(channel+'-file-fixed.png')), full_page=True)
            ctx.close()
    finally:
        (OUT/'file-start-results.json').write_text(json.dumps(results, ensure_ascii=False, indent=2),encoding='utf-8')
        print(json.dumps(results, ensure_ascii=True, indent=2))
