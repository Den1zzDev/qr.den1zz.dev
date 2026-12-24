const $ = (id) => document.getElementById(id);
const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8');
const DEFAULT_URL = 'https://example.com';
const MAX_LOGO_BYTES = 1_000_000;
const TABS = ['url', 'text', 'wifi', 'vcard', 'email', 'phone', 'geo', 'crypto'];
const TAB_META = {
  url: { label: 'Link', title: 'Target URL' },
  text: { label: 'Text', title: 'Text / Raw Data' },
  wifi: { label: 'Wi-Fi', title: 'Wi-Fi Network' },
  vcard: { label: 'vCard', title: 'Contact Card (vCard)' },
  email: { label: 'Email', title: 'Email Draft' },
  phone: { label: 'Phone', title: 'Phone Number' },
  geo: { label: 'Location', title: 'Location Coordinates' },
  crypto: { label: 'Crypto', title: 'Cryptocurrency Payment' },
};
const COLOR_DEFAULTS = {
  module_color: '#000000',
  eye_color: '#000000',
  dot_color: '#008b99',
  background_color: '#ffffff',
};
const COLOR_LABELS = {
  module_color: 'Module colour',
  eye_color: 'Eye frame colour',
  dot_color: 'Eye dot colour',
  background_color: 'Background colour',
};

const strokeStart = (size) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">`;
const checkIcon = (size = 14) => `${strokeStart(size)}<polyline points="20 6 9 17 4 12"/></svg>`;
const warningIcon = (size = 14) => `${strokeStart(size)}<path d="M12 4 2.5 20h19L12 4Z"/><path d="M12 10v4.5"/><path d="M12 17.6v.1"/></svg>`;
const uploadIcon = (size = 18) => `${strokeStart(size)}<path d="M12 17V5"/><path d="m7 10 5-5 5 5"/><path d="M4 20h16"/></svg>`;

const ICONS = {
  url: `${strokeStart(14)}<path d="M10.5 13.5a4 4 0 0 0 5.66 0l2.83-2.83a4 4 0 1 0-5.66-5.66L11.9 6.4"/><path d="M13.5 10.5a4 4 0 0 0-5.66 0L5 13.34a4 4 0 1 0 5.66 5.66l1.43-1.43"/></svg>`,
  text: `${strokeStart(14)}<path d="M4 6h16"/><path d="M4 12h12"/><path d="M4 18h8"/></svg>`,
  wifi: `${strokeStart(14)}<path d="M2.5 8.5a14 14 0 0 1 19 0"/><path d="M5.5 12a10 10 0 0 1 13 0"/><path d="M8.5 15.5a6 6 0 0 1 7 0"/><path d="M12 19h.01"/></svg>`,
  vcard: `${strokeStart(14)}<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M6 16.5a3.5 3.5 0 0 1 6 0"/><path d="M15 9h3M15 13h3"/></svg>`,
  email: `${strokeStart(14)}<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 6 8.5-6"/></svg>`,
  phone: `${strokeStart(14)}<path d="M6.2 3h3l1.4 4.2-2 1.4a12 12 0 0 0 5.8 5.8l1.4-2L20 13.8v3a2.2 2.2 0 0 1-2.4 2.2A16 16 0 0 1 4 5.4 2.2 2.2 0 0 1 6.2 3Z"/></svg>`,
  geo: `${strokeStart(14)}<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21Z"/><circle cx="12" cy="10" r="2.3"/></svg>`,
  crypto: `${strokeStart(14)}<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 9h18"/><path d="M16.5 14.5h2"/><path d="M6 6V5a2 2 0 0 1 2-2h9"/></svg>`,
};

const classyPath = 'M2 11V6.5A4.5 4.5 0 0 1 6.5 2H11v9Z';
const GLYPHS = {
  'module-classy': `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><g fill="currentColor"><path d="${classyPath}"/><path d="${classyPath}" transform="rotate(90 12 12)"/><path d="${classyPath}" transform="rotate(180 12 12)"/><path d="${classyPath}" transform="rotate(270 12 12)"/></g></svg>`,
  'module-smooth': `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><g fill="currentColor"><rect x="2" y="2" width="9" height="9" rx="3"/><rect x="13" y="2" width="9" height="9" rx="3"/><rect x="2" y="13" width="9" height="9" rx="3"/><rect x="13" y="13" width="9" height="9" rx="3"/></g></svg>`,
  'module-dots': `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><g fill="currentColor"><circle cx="6.5" cy="6.5" r="4.2"/><circle cx="17.5" cy="6.5" r="4.2"/><circle cx="6.5" cy="17.5" r="4.2"/><circle cx="17.5" cy="17.5" r="4.2"/></g></svg>`,
  'module-square': `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><g fill="currentColor"><rect x="2" y="2" width="9" height="9"/><rect x="13" y="2" width="9" height="9"/><rect x="2" y="13" width="9" height="9"/><rect x="13" y="13" width="9" height="9"/></g></svg>`,
  'frame-rounded': `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="5" fill="none" stroke="currentColor" stroke-width="3.5"/></svg>`,
  'frame-circle': `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="3.5"/></svg>`,
  'frame-square': `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3.5"/></svg>`,
  'dot-circle': `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6" fill="currentColor"/></svg>`,
  'dot-rounded': `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="4" fill="currentColor"/></svg>`,
  'dot-square': `<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" fill="currentColor"/></svg>`,
};

