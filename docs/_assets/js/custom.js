/* globals Prism:false */

// Keep each example's markup as written, before Bootstrap's plugins (OTP
// inputs, comboboxes, nav overflow, …) add their generated elements, so
// "View source" shows the markup to copy.
const sources = new Map(
  [...document.querySelectorAll('.bs-component')].map(element => [element, element.innerHTML])
);

// Bootstrap 6 ships ES modules only: importing the bundle also sets up its
// data attribute API (menus, drawers, tabs, dialogs, …). It's imported after
// the snapshot above, because the plugins set themselves up on import.
const { Dialog, Popover, Tooltip } = await import('../../_vendor/bootstrap/dist/js/bootstrap.bundle.min.js');

//  Helper functions
function escapeHtml(html) {
  return html.replace(/×/g, '&times;')
             .replace(/«/g, '&laquo;')
             .replace(/»/g, '&raquo;')
             .replace(/←/g, '&larr;')
             .replace(/→/g, '&rarr;');
}

function cleanSource(html) {
  // Escape HTML, split the lines to an Array, remove empty elements
  // and finally remove the last element
  let lines = escapeHtml(html).split('\n').filter(Boolean).slice(0, -1);
  const indentSize = lines[0].length - lines[0].trim().length;
  const re = new RegExp(' {' + indentSize + '}');

  lines = lines.map(line => {
    return re.test(line) ? line.slice(Math.max(0, indentSize)) : line;
  });

  return lines.join('\n');
}

// Add/remove `.navbar-transparent` on scroll; should probably be throttled later
function addNavbarTransparentClass() {
  const navBarElement = document.querySelector('#home > .navbar');

  if (!navBarElement) {
    return;
  }

  window.addEventListener('scroll', () => {
    const scroll = document.documentElement.scrollTop;

    if (scroll > 50) {
      navBarElement.classList.remove('navbar-transparent');
    } else {
      navBarElement.classList.add('navbar-transparent');
    }
  });
}

// Add source dialogs
function addSourceDialogs() {
  const sourceDialogElement = document.getElementById('source-modal');

  if (!sourceDialogElement) {
    return;
  }

  const sourceDialog = Dialog.getOrCreateInstance(sourceDialogElement);

  sourceDialogElement.querySelector('.btn-copy').addEventListener('click', () => {
    if (navigator.clipboard) {
      const code = sourceDialogElement.querySelector('.dialog-body pre').innerText;
      navigator.clipboard.writeText(code);
    }

    sourceDialog.hide();
  });

  document.body.addEventListener('click', event => {
    if (!event.target.matches('.source-button')) {
      return;
    }

    // The snapshot has no source button; cleanSource drops its trailing
    // whitespace line instead.
    const component = event.target.closest('.bs-component');
    let html = sources.get(component) ?? component.innerHTML;

    html = Prism.highlight(cleanSource(html), Prism.languages.html, 'html');

    sourceDialogElement.querySelector('code').innerHTML = html;
    sourceDialog.show();
  }, false);
}

// Switch between light, dark and automatic (system) color modes
function toggleColorModeMenu() {
  const buttons = document.querySelectorAll('[data-bs-theme-value]');

  for (const button of buttons) {
    button.addEventListener('click', () => {
      const mode = button.getAttribute('data-bs-theme-value');

      if (mode === 'auto') {
        document.documentElement.removeAttribute('data-bs-theme');
      } else {
        document.documentElement.setAttribute('data-bs-theme', mode);
      }

      for (const other of buttons) {
        other.setAttribute('aria-pressed', String(other === button));
      }
    });
  }
}

addNavbarTransparentClass();

addSourceDialogs();

toggleColorModeMenu();

// Prevent empty `a` elements or `submit` buttons from navigating away
const targets = document.querySelectorAll('[href="#"], [type="submit"]');

for (const element of targets) {
  element.addEventListener('click', event => {
    event.preventDefault();
  });
}

// Add the "View Source" buttons in each component
const bsComponents = document.querySelectorAll('.bs-component');

for (const element of bsComponents) {
  const button = '<button class="source-button btn-solid theme-primary btn-xs" type="button" tabindex="0" aria-label="View source"><i class="bi bi-code"></i></button>';
  element.insertAdjacentHTML('beforeend', button);
}

// Initialize popovers
for (const popover of document.querySelectorAll('[data-bs-toggle="popover"]')) {
  new Popover(popover); // eslint-disable-line no-new
}

// Initialize tooltips
for (const tooltip of document.querySelectorAll('[data-bs-toggle="tooltip"]')) {
  new Tooltip(tooltip); // eslint-disable-line no-new
}
