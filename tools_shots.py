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
    b=p.chromium.launch()
    pg=b.new_page(viewport={"width":1200,"height":800}, device_scale_factor=1.5)
    pg.goto(f"http://127.0.0.1:{st['p']}/index.html", wait_until="networkidle"); pg.wait_for_timeout(900)
    pg.click("#sample"); pg.wait_for_timeout(700)
    pg.screenshot(path="work/p340-firstfork/docs/devpost-1-fork.png")
    pg.evaluate("document.querySelector('.map-section').scrollIntoView({block:'start'})"); pg.wait_for_timeout(600)
    pg.evaluate("window.scrollBy(0,-40)"); pg.wait_for_timeout(400)
    pg.screenshot(path="work/p340-firstfork/docs/devpost-2-path.png")
    # incomplete case on another problem
    pg.click("#chips button:nth-child(6)"); pg.wait_for_timeout(300)
    pg.fill("#solution", "x^2 - 4x - 5 >= 0\n(x - 5)(x + 1) >= 0"); pg.click("#diagnose"); pg.wait_for_timeout(500)
    pg.screenshot(path="work/p340-firstfork/docs/devpost-3-incomplete.png")
    # teacher mode
    pg.click("#tab-author"); pg.wait_for_timeout(300); pg.click("#loadTemplate"); pg.wait_for_timeout(300); pg.click("#applyGraph"); pg.click("#authorRun"); pg.wait_for_timeout(500)
    pg.screenshot(path="work/p340-firstfork/docs/devpost-4-teacher.png")
    t=b.new_page(viewport={"width":1100,"height":800}, device_scale_factor=1.5)
    t.goto(f"http://127.0.0.1:{st['p']}/tests.html", wait_until="networkidle"); t.wait_for_timeout(1200)
    t.screenshot(path="work/p340-firstfork/docs/devpost-5-tests.png")
    m=b.new_page(viewport={"width":390,"height":844}, is_mobile=True, device_scale_factor=2)
    m.goto(f"http://127.0.0.1:{st['p']}/index.html", wait_until="networkidle"); m.wait_for_timeout(700)
    m.click("#sample"); m.wait_for_timeout(600)
    m.screenshot(path="work/p340-firstfork/docs/devpost-6-mobile.png")
    print("ok")
    b.close()
