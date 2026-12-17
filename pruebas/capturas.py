#!/usr/bin/env python3
"""Capturas reales de la aplicación instalada (no del modo demostración).
Uso: python3 pruebas/capturas.py <binario> <WebKitWebDriver> <carpeta_de_salida>
Requiere una sesión gráfica y el paquete webkitgtk-webdriver. Usa un HOME de prueba."""
import base64, json, os, shutil, subprocess, sys, time, urllib.request
binario, driver, out = sys.argv[1:4]
home = '/dev/shm/usuario'
shutil.rmtree(home, ignore_errors=True)
def make(rel, size=0):
    p = f'{home}/{rel}'; os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'wb') as f: f.truncate(size)
for rel, size in [('Documents/Informe anual 2026.odt', 482112), ('Documents/Presupuesto.csv', 2048), ('Documents/Notas de reunión.md', 4096),
                  ('Documents/Contratos/Contrato marco.pdf', 1204224), ('Documents/Plan 2027.txt', 9216),
                  ('Downloads/chromeos-file-explorer_0.3.0_amd64.deb', 3145782), ('Downloads/manual-crostini.pdf', 921600), ('Downloads/respaldo.zip', 9437184),
                  ('Pictures/captura-01.png', 214016), ('Pictures/diagrama.svg', 18432), ('Pictures/vacaciones.jpg', 2411724),
                  ('Projects/chromeos-file-explorer/README.md', 8192), ('Projects/chromeos-file-explorer/package.json', 353)]: make(rel, size)
open(f'{home}/Documents/Notas de reunión.md', 'w').write('# Reunión de equipo\n\n- Revisar el presupuesto 2027\n- Definir fechas de entrega\n- Cerrar contratos pendientes\n')
os.makedirs(f'{home}/.local/share', exist_ok=True)
env = {**os.environ, 'HOME': home, 'XDG_DATA_HOME': home + '/.local/share', 'XDG_CONFIG_HOME': home + '/.config', 'XDG_CACHE_HOME': home + '/.cache', 'TAURI_AUTOMATION': 'true', 'TAURI_WEBVIEW_AUTOMATION': 'true'}
d = subprocess.Popen([driver, '--port=4457'], env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(2)
def req(m, p, b=None):
    r = urllib.request.Request(f'http://127.0.0.1:4457{p}', None if b is None else json.dumps(b).encode(), {'Content-Type': 'application/json'}, method=m)
    with urllib.request.urlopen(r, timeout=90) as x: return json.load(x)['value']
sid = req('POST', '/session', {'capabilities': {'alwaysMatch': {'webkitgtk:browserOptions': {'binary': binario, 'args': []}}}})['sessionId']
js = lambda c: req('POST', f'/session/{sid}/execute/sync', {'script': c, 'args': []})
def go(path): js('document.getElementById("address").value=%s; document.getElementById("addressForm").requestSubmit()' % json.dumps(path)); time.sleep(2.5)
def shot(n): open(f'{out}/{n}.png', 'wb').write(base64.b64decode(req('GET', f'/session/{sid}/screenshot')))
try:
    time.sleep(6); req('POST', f'/session/{sid}/window/rect', {'width': 1280, 'height': 800}); time.sleep(2)
    go(f'{home}/Documents'); shot('explorador-claro')
    js('[...document.querySelectorAll(".file")].find(e=>e.dataset.path.endsWith(".md")).click()'); js('document.getElementById("detailstoggle").click()'); time.sleep(3); shot('explorador-detalles')
    js('document.getElementById("closeDetails").click()'); js('document.getElementById("theme").click()'); time.sleep(1); shot('explorador-oscuro')
    js('document.querySelector("[data-view=icons]").click()'); go(f'{home}/Pictures'); shot('explorador-iconos')
    js('document.querySelector("[data-view=details]").click()'); js('document.getElementById("theme").click()')
    js('document.body.dispatchEvent(new KeyboardEvent("keydown",{key:"F3",bubbles:true}))'); time.sleep(2); go(f'{home}/Downloads'); shot('doble-panel')
finally:
    try: req('DELETE', f'/session/{sid}')
    except Exception: pass
    d.terminate(); d.wait(); shutil.rmtree(home, ignore_errors=True)
