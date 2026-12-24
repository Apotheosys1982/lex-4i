# Installation · synthetic evaluation only

Use a reviewed clone on a protected host with an encrypted volume. Python 3.12, Node 22.18+ with npm, curl and current Chromium are required to reproduce the candidate checks. Tested with Chrome on macOS arm64. Install Poppler, Tesseract with English trained data, Graphviz and Pango. Use actual Poppler commands on PATH before any convenience wrappers. Set LIBERATION to an absolute directory containing LiberationSerif-Regular.ttf, LiberationSerif-Bold.ttf, LiberationSans-Regular.ttf and LiberationSans-Bold.ttf. See the [stack](docs/proof/stack.json).

```sh
umask 077
uv venv -p 3.12 .venv
source .venv/bin/activate
uv pip install -r requirements.lock
uv pip install --no-deps .
python -m pytest -q
lex-4i run sample_matter --out outputs/new-example
```

On Apple Silicon with Homebrew set DYLD_FALLBACK_LIBRARY_PATH to /opt/homebrew/lib for WeasyPrint if needed. Keep actual matters and all derivatives outside the checkout, Git and shared cloud folders. Example commands below require an unused output path.

```sh
export OUT="$(mktemp -d)"
lex-studio intake examples/synthetic/unknown.pdf --out "$OUT/vault"
lex-studio index "$OUT/vault" --out "$OUT/registry.json"
lex-studio search "$OUT/vault" --term Amount --out "$OUT/quotes.psv"
lex-studio compose examples/synthetic/review.json --out "$OUT/memo.pdf"
lex-studio verify "$OUT/memo.pdf" --out "$OUT/render.json"
```

Authorized builders of the browser and private extension should first read [component terms](DEPENDENCIES.md). The site is usable directly without a development install.

```sh
node tools/dependencies.mjs
npm ci --no-audit --no-fund
npm run build
npm test
node_modules/.bin/vite preview --host 127.0.0.1 --port 4516 --strictPort
```

Deploy only dist to the named sandbox. The generated Netlify policy allows scripts under that canonical site's assets path. Change this policy and rerun browser and network checks for a different hostname. Never publish a directory containing private Gateway code, home state, CLI vaults or historical correspondence. See [private setup](GATEWAY.md).
