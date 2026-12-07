#!/usr/bin/env node

// Validates the docs HTML with the Nu Html Checker (vnu.jar, needs Java).

import { spawn } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import vnu from 'vnu-jar'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DOCS_DIR = path.join(ROOT, 'docs')

// Old Bootswatch versions and vendor files are not ours to lint.
const SKIP = new Set(['_vendor', '2', '3', '4'])

function findHtml(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      return dir === DOCS_DIR && SKIP.has(entry.name) ? [] : findHtml(file)
    }

    return entry.name.endsWith('.html') ? [file] : []
  })
}

const args = [
  '-jar', vnu,
  '--asciiquotes',
  '--skip-non-html',
  // The demo pages show every heading level side by side, so they skip levels
  // on purpose. (Older validators bundled with grunt-html didn't check this.)
  '--filterpattern', '(Attribute “autocomplete” is only allowed when the input type is|The heading .* skipping \\d+ heading levels?).*',
  ...findHtml(DOCS_DIR)
]

spawn('java', args, { stdio: 'inherit' }).on('exit', code => {
  process.exitCode = code ?? 1
})
