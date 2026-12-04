"""GHOST SIGNAL — headless playtest (Playwright/Chromium, synthetic keys + mouse).

Plays the real game: title -> chart -> land Vesskar -> drive onto Dune of
Bells and scan it (assert log + DATA + ORE from live state) -> scan the
Glass Flats -> collect crystals to 40 ORE -> Refit Bay -> buy Ion Skids
(assert ORE debited exactly 40) -> chart -> jump to Thale (assert FUEL
debited exactly 14). Then captures the four ?shot= scenes as real renders.
Zero console/page errors allowed across the whole run and all captures.

Run: python3 tools/playtest.py   (serve.ts must be running on :8080)
"""
import json
import math
import os
import sys
import time

from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:8080"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS_DIR = os.path.join(ROOT, "screenshots")

PASS = 0
FAIL = 0


def check(name, ok, detail=""):
    global PASS, FAIL
    if ok:
        PASS += 1
        print(f"PASS {name}")
    else:
        FAIL += 1
        print(f"FAIL {name} {detail}")


def state(page):
    return page.evaluate(
        """() => {
        const g = window.__game;
        const e = g.exp;
        return {
            screen: e.screen,
            fuel: e.fuel, ore: e.ore, data: e.data, hull: e.hull,
            storm: e.storm, vane: e.vane,
            log: e.log.map(x => x.siteName),
            scanned: Object.keys(e.scanned),
            refits: Object.keys(e.refits),
            rover: g.rover ? {x: g.rover.x, y: g.rover.y,
                              vx: g.rover.vx, vy: g.rover.vy,
                              angle: g.rover.angle, scan: g.rover.scan,
                              scanning: g.rover.scanning} : null,
            field: g.field ? {
                sites: g.field.sites.map(s => ({id: s.id, name: s.name, x: s.x, y: s.y})),
                crystals: g.field.crystals.filter(c => !c.taken).map(c => ({x: c.x, y: c.y})),
            } : null,
        };
    }"""
    )


def norm_angle(a):
    while a > math.pi:
        a -= 2 * math.pi
    while a < -math.pi:
        a += 2 * math.pi
    return a


def drive_to(page, tx, ty, settle=False, timeout=45):
    """Autopilot: steer + thrust the rover to (tx, ty) with real keys.

    If settle=True, stop inside the beacon ring and wait for a scan to
    complete (returns True when the log grows). Returns the state dict.
    """
    keys_down = set()
    start = time.time()
    log_len = len(state(page)["log"])
    last_dist = None
    stuck_since = time.time()
    while time.time() - start < timeout:
        s = state(page)
        if s["screen"] != "surface" or not s["rover"]:
            return s
        r = s["rover"]
        dist = math.hypot(tx - r["x"], ty - r["y"])
        speed = math.hypot(r["vx"], r["vy"])
        if settle and dist < 55 and speed < 40:
            # Inside the ring and slow: release everything, let the scan fill.
            for k in list(keys_down):
                page.keyboard.up(k)
            keys_down.clear()
            if len(s["log"]) > log_len:
                return s
            if r["scanning"]:
                time.sleep(0.2)
                continue
        if last_dist is not None and dist > last_dist + 4:
            stuck_since = time.time()
        if dist < (last_dist if last_dist is not None else 1e9) - 1:
            stuck_since = time.time()
        last_dist = dist
        want = math.atan2(ty - r["y"], tx - r["x"])
        diff = norm_angle(want - r["angle"])
        # Steering.
        if diff > 0.25:
            want_keys = {"ArrowRight"}
        elif diff < -0.25:
            want_keys = {"ArrowLeft"}
        else:
            want_keys = set()
        # Thrust: forward when roughly aligned and far; reverse if stuck.
        # Near the target, creep: only thrust while slow, so the rover can
        # actually stop on a small target instead of overshooting it.
        if time.time() - stuck_since > 6 and dist > 90:
            want_keys.add("ArrowDown")
        elif dist > 70 and abs(diff) < 1.0:
            want_keys.add("ArrowUp")
        elif dist <= 70 and abs(diff) < 0.6 and speed < 45:
            want_keys.add("ArrowUp")
        for k in list(keys_down - want_keys):
            page.keyboard.up(k)
            keys_down.discard(k)
        for k in want_keys - keys_down:
            page.keyboard.down(k)
            keys_down.add(k)
        if settle and len(s["log"]) > log_len:
            break
        time.sleep(0.12)
    for k in list(keys_down):
        page.keyboard.up(k)
    return state(page)


