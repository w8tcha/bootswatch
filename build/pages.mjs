#!/usr/bin/env node

// Generates the theme preview pages, docs/<theme>/index.html, from
// build/html/theme.html. Run with `npm run pages`.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const TEMPLATE = fs.readFileSync(path.join(ROOT, 'build/html/theme.html'), 'utf8')

const THEMES = {
  brite: 'Neobrutalist form',
  cerulean: 'A calm blue sky',
  cosmo: 'An ode to Metro',
  cyborg: 'Jet black and electric blue',
  darkly: 'Flatly in night mode',
  flatly: 'Flat and modern',
  journal: 'Crisp like a new sheet of paper',
  litera: 'The medium is the message',
  lumen: 'Light and shadow',
  lux: 'A touch of class',
  materia: 'Material is the metaphor',
  minty: 'A fresh feel',
  morph: 'A neumorphic layer',
  pulse: 'A trace of purple',
  quartz: 'A glassmorphic layer',
  sandstone: 'A touch of warmth',
  simplex: 'Mini and minimalist',
  sketchy: 'A hand-drawn look for mockups and mirth',
  slate: 'Shades of gunmetal gray',
  solar: 'A spin on Solarized',
  spacelab: 'Silvery and sleek',
  superhero: 'The brave and the blue',
  united: 'Ubuntu orange and unique font',
  vapor: 'A cyberpunk aesthetic',
  versa: 'A salute to Shadcn',
  yeti: 'A friendly foundation',
  zephyr: 'Breezy and beautiful'
}

const COLORS = ['primary', 'secondary', 'success', 'danger', 'warning', 'info', 'accent', 'inverse']

const title = name => name[0].toUpperCase() + name.slice(1)

// Indent every line of a block by `spaces`.
const indent = (html, spaces) => html.split('\n').map(line => (line ? ' '.repeat(spaces) + line : line)).join('\n')

function themeMenu() {
  return [
    '<a class="menu-item" href="../default/">Default</a>',
    '<hr class="menu-divider">',
    ...Object.keys(THEMES).map(name => `<a class="menu-item" href="../${name}/">${title(name)}</a>`)
  ].map(line => ' '.repeat(18) + line).join('\n')
}

function downloads(name) {
  const files = name === 'default' ?
    ['../_vendor/bootstrap/dist/css/bootstrap.css', '../_vendor/bootstrap/dist/css/bootstrap.min.css'] :
    ['bootstrap.css', 'bootstrap.min.css', null, '_variables.scss', '_bootswatch.scss'].map(file => file && `../6/${name}/${file}`)

  return files.map(file => (file ?
    `<a class="menu-item" href="${file}" download>${path.basename(file)}</a>` :
    '<hr class="menu-divider">')).map(line => ' '.repeat(18) + line).join('\n')
}

const MENU = `<div class="menu">
  <h6 class="menu-header">Menu header</h6>
  <a class="menu-item" href="#">Action</a>
  <a class="menu-item" href="#">Another action</a>
  <a class="menu-item" href="#">Something else here</a>
  <hr class="menu-divider">
  <a class="menu-item" href="#">Separated link</a>
</div>`

function navbar(id, classes, colorMode) {
  const theme = colorMode ? ` data-bs-theme="${colorMode}"` : ''
  return `<div class="bs-component">
  <nav class="navbar lg:navbar-expand ${classes}"${theme}>
    <div class="container-fluid">
      <a class="navbar-brand" href="#">Navbar</a>
      <button class="btn-icon navbar-toggler" type="button" data-bs-toggle="drawer" data-bs-target="#${id}" aria-controls="${id}" aria-label="Toggle navigation">
        <span class="navbar-toggler-icon" aria-hidden="true"></span>
      </button>
      <dialog class="drawer drawer-end" id="${id}" aria-labelledby="${id}Label">
        <div class="drawer-header">
          <h5 class="drawer-title" id="${id}Label">Navbar</h5>
          <button type="button" class="btn-close" data-bs-dismiss="drawer" aria-label="Close"></button>
        </div>
        <div class="drawer-body">
          <ul class="nav navbar-nav me-auto">
            <li class="nav-item">
              <a class="nav-link active" aria-current="page" href="#">Home</a>
            </li>
            <li class="nav-item">
              <a class="nav-link" href="#">Features</a>
            </li>
            <li class="nav-item">
              <a class="nav-link" href="#">Pricing</a>
            </li>
            <li class="nav-item">
              <a class="nav-link" href="#">About</a>
            </li>
            <li class="nav-item">
              <button class="nav-link" type="button" data-bs-toggle="menu" aria-expanded="false">Menu <i class="bi bi-chevron-down" aria-hidden="true"></i></button>
${indent(MENU.replace('  <h6 class="menu-header">Menu header</h6>\n', ''), 14)}
            </li>
          </ul>
          <form class="hstack gap-3" role="search">
            <input class="form-control" type="search" placeholder="Search" aria-label="Search">
            <button class="btn-solid theme-secondary" type="submit">Search</button>
          </form>
        </div>
      </dialog>
    </div>
  </nav>
</div>`
}

