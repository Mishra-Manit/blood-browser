# [![Blood Browser by Context.dev](docs/assets/banner.png)](https://link.context.dev/blood)

<p align="center">
  <b>A whole browser in one 26 MB file.</b><br>
  Built for scraping and automation. Written from scratch in <a href="https://blood-lang.org">Blood</a>. No Chromium inside.
</p>

<p align="center">
  <a href="LICENSE"><img alt="MIT License" src="https://shieldcn.dev/badge/license-MIT.svg?size=xs&amp;variant=secondary"></a>
  <a href="#quickstart"><img alt="Linux and macOS" src="https://shieldcn.dev/badge/platform-Linux_%26_macOS.svg?size=xs&amp;variant=secondary"></a>
  <a href="https://blood-lang.org"><img alt="Written in Blood" src="https://shieldcn.dev/badge/written_in-Blood.svg?size=xs&amp;variant=secondary"></a>
</p>

<p align="center">
  <a href="https://link.context.dev/linkedingh"><picture><source media="(max-width: 500px)" srcset="https://shieldcn.dev/badge/Follow_us_on_LinkedIn-0A66C2.svg?size=xs&amp;fontSize=9.25&amp;font=roboto&amp;padX=3&amp;iconSize=9&amp;gap=2&amp;logoColor=fff&amp;logo=ri:FaLinkedin"><img alt="Follow us on LinkedIn" src="https://shieldcn.dev/badge/Follow_us_on_LinkedIn-0A66C2.svg?size=xs&amp;logoColor=fff&amp;logo=ri:FaLinkedin"></picture></a>
  <a href="https://link.context.dev/xgh"><picture><source media="(max-width: 500px)" srcset="https://shieldcn.dev/badge/Follow_us_on_X-000000.svg?size=xs&amp;fontSize=9.25&amp;font=roboto&amp;padX=3&amp;iconSize=9&amp;gap=2&amp;logoColor=fff&amp;logo=x"><img alt="Follow us on X" src="https://shieldcn.dev/badge/Follow_us_on_X-000000.svg?size=xs&amp;logoColor=fff&amp;logo=x"></picture></a>
  <a href="https://link.context.dev/contextgh"><picture><source media="(max-width: 500px)" srcset="https://shieldcn.dev/badge/Visit_Context.dev-2563EB.svg?size=xs&amp;fontSize=9.25&amp;font=roboto&amp;padX=3&amp;iconSize=9&amp;gap=2&amp;logoColor=fff&amp;logo=data:image/svg%2Bxml;base64%2CPHN2ZyB2aWV3Qm94PSIwIDAgNzcyLjMyIDUzMS4yIj48cGF0aCBmaWxsLXJ1bGU9ImV2ZW5vZGQiIGQ9Ik0yODcuNTYsMEg3NDUuMjZBMjcuMDYsMjcuMDYsMCwwLDEsNzcyLjMyLDI3LjA2VjQ4NC43N0EyNy4wNiwyNy4wNiwwLDAsMSw3NDUuMjYsNTExLjgzSDI4NC41MUEyNC4wMSwyNC4wMSwwLDAsMSwyNjAuNSw0ODcuODJWMjcuMDZBMjcuMDYsMjcuMDYsMCwwLDEsMjg3LjU2LDBaTTI2MC41LDM1OC4yOGExNTMuNTUsMTUzLjU1LDAsMSwwLDMwNy4xLDBhMTUzLjU1LDE1My41NSwwLDEsMCwtMzA3LjEsMFoiLz48Y2lyY2xlIGN4PSIxNTMuNTUiIGN5PSIzNzcuNjQiIHI9IjE1My41NSIvPjwvc3ZnPg%3D%3D"><img alt="Visit Context.dev" src="https://shieldcn.dev/badge/Visit_Context.dev-2563EB.svg?size=xs&amp;logoColor=fff&amp;logo=data:image/svg%2Bxml;base64%2CPHN2ZyB2aWV3Qm94PSIwIDAgNzcyLjMyIDUzMS4yIj48cGF0aCBmaWxsLXJ1bGU9ImV2ZW5vZGQiIGQ9Ik0yODcuNTYsMEg3NDUuMjZBMjcuMDYsMjcuMDYsMCwwLDEsNzcyLjMyLDI3LjA2VjQ4NC43N0EyNy4wNiwyNy4wNiwwLDAsMSw3NDUuMjYsNTExLjgzSDI4NC41MUEyNC4wMSwyNC4wMSwwLDAsMSwyNjAuNSw0ODcuODJWMjcuMDZBMjcuMDYsMjcuMDYsMCwwLDEsMjg3LjU2LDBaTTI2MC41LDM1OC4yOGExNTMuNTUsMTUzLjU1LDAsMSwwLDMwNy4xLDBhMTUzLjU1LDE1My41NSwwLDEsMCwtMzA3LjEsMFoiLz48Y2lyY2xlIGN4PSIxNTMuNTUiIGN5PSIzNzcuNjQiIHI9IjE1My41NSIvPjwvc3ZnPg%3D%3D"></picture></a>
