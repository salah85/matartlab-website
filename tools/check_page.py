"""Open a page of the site in headless Chrome (Playwright), wait, screenshot, print console errors.

    python3 tools/check_page.py "create.html#celtic" out.png 5 [full] [scroll]

`scroll` scrolls through first, so sections that fade in on scroll are visible."""
# open a page of the local site in headless Chrome, wait, screenshot, print console errors
import os, sys, asyncio, http.server, threading, functools
from playwright.async_api import async_playwright
url, out, wait = sys.argv[1], sys.argv[2], float(sys.argv[3]) if len(sys.argv) > 3 else 3
h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8765), h); threading.Thread(target=srv.serve_forever, daemon=True).start()
http.server.SimpleHTTPRequestHandler.log_message = lambda *a: None
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({"executable_path": os.environ["CHROME"]} if os.environ.get("CHROME") else {}), args=["--no-sandbox"])
        pg = await b.new_page(viewport={"width": 1366, "height": 900})
        errs = []
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("http://127.0.0.1:8765/" + url)
        for w in [float(x) for x in str(wait).split(",")] if "," in str(wait) else [wait]:
            await pg.wait_for_timeout(w * 1000)
        if "scroll" in sys.argv:
            h = await pg.evaluate("document.body.scrollHeight")
            for y in range(0, h, 400):
                await pg.evaluate(f"window.scrollTo(0,{y})"); await pg.wait_for_timeout(150)
            await pg.wait_for_timeout(1500); await pg.evaluate("window.scrollTo(0,0)")
        await pg.screenshot(path=out, full_page="full" in sys.argv)
        print("errors:", errs)
        await b.close()
asyncio.run(main())
