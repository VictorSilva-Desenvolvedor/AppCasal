"""Drive a local HTML file through a file:// URL: screenshot, interact, submit, assert.

Usage: python static_html_automation.py [HTML_FILE] [OUTPUT_DIR]
  HTML_FILE defaults to sample_form.html next to this script.
"""
import sys
import tempfile
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

html = Path(sys.argv[1] if len(sys.argv) > 1 and sys.argv[1] else Path(__file__).with_name("sample_form.html")).resolve()
file_url = html.as_uri()  # correct on Windows too (file:///C:/...), unlike f"file://{path}"
out_dir = Path(sys.argv[2] if len(sys.argv) > 2 else tempfile.gettempdir())
out_dir.mkdir(parents=True, exist_ok=True)

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    try:
        page = browser.new_page(viewport={"width": 1920, "height": 1080})
        page.goto(file_url)
        page.screenshot(path=str(out_dir / "static_page.png"), full_page=True)

        page.click("text=Click Me")
        page.fill("#name", "John Doe")
        page.fill("#email", "john@example.com")
        page.click('button[type="submit"]')

        # Assert on the result instead of sleeping: expect() retries until it passes or times out.
        expect(page.locator("#out")).to_have_text("Thanks, John Doe")
        page.screenshot(path=str(out_dir / "after_submit.png"), full_page=True)
    finally:
        browser.close()

print(f"Static HTML automation completed; screenshots in {out_dir}")