let wasm = null;
let wasmInPtr = 0;
let wasmInCap = 0;
let wasmOutPtr = 0;
let wasmOutCap = 0;
let activeTab = 'url';
let logoDataUrl = '';
let resolution = 1024;
let lastResponse = null;
let renderRaf = 0;
let noticeSeq = 0;
let noticeTimer = 0;
let currentNotice = null;
let dockVisible = false;
let menuOpen = false;
let hoverIndex = null;
let scanScheduled = false;
let lastSvg = '';

const checkedValue = (name, fallback) => {
  const input = document.querySelector(`input[name="${name}"]:checked`);
  return input ? input.value : fallback;
};

function collectRequest() {
  const request = {
    tab: activeTab,
    module_shape: checkedValue('module-shape', 'classy'),
    eye_frame_shape: checkedValue('eye-frame-shape', 'rounded'),
    eye_dot_shape: checkedValue('eye-dot-shape', 'circle'),
    module_color: $('color-module_color').value,
    eye_color: $('color-eye_color').value,
    dot_color: $('color-dot_color').value,
    background_color: $('color-background_color').value,
    transparent: $('background-transparent').checked,
    logo_data_url: logoDataUrl,
  };
  switch (activeTab) {
    case 'text':
      request.text = $('text').value;
      break;
    case 'wifi':
      request.wifi_ssid = $('wifi-ssid').value;
      request.wifi_password = $('wifi-password').value;
      request.wifi_auth = checkedValue('wifi-auth', 'wpa');
      request.wifi_hidden = $('wifi-hidden').checked;
      break;
    case 'vcard':
      request.vcard_first = $('vcard-first').value;
      request.vcard_last = $('vcard-last').value;
      request.vcard_phone = $('vcard-phone').value;
      request.vcard_email = $('vcard-email').value;
      request.vcard_org = $('vcard-org').value;
      request.vcard_title = $('vcard-title').value;
      request.vcard_url = $('vcard-url').value;
      request.vcard_note = $('vcard-note').value;
      break;
    case 'email':
      request.email_to = $('email-to').value;
      request.email_subject = $('email-subject').value;
      request.email_body = $('email-body').value;
      break;
    case 'phone':
      request.phone_number = $('phone-number').value;
      break;
    case 'geo':
      request.geo_lat = $('geo-lat').value;
      request.geo_lon = $('geo-lon').value;
      request.geo_query = $('geo-query').value;
      break;
    case 'crypto':
      request.crypto_currency = checkedValue('crypto-currency', 'bitcoin');
      request.crypto_address = $('crypto-address').value;
      request.crypto_amount = $('crypto-amount').value;
      request.crypto_message = $('crypto-note').value;
      break;
    default:
      request.url = $('url').value;
      break;
  }
  return request;
}

function scheduleRender() {
  if (renderRaf) return;
  renderRaf = requestAnimationFrame(() => {
    renderRaf = 0;
    renderNow();
  });
}

function ensureWasmBufs(e, needIn, needOut) {
  if (needIn > wasmInCap) {
    if (wasmInPtr) e.blood_free(wasmInPtr, wasmInCap);
    wasmInCap = Math.max(4096, needIn * 2);
    wasmInPtr = e.blood_alloc(wasmInCap, 16) >>> 0;
    if (!wasmInPtr) {
      wasmInCap = 0;
      throw new Error('The QR engine could not allocate input memory.');
    }
  }
  if (needOut > wasmOutCap) {
    if (wasmOutPtr) e.blood_free(wasmOutPtr, wasmOutCap);
    wasmOutCap = Math.max(131072, needOut);
    wasmOutPtr = e.blood_alloc(wasmOutCap, 16) >>> 0;
    if (!wasmOutPtr) {
      wasmOutCap = 0;
      throw new Error('The QR engine could not allocate output memory.');
    }
  }
}

