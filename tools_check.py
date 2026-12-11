import functools, http.server, socketserver, threading, time, sys
from playwright.sync_api import sync_playwright
import os
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); st={"p":0}
def serve():
    h=functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
    socketserver.TCPServer.allow_reuse_address=True
    with socketserver.TCPServer(("127.0.0.1",0),h) as s:
        st["p"]=s.server_address[1]; s.serve_forever()
threading.Thread(target=serve,daemon=True).start(); time.sleep(0.6)
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={"width":1280,"height":900})
    errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: errs.append(m.text) if m.type=="error" else None)
    pg.goto(f"http://127.0.0.1:{st['p']}/index.html", wait_until="networkidle"); pg.wait_for_timeout(900)
    print("PROMPT:", pg.inner_text("#prompt"))
    pg.click("#sample"); pg.wait_for_timeout(600)
    print("RESULT:", pg.inner_text("#result")[:400].replace("\n"," | "))
    print("MAP nodes:", len(pg.query_selector_all(".node")))
    print("ERRS:", errs[:5])
    pg.screenshot(path="work/p340-firstfork/shot-solve.png", full_page=False)
    pg.screenshot(path="work/p340-firstfork/shot-full.png", full_page=True)
    pg.goto(f"http://127.0.0.1:{st['p']}/tests.html", wait_until="networkidle"); pg.wait_for_timeout(1200)
    print("TESTS:", pg.inner_text("#summary").replace("\n"," | "))
    for row in pg.query_selector_all("#cases tbody tr, #units tbody tr"):
        t=row.inner_text().replace("\n"," ")
        if "FAIL" in t: print("  FAIL:", t)
    b.close()
