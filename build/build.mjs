#!/usr/bin/env node

// Builds Bootswatch the way Bootstrap 6 builds its own CSS:
// Dart Sass → PostCSS (`--bs-` prefix, Autoprefixer) → Lightning CSS (minify).
//
//   node build/build.mjs [theme…]   build every theme, or only those named
//   node build/build.mjs --docs     compile the docs CSS and copy vendor files
//   node build/build.mjs --watch    rebuild a theme when its Sass changes, and
//                                   serve docs/ on http://localhost:3000

import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import autoprefixer from 'autoprefixer'
import browserslist from 'browserslist'
import { browserslistToTargets, Features, transform } from 'lightningcss'
import postcss from 'postcss'
import prefixCustomProperties from 'postcss-prefix-custom-properties'
import * as sass from 'sass'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST_DIR = path.join(ROOT, 'dist')
const DOCS_DIR = path.join(ROOT, 'docs')
const DOCS_DEST = path.join(DOCS_DIR, '6')
const BUILD_FILE = path.join(ROOT, 'build/scss/build.scss')
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'))

const THEMES = fs.readdirSync(DIST_DIR).filter(name => isTheme(name)).sort()

const targets = browserslistToTargets(browserslist(undefined, { path: ROOT }))

// Bootstrap 6 writes its tokens unprefixed in Sass and adds the `--bs-` prefix
// in PostCSS; do the same so themes match Bootstrap's dist CSS.
const postcssProcessor = postcss([
  prefixCustomProperties({ prefix: 'bs-', ignore: [/^--bs-/] }),
  autoprefixer({ cascade: false })
])

function isTheme(name) {
  const dir = path.join(DIST_DIR, name)
  return fs.existsSync(path.join(dir, '_variables.scss')) && fs.existsSync(path.join(dir, '_bootswatch.scss'))
}

function banner(theme) {
  return `/*!
 * Bootswatch v${pkg.version} (${pkg.homepage})
 * Theme: ${theme}
 * Copyright 2012-${new Date().getFullYear()} ${pkg.author}
 * Licensed under ${pkg.license}
 * Based on Bootstrap
*/
`
}

async function compileCss(file, { style = 'expanded', from } = {}) {
  const { css } = sass.compile(file, { style, loadPaths: [path.join(ROOT, 'node_modules')] })
  const result = await postcssProcessor.process(css, { from: from ?? file, map: false })
  return result.css
}

function minify(css, filename) {
  const { code, map } = transform({
    filename,
    code: Buffer.from(css),
    minify: true,
    sourceMap: true,
    targets,
    // Lowering `light-dark()` would break `data-bs-theme` dark mode.
    exclude: Features.LightDark
  })
  return { code: code.toString(), map: map.toString() }
}

async function buildTheme(theme) {
  const themeDir = path.join(DIST_DIR, theme)
  // build.scss loads `variables` and `bootswatch` relative to itself, so
  // compile a copy placed in the theme folder.
  const entry = path.join(themeDir, 'build.scss')
  fs.writeFileSync(entry, banner(theme) + fs.readFileSync(BUILD_FILE, 'utf8'))

  try {
    const css = await compileCss(entry, { from: path.join(themeDir, 'bootstrap.css') })
    const min = minify(css, 'bootstrap.css')

    fs.writeFileSync(path.join(themeDir, 'bootstrap.css'), css)
    fs.writeFileSync(path.join(themeDir, 'bootstrap.min.css'), `${min.code}\n/*# sourceMappingURL=bootstrap.min.css.map */`)
    fs.writeFileSync(path.join(themeDir, 'bootstrap.min.css.map'), min.map)
  } finally {
    fs.rmSync(entry, { force: true })
  }

  // Publish the theme for the docs site.
  const docsThemeDir = path.join(DOCS_DEST, theme)
  fs.mkdirSync(docsThemeDir, { recursive: true })
  for (const file of fs.readdirSync(themeDir)) {
    if (/\.(css|scss|map)$/.test(file)) {
      fs.copyFileSync(path.join(themeDir, file), path.join(docsThemeDir, file))
    }
  }

  console.log(`✓ ${theme}`)
}

