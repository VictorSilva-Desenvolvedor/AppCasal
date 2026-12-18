"""Capture browser console messages and page errors while interacting, then save them.

Usage: python console_logging.py [URL] [CLICK_TEXT] [OUTPUT_DIR]
  URL defaults to http://localhost:5173 (a local .html path becomes file://),
  CLICK_TEXT defaults to "Dashboard", OUTPUT_DIR to the system temp dir.
Exit code 1 if any console error or uncaught page exception was seen.
"""
import sys
import tempfile
from pathlib import Path

from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5173"
if Path(url).exists():
    url = Path(url).resolve().as_uri()
click_text = sys.argv[2] if len(sys.argv) > 2 else "Dashboard"
out_dir = Path(sys.argv[3] if len(sys.argv) > 3 else tempfile.gettempdir())
out_dir.mkdir(parents=True, exist_ok=True)

console_logs = []
errors = []

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    try:
        page = browser.new_page(viewport={"width": 1920, "height": 1080})

        def handle_console_message(msg):
            line = f"[{msg.type}] {msg.text}"
            console_logs.append(line)
            print(f"Console: {line}")
            if msg.type == "error":
                errors.append(line)

        def handle_page_error(exc):  # uncaught exceptions never reach "console"
            line = f"[pageerror] {exc}"
            console_logs.append(line)
            errors.append(line)
            print(f"Console: {line}")

        page.on("console", handle_console_message)  # register BEFORE navigating
        page.on("pageerror", handle_page_error)

        page.goto(url)
        page.wait_for_load_state("networkidle")

        page.click(f"text={click_text}")
        page.wait_for_load_state("networkidle")
    finally:
        browser.close()

log_path = out_dir / "console.log"
log_path.write_text("\n".join(console_logs), encoding="utf-8")
print(f"\nCaptured {len(console_logs)} console messages ({len(errors)} errors)")
print(f"Logs saved to: {log_path}")
sys.exit(1 if errors else 0)
