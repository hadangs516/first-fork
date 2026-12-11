import asyncio, json, edge_tts

SCENES = [
 ("s1", "Every student gets back a corrected answer. Almost none get back the line where their own reasoning first went wrong. So the same mistake survives to the next test. This is First Fork.",
  "The correction shows the right steps. It never finds the wrong one."),
 ("s2", "Paste your solution, one step per line. The app holds it against a step graph: the valid steps, the moves between them, and the misconceptions that look plausible. It stops at the first line that leaves the path. No answer. One question, aimed exactly at that step.",
  "One question at the first line that leaves the path."),
 ("s3", "If every line is valid but the solution is unfinished, that is a different message. The question extends the path instead of scoring it.",
  "Unfinished is not wrong. The question extends the path."),
 ("s4", "Step graphs are data: the teacher tab validates a graph in JSON and runs the same engine. Thirty-eight assertions check the engine in the browser, and all of them pass. First Fork. No answer, the next move.",
  "38 assertions pass. No answer, the next move."),
]
async def main():
    for sid, text, cap in SCENES:
        await edge_tts.Communicate(text, "en-US-AndrewNeural", rate="+4%").save(f"video/audio/{sid}.mp3")
        print("saved", sid)
asyncio.run(main())
json.dump([{"id": s, "caption": c} for s, t, c in SCENES], open("video/captions.json","w"), ensure_ascii=False, indent=1)