function navbars() {
  return indent([
    navbar('navbarColor01', 'bg-primary', 'dark'),
    navbar('navbarColor02', 'bg-1', 'dark'),
    navbar('navbarColor03', 'bg-1', 'light'),
    navbar('navbarColor04', 'bg-2')
  ].join('\n\n'), 12)
}

function splitButtons() {
  return indent(['primary', 'success', 'info', 'danger'].map(color => `<div class="btn-group" role="group" aria-label="Button group with nested menu">
  <button type="button" class="btn-solid theme-${color}">${title(color)}</button>
  <button type="button" class="btn-solid theme-${color} menu-toggle-split" data-bs-toggle="menu" aria-expanded="false">
    <i class="bi bi-chevron-down" aria-hidden="true"></i>
    <span class="visually-hidden">Toggle menu</span>
  </button>
  <div class="menu">
    <a class="menu-item" href="#">Menu link</a>
    <a class="menu-item" href="#">Menu link</a>
  </div>
</div>`).join('\n\n'), 14)
}

function emphasis() {
  return COLORS.flatMap(color => [
    `<p class="fg-${color}">.fg-${color}</p>`,
    `<p class="fg-emphasis-${color}">.fg-emphasis-${color}</p>`
  ]).map(line => ' '.repeat(14) + line).join('\n')
}

function tableRows() {
  return indent(COLORS.map(color => `<tr class="theme-${color}">
  <th scope="row">${title(color)}</th>
  <td>Column content</td>
  <td>Column content</td>
  <td>Column content</td>
</tr>`).join('\n'), 18)
}

function pagination() {
  return indent(['', ' pagination-lg', ' pagination-sm'].map(size => `<nav aria-label="Pagination">
  <ul class="pagination${size}">
    <li class="page-item disabled">
      <a class="page-link" aria-disabled="true">&laquo;</a>
    </li>
    <li class="page-item active">
      <a class="page-link" href="#" aria-current="page">1</a>
    </li>
${[2, 3, 4, 5].map(n => `    <li class="page-item">
      <a class="page-link" href="#">${n}</a>
    </li>`).join('\n')}
    <li class="page-item">
      <a class="page-link" href="#">&raquo;</a>
    </li>
  </ul>
</nav>`).join('\n'), 14)
}

function alerts() {
  const messages = [
    ['danger', '<strong>Oh snap!</strong> <a href="#" class="alert-link">Change a few things up</a> and try submitting again.'],
    ['success', '<strong>Well done!</strong> You successfully read <a href="#" class="alert-link">this important alert message</a>.'],
    ['info', '<strong>Heads up!</strong> This <a href="#" class="alert-link">alert needs your attention</a>, but it\'s not super important.'],
    ['primary', '<strong>Oh snap!</strong> <a href="#" class="alert-link">Change a few things up</a> and try submitting again.'],
    ['secondary', '<strong>Well done!</strong> You successfully read <a href="#" class="alert-link">this important alert message</a>.'],
    ['inverse', '<strong>Heads up!</strong> This <a href="#" class="alert-link">alert needs your attention</a>, but it\'s not super important.']
  ]

  return indent(messages.map(([color, message]) => `<div class="lg:col-4">
  <div class="bs-component">
    <div class="alert theme-${color}" role="alert">
      <div>${message}</div>
      <button type="button" class="btn-close ms-auto" data-bs-dismiss="alert" aria-label="Close"></button>
    </div>
  </div>
</div>`).join('\n'), 10)
}

