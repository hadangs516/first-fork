"""Record the First Fork demo in sync with the narration."""
import functools, http.server, socketserver, threading, time, os, json, subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "video")
PORT = 8112
PADS = {"s1": 6.0, "s2": 7.0, "s3": 4.2, "s4": 6.0}


def dur(path):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                                          "-of", "default=nw=1:nk=1", path]).strip())


def timeline():
    caps = {c["id"]: c["caption"] for c in json.load(open(f"{OUT}/captions.json"))}
    t = 3.2
    scenes = []
    for sid in ["s1", "s2", "s3", "s4"]:
        d = dur(f"{OUT}/audio/{sid}.mp3") + PADS[sid]
        scenes.append({"id": sid, "caption": caps[sid], "start": round(t, 3), "end": round(t + d, 3)})
        t += d
    json.dump({"scenes": scenes, "total": round(t + 3.0, 3)}, open(f"{OUT}/timeline.json", "w"), indent=1)
    return scenes


def serve():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)
    socketserver.TCPServer.allow_reuse_address = True
    with socketserver.TCPServer(("127.0.0.1", PORT), h) as httpd:
        httpd.serve_forever()


def main():
    from playwright.sync_api import sync_playwright
    scenes = timeline()
    os.makedirs(f"{OUT}/raw", exist_ok=True)
    for f in os.listdir(f"{OUT}/raw"):
        if f.endswith(".webm"):
            os.remove(os.path.join(f"{OUT}/raw", f))
    threading.Thread(target=serve, daemon=True).start()
    time.sleep(0.7)

    with sync_playwright() as p:
        b = p.chromium.launch()
        ctx = b.new_context(viewport={"width": 1280, "height": 720}, record_video_dir=f"{OUT}/raw",
                            record_video_size={"width": 1280, "height": 720}, timezone_id="Asia/Seoul",
                            locale="en-US", device_scale_factor=1)
        page = ctx.new_page()
        page.goto(f"http://127.0.0.1:{PORT}/index.html", wait_until="networkidle")
        page.wait_for_timeout(700)
        t0 = time.time()

        def wait_until(t):
            left = t - (time.time() - t0)
            if left > 0:
                page.wait_for_timeout(int(left * 1000))

        def to(sel, off=60, settle=600):
            page.evaluate("""([sel, off]) => { const e=document.querySelector(sel); if(!e) return;
              window.scrollTo({top: e.getBoundingClientRect().top + window.scrollY - off, behavior:'smooth'}); }""", [sel, off])
            page.wait_for_timeout(settle)

        def glide(x1, y1, x2, y2, steps=30, pause=0):
            page.mouse.move(x1, y1)
            page.mouse.move(x2, y2, steps=steps)
            if pause:
                page.wait_for_timeout(pause)

        for sc in scenes:
            wait_until(sc["start"])
            sid = sc["id"]
            if sid == "s1":
                page.mouse.move(640, 300)
                page.wait_for_timeout(1800)
                page.click("#sample")
                page.wait_for_timeout(1200)
                page.click("#diagnose")
                page.wait_for_timeout(1400)
                glide(700, 250, 900, 320, 30, 1200)
                glide(900, 320, 760, 420, 30, 900)
            elif sid == "s2":
                to(".map-section", 50, 1400)
                glide(300, 300, 420, 420, 30, 900)
                glide(420, 420, 380, 540, 30, 900)
                glide(380, 540, 420, 640, 30, 900)
                to("#result", 70, 900)
                glide(900, 300, 700, 380, 30, 1200)
                glide(700, 380, 900, 420, 30, 900)
            elif sid == "s3":
                page.click("#chips button:nth-child(6)")
                page.wait_for_timeout(600)
                page.fill("#solution", "x^2 - 4x - 5 >= 0\n(x - 5)(x + 1) >= 0")
                page.wait_for_timeout(900)
                page.click("#diagnose")
                page.wait_for_timeout(1000)
                glide(720, 260, 900, 330, 30, 900)
                to(".map-section", 50, 700)
                glide(300, 300, 430, 430, 25, 700)
            elif sid == "s4":
                page.click("#tab-author")
                page.wait_for_timeout(900)
                page.click("#loadTemplate")
                page.wait_for_timeout(800)
                page.click("#applyGraph")
                page.wait_for_timeout(700)
                page.click("#authorRun")
                page.wait_for_timeout(1100)
                glide(700, 300, 900, 380, 25, 800)
                page.goto(f"http://127.0.0.1:{PORT}/tests.html", wait_until="networkidle")
                page.wait_for_timeout(1400)
                page.mouse.move(640, 240)
                page.wait_for_timeout(900)
                page.mouse.move(640, 330)

        wait_until(scenes[-1]["end"] + 1.0)
        page.close(); ctx.close(); b.close()
    print("recorded", os.listdir(f"{OUT}/raw"))


if __name__ == "__main__":
    main()
