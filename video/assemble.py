"""Assemble the First Fork demo: webm + narration + caption bar + title/end cards."""
import json, os, subprocess, textwrap
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "video")
W, H = 1280, 800
APP_H = 720
PAPER = (238, 242, 246)
INK = (15, 28, 43)
BLUE = (31, 78, 121)
AMBER = (161, 92, 7)
SOFT = (86, 103, 122)

FB = os.environ.get("FONT_BOLD", "Pretendard-Bold.otf")
FR = os.environ.get("FONT_REGULAR", "Pretendard-Regular.otf")
FS = os.environ.get("FONT_SEMIBOLD", "Pretendard-SemiBold.otf")

tl = json.load(open(f"{OUT}/timeline.json"))
scenes = tl["scenes"]
video = max([os.path.join(f"{OUT}/raw", f) for f in os.listdir(f"{OUT}/raw") if f.endswith(".webm")],
            key=os.path.getmtime)
os.makedirs(f"{OUT}/overlays", exist_ok=True)


def caption_png(text, path, idx):
    bar_h = 80
    img = Image.new("RGBA", (W, bar_h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, W, bar_h], fill=INK + (238,))
    d.rectangle([0, 0, 6, bar_h], fill=AMBER + (255,))
    f = ImageFont.truetype(FS, 26)
    lines = textwrap.wrap(text, width=76)
    y = (bar_h - len(lines) * 32) // 2 + 1
    for line in lines[:2]:
        d.text((34, y), line, font=f, fill=(238, 242, 246, 255))
        y += 32
    d.text((W - 92, bar_h - 26), f"{idx + 1:02d}", font=ImageFont.truetype(FR, 18), fill=(150, 165, 182, 255))
    img.save(path)


def title_png(path):
    img = Image.new("RGBA", (W, H), PAPER + (255,))
    d = ImageDraw.Draw(img)
    for x in range(0, W, 24):
        d.line([(x, 0), (x, H)], fill=(226, 233, 241, 255))
    for y in range(0, H, 24):
        d.line([(0, y), (W, y)], fill=(226, 233, 241, 255))
    # the fork glyph
    d.line([(120, 560), (250, 400)], fill=BLUE + (255,), width=10)
    d.line([(250, 400), (400, 250)], fill=AMBER + (255,), width=10)
    d.line([(250, 400), (410, 560)], fill=AMBER + (255,), width=10)
    d.ellipse([230, 380, 270, 420], fill=AMBER + (255,))
    d.text((430, 280), "FIRST FORK", font=ImageFont.truetype(FB, 96), fill=INK + (255,))
    d.text((434, 400), "the step where the reasoning branched", font=ImageFont.truetype(FR, 34), fill=SOFT + (255,))
    d.text((434, 462), "ConstructEd 2026", font=ImageFont.truetype(FS, 22), fill=BLUE + (255,))
    img.save(path)


def end_png(path):
    img = Image.new("RGBA", (W, APP_H), PAPER + (252,))
    d = ImageDraw.Draw(img)
    d.text((90, 210), "No answer. The next move.", font=ImageFont.truetype(FB, 60), fill=INK + (255,))
    d.text((92, 300), "hadangs516.github.io/first-fork", font=ImageFont.truetype(FS, 34), fill=BLUE + (255,))
    d.text((92, 352), "github.com/hadangs516/first-fork  ·  MIT", font=ImageFont.truetype(FR, 24), fill=SOFT + (255,))
    d.text((92, 410), "Built by Jiyu Han, 16, Pohang, South Korea. No account, no server, no analytics.", font=ImageFont.truetype(FR, 21), fill=SOFT + (255,))
    d.text((92, 442), "AI coding assistants were used and are disclosed in the README.", font=ImageFont.truetype(FR, 21), fill=SOFT + (255,))
    d.rectangle([92, 500, 300, 506], fill=AMBER + (255,))
    img.save(path)


overlays = []
for i, sc in enumerate(scenes):
    p = f"{OUT}/overlays/cap{i}.png"
    caption_png(sc["caption"], p, i)
    overlays.append((p, sc["start"], sc["end"] - 0.15))

title, end = f"{OUT}/overlays/title.png", f"{OUT}/overlays/end.png"
title_png(title); end_png(end)
total, last_end = tl["total"], scenes[-1]["end"]

inputs = ["-i", video]
for sc in scenes:
    inputs += ["-i", f"{OUT}/audio/{sc['id']}.mp3"]

fc = []
for i, sc in enumerate(scenes):
    ms = int(round(sc["start"] * 1000))
    fc.append(f"[{i + 1}:a]adelay={ms}|{ms}[a{i}]")
fc.append("".join(f"[a{i}]" for i in range(len(scenes))) +
          f"amix=inputs={len(scenes)}:normalize=0:dropout_transition=0,apad=pad_dur=4[aout]")

fc.append("[0:v]scale=1280:720,pad=1280:800:0:0:color=0xeef2f6[base]")
v = "[base]"
for i, (p, s, e) in enumerate(overlays):
    inputs += ["-i", p]
    idx = 1 + len(scenes) + i
    fc.append(f"{v}[{idx}:v]overlay=0:720:enable='between(t,{s:.2f},{e:.2f})'[v{i}]")
    v = f"[v{i}]"

inputs += ["-i", title]
tidx = 1 + len(scenes) + len(overlays)
fc.append(f"{v}[{tidx}:v]overlay=0:0:enable='lt(t,3.2)'[vt]")
v = "[vt]"
inputs += ["-i", end]
fc.append(f"{v}[{tidx + 1}:v]overlay=0:0:enable='gte(t,{last_end + 0.2:.2f})'[ve]")
v = "[ve]"
fc.append(f"{v}fade=t=out:st={total - 0.8:.2f}:d=0.8[vfade]")

out = f"{OUT}/firstfork-demo.mp4"
cmd = ["ffmpeg", "-y"] + inputs + ["-filter_complex", ";".join(fc),
       "-map", "[vfade]", "-map", "[aout]",
       "-c:v", "libx264", "-crf", "19", "-preset", "medium", "-pix_fmt", "yuv420p", "-r", "30",
       "-c:a", "aac", "-b:a", "160k", "-ac", "2", "-t", f"{total:.2f}", out]
subprocess.run(cmd, check=True)
print("wrote", out, os.path.getsize(out))
