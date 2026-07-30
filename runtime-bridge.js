(() => {
  let parentOrigin = '*';
  try { if (document.referrer) parentOrigin = new URL(document.referrer).origin; } catch { /* use wildcard fallback */ }
  const send = (message) => parent.postMessage({ __coweb: true, ...message }, parentOrigin);

  window.addEventListener('error', (event) => {
    send({
      type: 'error',
      message: event.message,
      source: event.filename,
      line: event.lineno,
      col: event.colno,
      stack: event.error && event.error.stack,
    });
  });
  window.addEventListener('unhandledrejection', (event) => {
    send({ type: 'error', message: `Unhandled promise rejection: ${event.reason?.message || event.reason || 'unknown'}` });
  });

  const originalError = console.error;
  console.error = (...args) => {
    send({ type: 'console', message: args.map(String).join(' ') });
    originalError.apply(console, args);
  };

  let picking = false;
  let hovered = null;
  let previousOutline = '';

  function clearOutline() {
    if (!hovered) return;
    hovered.style.outline = previousOutline;
    hovered = null;
    previousOutline = '';
  }

  function cssPath(element) {
    if (!element || element.nodeType !== 1) return '';
    if (element.id) return `#${CSS.escape(element.id)}`;
    const parts = [];
    let node = element;
    while (node && node.nodeType === 1 && node.tagName !== 'BODY' && parts.length < 6) {
      let selector = node.tagName.toLowerCase();
      if (typeof node.className === 'string' && node.className.trim()) {
        const classes = node.className.trim().split(/\s+/).slice(0, 2).map((value) => CSS.escape(value));
        if (classes.length) selector += `.${classes.join('.')}`;
      }
      const parentNode = node.parentElement;
      if (parentNode) {
        const siblings = [...parentNode.children].filter((item) => item.tagName === node.tagName);
        if (siblings.length > 1) selector += `:nth-of-type(${siblings.indexOf(node) + 1})`;
      }
      parts.unshift(selector);
      node = parentNode;
    }
    return parts.join(' > ');
  }

  document.addEventListener('mouseover', (event) => {
    if (!picking) return;
    clearOutline();
    hovered = event.target;
    previousOutline = hovered.style.outline;
    hovered.style.outline = '2px solid #5b93ff';
  }, true);

  document.addEventListener('mouseout', () => {
    if (picking) clearOutline();
  }, true);

  document.addEventListener('click', (event) => {
    if (!picking) return;
    event.preventDefault();
    event.stopPropagation();
    const target = event.target;
    clearOutline();
    picking = false;
    send({
      type: 'pick',
      selector: cssPath(target),
      tag: target.tagName.toLowerCase(),
      classes: typeof target.className === 'string' ? target.className : '',
      text: (target.textContent || '').trim().slice(0, 160),
    });
  }, true);

  window.addEventListener('message', (event) => {
    if (event.source !== parent) return;
    if (!event.data || event.data.__cowebCmd === undefined) return;
    if (event.data.__cowebCmd === 'pick') picking = true;
    if (event.data.__cowebCmd === 'token') {
      const name = String(event.data.name || '');
      const value = String(event.data.value || '');
      if (name.startsWith('--') && name.length <= 100 && value.length <= 1000) {
        document.documentElement.style.setProperty(name, value);
      }
    }
    if (event.data.__cowebCmd === 'audit') {
      const checks = [];
      const add = (ok, label, detail) => checks.push({ ok, label, detail });
      add(!!document.querySelector('title')?.textContent?.trim(), 'Has <title>', document.querySelector('title')?.textContent || 'missing');
      add(!!document.querySelector('meta[name="description"]'), 'Meta description', 'for SEO snippets');
      add(!!document.querySelector('meta[name="viewport"]'), 'Responsive viewport', 'mobile rendering');
      const h1 = document.querySelectorAll('h1');
      add(h1.length === 1, 'Exactly one <h1>', `${h1.length} found`);
      const images = [...document.querySelectorAll('img')];
      const missingAlt = images.filter((image) => !image.getAttribute('alt'));
      add(images.length === 0 || missingAlt.length === 0, 'All images have alt', `${missingAlt.length} missing of ${images.length}`);
      add(!!document.documentElement.getAttribute('lang'), 'Has lang attribute', document.documentElement.getAttribute('lang') || 'missing');
      add(!!document.querySelector('meta[charset], meta[http-equiv="Content-Type"]'), 'Charset declared', '');
      const links = [...document.querySelectorAll('a')];
      const emptyLinks = links.filter((link) => !link.textContent.trim() && !link.querySelector('img'));
      add(emptyLinks.length === 0, 'Links have text', `${emptyLinks.length} empty`);
      send({ type: 'audit', checks });
    }
  });

  send({ type: 'ready', href: location.href });
})();