function renderNow() {
  if (!wasm) return;
  const e = wasm;
  try {
    const bytes = encoder.encode(JSON.stringify(collectRequest()));
    const inLen = bytes.length;
    ensureWasmBufs(e, inLen, wasmOutCap || 131072);
    new Uint8Array(e.memory.buffer, wasmInPtr, inLen).set(bytes);

    const useRaw = typeof e.qr_render_raw === 'function';
    let total = (useRaw
      ? e.qr_render_raw(wasmInPtr, inLen, wasmOutPtr, wasmOutCap)
      : e.qr_render(wasmInPtr, inLen, wasmOutPtr, wasmOutCap)) >>> 0;
    if (total > wasmOutCap) {
      ensureWasmBufs(e, inLen, total);
      total = (useRaw
        ? e.qr_render_raw(wasmInPtr, inLen, wasmOutPtr, wasmOutCap)
        : e.qr_render(wasmInPtr, inLen, wasmOutPtr, wasmOutCap)) >>> 0;
    }
    if (total > wasmOutCap) throw new Error('The QR response was larger than expected.');

    let response;
    if (useRaw) {
      const mem = e.memory.buffer;
      const metaLen = new DataView(mem, wasmOutPtr, 4).getUint32(0, true);
      const metaJson = decoder.decode(new Uint8Array(mem, wasmOutPtr + 4, metaLen));
      response = JSON.parse(metaJson);
      const svgStart = wasmOutPtr + 4 + metaLen;
      const svgLen = total - 4 - metaLen;
      response.svg = svgLen > 0 ? decoder.decode(new Uint8Array(mem, svgStart, svgLen)) : '';
    } else {
      const text = decoder.decode(new Uint8Array(e.memory.buffer, wasmOutPtr, total));
      response = JSON.parse(text);
    }
    lastResponse = response;
    updateUI(response);
  } catch (error) {
    console.error(error);
    notify(error && error.message ? error.message : 'The QR engine failed to render.', true);
  }
}

function summarize(content) {
  if (content.length <= 60) return content;
  let out = '';
  let count = 0;
  for (const ch of content) {
    if (count === 60) return `${out}…`;
    out += ch;
    count += 1;
  }
  return out;
}

function printSize(pixels) {
  return `${pixels} px ≈ ${(pixels / 300 * 2.54).toFixed(1)} cm at 300 dpi`;
}

function updateUI(r) {
  $('url-clear').hidden = $('url').value.length === 0;

  // URL query note
  const note = $('url-note');
  if (r.query_present) {
    note.hidden = false;
    $('url-total').textContent = String(r.query_total);
    $('url-total-label').textContent = r.query_total === 1 ? 'query parameter' : 'query parameters';
    $('url-tracking-label').textContent = r.query_tracking === 1
      ? '1 tracking parameter'
      : `${r.query_tracking} tracking parameters`;
    const removeTracking = $('url-remove-tracking');
    removeTracking.hidden = r.query_tracking === 0;
    removeTracking.textContent = r.query_tracking === 1
      ? 'Remove the tracking parameter'
      : `Remove ${r.query_tracking} tracking parameters`;
  } else {
    note.hidden = true;
  }

  // Field validation
  const geoError = $('geo-error');
  const geoBad = r.geo_incomplete || r.geo_invalid;
  if (r.geo_incomplete) {
    geoError.textContent = 'Enter both coordinates to encode a location.';
    geoError.hidden = false;
  } else if (r.geo_invalid) {
    geoError.textContent = 'Latitude must be between -90 and 90, and longitude between -180 and 180.';
    geoError.hidden = false;
  } else {
    geoError.textContent = '';
    geoError.hidden = true;
  }
  $('geo-lat').setAttribute('aria-invalid', String(geoBad));
  $('geo-lon').setAttribute('aria-invalid', String(geoBad));
  $('crypto-amount-error').hidden = !r.crypto_amount_invalid;
  $('crypto-amount').setAttribute('aria-invalid', String(r.crypto_amount_invalid));

  // Payload summary and byte count
  const summary = $('payload-summary');
  summary.hidden = !r.show_preview;
  summary.textContent = r.summary;
  $('payload-bytes').textContent = `${r.cleaned_bytes} B`;

  updatePaletteFromResponse(r);
  updatePreview(r);
  updateDock(r);
}

function setRatioBadge(id, value, label) {
  const el = $(id);
  const pass = value >= 3;
  const key = `${pass ? 1 : 0}:${value.toFixed(1)}:${label}`;
  if (el.dataset.ratioKey === key) return;
  el.dataset.ratioKey = key;
  el.className = `ratio ${pass ? 'ratio--pass' : 'ratio--fail'}`;
  const desc = `${label} contrast ${value.toFixed(1)} to 1, ${pass ? 'meets' : 'below'} the 3 to 1 minimum`;
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', desc);
  el.title = desc;
  el.innerHTML = `${pass ? checkIcon(10) : warningIcon(10)}<span class="tabular">${value.toFixed(1)}:1</span>`;
}

function updatePaletteFromResponse(r) {
  setRatioBadge('badge-modules', r.contrast_modules, 'Module');
  setRatioBadge('badge-eye_color', r.contrast_eye_frame, 'Eye frame');
  setRatioBadge('badge-dot_color', r.contrast_eye_dot, 'Eye dot');
  const warning = $('palette-warning');
  if (r.contrast_failures > 0) {
    warning.hidden = false;
    warning.textContent = r.contrast_failures === 1
      ? '1 region is below the 3:1 minimum.'
      : `${r.contrast_failures} regions are below the 3:1 minimum.`;
  } else {
    warning.hidden = true;
    warning.textContent = '';
  }
}