function badges(extra = '') {
  return COLORS.map(color => `<span class="badge${extra} theme-${color}">${title(color)}</span>`)
    .map(line => ' '.repeat(12) + line).join('\n')
}

function listGroupItems() {
  return indent(COLORS.map((color, i) => `<li class="list-group-item theme-${color} d-flex justify-content-between align-items-center">
  ${title(color)} list group item
  <span class="badge theme-primary rounded-pill">${[14, 2, 1, 5, 4, 9, 8, 0][i]}</span>
</li>`).join('\n'), 16)
}

function cards(extra) {
  return indent(COLORS.map(color => `<div class="card${extra} theme-${color} mb-5" style="max-width: 20rem;">
  <div class="card-header">Header</div>
  <div class="card-body">
    <h4 class="card-title">${title(color)} card title</h4>
    <p class="card-text">Some quick example text to build on the card title and make up the bulk of the card's content.</p>
  </div>
</div>`).join('\n'), 14)
}

// One element per theme color, e.g. a button or chip in each color.
function perColor(template, spaces) {
  return COLORS.map(color => ' '.repeat(spaces) + template(color, title(color))).join('\n')
}

const INITIALS = ['AB', 'CD', 'EF', 'GH', 'IJ', 'KL', 'MN', 'OP']

function strengthBars() {
  return indent(['weak', 'fair', 'good', 'strong'].map(level => `<div>
  <small>${title(level)}</small>
  <div class="strength-bar" data-bs-strength="${level}"></div>
</div>`).join('\n'), 16)
}

function overflowItems() {
  const links = ['Home', 'Dashboard', 'Products', 'Services', 'Analytics', 'Reports', 'Settings', 'Help']
  return indent(links.map((link, i) => `<li class="nav-item">
  <a class="nav-link${i === 0 ? ' active" aria-current="page' : ''}" href="#">${link}</a>
</li>`).join('\n'), 18)
}

function render(name) {
  const blocks = {
    title: title(name),
    description: name === 'default' ? 'Basic Bootstrap' : THEMES[name],
    css: name === 'default' ? '../_vendor/bootstrap/dist/css/bootstrap.css' : `../6/${name}/bootstrap.css`,
    themeMenu: themeMenu(),
    downloads: downloads(name),
    navbars: navbars(),
    splitButtons: splitButtons(),
    emphasis: emphasis(),
    tableRows: tableRows(),
    menu: indent(MENU, 18),
    pagination: pagination(),
    alerts: alerts(),
    badges: badges(),
    pillBadges: badges(' rounded-pill'),
    listGroupItems: listGroupItems(),
    textButtons: perColor((color, label) => `<button type="button" class="btn-text theme-${color}">${label}</button>`, 14),
    styledButtons: perColor((color, label) => `<button type="button" class="btn-solid btn-styled theme-${color}">${label}</button>`, 14),
    strengthBars: strengthBars(),
    overflowItems: overflowItems(),
    chips: perColor((color, label) => `<span class="chip theme-${color}">${label}</span>`, 14),
    activeChips: perColor((color, label) => `<span class="chip theme-${color} active">${label}</span>`, 14),
    avatars: COLORS.map((color, i) => ' '.repeat(14) + `<span class="avatar theme-${color}">${INITIALS[i]}</span>`).join('\n'),
    subtleAvatars: COLORS.map((color, i) => ' '.repeat(14) + `<span class="avatar avatar-subtle theme-${color}">${INITIALS[i]}</span>`).join('\n'),
    solidCards: cards(''),
    subtleCards: cards(' card-subtle')
  }

  return TEMPLATE.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    if (!(key in blocks)) {
      throw new Error(`Unknown placeholder ${match}`)
    }

    return blocks[key]
  })
}

for (const name of ['default', ...Object.keys(THEMES)]) {
  const dir = path.join(ROOT, 'docs', name)
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, 'index.html'), render(name))
}

console.log(`✓ ${Object.keys(THEMES).length + 1} theme pages`)
