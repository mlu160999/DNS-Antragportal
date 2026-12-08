"""Read-only application audit in isolated Chrome; creates evidence, not application edits."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
import threading, json, re, hashlib, sys
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
FILE_MODE = '--file' in sys.argv
OUT=ROOT/'docs'/'nachweise'
if FILE_MODE: OUT=OUT/'g4-file'
OUT.mkdir(parents=True,exist_ok=True)
results=[]
def check(name, ok, detail=''):
    results.append({'test':name,'pass':bool(ok),'detail':detail})
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
    browser=p.chromium.launch(channel='chrome',headless=True)
    context=browser.new_context(viewport={'width':1280,'height':950})
    page=context.new_page()
    errors=[]
    page.on('pageerror',lambda error:errors.append(str(error)))
    try:
        page.goto((ROOT/'index.html').as_uri() if FILE_MODE else f'http://127.0.0.1:{server.server_port}/')
        page.wait_for_function("document.querySelector('#userSelect').options.length===3")
        if FILE_MODE:
            check('File classic bundle loaded',page.locator('script[src="./dist/app.bundle.js"]').count()==1)
        else:
            check('HTTP ES module loaded',page.locator('script[type="module"]').count()==1)
        check('One main and h1',page.locator('main').count()==1 and page.locator('h1').count()==1)
        labels=page.evaluate("Array.from(document.querySelectorAll('input,select,textarea')).every(e=>e.labels.length>0)")
        check('Every static input has label',labels)
        # Actual keyboard entry, no fill/click for the request process.
        page.locator('#name').focus()
        page.keyboard.type('audit.example.org')
        page.keyboard.press('Tab')
        page.keyboard.press('Tab')
        page.keyboard.type('192.0.2.42')
        page.keyboard.press('Tab')
        page.keyboard.type('Fiktiver Antrag fuer Audit und Tastaturtest.')
        page.keyboard.press('Tab')
        check('Keyboard reaches submit',page.evaluate("document.activeElement.id==='speichern'"))
        page.keyboard.press('Enter')
        page.wait_for_timeout(600)
        check('Keyboard creates request',page.locator('.entry').count()==1)
        def activate(label):
            node=page.get_by_role('button',name=label,exact=True)
            node.focus()
            page.keyboard.press('Enter')
        activate('Einreichen')
        page.locator('#userSelect').focus()
        page.keyboard.press('End')
        page.keyboard.press('Tab')
        check('Keyboard selects DNS role',page.locator('#userSelect').input_value()=='sam')
        activate('Prüfung starten')
        reason=page.locator('.entry textarea')
        reason.focus()
        page.keyboard.type('Freigabe nach dokumentierter fachlicher Pruefung.')
        page.keyboard.press('Tab')
        check('Decision focus visible',page.evaluate("getComputedStyle(document.activeElement).outlineStyle !== 'none'"))
        page.keyboard.press('Enter')
        check('Keyboard approval', 'Genehmigt' in page.locator('.entry').inner_text())
        page.locator('summary').focus()
        page.keyboard.press('Enter')
        check('History keyboard accessible',page.locator('details').get_attribute('open') is not None)
        check('History contains roles and stages','DNS-Verantwortliche/r' in page.locator('details').inner_text() and 'Eingereicht' in page.locator('details').inner_text())
        page.reload();page.wait_for_selector('.entry')
        check('Approval survives reload','Genehmigt' in page.locator('.entry').inner_text())
        page.locator('#demoButton').click()
        state=page.evaluate("JSON.parse(localStorage.getItem('dns-antragportal-v2'))")
        check('10 demo records plus existing record',len(state['requests'])==11)
        page.locator('#statusFilter').select_option('In Prüfung')
        page.locator('#artFilter').select_option('neuanlage')
        expected=[r for r in state['requests'] if r['ownerId']=='anna' and r['status']=='In Prüfung' and r['art']=='neuanlage']
        check('Combined filters UI',page.locator('.entry').count()==len(expected))
        page.locator('#statusFilter').select_option('');page.locator('#artFilter').select_option('')
        page.locator('#sortOrder').select_option('asc')
        ids=page.locator('.entry').evaluate_all('(els)=>els.map(e=>e.dataset.id)')
        expected=sorted([r for r in state['requests'] if r['ownerId']=='anna'],key=lambda r:(r['erstelltAm'],r['id']))
        check('Ascending date sort',ids==[r['id'] for r in expected])
        count=sum(r['ownerId']=='anna' and r['status'] in ['Entwurf','Eingereicht','In Prüfung'] for r in state['requests'])
        check('Open statistic',page.locator('#statistik').inner_text().endswith(str(count)))
        # Three invalid fields tested together and no additional record.
        page.locator('#name').fill('https://invalid/path')
        page.locator('#wert').fill('999.1.1.1')
        page.locator('#grund').fill('x')
        page.locator('#speichern').click()
        check('Three field errors',all(page.locator('#'+f+'Fehler').inner_text() for f in ['name','wert','grund']))
        check('Invalid form not saved',len(page.evaluate("JSON.parse(localStorage.getItem('dns-antragportal-v2')).requests"))==11)
        for width in [375,768,1280]:
            page.set_viewport_size({'width':width,'height':950})
            check('No page overflow '+str(width),page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
            check('Navigation visible '+str(width),page.locator('nav a').count()==3 and all(n.is_visible() for n in page.locator('nav a').all()))
            page.screenshot(path=str(OUT/f'index-{width}.png'),full_page=True)
        page.set_viewport_size({'width':1280,'height':950})
        page.locator('#lookupName').fill('example.org');page.locator('#lookupButton').click()
        page.wait_for_function("!document.querySelector('#lookupButton').disabled",timeout=20000)
        check('Live DNS fetch',page.locator('#lookupErgebnis li').count()>0,page.locator('#lookupStatus').inner_text())
        page.route('https://dns.google/**',lambda route:route.abort())
        page.locator('#lookupButton').click();page.wait_for_function("!document.querySelector('#lookupButton').disabled")
        check('DNS failure feedback','nicht erreichbar' in page.locator('#lookupStatus').inner_text())
        check('No inline handlers in live DOM',page.evaluate("Array.from(document.querySelectorAll('*')).every(el => Array.from(el.attributes).every(attr => !/^on/i.test(attr.name)))"))
        check('No uncaught own-code errors',not errors,errors)
    finally:
        browser.close();server.shutdown()
        html=(ROOT/'index.html').read_text(encoding='utf-8')
        css=(ROOT/'style.css').read_text(encoding='utf-8')
        sourcefiles=[ROOT/'boot.js',*sorted((ROOT/'js').glob('*.js'))]
        source='\n'.join(f.read_text(encoding='utf-8') for f in sourcefiles)
        bundle=(ROOT/'dist/app.bundle.js').read_text(encoding='utf-8')
        lengths=[]
        for f in sourcefiles:
            lines=f.read_text(encoding='utf-8').splitlines()
            for i,line in enumerate(lines):
                if re.match(r'(export )?(async )?function ',line):
                    end=next(j for j in range(i+1,len(lines)) if lines[j]=='}')
                    lengths.append({'file':f.name,'declaration':line,'lines':end-i+1})
        static={'source_var':len(re.findall(r'\bvar\b',source)), 'bundle_var':len(re.findall(r'\bvar\b',bundle)),
          'inline_style':len(re.findall(r'\bstyle\s*=',html)), 'inline_handlers':len(re.findall(r'\bon\w+\s*=',html)),
          'important':'!important' in css,'unsafe_innerHTML':'innerHTML' in source,
          'max_named_source_function':max(x['lines'] for x in lengths),'functions':lengths,
          'readme_exists':(ROOT/'README.md').exists(),'git_exists':(ROOT/'.git').exists(),
          'source_hashes':{str(f.relative_to(ROOT)):hashlib.sha256(f.read_bytes()).hexdigest() for f in [ROOT/'index.html',ROOT/'style.css',*sourcefiles,ROOT/'dist/app.bundle.js']}}
        output={'browser':results,'static':static}
        (OUT/'audit-results.json').write_text(json.dumps(output,ensure_ascii=False,indent=2),encoding='utf-8')
        print(json.dumps(output,ensure_ascii=True,indent=2))