function setStatusRatio(id, value, label, prefix) {
  const el = $(id);
  const text = `${prefix}:${value.toFixed(1)}:1`;
  if (el.textContent === text) return;
  el.textContent = text;
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', `${label} contrast ${value.toFixed(1)} to 1`);
  el.title = `${label} contrast`;
}

function updatePreview(r) {
  const empty = $('preview-empty');
  const err = $('preview-error');
  const ready = $('preview-ready');
  const live = $('preview-live');

  if (r.is_empty) {
    empty.hidden = false;
    err.hidden = true;
    ready.hidden = true;
    live.textContent = 'Waiting for content.';
    return;
  }
  if (r.error) {
    empty.hidden = true;
    err.hidden = false;
    ready.hidden = true;
    $('preview-error-message').textContent = r.error;
    $('preview-error-detail').textContent = r.cleaned_bytes > 0
      ? `The current payload is ${r.cleaned_bytes} B. Shorten it or remove the centre logo, then try again.`
      : 'Shorten the content or remove the centre logo, then try again.';
    live.textContent = 'The payload could not be encoded.';
    return;
  }

  empty.hidden = true;
  err.hidden = true;
  ready.hidden = false;

  const acceptable = r.contrast_acceptable;
  $('status-led').classList.toggle('is-fail', !acceptable);
  $('status-state').textContent = acceptable ? 'Contrast passes' : 'Low contrast';
  setStatusRatio('status-modules', r.contrast_modules, 'Module', 'M');
  setStatusRatio('status-eye', r.contrast_eye_frame, 'Eye frame', 'E');
  setStatusRatio('status-dot', r.contrast_eye_dot, 'Eye dot', 'D');
  $('status-meta').textContent = `v${r.version} · ${r.size}×${r.size} · ECC ${r.ecc}`;

  const transparent = $('background-transparent').checked;
  const stage = $('qr-stage');
  stage.classList.toggle('qr-stage--transparent', transparent);
  stage.setAttribute('aria-label', `QR code encoding ${summarize(r.content)}`);
  if (r.svg !== lastSvg) {
    lastSvg = r.svg;
    $('qr-canvas').innerHTML = r.svg;
  }

  if (!scanScheduled) {
    scanScheduled = true;
    setTimeout(() => {
      const scan = $('qr-scan');
      if (scan) scan.remove();
    }, 1400);
  }

  const caveat = $('preview-caveat');
  if (!acceptable) {
    caveat.textContent = transparent
      ? 'Contrast is below 3:1 against white. Adjust the palette before exporting.'
      : 'Contrast is below 3:1. Adjust the palette before exporting.';
    caveat.classList.add('preview__caveat--warn');
  } else if (transparent) {
    caveat.textContent = 'Contrast checked against white. Test-scan before printing.';
    caveat.classList.remove('preview__caveat--warn');
  } else {
    caveat.textContent = 'Contrast checked. Test-scan before printing.';
    caveat.classList.remove('preview__caveat--warn');
  }
  $('print-size').textContent = printSize(resolution);
  live.textContent = acceptable ? 'Code ready. Contrast passes.' : 'Code ready. Low contrast.';
}

function updateDock(r) {
  const dockQr = $('dock-qr');
  const title = $('dock-title');
  const sub = $('dock-sub');
  const btn = $('dock-png');
  if (!r) return;
  if (!r.is_empty && !r.error) {
    title.classList.remove('dock-warn');
    title.textContent = `v${r.version} · ${r.size}×${r.size}`;
    sub.classList.remove('dock-ok', 'dock-warn');
    if (currentNotice) {
      sub.classList.add(currentNotice.isError ? 'dock-warn' : 'dock-ok');
      sub.textContent = currentNotice.message;
    } else {
      sub.textContent = `${r.cleaned_bytes} B · ${resolution} px`;
    }
    btn.disabled = false;
    btn.className = 'btn btn--primary dock-btn';
    btn.setAttribute('aria-label', `Download PNG at ${resolution} pixels`);
    if (dockVisible) {
      dockQr.hidden = false;
      if (dockQr.innerHTML !== r.svg) dockQr.innerHTML = r.svg;
    } else if (!dockQr.hidden) {
      dockQr.hidden = true;
      dockQr.innerHTML = '';
    }
  } else if (r.error) {
    title.classList.add('dock-warn');
    title.textContent = 'Not generated';
    sub.classList.remove('dock-ok', 'dock-warn');
    sub.textContent = 'Check the payload and try again.';
    btn.disabled = true;
    btn.className = 'btn btn--ghost dock-btn';
    dockQr.hidden = true;
    dockQr.innerHTML = '';
  } else {
    title.classList.remove('dock-warn');
    title.textContent = 'Waiting for content';
    sub.classList.remove('dock-ok', 'dock-warn');
    sub.textContent = 'Fill in the payload to generate a code.';
    btn.disabled = true;
    btn.className = 'btn btn--ghost dock-btn';
    dockQr.hidden = true;
    dockQr.innerHTML = '';
  }
}

