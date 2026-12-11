import functools, http.server, socketserver, threading, time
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
    pg.goto(f"http://127.0.0.1:{st['p']}/index.html", wait_until="networkidle"); pg.wait_for_timeout(700)
    pg.click("#tab-author"); pg.wait_for_timeout(300)
    pg.click("#loadTemplate"); pg.wait_for_timeout(300)
    pg.click("#applyGraph"); pg.wait_for_timeout(300)
    print("STATUS:", pg.inner_text("#graphStatus"))
    pg.click("#authorRun"); pg.wait_for_timeout(400)
    print("AUTHOR RESULT:", pg.inner_text("#authorResult")[:220].replace("\n"," | "))
    pg.screenshot(path="work/p340-firstfork/shot-author.png")
    pg.click("#tab-solve"); pg.wait_for_timeout(200)
    # switch problem and check incomplete path
    pg.click("#chips button:nth-child(6)"); pg.wait_for_timeout(200)
    pg.fill("#solution", "x^2 - 4x - 5 >= 0\n(x - 5)(x + 1) >= 0")
    pg.click("#diagnose"); pg.wait_for_timeout(400)
    print("INCOMPLETE:", pg.inner_text("#result")[:200].replace("\n"," | "))
    m=b.new_page(viewport={"width":390,"height":844}, is_mobile=True, device_scale_factor=2)
    m.goto(f"http://127.0.0.1:{st['p']}/index.html", wait_until="networkidle"); m.wait_for_timeout(700)
    m.screenshot(path="work/p340-firstfork/shot-mobile.png")
    print("ERRS:", errs)
    b.close()
