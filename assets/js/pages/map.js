(() => {
  'use strict';

  const store = window.BahaReadyStore;
  const ui = window.BahaReadyUI;
  const state = {
    scope: 'all',
    filter: 'all',
    search: '',
    map: null,
    markers: [],
    centerMarkers: [],
    selectedId: null,
    userMarker: null,
    pickMarker: null,
    picking: false
  };

  store.init().then(init).catch(console.error);

  function init() {
    const params = new URLSearchParams(location.search);
    const requestedArea = params.get('area');
    state.scope = requestedArea && (requestedArea === 'all' || store.getArea(requestedArea))
      ? store.setScope(requestedArea)
      : store.getScope();

    ui.fillAreaSelect(ui.$('mapAreaSelect'), true, state.scope);
    bindEvents();
    initMap();
    applyScope(state.scope, false);

    if (params.get('report') === '1' && params.get('pick') !== '1') {
      setTimeout(() => window.BahaReadyShell?.openReportModal(), 150);
    }
    if (params.get('pick') === '1') {
      setTimeout(() => startMapPick(requestedArea || 'cainta'), 350);
    }

    const requestedReport = params.get('selected');
    if (requestedReport) {
      setTimeout(() => selectReport(requestedReport, true), 420);
    }
  }

  function bindEvents() {
    ui.$('heroReportButton')?.addEventListener('click', () => window.BahaReadyShell?.openReportModal());
    ui.$('dismissAdvisoryButton')?.addEventListener('click', () => { ui.$('advisoryWrap').hidden = true; });
    ui.$('mapAreaSelect')?.addEventListener('change', () => {
      const scope = store.setScope(ui.$('mapAreaSelect').value);
      window.BahaReadyShell?.syncScopeSelectors(scope);
      applyScope(scope, true);
    });
    ui.$('mapSearchInput')?.addEventListener('input', () => {
      state.search = ui.$('mapSearchInput').value.trim().toLowerCase();
      renderMarkers();
      renderRecentReports();
    });
    ui.$('filterRow')?.addEventListener('click', (event) => {
      const chip = event.target.closest('[data-filter]');
      if (!chip) return;
      state.filter = chip.dataset.filter;
      ui.$('filterRow').querySelectorAll('[data-filter]').forEach((button) => button.classList.toggle('active', button === chip));
      renderMarkers();
      renderRecentReports();
    });
    ui.$('locateMeButton')?.addEventListener('click', locateUser);
    ui.$('resetMapButton')?.addEventListener('click', () => moveMapToScope(state.scope));
    ui.$('cancelLocationPickButton')?.addEventListener('click', cancelMapPick);
    ui.$('shareReportButton')?.addEventListener('click', shareSelected);
    ui.$('confirmReportButton')?.addEventListener('click', confirmSelected);
    ui.$('deleteLocalReportButton')?.addEventListener('click', deleteSelected);

    ui.$('recentReportList')?.addEventListener('click', (event) => {
      const card = event.target.closest('[data-report-id]');
      if (card) selectReport(card.dataset.reportId, true);
    });
    ui.activateCardKeyboard(ui.$('recentReportList'), '[data-report-id]', (card) => selectReport(card.dataset.reportId, true));

    window.addEventListener('bahaready:scope-changed', (event) => applyScope(event.detail.scope, true));
    window.addEventListener('bahaready:data-changed', (event) => {
      applyScope(event.detail.scope || store.getScope(), true);
      selectReport(event.detail.report.id, true);
    });
    window.addEventListener('bahaready:request-map-pick', (event) => startMapPick(event.detail.areaId));
  }

  function initMap() {
    const loading = ui.$('mapLoading');
    if (!window.L) {
      loading.textContent = 'The map library could not load. Connect to the internet and refresh.';
      return;
    }

    const meta = store.db().meta;
    state.map = L.map('incidentMap', { zoomControl: true, minZoom: 9, maxZoom: 18, preferCanvas: true }).setView(meta.mapCenter, meta.mapZoom);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(state.map);
    state.map.setMaxBounds(L.latLngBounds(meta.mapBounds).pad(.45));
    state.map.on('click', handleMapClick);
    state.map.whenReady(() => {
      loading.hidden = true;
      setTimeout(() => state.map.invalidateSize(), 80);
      moveMapToScope(state.scope);
      renderMarkers();
    });
  }

  function applyScope(scope, moveMap) {
    state.scope = scope === 'all' || store.getArea(scope) ? scope : 'all';
    store.setScope(state.scope);
    window.BahaReadyShell?.syncScopeSelectors(state.scope);
    if (ui.$('mapAreaSelect')) ui.$('mapAreaSelect').value = state.scope;
    state.search = '';
    state.filter = 'all';
    if (ui.$('mapSearchInput')) ui.$('mapSearchInput').value = '';
    ui.$('filterRow')?.querySelectorAll('[data-filter]').forEach((button) => button.classList.toggle('active', button.dataset.filter === 'all'));
    clearSelected();
    renderScopeHeader();
    renderSummary();
    renderRecentReports();
    renderCenterPreview();
    renderMarkers();
    if (moveMap) moveMapToScope(state.scope);
  }

  function renderScopeHeader() {
    const area = state.scope === 'all' ? null : store.getArea(state.scope);
    const status = store.getScopeStatus(state.scope);
    const name = area ? `${area.name}, Rizal` : 'Province of Rizal';
    const reports = store.getScopedReports(state.scope);
    const centers = store.getScopedCenters(state.scope);

    ui.$('heroScopeName').textContent = name;
    ui.$('heroTitle').textContent = area ? `Check flood and road conditions in ${area.name}.` : 'Check flood and road conditions across Rizal.';
    ui.$('heroDescription').textContent = area
      ? `View incident reports, road concerns, evacuation centers, and emergency information for ${area.name}.`
      : 'Switch between Rizal areas to focus the map and community status without scrolling through one oversized page.';
    ui.$('alertLevel').textContent = status.alertLevel;
    ui.$('statusUpdated').textContent = ui.relativeMinutes(status.updatedMinutesAgo, true);
    ui.$('rainfallLabel').textContent = status.rainfallLabel || 'Reported area impact';
    ui.$('impactPercent').textContent = `${status.impactPercent}%`;
    ui.$('impactBar').style.width = `${status.impactPercent}%`;
    ui.$('activeReportCount').textContent = reports.filter((report) => report.status !== 'resolved').length;
    ui.$('blockedRoadCount').textContent = reports.filter((report) => report.type === 'road').length;
    ui.$('openCenterCount').textContent = centers.filter((center) => center.status === 'open').length;
    ui.$('advisoryWrap').hidden = false;
    ui.$('advisoryTitle').textContent = status.advisoryTitle || `${name} community advisory`;
    ui.$('advisoryMessage').textContent = status.advisoryMessage || 'Use community reports as leads and confirm urgent decisions through official advisories.';
    ui.$('mapSectionTitle').textContent = area ? `${area.name} Incident Map` : 'Rizal Community Incident Map';
    ui.$('mapSectionDescription').textContent = area ? `Showing demo incidents and centers in ${area.name}.` : 'Browse demo incidents across Rizal or focus on one city or municipality.';
    ui.$('lastUpdatedText').textContent = ui.relativeMinutes(status.updatedMinutesAgo);
  }

  function renderSummary() {
    const reports = store.getScopedReports(state.scope);
    ui.$('floodStat').textContent = reports.filter((report) => report.type === 'flood').length;
    ui.$('roadStat').textContent = reports.filter((report) => report.type === 'road').length;
    ui.$('drainageStat').textContent = reports.filter((report) => report.type === 'drainage').length;
    ui.$('rescueStat').textContent = reports.filter((report) => report.type === 'rescue').length;
  }

  function filteredReports() {
    return store.getScopedReports(state.scope).filter((report) => {
      const typeMatch = state.filter === 'all' || state.filter === report.type;
      const haystack = `${report.title} ${report.location} ${report.description} ${store.getAreaName(report.areaId)}`.toLowerCase();
      return typeMatch && (!state.search || haystack.includes(state.search));
    });
  }

  function renderMarkers() {
    if (!state.map) return;
    [...state.markers, ...state.centerMarkers].forEach((marker) => marker.remove());
    state.markers = [];
    state.centerMarkers = [];

    filteredReports().forEach((report) => {
      const selected = String(report.id) === String(state.selectedId);
      const marker = L.circleMarker([report.lat, report.lng], {
        radius: selected ? 10 : 7,
        weight: selected ? 4 : 3,
        color: '#ffffff',
        fillColor: markerColor(report.type),
        fillOpacity: 1,
        className: 'incident-circle-marker'
      }).addTo(state.map).bindPopup(`<span class="popup-area">${ui.escapeHTML(store.getAreaName(report.areaId))}</span><strong class="popup-title">${ui.escapeHTML(report.title)}</strong><span class="popup-location">${ui.escapeHTML(report.location)}</span>`);
      marker.on('click', () => selectReport(report.id, false));
      marker.reportId = report.id;
      state.markers.push(marker);
    });

    const showCenters = state.filter === 'evacuation' || (state.filter === 'all' && state.scope !== 'all');
    if (showCenters) {
      store.getScopedCenters(state.scope).filter((center) => {
        const haystack = `${center.name} ${center.location} ${store.getAreaName(center.areaId)}`.toLowerCase();
        return !state.search || haystack.includes(state.search);
      }).forEach((center) => {
        const marker = L.circleMarker([center.lat, center.lng], { radius: 7, weight: 3, color: '#ffffff', fillColor: '#2d8063', fillOpacity: 1 })
          .addTo(state.map)
          .bindPopup(`<span class="popup-area">Evacuation center · ${ui.escapeHTML(store.getAreaName(center.areaId))}</span><strong class="popup-title">${ui.escapeHTML(center.name)}</strong><span class="popup-location">${ui.escapeHTML(center.location)}</span>`);
        state.centerMarkers.push(marker);
      });
    }
  }

  function markerColor(type) {
    return ({ flood: '#2d7db3', road: '#c45b3f', drainage: '#9a6a23', rescue: '#b53b58' })[type] || '#0f6674';
  }

  function moveMapToScope(scope) {
    if (!state.map) return;
    if (scope === 'all') state.map.fitBounds(store.db().meta.mapBounds, { padding: [24, 24] });
    else {
      const area = store.getArea(scope);
      state.map.setView(area.center, area.zoom || 13, { animate: true });
    }
    setTimeout(() => state.map.invalidateSize(), 80);
  }

  function renderRecentReports() {
    const list = ui.$('recentReportList');
    if (!list) return;
    const reports = filteredReports().slice().sort((a, b) => ui.reportAgeMinutes(a) - ui.reportAgeMinutes(b)).slice(0, 6);
    list.innerHTML = reports.length ? reports.map((report) => ui.reportCard(report, { compact: true })).join('') : '<div class="empty-state">No reports match the current map filters.</div>';
    ui.$('recentReportsCount').textContent = `${filteredReports().length} total`;
  }

  function renderCenterPreview() {
    const centers = store.getScopedCenters(state.scope).slice(0, 4);
    ui.$('centerPreviewList').innerHTML = centers.length ? centers.map(ui.centerCard).join('') : '<div class="empty-state">No center data for this area.</div>';
    ui.$('centerPreviewCount').textContent = `${store.getScopedCenters(state.scope).filter((center) => center.status === 'open').length} open`;
  }

  function selectReport(id, pan) {
    const report = store.getAllReports().find((item) => String(item.id) === String(id));
    if (!report) return;
    state.selectedId = report.id;
    ui.$('detailEmpty').hidden = true;
    ui.$('detailContent').hidden = false;
    ui.$('detailTypeBadge').textContent = ui.typeLabel(report.type);
    ui.$('detailSeverityBadge').textContent = report.severity;
    ui.$('detailSeverityBadge').className = `severity-badge ${report.severity}`;
    ui.$('detailArea').textContent = store.getAreaName(report.areaId);
    ui.$('detailTitle').textContent = report.title;
    ui.$('detailLocation').textContent = report.location;
    ui.$('detailTime').textContent = ui.relativeReportTime(report);
    ui.$('detailVerification').textContent = report.verified ? (report.verifiedBy || 'Verified') : 'Pending review';
    ui.$('detailStatus').textContent = report.status;
    ui.$('detailConfirmations').textContent = store.getConfirmationCount(report);
    ui.$('detailDescription').textContent = report.description;
    ui.$('detailCoordinates').textContent = `${Number(report.lat).toFixed(5)}, ${Number(report.lng).toFixed(5)}`;
    ui.$('deleteLocalReportButton').hidden = report.source !== 'local';
    renderMarkers();
    if (pan && state.map) {
      state.map.setView([report.lat, report.lng], Math.max(14, state.map.getZoom()), { animate: true });
      const marker = state.markers.find((item) => String(item.reportId) === String(report.id));
      marker?.openPopup();
      ui.$('mapSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function clearSelected() {
    state.selectedId = null;
    ui.$('detailEmpty').hidden = false;
    ui.$('detailContent').hidden = true;
  }

  function startMapPick(areaId) {
    if (!state.map) return ui.showToast('The map is not ready yet.');
    window.BahaReadyShell?.closeReportModal();
    const area = store.getArea(areaId);
    if (area) applyScope(area.id, true);
    state.picking = true;
    ui.$('locationPickBanner').hidden = false;
    state.map.getContainer().classList.add('picking-location');
    ui.$('mapSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
    ui.showToast('Click anywhere on the map to place the report pin.');
  }

  function handleMapClick(event) {
    if (!state.picking) return;
    if (state.pickMarker) state.pickMarker.remove();
    state.pickMarker = L.circleMarker(event.latlng, { radius: 9, color: '#0f6674', weight: 3, fillColor: '#ffffff', fillOpacity: 1 }).addTo(state.map);
    finishMapPick();
    window.BahaReadyShell?.setPickedCoordinates(event.latlng.lat, event.latlng.lng);
  }

  function finishMapPick() {
    state.picking = false;
    ui.$('locationPickBanner').hidden = true;
    state.map?.getContainer().classList.remove('picking-location');
  }

  function cancelMapPick() {
    finishMapPick();
    window.BahaReadyShell?.openReportModal();
  }

  function locateUser() {
    if (!navigator.geolocation) return ui.showToast('Geolocation is not supported by this browser.');
    const button = ui.$('locateMeButton');
    const original = button.innerHTML;
    button.textContent = 'Locating…';
    button.disabled = true;
    navigator.geolocation.getCurrentPosition((position) => {
      const latlng = [position.coords.latitude, position.coords.longitude];
      state.userMarker?.remove();
      state.userMarker = L.circleMarker(latlng, { radius: 8, color: '#0f6674', weight: 3, fillColor: '#ffffff', fillOpacity: 1 }).addTo(state.map).bindPopup('Your approximate location');
      state.map.setView(latlng, 15, { animate: true });
      state.userMarker.openPopup();
      button.innerHTML = original;
      button.disabled = false;
    }, () => {
      button.innerHTML = original;
      button.disabled = false;
      ui.showToast('Location permission was denied or unavailable.');
    }, { enableHighAccuracy: true, timeout: 10000 });
  }

  async function shareSelected() {
    const report = store.getAllReports().find((item) => String(item.id) === String(state.selectedId));
    if (!report) return;
    const text = `${report.title} — ${report.location}, ${store.getAreaName(report.areaId)}, Rizal. BahaReady academic demo report.`;
    try {
      if (navigator.share) await navigator.share({ title: 'BahaReady Update', text });
      else if (navigator.clipboard) { await navigator.clipboard.writeText(text); ui.showToast('Report summary copied to clipboard.'); }
      else ui.showToast(text);
    } catch (_) {
      ui.showToast('Sharing was cancelled.');
    }
  }

  function confirmSelected() {
    const report = store.getAllReports().find((item) => String(item.id) === String(state.selectedId));
    if (!report) return;
    ui.$('detailConfirmations').textContent = store.confirmReport(report);
    ui.showToast('Your confirmation was saved on this device.');
  }

  function deleteSelected() {
    const report = store.getAllReports().find((item) => String(item.id) === String(state.selectedId));
    if (!report || report.source !== 'local') return;
    store.deleteLocalReport(report.id);
    clearSelected();
    renderSummary();
    renderMarkers();
    renderRecentReports();
    ui.showToast('Your local report was deleted.');
  }
})();