function notify(message, isError) {
  noticeSeq += 1;
  const seq = noticeSeq;
  currentNotice = { message, isError };
  const notice = $('notice');
  notice.className = `notice is-visible ${isError ? 'notice--error' : 'notice--success'}`;
  notice.innerHTML = `${isError ? warningIcon(12) : checkIcon(12)}<span></span>`;
  notice.querySelector('span').textContent = message;
  $('live-region').textContent = message;
  if (lastResponse) updateDock(lastResponse);
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => {
    if (seq !== noticeSeq) return;
    currentNotice = null;
    notice.className = 'notice';
    notice.textContent = '';
    if (lastResponse) updateDock(lastResponse);
  }, 2600);
}

function syncPaletteUI() {
  const transparent = $('background-transparent').checked;
  for (const role of Object.keys(COLOR_DEFAULTS)) {
    const input = $(`color-${role}`);
    const val = input.value;
    $(`chip-${role}`).style.backgroundColor = val;
    const hexBtn = $(`hex-${role}`);
    hexBtn.textContent = val;
    const label = COLOR_LABELS[role];
    hexBtn.setAttribute('aria-label', `Copy ${label} ${val}`);
    hexBtn.title = `Copy ${val}`;
    input.closest('.color-custom').title = `Pick a custom colour (${val})`;
    for (const swatch of document.querySelectorAll(`[data-swatch="${role}"]`)) {
      const selected = swatch.dataset.color.toLowerCase() === val.toLowerCase();
      swatch.classList.toggle('is-selected', selected);
      swatch.setAttribute('aria-pressed', String(selected));
    }
  }
  const bgDisabled = transparent;
  $('hex-background_color').disabled = bgDisabled;
  $('color-background_color').disabled = bgDisabled;
  $('color-background_color').closest('.color-custom').classList.toggle('is-disabled', bgDisabled);
  for (const swatch of document.querySelectorAll('[data-swatch="background_color"]')) {
    swatch.disabled = bgDisabled;
  }
  document.querySelector('[data-match="eye_color"]').disabled =
    $('color-eye_color').value.toLowerCase() === $('color-module_color').value.toLowerCase();
  document.querySelector('[data-match="dot_color"]').disabled =
    $('color-dot_color').value.toLowerCase() === $('color-eye_color').value.toLowerCase();
  $('palette-hint').textContent = transparent
    ? 'Contrast is checked against white. Transparent exports need a light surface. Click a hex to copy.'
    : 'Contrast is measured against the background. Click a hex to copy.';
}

function syncShapeUI() {
  for (const option of document.querySelectorAll('.option')) {
    option.classList.toggle('is-selected', option.querySelector('input').checked);
  }
  $('circle-warning').hidden = checkedValue('eye-frame-shape', 'rounded') !== 'circle';
}

function syncWifiUI() {
  const openNetwork = checkedValue('wifi-auth', 'wpa') === 'nopass';
  $('wifi-password-row').hidden = openNetwork;
}

function applyTabUI(tab) {
  activeTab = tab;
  const meta = TAB_META[tab];
  $('payload-title').textContent = meta.title;
  $('payload-trigger-label').textContent = meta.label;
  $('payload-trigger').setAttribute('aria-label', `Content type: ${meta.label}`);
  $('payload-trigger-icon').innerHTML = ICONS[tab];
  for (const panel of document.querySelectorAll('.tab-panel')) {
    panel.hidden = panel.dataset.panel !== tab;
  }
  let selected = 0;
  for (const option of document.querySelectorAll('.glide-select__option')) {
    const index = Number(option.id.replace('payload-type-', ''));
    const isSelected = option.dataset.tab === tab;
    if (isSelected) selected = index;
    option.setAttribute('aria-selected', String(isSelected));
    const check = option.querySelector('.glide-select__check');
    check.innerHTML = checkIcon(13);
    check.style.visibility = isSelected ? 'visible' : 'hidden';
  }
  paintPill(selected);
  $('payload-select').setAttribute('data-swap', '');
  setTimeout(() => $('payload-select').removeAttribute('data-swap'), 180);
  const wifiAuth = checkedValue('wifi-auth', 'wpa');
  if (tab === 'wifi') syncWifiUI();
  void wifiAuth;
}

function paintPill(index) {
  const pill = $('payload-pill');
  pill.style.transform = `translateY(calc(${index} * (var(--gs-row) + 1px)))`;
  pill.style.opacity = menuOpen || index === TABS.indexOf(activeTab) ? '1' : '0';
  if (menuOpen) $('payload-trigger').setAttribute('aria-activedescendant', `payload-type-${index}`);
}

function setMenuOpen(open) {
  menuOpen = open;
  const menu = $('payload-menu');
  const trigger = $('payload-trigger');
  menu.dataset.state = open ? 'open' : 'closed';
  trigger.setAttribute('aria-expanded', String(open));
  if (open) {
    hoverIndex = TABS.indexOf(activeTab);
    paintPill(hoverIndex);
  } else {
    hoverIndex = null;
    $('payload-pill').style.opacity = '0';
    trigger.removeAttribute('aria-activedescendant');
  }
}