async function buildThemes(names) {
  const unknown = names.filter(name => !THEMES.includes(name))
  if (unknown.length > 0) {
    throw new Error(`Unknown theme: ${unknown.join(', ')}`)
  }

  let failed = 0
  for (const theme of names.length > 0 ? names : THEMES) {
    try {
      await buildTheme(theme) // eslint-disable-line no-await-in-loop
    } catch (error) {
      failed++
      console.error(`✗ ${theme}\n${error.message}\n`)
    }
  }

  if (failed > 0) {
    process.exitCode = 1
  }
}

function copyDir(src, dest, filter = () => true) {
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const from = path.join(src, entry.name)
    const to = path.join(dest, entry.name)
    if (entry.isDirectory()) {
      copyDir(from, to, filter)
    } else if (filter(from)) {
      fs.mkdirSync(dest, { recursive: true })
      fs.copyFileSync(from, to)
    }
  }
}

async function buildDocs() {
  const src = path.join(DOCS_DIR, '_assets/scss/custom.scss')
  const dest = path.join(DOCS_DIR, '_assets/css/custom.min.css')
  fs.writeFileSync(dest, await compileCss(src, { style: 'compressed', from: dest }))
  console.log('✓ docs CSS')

  const modules = path.join(ROOT, 'node_modules')
  const vendor = path.join(DOCS_DIR, '_vendor')
  copyDir(path.join(modules, 'bootstrap-icons/font'), path.join(vendor, 'bootstrap-icons/font'))
  fs.mkdirSync(path.join(vendor, 'prismjs/themes'), { recursive: true })
  fs.copyFileSync(path.join(modules, 'prismjs/prism.js'), path.join(vendor, 'prismjs/prism.js'))
  fs.copyFileSync(path.join(modules, 'prismjs/themes/prism-okaidia.css'), path.join(vendor, 'prismjs/themes/prism-okaidia.css'))
  fs.rmSync(path.join(vendor, 'bootstrap/dist'), { recursive: true, force: true })
  copyDir(path.join(modules, 'bootstrap/dist'), path.join(vendor, 'bootstrap/dist'))
  console.log('✓ docs vendor files')
}

const MIME_TYPES = {
  '.css': 'text/css',
  '.html': 'text/html',
  '.ico': 'image/x-icon',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.map': 'application/json',
  '.png': 'image/png',
  '.scss': 'text/plain',
  '.svg': 'image/svg+xml',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2'
}

function serveDocs(port = 3000) {
  http.createServer((request, response) => {
    const url = decodeURIComponent(new URL(request.url, 'http://localhost').pathname)
    let file = path.join(DOCS_DIR, url)
    if (!file.startsWith(DOCS_DIR)) {
      response.writeHead(403).end()
      return
    }

    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
      file = path.join(file, 'index.html')
    }

    fs.readFile(file, (error, data) => {
      if (error) {
        response.writeHead(404).end('Not found')
        return
      }

      response.writeHead(200, { 'Content-Type': MIME_TYPES[path.extname(file)] ?? 'application/octet-stream' })
      response.end(data)
    })
  }).listen(port, 'localhost', () => console.log(`Serving docs/ on http://localhost:${port}/`))
}

function watchThemes() {
  const pending = new Map()
  fs.watch(DIST_DIR, { recursive: true }, (event, filename) => {
    if (!filename || !/_(variables|bootswatch)\.scss$/.test(filename)) {
      return
    }

    const theme = filename.split(/[/\\]/)[0]
    clearTimeout(pending.get(theme))
    pending.set(theme, setTimeout(() => buildThemes([theme]).catch(error => console.error(error.message)), 100))
  })
  console.log('Watching dist/*/_variables.scss and _bootswatch.scss…')
  serveDocs()
}

const args = process.argv.slice(2)

try {
  if (args.includes('--docs')) {
    await buildDocs()
  } else if (args.includes('--watch')) {
    watchThemes()
  } else {
    await buildThemes(args)
  }
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
