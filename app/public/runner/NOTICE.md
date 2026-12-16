# Third-party code in the exercise runner

The browser runner (`/learn/module-*`, "Try it here") ships two third-party projects, copied from npm
at build time by `app/scripts/build-runtime.mjs` (the copies are git-ignored):

- **Playwright** (`injected.js`, from `playwright-core` 1.65.2): Copyright (c) Microsoft Corporation.
  Licensed under the Apache License, Version 2.0: https://www.apache.org/licenses/LICENSE-2.0
  `py/_pg_strings.py` ports selector helpers from Playwright for Python, under the same licence.
- **Pyodide** (`/pyodide/`, 314.0.8): Mozilla Public License 2.0, with CPython under the PSF License.
  https://github.com/pyodide/pyodide

Proving Ground itself is MIT licensed.