function wirePayloadMenu() {
  const select = $('payload-select');
  const trigger = $('payload-trigger');
  const menu = $('payload-menu');
  trigger.addEventListener('click', (event) => {
    event.stopPropagation();
    setMenuOpen(!menuOpen);
  });
  document.addEventListener('click', (event) => {
    if (menuOpen && !select.contains(event.target)) setMenuOpen(false);
  });
  for (const option of document.querySelectorAll('.glide-select__option')) {
    const index = Number(option.id.replace('payload-type-', ''));
    option.addEventListener('mouseenter', () => {
      if (!menuOpen) return;
      hoverIndex = index;
      paintPill(index);
    });
    option.addEventListener('mouseover', () => {
      if (!menuOpen) return;
      hoverIndex = index;
      paintPill(index);
    });
    option.addEventListener('click', () => {
      applyTabUI(option.dataset.tab);
      setMenuOpen(false);
      scheduleRender();
    });
  }
  menu.addEventListener('mouseleave', () => {
    if (!menuOpen) return;
    hoverIndex = TABS.indexOf(activeTab);
    paintPill(hoverIndex);
  });
  select.addEventListener('keydown', (event) => {
    const key = event.key;
    if (!menuOpen) {
      if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Enter' || key === ' ') {
        event.preventDefault();
        setMenuOpen(true);
      }
      return;
    }
    if (key === 'Escape') {
      event.preventDefault();
      setMenuOpen(false);
      trigger.focus();
    } else if (key === 'Tab') {
      setMenuOpen(false);
    } else if (key === 'ArrowDown') {
      event.preventDefault();
      hoverIndex = ((hoverIndex ?? TABS.indexOf(activeTab)) + 1) % TABS.length;
      paintPill(hoverIndex);
    } else if (key === 'ArrowUp') {
      event.preventDefault();
      const current = hoverIndex ?? TABS.indexOf(activeTab);
      hoverIndex = current === 0 ? TABS.length - 1 : current - 1;
      paintPill(hoverIndex);
    } else if (key === 'Home') {
      event.preventDefault();
      hoverIndex = 0;
      paintPill(hoverIndex);
    } else if (key === 'End') {
      event.preventDefault();
      hoverIndex = TABS.length - 1;
      paintPill(hoverIndex);
    } else if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      const index = hoverIndex ?? TABS.indexOf(activeTab);
      applyTabUI(TABS[index]);
      setMenuOpen(false);
      scheduleRender();
    }
  });
}

function friendlyClipboardError(message) {
  const lower = (message || '').toLowerCase();
  if (lower.includes('permission') || lower.includes('denied') || lower.includes('not allowed') || lower.includes('writetext')) {
    return 'Clipboard permission denied. Download the file instead.';
  }
  if (lower.includes('unavailable')) {
    return 'Clipboard access is unavailable in this browser. Download the file instead.';
  }
  return message || 'The browser refused the request.';
}

async function copyText(text) {
  if (!navigator.clipboard || !navigator.clipboard.writeText) {
    throw new Error('Clipboard access is unavailable in this browser. Download the file instead.');
  }
  try {
    await navigator.clipboard.writeText(text);
  } catch (error) {
    throw new Error(friendlyClipboardError(error && error.message ? error.message : String(error)));
  }
}

function svgToPngBlob(svg, size) {
  return new Promise((resolve, reject) => {
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const image = new Image();
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const context = canvas.getContext('2d');
        if (!context) {
          URL.revokeObjectURL(url);
          reject(new Error('The canvas context is unavailable.'));
          return;
        }
        context.drawImage(image, 0, 0, size, size);
        URL.revokeObjectURL(url);
        canvas.toBlob((png) => {
          if (!png) reject(new Error('The canvas could not be encoded as PNG.'));
          else resolve(png);
        }, 'image/png');
      } catch (_) {
        URL.revokeObjectURL(url);
        reject(new Error('The SVG could not be drawn into the canvas.'));
      }
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('The SVG could not be loaded for rasterising.'));
    };
    image.src = url;
  });
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function downloadPng() {
  if (!lastResponse || !lastResponse.svg) return;
  try {
    const blob = await svgToPngBlob(lastResponse.svg, resolution);
    downloadBlob(blob, `qrcode_${resolution}px.png`);
    notify('PNG downloaded', false);
  } catch (error) {
    notify(error && error.message ? error.message : 'The PNG could not be downloaded.', true);
  }
}

function downloadSvg() {
  if (!lastResponse || !lastResponse.svg) return;
  try {
    const blob = new Blob([lastResponse.svg], { type: 'image/svg+xml;charset=utf-8' });
    downloadBlob(blob, 'qrcode.svg');
    notify('SVG downloaded', false);
  } catch (error) {
    notify(error && error.message ? error.message : 'The SVG could not be downloaded.', true);
  }
}

