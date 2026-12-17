#!/usr/bin/env python3
"""Prueba de extremo a extremo de la app real con WebKitWebDriver. Uso: e2e.py <binario> <driver> <dir_capturas>"""
import base64, json, os, shutil, subprocess, sys, tempfile, time, urllib.request
binario, driver, shots = sys.argv[1], sys.argv[2], sys.argv[3]
base = tempfile.gettempdir()
home = tempfile.mkdtemp(prefix='e2e-', dir=base)
os.makedirs(f'{home}/Documents/Informes'); os.makedirs(f'{home}/Downloads'); os.makedirs(f'{home}/muchos'); os.makedirs(f'{home}/.local/share')
for i in range(3000): open(f'{home}/muchos/archivo-{i:05d}.txt', 'w').close()
open(f'{home}/muchos/un-nombre-de-archivo-extremadamente-largo-' + 'x'*150 + '.txt', 'w').close()
open(f'{home}/Documents/Notas de reunión.md', 'w').write('# Reunión\n\n- revisar presupuesto\n- <script>window.__pwn=1</script>\n')
open(f'{home}/Documents/Presupuesto.csv', 'w').write('item,monto\narriendo,100\n')
env = {**os.environ, 'HOME': home, 'XDG_DATA_HOME': f'{home}/.local/share', 'XDG_CONFIG_HOME': f'{home}/.config', 'XDG_CACHE_HOME': f'{home}/.cache', 'TAURI_AUTOMATION': 'true', 'TAURI_WEBVIEW_AUTOMATION': 'true'}
d = subprocess.Popen([driver, '--port=4455'], env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(2)
def req(method, path, body=None):
    r = urllib.request.Request(f'http://127.0.0.1:4455{path}', None if body is None else json.dumps(body).encode(), {'Content-Type': 'application/json'}, method=method)
    try:
        with urllib.request.urlopen(r, timeout=90) as x: return json.load(x)['value']
    except urllib.error.HTTPError as e: raise RuntimeError(e.read().decode()[:600])
sid = None; fails = 0
def js(code): return req('POST', f'/session/{sid}/execute/sync', {'script': code, 'args': []})
def inv(cmd, args):
    return req('POST', f'/session/{sid}/execute/async', {'script': 'const [c,a,done]=arguments; window.__TAURI_INTERNALS__.invoke(c,a).then(v=>done({ok:v===undefined?null:v}),e=>done({err:String(e)}));', 'args': [cmd, args]})
def check(cond, msg, detail=''):
    global fails; fails += (not cond); print('PASS' if cond else 'FAIL', msg, detail, flush=True)
def key(k, **mods):
    js('document.body.dispatchEvent(new KeyboardEvent("keydown", Object.assign({key:%s,bubbles:true,cancelable:true}, %s)))' % (json.dumps(k), json.dumps(mods))); time.sleep(1.2)
def go(path):
    js('document.getElementById("address").value=%s; document.getElementById("addressForm").requestSubmit()' % json.dumps(path)); time.sleep(2.5)
def shot(name):
    open(f'{shots}/{name}.png', 'wb').write(base64.b64decode(req('GET', f'/session/{sid}/screenshot')))
try:
    sid = req('POST', '/session', {'capabilities': {'alwaysMatch': {'webkitgtk:browserOptions': {'binary': binario, 'args': []}}}})['sessionId']
    time.sleep(6)
    check(js('return document.querySelectorAll("#places button").length') >= 3, 'la app abre y muestra ubicaciones')
    check(js('return !document.getElementById("meters").hidden'), 'medidores visibles', js('return document.getElementById("meters").innerText'))
    go(f'{home}/muchos')
    check('3001 elementos' in js('return document.getElementById("status").textContent'), 'lista 3.001 archivos')
    n = js('return document.querySelectorAll(".file").length')
    check(0 < n < 150, 'virtualización: pocas filas en el DOM', n)
    g = js('const f=document.querySelector(".files"); return [f.scrollHeight,f.clientHeight,f.scrollWidth,f.clientWidth,f.offsetWidth,f.offsetHeight]')
    check(g[0] > g[1] * 5, 'scroll vertical disponible', g)
    check(g[2] > g[3], 'scroll horizontal disponible con nombres largos', g)
    check(g[4] - g[3] >= 10, 'barra vertical siempre visible (ocupa espacio)', g[4]-g[3])
    check(g[5] - g[1] >= 10, 'barra horizontal siempre visible (ocupa espacio)', g[5]-g[1])
    shot('scroll')
    js('document.querySelector(".files").scrollTop=1e9'); time.sleep(1.5)
    check(js('return document.querySelector(".rows").innerText.includes("un-nombre") || document.querySelector(".rows").innerText.includes("02999")'), 'se llega al último archivo')
    js('document.querySelector(".files").scrollLeft=400'); time.sleep(1)
    check(js('return document.querySelector(".head").scrollLeft > 100'), 'la cabecera acompaña al scroll horizontal')
    link = f'{home}/enlace'; os.symlink(f'{home}/Documents', link)
    r = inv('trash_item', {'path': link + '/'})
    check('err' in r and os.path.isdir(f'{home}/Documents'), 'enlace simbólico con / final no manda la carpeta real a la papelera', r)
    r = inv('list_dir', {'path': '/etc', 'hidden': False}); check('err' in r, 'fuera de las raíces se rechaza', r)
    open(f'{home}/Downloads/Presupuesto.csv', 'w').write('previo')
    r = inv('transfer', {'id': 't1', 'paths': [f'{home}/Documents/Presupuesto.csv'], 'destination': f'{home}/Downloads', 'cut': False, 'conflict': 'rename', 'onProgress': '__CHANNEL__:999'})
    check(r.get('ok', {}).get('done') == 1 and open(f'{home}/Downloads/Presupuesto.csv').read() == 'previo' and os.path.exists(f'{home}/Downloads/Presupuesto (2).csv'), 'copia con conflicto conserva ambos', r)
    r = inv('archive_create', {'id': 'z1', 'paths': [f'{home}/Documents'], 'destination': f'{home}/Downloads', 'name': 'docs.zip'})
    check(os.path.exists(f'{home}/Downloads/docs.zip'), 'crea un ZIP', r)
    r = inv('archive_extract', {'id': 'z2', 'path': f'{home}/Downloads/docs.zip', 'destination': f'{home}/Downloads'})
    check(os.path.exists(f'{home}/Downloads/docs/Documents/Presupuesto.csv'), 'extrae el ZIP', r)
    r = inv('trash_item', {'path': f'{home}/Downloads/docs.zip'})
    check('err' not in r and not os.path.exists(f'{home}/Downloads/docs.zip'), 'envía a la papelera', r)
    l = inv('trash_list', {}).get('ok') or []
    check(any(x['name'] == 'docs.zip' for x in l), 'la papelera lo lista', l)
    if l:
        r = inv('trash_restore', {'id': l[0]['id'], 'destination': None})
        check(os.path.exists(f'{home}/Downloads/docs.zip'), 'restaura a su ubicación original', r)
    go(f'{home}/Documents')
    js('document.querySelector(".files").scrollTop=0')
    js('document.getElementById("detailstoggle").click()'); time.sleep(1)
    js('[...document.querySelectorAll(".file")].find(e=>e.dataset.path.endsWith(".md")).click()'); time.sleep(2.5)
    check(js('return document.querySelector(".textpreview")?.textContent.includes("presupuesto") && !window.__pwn'), 'vista previa de texto, sin ejecutar scripts', js('return [document.getElementById("detailbody").innerText.slice(0,300), document.getElementById("status").textContent, document.querySelector(".rows").innerText.slice(0,300)]'))
    shot('vista-previa')
    js('document.getElementById("closeDetails").click()'); time.sleep(.8)
    js('document.getElementById("search").value="Presupuesto"'); go_ = js('document.getElementById("searchForm").requestSubmit()'); time.sleep(2.5)
    check('resultado' in js('return document.getElementById("notice").textContent'), 'búsqueda desde la interfaz', js('return document.getElementById("notice").textContent'))
    go(home)
    key('F3'); time.sleep(2.5)
    check(js('return document.querySelectorAll(".pane").length') == 2, 'F3 abre el doble panel')
    shot('doble-panel')
    key('F3')
    check(js('return document.querySelectorAll(".pane").length') == 1, 'F3 lo cierra')
    key('k', ctrlKey=True)
    check(js('return document.getElementById("dialog").open && document.getElementById("dialogTitle").textContent') == 'Línea de comandos', 'Ctrl+K abre la línea de comandos')
    shot('linea-de-comandos')
    js('document.getElementById("dialogInput").value="carpeta creada-por-comando"; document.querySelector("#dialogButtons .primary").click()'); time.sleep(3)
    check(os.path.isdir(f'{home}/creada-por-comando'), 'el comando «carpeta» crea la carpeta')
    key('F1')
    check(js('return document.getElementById("dialogTitle").textContent') == 'Cómo se usa', 'F1 abre la ayuda')
    shot('ayuda')
    js('document.querySelector("#dialogButtons button").click()'); time.sleep(.8)
    key('t', ctrlKey=True); time.sleep(1.5)
    check(js('return document.querySelectorAll(".tab").length') == 2, 'Ctrl+T abre una pestaña')
    key('w', ctrlKey=True); key('t', ctrlKey=True, shiftKey=True); time.sleep(1.5)
    check(js('return document.querySelectorAll(".tab").length') == 2, 'Ctrl+W y Ctrl+Mayús+T cierran y reabren')
except Exception as e:
    fails += 1; print('ERROR', repr(e))
finally:
    if sid:
        try: req('DELETE', f'/session/{sid}')
        except Exception: pass
    d.terminate(); d.wait(); shutil.rmtree(home, ignore_errors=True)
print('fallos:', fails)
