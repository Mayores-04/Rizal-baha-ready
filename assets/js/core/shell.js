(() => {
  'use strict';

  const page = document.body.dataset.page || 'map';
  const pageLinks = [
    { id: 'map', href: 'index.html', label: 'Live map' },
    { id: 'areas', href: 'areas.html', label: 'Area status' },
    { id: 'reports', href: 'reports.html', label: 'Reports' },
    { id: 'safety', href: 'safety.html', label: 'Safety' }
  ];

  const brandMark = '<span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M16 3.5c5.7 5.9 9.2 10.3 9.2 15.3A9.2 9.2 0 1 1 6.8 18.8C6.8 13.8 10.3 9.4 16 3.5Z" fill="currentColor"/><path d="M11 19.2c1.3 1.6 3 2.4 5 2.4s3.7-.8 5-2.4" fill="none" stroke="white" stroke-width="2" stroke-linecap="round"/></svg></span>';

  const header = document.getElementById('appHeader');
  const footer = document.getElementById('appFooter');

  if (header) {
    header.innerHTML = `<header class="site-header">
      <div class="page-container header-inner">
        <a class="brand" href="index.html" aria-label="BahaReady home">${brandMark}<span class="brand-copy"><strong>BahaReady</strong><small>Rizal community updates</small></span></a>
        <nav class="desktop-nav" aria-label="Primary navigation">${pageLinks.map((link) => `<a class="${page === link.id ? 'active' : ''}" href="${link.href}">${link.label}</a>`).join('')}</nav>
        <div class="header-actions">
          <label class="header-area-select" for="headerAreaSelect"><span>Viewing area</span><select id="headerAreaSelect" aria-label="Select a Rizal area"></select></label>
          <button class="icon-button" id="notificationButton" type="button" aria-label="Open notifications" aria-expanded="false"><svg viewBox="0 0 24 24"><path d="M18 8a6 6 0 0 0-12 0c0 6-2.5 7-2.5 9h17c0-2-2.5-3-2.5-9Z"/><path d="M10 21h4"/></svg><span class="notification-dot"></span></button>
          <button class="button button-primary header-report-button" id="openReportButton" type="button"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg><span>Report incident</span></button>
          <button class="icon-button mobile-menu-button" id="mobileMenuButton" type="button" aria-label="Open menu" aria-expanded="false"><svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
        </div>
      </div>
      <nav class="mobile-nav" id="mobileNav" aria-label="Mobile navigation">
        <label class="mobile-area-select" for="mobileAreaSelect"><span>Viewing area</span><select id="mobileAreaSelect"></select></label>
        ${pageLinks.map((link) => `<a class="${page === link.id ? 'active' : ''}" href="${link.href}">${link.label}</a>`).join('')}
      </nav>
      <aside class="notification-panel" id="notificationPanel" aria-hidden="true">
        <div class="notification-header"><div><span class="eyebrow">Recent activity</span><h2>Notifications</h2></div><button class="icon-button" id="closeNotificationsButton" type="button" aria-label="Close notifications"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>
        <div class="notification-list" id="notificationList"></div>
      </aside>
    </header>`;
  }

  if (footer) {
    footer.innerHTML = `<footer class="site-footer"><div class="page-container footer-grid">
      <div><a class="brand footer-brand" href="index.html">${brandMark}<span class="brand-copy"><strong>BahaReady</strong><small>Academic working prototype</small></span></a><p>Community flood reporting and local safety information across Rizal Province.</p></div>
      <div class="footer-links">${pageLinks.map((link) => `<a href="${link.href}">${link.label}</a>`).join('')}</div>
      <p class="copyright">© 2026 BahaReady. Demo reports are not official public advisories.</p>
    </div></footer>`;
  }

  const shellExtras = document.getElementById('shellExtras');
  if (shellExtras) {
    shellExtras.innerHTML = `<div class="modal-backdrop" id="reportModal" aria-hidden="true">
      <div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="reportModalTitle">
        <div class="modal-header"><div><span class="eyebrow">Community reporting</span><h2 id="reportModalTitle">Submit an Incident Report</h2><p>Use a clear title, correct Rizal area, and enough detail for review.</p></div><button class="icon-button" id="closeReportModalButton" type="button" aria-label="Close report form"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>
        <form class="report-form" id="reportForm">
          <div class="form-grid two-column">
            <label><span>City or municipality</span><select id="incidentAreaInput" required></select></label>
            <label><span>Incident type</span><select id="incidentTypeInput" required><option value="">Select type</option><option value="flood">Flood level</option><option value="road">Road condition</option><option value="drainage">Blocked drainage</option><option value="rescue">Stranded resident / rescue</option></select></label>
          </div>
          <div class="form-grid two-column">
            <label><span>Severity</span><select id="incidentSeverityInput" required><option value="low">Low</option><option value="moderate" selected>Moderate</option><option value="high">High</option><option value="critical">Critical</option></select></label>
            <label><span>Current status</span><select id="incidentStatusInput" required><option value="active">Active</option><option value="monitoring">Monitoring</option><option value="responding">Responders notified</option></select></label>
          </div>
          <label><span>Report title</span><input id="incidentTitleInput" type="text" maxlength="90" placeholder="Example: Knee-deep flood near Junction" required /></label>
          <label><span>Street, barangay, or landmark</span><input id="incidentLocationInput" type="text" maxlength="110" placeholder="Example: Felix Avenue, Brgy. San Isidro" required /></label>
          <div class="location-selector"><div><span>Coordinates</span><strong id="selectedCoordinateText">Using the selected area center</strong></div><div><button class="button button-secondary" id="pickOnMapButton" type="button">Pick on map</button><button class="button button-secondary" id="useCurrentLocationButton" type="button">Use my location</button></div></div>
          <label><span>Description</span><textarea id="incidentDescriptionInput" rows="5" maxlength="500" placeholder="Describe the flood depth, road accessibility, affected households, or immediate danger." required></textarea></label>
          <label class="checkbox-row"><input id="accuracyCheck" type="checkbox" required /><span>I confirm that this report reflects the current situation and does not contain intentionally false information.</span></label>
          <div class="modal-actions"><button class="button button-secondary" id="cancelReportButton" type="button">Cancel</button><button class="button button-primary" type="submit">Save report</button></div>
        </form>
      </div>
    </div><button class="back-to-top" id="backToTopButton" type="button" aria-label="Back to top" title="Back to top"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 14 6-6 6 6"/></svg></button><div class="toast" id="toast" role="status" aria-live="polite"></div>`;
  }

  const store = window.BahaReadyStore;
  const ui = window.BahaReadyUI;
  let selectedCoordinates = null;
  let lastFocused = null;

  store.init().then(initializeShell).catch((error) => {
    console.error(error);
    ui.showToast('The prototype data could not be loaded.');
  });

  function initializeShell() {
    const headerAreaSelect = ui.$('headerAreaSelect');
    const mobileAreaSelect = ui.$('mobileAreaSelect');
    const incidentAreaInput = ui.$('incidentAreaInput');
    ui.fillAreaSelect(headerAreaSelect, true);
    ui.fillAreaSelect(mobileAreaSelect, true);
    ui.fillAreaSelect(incidentAreaInput, false);

    [headerAreaSelect, mobileAreaSelect].forEach((select) => select?.addEventListener('change', () => {
      const scope = store.setScope(select.value);
      if (headerAreaSelect) headerAreaSelect.value = scope;
      if (mobileAreaSelect) mobileAreaSelect.value = scope;
      closeMobileMenu();
      window.dispatchEvent(new CustomEvent('bahaready:scope-changed', { detail: { scope } }));
    }));

    ui.$('mobileMenuButton')?.addEventListener('click', () => {
      const menu = ui.$('mobileNav');
      const open = !menu.classList.contains('open');
      menu.classList.toggle('open', open);
      ui.$('mobileMenuButton').setAttribute('aria-expanded', String(open));
    });

    ui.$('notificationButton')?.addEventListener('click', () => toggleNotifications());
    ui.$('closeNotificationsButton')?.addEventListener('click', () => toggleNotifications(false));
    ui.$('openReportButton')?.addEventListener('click', openReportModal);
    ui.$('closeReportModalButton')?.addEventListener('click', closeReportModal);
    ui.$('cancelReportButton')?.addEventListener('click', closeReportModal);
    ui.$('reportModal')?.addEventListener('click', (event) => { if (event.target === ui.$('reportModal')) closeReportModal(); });
    ui.$('incidentAreaInput')?.addEventListener('change', setAreaCoordinates);
    ui.$('useCurrentLocationButton')?.addEventListener('click', useCurrentLocation);
    ui.$('pickOnMapButton')?.addEventListener('click', pickOnMap);
    ui.$('reportForm')?.addEventListener('submit', saveReport);
    ui.$('backToTopButton')?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    window.addEventListener('scroll', updateBackToTop, { passive: true });

    document.querySelectorAll('[data-open-report]').forEach((button) => button.addEventListener('click', openReportModal));
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      if (ui.$('reportModal')?.classList.contains('open')) closeReportModal();
      else if (ui.$('notificationPanel')?.classList.contains('open')) toggleNotifications(false);
      else closeMobileMenu();
    });
    document.addEventListener('click', (event) => {
      const panel = ui.$('notificationPanel');
      const button = ui.$('notificationButton');
      if (!panel?.classList.contains('open')) return;
      if (panel.contains(event.target) || button?.contains(event.target)) return;
      toggleNotifications(false);
    });

    renderNotifications();
    updatePickButton();
    updateBackToTop();
    window.dispatchEvent(new CustomEvent('bahaready:shell-ready'));
  }

  function updatePickButton() {
    const button = ui.$('pickOnMapButton');
    if (!button) return;
    if (page !== 'map') {
      button.textContent = 'Open live map';
      button.title = 'Exact map picking is available on the Live Map page.';
    }
  }

  function renderNotifications() {
    const list = ui.$('notificationList');
    if (!list) return;
    const scope = store.getScope();
    const items = store.db().notifications.filter((item) => item.areaId === 'all' || scope === 'all' || item.areaId === scope);
    list.innerHTML = items.length
      ? items.map((item) => `<article class="notification-item"><strong>${ui.escapeHTML(item.title)}</strong><span>${ui.escapeHTML(item.time)}</span></article>`).join('')
      : '<div class="empty-state">No notifications for this area.</div>';
  }

  function toggleNotifications(force) {
    const panel = ui.$('notificationPanel');
    const button = ui.$('notificationButton');
    if (!panel || !button) return;
    const open = typeof force === 'boolean' ? force : !panel.classList.contains('open');
    panel.classList.toggle('open', open);
    panel.setAttribute('aria-hidden', String(!open));
    button.setAttribute('aria-expanded', String(open));
  }

  function closeMobileMenu() {
    const menu = ui.$('mobileNav');
    const button = ui.$('mobileMenuButton');
    menu?.classList.remove('open');
    button?.setAttribute('aria-expanded', 'false');
  }

  function openReportModal() {
    const modal = ui.$('reportModal');
    if (!modal) return;
    lastFocused = document.activeElement;
    const scope = store.getScope();
    const defaultArea = scope === 'all' ? 'cainta' : scope;
    ui.$('incidentAreaInput').value = defaultArea;
    if (!selectedCoordinates) setAreaCoordinates();
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
    setTimeout(() => ui.$('incidentAreaInput')?.focus(), 30);
  }

  function closeReportModal() {
    const modal = ui.$('reportModal');
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
    selectedCoordinates = null;
    lastFocused?.focus?.();
  }

  function setAreaCoordinates() {
    const area = store.getArea(ui.$('incidentAreaInput')?.value);
    if (!area) {
      selectedCoordinates = null;
      ui.$('selectedCoordinateText').textContent = 'Select a city or municipality first';
      return;
    }
    selectedCoordinates = { lat: area.center[0], lng: area.center[1] };
    ui.$('selectedCoordinateText').textContent = `${area.name} center · ${area.center[0].toFixed(5)}, ${area.center[1].toFixed(5)}`;
  }

  function useCurrentLocation() {
    if (!navigator.geolocation) return ui.showToast('Geolocation is not supported by this browser.');
    const button = ui.$('useCurrentLocationButton');
    const label = button.textContent;
    button.textContent = 'Locating…';
    button.disabled = true;
    navigator.geolocation.getCurrentPosition((position) => {
      selectedCoordinates = { lat: position.coords.latitude, lng: position.coords.longitude };
      ui.$('selectedCoordinateText').textContent = `${selectedCoordinates.lat.toFixed(5)}, ${selectedCoordinates.lng.toFixed(5)}`;
      button.textContent = label;
      button.disabled = false;
      ui.showToast('Current coordinates added.');
    }, () => {
      button.textContent = label;
      button.disabled = false;
      ui.showToast('Location permission was unavailable.');
    }, { enableHighAccuracy: true, timeout: 10000 });
  }

  function pickOnMap() {
    if (page !== 'map') {
      const area = ui.$('incidentAreaInput')?.value || store.getScope();
      window.location.href = `index.html?area=${encodeURIComponent(area === 'all' ? 'cainta' : area)}&report=1&pick=1`;
      return;
    }
    const area = ui.$('incidentAreaInput')?.value;
    if (!area) return ui.showToast('Select a city or municipality first.');
    closeReportModal();
    window.dispatchEvent(new CustomEvent('bahaready:request-map-pick', { detail: { areaId: area } }));
  }

  function saveReport(event) {
    event.preventDefault();
    const areaId = ui.$('incidentAreaInput').value;
    const area = store.getArea(areaId);
    if (!area) return ui.showToast('Select a valid Rizal area.');
    const coords = selectedCoordinates || { lat: area.center[0], lng: area.center[1] };
    const report = {
      id: `local-${Date.now()}`,
      areaId,
      type: ui.$('incidentTypeInput').value,
      severity: ui.$('incidentSeverityInput').value,
      status: ui.$('incidentStatusInput').value,
      title: ui.$('incidentTitleInput').value.trim(),
      location: ui.$('incidentLocationInput').value.trim(),
      description: ui.$('incidentDescriptionInput').value.trim(),
      lat: Number(coords.lat),
      lng: Number(coords.lng),
      verified: false,
      verifiedBy: '',
      createdAt: Date.now(),
      confirmations: 0,
      source: 'local'
    };
    store.saveLocalReport(report);
    store.setScope(areaId);
    ui.$('reportForm').reset();
    selectedCoordinates = null;
    closeReportModal();
    window.dispatchEvent(new CustomEvent('bahaready:scope-changed', { detail: { scope: areaId } }));
    window.dispatchEvent(new CustomEvent('bahaready:data-changed', { detail: { report, scope: areaId } }));
    ui.showToast('Report saved locally and added to the prototype.');
  }


  function updateBackToTop() {
    const button = ui.$('backToTopButton');
    if (!button) return;
    button.classList.toggle('visible', window.scrollY > 520);
  }

  window.BahaReadyShell = {
    openReportModal,
    closeReportModal,
    renderNotifications,
    setPickedCoordinates(lat, lng) {
      selectedCoordinates = { lat: Number(lat), lng: Number(lng) };
      const text = ui.$('selectedCoordinateText');
      if (text) text.textContent = `${Number(lat).toFixed(5)}, ${Number(lng).toFixed(5)}`;
      openReportModal();
    },
    syncScopeSelectors(scope = store.getScope()) {
      ['headerAreaSelect', 'mobileAreaSelect'].forEach((id) => { if (ui.$(id)) ui.$(id).value = scope; });
      renderNotifications();
    }
  };
})();