async function copySvg() {
  if (!lastResponse || !lastResponse.svg) return;
  try {
    await copyText(lastResponse.svg);
    notify('SVG copied', false);
  } catch (error) {
    notify(error && error.message ? error.message : 'The SVG could not be copied.', true);
  }
}

async function copyPng() {
  if (!lastResponse || !lastResponse.svg) return;
  try {
    if (!navigator.clipboard || !window.ClipboardItem) {
      throw new Error('Image clipboard access is unavailable in this browser.');
    }
    const blob = await svgToPngBlob(lastResponse.svg, resolution);
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    notify('PNG copied', false);
  } catch (error) {
    notify(friendlyClipboardError(error && error.message ? error.message : String(error)), true);
  }
}

function setLogoError(message) {
  const error = $('logo-error');
  if (!message) {
    error.hidden = true;
    $('logo-error-text').textContent = '';
  } else {
    error.hidden = false;
    $('logo-error-text').textContent = message;
  }
}

function setLogoDataUrl(dataUrl) {
  logoDataUrl = dataUrl || '';
  const thumb = $('logo-thumb');
  if (logoDataUrl) {
    const img = document.createElement('img');
    img.src = logoDataUrl;
    img.alt = '';
    thumb.replaceChildren(img);
    $('logo-title-text').textContent = 'Logo loaded. Drop or click to replace.';
  } else {
    thumb.innerHTML = uploadIcon(18);
    $('logo-title-text').textContent = 'Upload a logo';
  }
  $('logo-remove').hidden = !logoDataUrl;
  $('logo-hint').hidden = !logoDataUrl;
  setLogoError('');
  scheduleRender();
}

function readLogoFile(file) {
  if (!file) return;
  const supported = ['image/png', 'image/jpeg', 'image/svg+xml'];
  if (!supported.includes(file.type)) {
    setLogoError('Use a PNG, JPEG, or SVG file.');
    return;
  }
  if (file.size > MAX_LOGO_BYTES) {
    setLogoError('That file is larger than 1 MB.');
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result === 'string' && reader.result.length > 0) {
      setLogoDataUrl(reader.result);
    } else {
      setLogoError('The browser returned an empty file.');
    }
  };
  reader.onerror = () => setLogoError('The browser could not read that file.');
  try {
    reader.readAsDataURL(file);
  } catch (_) {
    setLogoError('The browser could not read that file.');
  }
}

function wireWorkbench() {
  const workbench = document.querySelector('.workbench');

  workbench.addEventListener('input', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    if (target.matches('input[type="color"]')) {
      syncPaletteUI();
      scheduleRender();
      return;
    }
    if (target.id === 'url') {
      $('url-clear').hidden = target.value.length === 0;
    }
    if (target.matches('input[type="radio"]')) {
      if (target.name === 'wifi-auth') syncWifiUI();
      if (['module-shape', 'eye-frame-shape', 'eye-dot-shape'].includes(target.name)) syncShapeUI();
    }
    if (target.id === 'background-transparent') {
      syncPaletteUI();
    }
    scheduleRender();
  });

  workbench.addEventListener('change', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    if (target.id === 'background-transparent') {
      syncPaletteUI();
      scheduleRender();
      return;
    }
    if (target.matches('input[name="wifi-auth"]')) syncWifiUI();
    if (['module-shape', 'eye-frame-shape', 'eye-dot-shape'].includes(target.name)) syncShapeUI();
    if (target.matches('input[name="export-resolution"]')) {
      resolution = Number(target.value);
      $('print-size').textContent = printSize(resolution);
      if (lastResponse) updateDock(lastResponse);
      return;
    }
    if (target.id !== 'logo-input') scheduleRender();
  });

  $('url-clear').addEventListener('click', () => {
    $('url').value = '';
    $('url-clear').hidden = true;
    $('url').focus();
    scheduleRender();
  });

  $('url-remove-tracking').addEventListener('click', () => {
    if (!lastResponse || !lastResponse.query_present) return;
    $('url').value = lastResponse.query_stripped_tracking_url;
    $('url-clear').hidden = false;
    scheduleRender();
  });

  $('url-remove-all').addEventListener('click', () => {
    if (!lastResponse || !lastResponse.query_present) return;
    $('url').value = lastResponse.query_stripped_all_url;
    $('url-clear').hidden = false;
    scheduleRender();
  });

  $('wifi-toggle-password').addEventListener('click', () => {
    const input = $('wifi-password');
    const button = $('wifi-toggle-password');
    const showing = input.type === 'text';
    input.type = showing ? 'password' : 'text';
    button.textContent = showing ? 'Show' : 'Hide';
    button.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
    button.setAttribute('aria-pressed', String(!showing));
  });

  $('use-sample').addEventListener('click', () => {
    applyTabUI('url');
    $('url').value = DEFAULT_URL;
    $('url-clear').hidden = false;
    setMenuOpen(false);
    scheduleRender();
  });

  $('reset-shapes').addEventListener('click', () => {
    document.querySelector('input[name="module-shape"][value="classy"]').checked = true;
    document.querySelector('input[name="eye-frame-shape"][value="rounded"]').checked = true;
    document.querySelector('input[name="eye-dot-shape"][value="circle"]').checked = true;
    syncShapeUI();
    scheduleRender();
  });

  $('reset-palette').addEventListener('click', () => {
    for (const role of Object.keys(COLOR_DEFAULTS)) {
      $(`color-${role}`).value = COLOR_DEFAULTS[role];
    }
    $('background-transparent').checked = false;
    syncPaletteUI();
    scheduleRender();
  });

  for (const button of document.querySelectorAll('[data-swatch]')) {
    button.addEventListener('click', () => {
      $(`color-${button.dataset.swatch}`).value = button.dataset.color;
      syncPaletteUI();
      scheduleRender();
    });
  }

  for (const button of document.querySelectorAll('[data-match]')) {
    button.addEventListener('click', () => {
      $(`color-${button.dataset.match}`).value = $(`color-${button.dataset.source}`).value;
      syncPaletteUI();
      scheduleRender();
    });
  }

  for (const button of document.querySelectorAll('[data-hex]')) {
    button.addEventListener('click', async () => {
      const role = button.dataset.hex;
      const value = $(`color-${role}`).value;
      const label = COLOR_LABELS[role];
      try {
        await copyText(value);
        notify(`${label} ${value} copied`, false);
      } catch (error) {
        notify(error && error.message ? error.message : String(error), true);
      }
    });
  }

  // Logo dropzone and picker
  const dropzone = $('logo-dropzone');
  const fileInput = $('logo-input');
  fileInput.addEventListener('change', () => {
    const file = fileInput.files && fileInput.files[0];
    readLogoFile(file);
    fileInput.value = '';
  });
  dropzone.addEventListener('dragover', (event) => {
    event.preventDefault();
    dropzone.classList.add('is-dragging');
  });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('is-dragging'));
  dropzone.addEventListener('drop', (event) => {
    event.preventDefault();
    dropzone.classList.remove('is-dragging');
    const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
    readLogoFile(file);
  });
  $('logo-remove').addEventListener('click', () => setLogoDataUrl(''));

  // Preview export controls
  $('download-png').addEventListener('click', downloadPng);
  $('download-svg').addEventListener('click', downloadSvg);
  $('copy-png').addEventListener('click', copyPng);
  $('copy-svg').addEventListener('click', copySvg);
  $('dock-png').addEventListener('click', downloadPng);
}

