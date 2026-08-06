(() => {
  'use strict';

  const store = window.BahaReadyStore;
  const ui = window.BahaReadyUI;
  let scope = 'all';
  let query = '';

  store.init().then(init).catch(console.error);

  function init() {
    scope = store.getScope();
    ui.$('areaSearchInput')?.addEventListener('input', () => {
      query = ui.$('areaSearchInput').value.trim().toLowerCase();
      renderAreaCards();
    });
    ui.$('areaCardGrid')?.addEventListener('click', (event) => {
      const card = event.target.closest('[data-area-id]');
      if (card) selectArea(card.dataset.areaId, true);
    });
    ui.activateCardKeyboard(ui.$('areaCardGrid'), '[data-area-id]', (card) => selectArea(card.dataset.areaId, true));
    ui.$('areaDetailMapLink')?.addEventListener('click', (event) => {
      event.currentTarget.href = `index.html?area=${encodeURIComponent(scope === 'all' ? 'cainta' : scope)}`;
    });
    ui.$('areaDetailReportsLink')?.addEventListener('click', (event) => {
      event.currentTarget.href = `reports.html?area=${encodeURIComponent(scope)}`;
    });
    window.addEventListener('bahaready:scope-changed', (event) => selectArea(event.detail.scope, false));
    window.addEventListener('bahaready:data-changed', () => renderAll());
    renderAll();
  }

  function renderAll() {
    renderProvinceSummary();
    renderAreaCards();
    renderAreaDetail();
  }

  function selectArea(areaId, announce) {
    if (areaId !== 'all' && !store.getArea(areaId)) return;
    scope = store.setScope(areaId);
    window.BahaReadyShell?.syncScopeSelectors(scope);
    renderAreaCards();
    renderAreaDetail();
    if (announce) ui.showToast(`Showing ${store.getAreaName(scope)} status.`);
  }

  function renderProvinceSummary() {
    const reports = store.getAllReports();
    const centers = store.getAllCenters();
    const highest = store.db().areas.slice().sort((a, b) => ui.alertRank(b.alertTone) - ui.alertRank(a.alertTone))[0];
    ui.$('provinceReportCount').textContent = reports.length;
    ui.$('provinceCenterCount').textContent = centers.filter((center) => center.status === 'open').length;
    ui.$('provinceAreaCount').textContent = store.db().areas.length;
    ui.$('highestAlertArea').textContent = highest.name;
    ui.$('highestAlertLabel').textContent = highest.alertLevel;
  }

  function renderAreaCards() {
    const reports = store.getAllReports();
    const centers = store.getAllCenters();
    const areas = store.db().areas
      .filter((area) => !query || `${area.name} ${area.kind} ${area.alertLevel}`.toLowerCase().includes(query))
      .sort((a, b) => ui.alertRank(b.alertTone) - ui.alertRank(a.alertTone) || a.name.localeCompare(b.name));

    ui.$('areaCardGrid').innerHTML = areas.length ? areas.map((area) => {
      const areaReports = reports.filter((report) => report.areaId === area.id);
      const openCenters = centers.filter((center) => center.areaId === area.id && center.status === 'open').length;
      return `<article class="area-card ${scope === area.id ? 'selected' : ''}" data-area-id="${area.id}" tabindex="0" role="button" aria-label="View ${ui.escapeHTML(area.name)} status">
        <div class="area-card-top"><div><h3>${ui.escapeHTML(area.name)}</h3><span class="area-card-kind">${ui.escapeHTML(area.kind)} · Rizal</span></div><span class="area-status-badge ${area.alertTone}">${ui.escapeHTML(area.alertLevel.replace(' alert', ''))}</span></div>
        <div class="area-card-metrics"><div><strong>${areaReports.length}</strong><span>Reports</span></div><div><strong>${areaReports.filter((report) => report.type === 'road').length}</strong><span>Road</span></div><div><strong>${openCenters}</strong><span>Centers</span></div></div>
        <div class="area-card-footer"><span>${ui.escapeHTML(area.rainfallLabel)}</span><strong>View details →</strong></div>
      </article>`;
    }).join('') : '<div class="empty-state">No Rizal area matches your search.</div>';

    ui.$('areaListCount').textContent = `${areas.length} areas`;
  }

  function renderAreaDetail() {
    const isProvince = scope === 'all';
    const area = isProvince ? null : store.getArea(scope);
    const reports = store.getScopedReports(scope);
    const centers = store.getScopedCenters(scope);
    const contacts = store.getContacts(scope);
    const status = isProvince ? store.db().provinceSummary : area;

    ui.$('areaDetailName').textContent = isProvince ? 'Province of Rizal' : area.name;
    ui.$('areaDetailKind').textContent = isProvince ? '1 city · 13 municipalities' : `${area.kind} · Rizal`;
    ui.$('areaDetailAlert').textContent = status.alertLevel;
    ui.$('areaDetailAlert').className = `area-status-badge ${status.alertTone}`;
    ui.$('areaDetailImpact').textContent = `${status.impactPercent}%`;
    ui.$('areaDetailImpactBar').style.width = `${status.impactPercent}%`;
    ui.$('areaDetailRainfall').textContent = status.rainfallLabel;
    ui.$('areaDetailUpdated').textContent = ui.relativeMinutes(status.updatedMinutesAgo, true);
    ui.$('areaDetailReports').textContent = reports.length;
    ui.$('areaDetailRoads').textContent = reports.filter((report) => report.type === 'road').length;
    ui.$('areaDetailRescue').textContent = reports.filter((report) => report.type === 'rescue').length;
    ui.$('areaDetailCenters').textContent = centers.filter((center) => center.status === 'open').length;
    ui.$('areaDetailMapLink').href = `index.html?area=${encodeURIComponent(scope)}`;
    ui.$('areaDetailReportsLink').href = `reports.html?area=${encodeURIComponent(scope)}`;

    const places = isProvince ? store.db().areas.map((item) => `${item.name} — ${item.kind}`) : (area.places || []);
    ui.$('areaPlacesList').innerHTML = places.map((place) => `<li>${ui.escapeHTML(place)}</li>`).join('');

    const visibleCenters = isProvince ? centers.slice(0, 8) : centers;
    ui.$('areaCenterList').innerHTML = visibleCenters.length ? visibleCenters.map(ui.centerCard).join('') : '<div class="empty-state">No evacuation center data.</div>';
    ui.$('areaContactList').innerHTML = contacts.map(ui.contactCard).join('');
  }
})();