def main():
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        page = browser.new_page(viewport={"width": 1280, "height": 800})
        page.on("console", lambda m: errors.append(f"console.{m.type}: {m.text}") if m.type in ("error", "warning") else None)
        page.on("pageerror", lambda e: errors.append(f"pageerror: {e}"))
        page.on("requestfailed", lambda r: errors.append(f"requestfailed: {r.url}"))

        page.goto(BASE + "/index.html")
        page.wait_for_timeout(600)
        s = state(page)
        check("title screen shows", s["screen"] == "title", s["screen"])

        page.keyboard.press("Enter")
        page.wait_for_timeout(400)
        s = state(page)
        check("Enter reaches the chart", s["screen"] == "chart", s["screen"])
        check("start fuel 100", s["fuel"] == 100, str(s["fuel"]))

        # Land on Vesskar (chart node at 210,300), then JUMP button.
        page.mouse.click(210, 300)
        page.wait_for_timeout(200)
        page.mouse.click(1106, 498)
        page.wait_for_timeout(400)
        s = state(page)
        check("jump lands on Vesskar surface", s["screen"] == "surface", s["screen"])
        check("FUEL debited exactly 11 for Vesskar", s["fuel"] == 89, str(s["fuel"]))

        # Drive onto Dune of Bells and scan it.
        s = state(page)
        site = next(x for x in s["field"]["sites"] if x["id"] == "dune-bells")
        data_before, ore_before = s["data"], s["ore"]
        s = drive_to(page, site["x"], site["y"], settle=True, timeout=60)
        check("Dune of Bells scanned into the log", "Dune of Bells" in s["log"], str(s["log"]))
        check("DATA +12 from Dune of Bells", s["data"] == data_before + 12, f'{data_before} -> {s["data"]}')
        check("ORE grew from the find", s["ore"] >= ore_before + 14, f'{ore_before} -> {s["ore"]}')

        # Scan the Glass Flats too.
        s = state(page)
        site = next(x for x in s["field"]["sites"] if x["id"] == "glass-flats")
        s = drive_to(page, site["x"], site["y"], settle=True, timeout=60)
        check("Glass Flats scanned", "The Glass Flats" in s["log"], str(s["log"]))
        check("2 sites in the log", len(s["log"]) == 2, str(s["log"]))

        # Collect crystals until 40 ORE for the Ion Skids.
        for _ in range(14):
            s = state(page)
            if s["ore"] >= 40:
                break
            if not s["field"]["crystals"]:
                break
            c = min(s["field"]["crystals"], key=lambda c: math.hypot(c["x"] - s["rover"]["x"], c["y"] - s["rover"]["y"]))
            s = drive_to(page, c["x"], c["y"], timeout=25)
        s = state(page)
        check("40 ORE collected for a refit", s["ore"] >= 40, str(s["ore"]))

        # Refit Bay: buy Ion Skids (40 ORE), exact debit.
        page.keyboard.press("KeyR")
        page.wait_for_timeout(400)
        s = state(page)
        check("R opens the Refit Bay", s["screen"] == "refit", s["screen"])
        ore_before = s["ore"]
        page.mouse.click(275, 319)  # Ion Skids card (Drive tier 1)
        page.wait_for_timeout(300)
        s = state(page)
        check("Ion Skids fitted", "ion-skids" in s["refits"], str(s["refits"]))
        check("ORE debited exactly 40", s["ore"] == ore_before - 40, f'{ore_before} -> {s["ore"]}')

        # Back to chart, jump to Thale (14 FUEL).
        page.keyboard.press("Escape")
        page.wait_for_timeout(300)
        s = state(page)
        check("Esc returns to the chart", s["screen"] == "chart", s["screen"])
        page.mouse.click(330, 470)  # Thale node
        page.wait_for_timeout(200)
        fuel_before = state(page)["fuel"]
        page.mouse.click(1106, 498)  # JUMP
        page.wait_for_timeout(400)
        s = state(page)
        check("jump lands on Thale surface", s["screen"] == "surface", s["screen"])
        check("FUEL debited exactly 14 for Thale", s["fuel"] == fuel_before - 14, f'{fuel_before} -> {s["fuel"]}')

        # ---- Screenshots: four real renders of the game's own code ----
        shots = json.load(open(os.path.join(ROOT, "shots.json")))
        for shot in shots:
            p2 = browser.new_page(viewport={"width": 1280, "height": 800})
            p2.on("console", lambda m: errors.append(f"shot console.{m.type}: {m.text}") if m.type == "error" else None)
            p2.on("pageerror", lambda e: errors.append(f"shot pageerror: {e}"))
            p2.goto(BASE + "/index.html" + shot["query"])
            p2.wait_for_timeout(900)
            out = os.path.join(SHOTS_DIR, shot["name"])
            p2.screenshot(path=out, type="jpeg", quality=82)
            p2.close()
            size = os.path.getsize(out)
            check(f'screenshot {shot["name"]} <= 256 KiB', size <= 262144, f"{size} B")
        browser.close()

    check("zero console/page/request errors", len(errors) == 0, "; ".join(errors[:5]))
    print(f"\n{PASS} passed, {FAIL} failed")
    sys.exit(1 if FAIL else 0)


if __name__ == "__main__":
    main()