function wireDockObserver() {
  const panel = $('preview-panel');
  const dock = $('mobile-dock');
  if (!('IntersectionObserver' in window)) {
    dockVisible = false;
    dock.classList.add('is-hidden');
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    const entry = entries[0];
    if (!entry) return;
    const visible = entry.isIntersecting;
    dockVisible = !visible;
    dock.classList.toggle('is-hidden', visible);
    if (lastResponse) updateDock(lastResponse);
  });
  observer.observe(panel);
}

async function init() {
  for (const span of document.querySelectorAll('[data-icon]')) {
    span.innerHTML = ICONS[span.dataset.icon] || '';
  }
  for (const span of document.querySelectorAll('[data-glyph]')) {
    span.innerHTML = GLYPHS[span.dataset.glyph] || '';
  }
  for (const option of document.querySelectorAll('.glide-select__option')) {
    const check = option.querySelector('.glide-select__check');
    check.innerHTML = checkIcon(13);
  }
  applyTabUI('url');
  setMenuOpen(false);
  syncPaletteUI();
  syncShapeUI();
  syncWifiUI();
  $('print-size').textContent = printSize(resolution);
  $('url-clear').hidden = false;

  wirePayloadMenu();
  wireWorkbench();
  wireDockObserver();

  try {
    let instance;
    if (typeof WebAssembly.instantiateStreaming === 'function') {
      try {
        ({ instance } = await WebAssembly.instantiateStreaming(fetch('./app.wasm', { cache: 'no-cache' }), {}));
      } catch (_) {
        const response = await fetch('./app.wasm', { cache: 'no-cache' });
        if (!response.ok) throw new Error(`The QR engine could not be loaded (${response.status}).`);
        ({ instance } = await WebAssembly.instantiate(await response.arrayBuffer(), {}));
      }
    } else {
      const response = await fetch('./app.wasm', { cache: 'no-cache' });
      if (!response.ok) throw new Error(`The QR engine could not be loaded (${response.status}).`);
      ({ instance } = await WebAssembly.instantiate(await response.arrayBuffer(), {}));
    }
    const exports = instance.exports;
    if (typeof exports.__wasm_call_ctors === 'function') exports.__wasm_call_ctors();
    wasm = exports;
    renderNow();
  } catch (error) {
    console.error(error);
    $('live-region').textContent = 'The QR engine could not be loaded.';
    $('preview-live').textContent = 'The QR engine could not be loaded.';
  }
}

init();
