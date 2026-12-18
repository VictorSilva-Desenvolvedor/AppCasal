"""Discover buttons, links and inputs on a page, then save a full-page screenshot.

Usage: python element_discovery.py [URL] [OUTPUT_DIR]
  URL defaults to http://localhost:5173; a local .html path is turned into a file:// URL.
  OUTPUT_DIR defaults to the system temp dir.
"""
import sys
import tempfile
from pathlib import Path

from playwright.sync_api import sync_playwright

target = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:5173"
if Path(target).exists():
    target = Path(target).resolve().as_uri()
out_dir = Path(sys.argv[2] if len(sys.argv) > 2 else tempfile.gettempdir())
out_dir.mkdir(parents=True, exist_ok=True)

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    try:
        page = browser.new_page()
        page.goto(target)
        page.wait_for_load_state("networkidle")  # let client-side JS render first

        buttons = page.locator("button").all()
        print(f"Found {len(buttons)} buttons:")
        for i, button in enumerate(buttons):
            text = button.inner_text() if button.is_visible() else "[hidden]"
            print(f"  [{i}] {text}")

        links = page.locator("a[href]").all()
        print(f"\nFound {len(links)} links:")
        for link in links[:5]:  # first 5 keep the output small
            print(f"  - {link.inner_text().strip()} -> {link.get_attribute('href')}")

        inputs = page.locator("input, textarea, select").all()
        print(f"\nFound {len(inputs)} input fields:")
        for field in inputs:
            name = field.get_attribute("name") or field.get_attribute("id") or "[unnamed]"
            print(f"  - {name} ({field.get_attribute('type') or 'text'})")

        shot = out_dir / "page_discovery.png"
        page.screenshot(path=str(shot), full_page=True)
        print(f"\nScreenshot saved to {shot}")
    finally:
        browser.close()