</p>

<p align="center">
  <a href="#quickstart">Quickstart</a> ·
  <a href="#what-its-for">What it's for</a> ·
  <a href="#benchmarks">Benchmarks</a> ·
  <a href="#commands">Commands</a> ·
  <a href="#use-it-with-your-tools">Playwright &amp; friends</a> ·
  <a href="#docs">Docs</a>
</p>

## Quickstart

With Node, there's nothing to install at all:

```sh
npx -y @context-dot-dev/blood-browser@latest html example.com
```

**Windows x64** — Download and review [install.ps1](https://github.com/context-dot-dev/blood-browser/releases/latest/download/install.ps1) from the latest release, then run it from the download directory in x64 PowerShell.

```powershell
.\install.ps1 -AddToPath
blood-browser html example.com
```

The [Windows CLI](docs/WINDOWS.md) requires AVX2. To update, run the installer again.

**Linux and macOS**

```sh
curl -fsSL https://raw.githubusercontent.com/context-dot-dev/blood-browser/main/install.sh | sh
```

**Updates.** New Linux and macOS installs ask before updating in interactive terminals. Type `y` or `yes` to accept, or press Enter to skip. Windows starts with updates off. To opt in to automatic updates, end the installer line above with `sh -s -- --update-mode auto` or add `-UpdateMode auto` on Windows. Use `off` instead to disable updates. [Update options and pins](apps/web/content/docs/install.mdx#update-or-remove).

Open a new terminal. Grab a page's HTML, after its JavaScript has run:

```sh
blood-browser html example.com
```

Take a screenshot:

```sh
blood-browser screenshot example.com -o page.png
```

That's it. No Chrome to download, no drivers, nothing else to install. The shell installer works on Linux (x64 with AVX2, or Arm64 with Armv8.2 dot-product instructions; glibc 2.28 or newer: Ubuntu 20.04, Debian 10, RHEL 8, Amazon Linux 2023) and on Macs with Apple silicon. Armv8.0 and Armv8.1 Arm64 machines, including Raspberry Pi 4, are not supported by the released binary; source builds for those CPUs have not been verified.

Btw, since you're here already, mind dropping a star? [![Star on GitHub](https://img.shields.io/github/stars/context-dot-dev/blood-browser?style=social)](https://github.com/context-dot-dev/blood-browser)

## What it's for

- **Scraping.** Runs the page's JavaScript and hands you the finished HTML, text, links or JSON.
- **Browser automation.** Click, type, log in, check out. Keep your Playwright, Puppeteer or Selenium scripts.
- **Crawling at scale.** A 933-page crawl in 29 MB of memory. Headless Chromium took a whole gigabyte.
- **Screenshots and PDFs.** From launch to picture in 20 milliseconds on a small page.
- **AI agents.** An MCP server is built in, so Claude Code, Codex and Cursor can browse with it.

## Benchmarks

| | Blood Browser | Headless Chromium | |
| --- | ---: | ---: | --- |
| Memory to crawl 933 pages | 29 MB | 1,011 MB | **34x less** |
| Time to crawl 933 pages | 3.8 s | 14.5 s | **3.8x faster** |
| CPU time for that crawl | 1.3 s | 21.2 s | **16x less** |
| 100 runs of a Puppeteer script | 0.58 s | 4.4 s | **7.6x faster** |
| Launch to picture, small page | 20 ms | 144 ms | **7x faster** |
| HTML from 240 real pages | 8.6 pages/s | 4.7 pages/s | **1.8x faster** |
| Size on disk | 26 MB | 273 MB | **10x less** |

<sub>Headless Chromium is `chrome-headless-shell` 151. The crawl and the Puppeteer script are public scripts, used unchanged. The gap is biggest on light pages. On heavy sites it shrinks, and Chrome wins some. <a href="docs/BENCHMARKS.md">Every number, and how to run them yourself</a>.</sub>

For a CLI crawl, if the first link in `#nav` means the links you need are ready,
add `--wait-until load --wait-for "#nav a"` to the `links` command below.
This waits for a matching element after load instead of using the default
`settled` check. If links arrive in batches, wait for a signal that the last
batch is ready, or keep the default.

## Commands

| Goal | Example |
| --- | --- |
| Get the HTML | `blood-browser html example.com` |
| Get clean Markdown | `blood-browser markdown example.com` |
| List the links | `blood-browser links example.com` |
| Pull out just the data you want | `blood-browser extract example.com --spec '{"about":"p"}'` |
| Run JavaScript on the page | `blood-browser eval example.com --script 'document.title'` |
| Take a full-page screenshot | `blood-browser screenshot example.com --full-page -o page.png` |
| Save a PDF | `blood-browser pdf example.com -o page.pdf` |
| Start a server for your scripts | `blood-browser serve` |

`blood-browser --help` lists the command-line options.

Hot JavaScript can use a [native execution tier](docs/JS-JIT.md)
automatically on supported Linux x86-64 hosts. No flags or extra downloads
are needed. Other environments use the interpreter. Set `BLOOD_JS_JIT=0`
to opt out or use `--timings` to see which paths actually ran. On supported
hosts, `BLOOD_JS_JIT=baseline` selects the [experimental compiler](docs/JS-TIERS.md)
instead of the numeric worker for trusted inputs. If explicitly requested
`baseline` or `profile` is unavailable, script-enabled page jobs and servers
that forward the request print `blood-browser: baseline execution unavailable`
and exit 4. Diagnostics, static jobs and tools whose pages force interpreter
mode still work. Page failures can also return 4; check the diagnostic.

## Use it with your tools

| Works with | Run |
| --- | --- |
| **Playwright** | `blood-browser serve --cdp` |
| **Puppeteer** | `blood-browser serve --cdp` |
| **Selenium** | `blood-browser serve --webdriver` |
| **MCP** (Claude Code, Codex, Cursor) | `blood-browser mcp` |
| **Command line** | `blood-browser html example.com` |
| **HTTP**, from any language | `blood-browser serve` |

Start it, then change one line in the script you already have.

**Playwright**

```js
const browser = await chromium.connectOverCDP('http://127.0.0.1:9222');
```

**Puppeteer**

```js
const browser = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222' });
```

**Selenium**

```python
browser = webdriver.Remote('http://127.0.0.1:9222', options=webdriver.ChromeOptions())
```

**MCP**, for Claude Code and Codex (they start it themselves)

```sh
claude mcp add blood-browser -- "$(command -v blood-browser)" mcp
codex mcp add blood-browser -- "$(command -v blood-browser)" mcp
```

In one click: [Cursor](https://cursor.com/en/install-mcp?name=blood-browser&config=eyJjb21tYW5kIjoibnB4IiwiYXJncyI6WyIteSIsIkBjb250ZXh0LWRvdC1kZXYvYmxvb2QtYnJvd3NlckBsYXRlc3QiLCJtY3AiXX0%3D) or [VS Code](https://insiders.vscode.dev/redirect/mcp/install?name=blood-browser&config=%7B%22type%22%3A%22stdio%22%2C%22command%22%3A%22npx%22%2C%22args%22%3A%5B%22-y%22%2C%22%40context-dot-dev/blood-browser%40latest%22%2C%22mcp%22%5D%7D). In Claude Code: `/plugin install blood-browser --marketplace context-dot-dev/blood-browser`. With npx, `-y` approves installing npm's latest on launch. For repeatability replace `@latest` with an exact version like `@0.1.13`. Edit existing npx entries or update the plugin, then restart the MCP server.

**HTTP**

```sh
curl http://127.0.0.1:9222/v1/html -H 'Content-Type: application/json' -d '{"url":"https://example.com"}'
```

<details>
<summary><b>Full example scripts</b></summary>

### Playwright

Save it as `playwright.mjs`, then run `npm install playwright-core` and `node playwright.mjs`.

```js
import { chromium } from 'playwright-core';

const browser = await chromium.connectOverCDP('http://127.0.0.1:9222');
const page = await browser.newPage();
await page.goto('https://example.com');
console.log(await page.title());
await page.screenshot({ path: 'page.png' });
await browser.close();
```

### Puppeteer

Save it as `puppeteer.mjs`, then run `npm install puppeteer-core` and `node puppeteer.mjs`.

```js
import puppeteer from 'puppeteer-core';

const browser = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222' });
const page = await browser.newPage();
await page.goto('https://example.com');
console.log(await page.title());
await page.screenshot({ path: 'page.png' });
await browser.close();
```

### Selenium

Save it as `page.py`, then run `python3 -m venv venv`, `venv/bin/pip install selenium` and `venv/bin/python page.py`.

```python
from selenium import webdriver

browser = webdriver.Remote('http://127.0.0.1:9222', options=webdriver.ChromeOptions())
browser.get('https://example.com')
print(browser.title)
browser.save_screenshot('page.png')
browser.quit()
```

</details>

### Restrict a DevTools server

```sh
blood-browser serve --cdp --allow-origin http://localhost:3000 --allow-origin ws://localhost:3000
```

Repeat `--allow-origin` for each permitted HTTP(S) or WebSocket origin. Scheme and port matter.
This limits page requests and redirects, disables file navigation and downloads, and keeps
explicit file inputs available to the trusted automation client. Leave the option out for
the standard upstream behavior. Keep the DevTools endpoint private. The rule applies to
this browser server only.

### Check file uploads locally

Run `node tests/smoke/uploads.mjs /path/to/blood-browser` from a project with
`@playwright/test` installed. Pass `chromium` instead of the binary path to compare.
The test uses a private loopback server and a temporary 8 MiB file. Timings include
the server checking the received bytes. The multipart case sends two copies.
Direct fetch calls with a File or FormData avoid an intermediate JavaScript stream.
Constructed Requests still expose a readable, cloneable body.
The [profile-guided build](bench/pgo/README.md) exercises both upload paths
and menu interactions at four widths. Use the pinned inputs in
`bench/js/fixtures.lock` and the matching LLVM profiling runtime.

### Matrix screenshots on one Blood server

Use a Playwright connection to the same Blood server as agent-browser. The helper opens
one to four independent contexts, waits for each view's checks, then requests all PNGs
together. It closes only those contexts. It does not copy a logged-in tab. Supply each
view's own Playwright storage state when needed. Run this from your test project with
`@playwright/test` installed, using the endpoint from `agent-browser get cdp-url`.

```js
import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { captureMatrix } from './tools/matrix.mjs';

const browser = await chromium.connectOverCDP(process.env.BLOOD_CDP_URL);
try {
  const widths = [390, 768, 1024, 1440];
  const shots = await captureMatrix(browser, widths.map(width => ({
    url: 'http://localhost:3001/projects',
    viewport: { width, height: 900 },
    async ready(page) {
      await page.getByRole('button', { name: 'New project' }).waitFor({ timeout: 10000 });
    }
  })));
  for (const [i, { png, failedResponses }] of shots.entries()) {
    if (failedResponses.length) throw Error(JSON.stringify(failedResponses));
    await writeFile('projects-' + widths[i] + '.png', png);
  }
} finally {
  await browser.close();
}
```

Navigation waits for DOMContentLoaded. Loopback navigation defaults to 90 seconds.
Other navigation and readiness checks default to 30 seconds. Pass a positive
`timeout` in milliseconds per view to override both. In `ready`, wait for the actual data, images or
interaction result being proved and throw or return false on a wrong account or redirect. A slow unrelated
image need not block the check. Navigation failures, uncaught page errors and failed checks
reject the group. Inspect `failedResponses` for HTTP errors observed through capture.
Each entry gives the status, path without query parameters and the resource timing
initiator when unambiguous. A `link` may be a preload. Verify the actual interaction
and check the server logs before deciding how to handle the failed request.
Results follow input order. Shared accounts can still change the same server data.
Run `node tests/smoke/matrix.mjs "$BLOOD_CDP_URL"` against a dedicated test server.

### Finish a recording

Keep the same agent-browser session, namespace and environment used for recording.
Run `node tools/finish-recording.mjs 'document.querySelector("dialog[open]")?.getBoundingClientRect().width > 0'`
with a predicate for the actual result. Include menu closure if relevant. The helper
waits for finite animations and a stable result over multiple frame intervals, then stops the
recording even on failure. Inspect the last encoded frame before using the clip.

### Linux VM images

After installing fonts, run `tools/prepare-fonts.sh /path/to/blood-browser` once while
building the image, as the browser user with its normal HOME and XDG_CACHE_HOME. Keep
the generated `blood-browser/fonts.idx` under that user's cache root in the image.
Blood validates installed file paths, sizes and modification times on startup. This
avoids scanning every installed font on the first page of each VM. It needs no
network service or recurring job. Running it before every test moves the cost into setup.

### Short video checks on a local test server

This fork includes an opt-in adapter for agent-browser. Ordinary sessions leave it off.
Use Node 22+, FFmpeg and a fresh Blood session. The command must open, exercise and close the session
before it exits. Use the exact origin the page will open.

```sh
node tests/smoke/video.mjs /path/to/blood-browser
node tools/video/run.mjs http://localhost:3001 bash my-local-video-test.sh
```

The first command starts its own Blood server and tests synthetic clips. The second passes an init
script to the command via `AGENT_BROWSER_INIT_SCRIPTS`. As usual, select Blood through the
agent-browser wrapper or set `AGENT_BROWSER_CDP` to the port of a running Blood server.

The adapter overrides video methods in the test page. It reads the actual same-origin file or VOD
segments, pipes their bytes to a loopback FFmpeg helper and displays decoded frames through the
video poster. Call `play()` or `load()` explicitly. Check the pixels with `drawImage(video, ...)`
after a frame callback or seek. Only use trusted local fixtures. One silent clip at a time, up to
10 seconds and 8 MiB, sampled at 6 fps and scaled to fit 320 × 180. Use a fast-start MP4, WebM,
or an unencrypted HLS media playlist with up to 16 MPEG-TS segments.

The silent AudioContext supports clock, gain and media source controls and
PCM16 WAV decoding. This opt-in adapter also decodes short local MP4 and WebM
audio as mono PCM. It never opens a sound device.
This checks player controls and frame changes. Use Chromium for native playback, audio, precise
timing, hls.js, adaptive streaming and production delivery.

## Docker

```sh
docker run --rm --pull=always ghcr.io/context-dot-dev/blood-browser:latest html example.com
docker run --rm --pull=always -p 127.0.0.1:9222:9222 -e BLOOD_BROWSER_TOKEN=secret ghcr.io/context-dot-dev/blood-browser:latest
```

Connect to `ws://127.0.0.1:9222/?token=secret`. Pick your own token, and never open that port to the internet.

These commands pull the latest image before creating a container. Restarting an existing container won't upgrade it: recreate it instead. For repeatable runs replace `:latest` with a published version (no leading v) or use a digest. Use `--pull=never` for cached images. [Compose and local builds](apps/web/content/docs/server.mdx#linux-with-docker).

If you don't supply a token, the container needs a writable temporary directory to save the one it generates.
The startup log shows the file path, not the token itself.

## Good to know

It's early, and it's moving fast. Not there yet:

- **Native audio and video** are unavailable. The [local video adapter](#short-video-checks-on-a-local-test-server) is for tests only.
- **Sites that block bots** will block this one too. It gives its own name and doesn't hide.
- **Very heavy web apps** can be slow.
- **Windows x64** has an experimental [native CLI build](#windows-x64). For the full CLI use WSL or Docker. Intel Macs can use Docker.
- **It hasn't had a security audit.** Don't open pages you don't trust on a machine with secrets.

[What works and what doesn't](docs/SUPPORT.md) · [How close it gets to Chrome](docs/CONFORMANCE.md)

## Docs

[Commands](apps/web/content/docs/cli.mdx) · [HTTP](apps/web/content/docs/http-api.mdx) · [Playwright](apps/web/content/docs/playwright.mdx) · [Puppeteer](apps/web/content/docs/puppeteer.mdx) · [Selenium](apps/web/content/docs/selenium.mdx) · [MCP](apps/web/content/docs/mcp.mdx) · [AI agent](apps/web/content/docs/agent.mdx) · [Scraping guide](apps/web/content/docs/guides/scraping.mdx) · [Servers](apps/web/content/docs/server.mdx) · [Troubleshooting](apps/web/content/docs/about/troubleshooting.mdx)

## Build from source

### Windows x64

The release workflow cross-compiles the Windows executable on Linux with the pinned
Blood compiler, Clang, LLD and MinGW-w64, then tests it on Windows Server 2025.
See [build and test instructions](docs/WINDOWS.md#build-and-test).

The [Windows release](docs/WINDOWS.md) processes multiple URLs sequentially. The worker
pool, servers, MCP, agent and saved scripts still need Unix process support.

### Linux and macOS

<details>
<summary>Four lines and a coffee.</summary>

On Ubuntu 24.04, with 20 GB of memory and swap together:

```sh
sudo apt-get install clang-18 lld-18 curl git ca-certificates fonts-liberation
gh repo clone context-dot-dev/blood-browser && cd blood-browser
./install.sh doctor
./install.sh build
```

On another system, `doctor` names the packages it needs. [How the code is laid out](docs/ARCHITECTURE.md)

</details>

## License

[MIT](LICENSE). Fork it, change it, make it better. Fonts and other third-party files keep [their own terms](THIRD-PARTY.md).

**Why it exists:** we're [Context.dev](https://link.context.dev/blood), and we wanted to see if our web crawler could run faster on far fewer resources. So we built it a browser.

