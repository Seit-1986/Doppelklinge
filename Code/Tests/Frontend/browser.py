"""Run with Python, Playwright and a local Chromium installation."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from shutil import which
from playwright.sync_api import sync_playwright

class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

root = Path(__file__).resolve().parents[3]
server = ThreadingHTTPServer(('127.0.0.1', 0), lambda *args: Handler(*args, directory=root))
Thread(target=server.serve_forever, daemon=True).start()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which('chromium'))
    page = browser.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    page.wait_for_selector('#play')
    page.click('#help')
    page.click('#resume')
    page.click('#play')
    page.wait_for_function("document.fullscreenElement || filling")
    page.click('#full')
    page.wait_for_function("!document.fullscreenElement && !filling")
    page.keyboard.press('Enter')
    for key in ['d', 'ArrowRight', 'w', 'ArrowUp']:
        page.keyboard.down(key)
    page.wait_for_function('game.castle && game.players.every(p=>p.vx>0 && p.y<120)')
    for key in ['d', 'ArrowRight', 'w', 'ArrowUp']:
        page.keyboard.up(key)
    page.keyboard.press('Escape')
    assert page.evaluate('mode') == 'pause'
    page.click('#resume')
    page.evaluate((root/'Code/Tests/Frontend/scenarios.js').read_text().strip().rstrip(';'))
    assert not errors, errors
    print('Browser and game scenarios passed.')
server.shutdown()
