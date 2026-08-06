(() => {
  'use strict';

  const store = window.BahaReadyStore;
  const ui = window.BahaReadyUI;
  const state = { scope: 'all', type: 'all', search: '', sort: 'newest', selectedId: null };

  store.init().then(init).catch(console.error);

  function init() {
    const requested = new URLSearchParams(location.search).get('area');
    state.scope = requested && (requested === 'all' || store.getArea(requested)) ? store.setScope(requested) : store.getScope();
    ui.fillAreaSelect(ui.$('reportsAreaSelect'), true, state.scope);
    bindEvents();
    renderAll();
  }

  function bindEvents() {
    ui.$('reportsAreaSelect')?.addEventListener('change', () => {
      state.scope = store.setScope(ui.$('reportsAreaSelect').value);
      window.BahaReadyShell?.syncScopeSelectors(state.scope);
      clearSelection();
      renderAll();
      resetReportScroll();
    });
    ui.$('reportSearchInput')?.addEventListener('input', () => {
      state.search = ui.$('reportSearchInput').value.trim().toLowerCase();
      renderReportList();
      resetReportScroll();
    });
    ui.$('reportTypeFilters')?.addEventListener('click', (event) => {
      const chip = event.target.closest('[data-filter]');
      if (!chip) return;
      state.type = chip.dataset.filter;
      ui.$('reportTypeFilters').querySelectorAll('[data-filter]').forEach((button) => button.classList.toggle('active', button === chip));
      renderReportList();
      resetReportScroll();
    });
    ui.$('reportSortSelect')?.addEventListener('change', () => {
      state.sort = ui.$('reportSortSelect').value;
      renderReportList();
      resetReportScroll();
    });
    ui.$('reportList')?.addEventListener('click', (event) => {
      const card = event.target.closest('[data-report-id]');
      if (card) selectReport(card.dataset.reportId);
    });
    ui.activateCardKeyboard(ui.$('reportList'), '[data-report-id]', (card) => selectReport(card.dataset.reportId));
    ui.$('exportReportsButton')?.addEventListener('click', () => {
      store.exportSnapshot(state.scope);
      ui.showToast('JSON data snapshot exported.');
    });
    ui.$('detailShareButton')?.addEventListener('click', shareSelected);
    ui.$('detailConfirmButton')?.addEventListener('click', confirmSelected);
    ui.$('detailDeleteButton')?.addEventListener('click', deleteSelected);
    ui.$('detailMapLink')?.addEventListener('click', (event) => {
      const report = selectedReport();
      if (report) event.currentTarget.href = `index.html?area=${encodeURIComponent(report.areaId)}&selected=${encodeURIComponent(report.id)}`;
    });
    window.addEventListener('bahaready:scope-changed', (event) => {
      state.scope = event.detail.scope;
      if (ui.$('reportsAreaSelect')) ui.$('reportsAreaSelect').value = state.scope;
      clearSelection();
      renderAll();
    });
    window.addEventListener('bahaready:data-changed', (event) => {
      state.scope = event.detail.scope || store.getScope();
      if (ui.$('reportsAreaSelect')) ui.$('reportsAreaSelect').value = state.scope;
      renderAll();
      selectReport(event.detail.report.id);
    });
  }

  function renderAll() {
    renderHeading();
    renderReportList();
    renderSidebarSupport();
    if (!state.selectedId) selectFirstVisibleReport();
  }

  function renderHeading() {
    const area = state.scope === 'all' ? null : store.getArea(state.scope);
    ui.$('reportsPageTitle').textContent = area ? `${area.name} Incident Reports` : 'Rizal Incident Reports';
    ui.$('reportsPageDescription').textContent = area
      ? `Review all demo reports for ${area.name}. The report list scrolls independently, so the page header and filters stay easy to reach.`
      : 'Review all demo reports across Rizal. The report list scrolls independently, so the page does not become excessively long.';
  }

  function visibleReports() {
    let reports = store.getScopedReports(state.scope).filter((report) => {
      const typeMatch = state.type === 'all' || report.type === state.type;
      const haystack = `${report.title} ${report.location} ${report.description} ${store.getAreaName(report.areaId)} ${report.status}`.toLowerCase();
      return typeMatch && (!state.search || haystack.includes(state.search));
    });

    reports = reports.slice();
    if (state.sort === 'severity') reports.sort((a, b) => ui.severityRank(b.severity) - ui.severityRank(a.severity) || ui.reportAgeMinutes(a) - ui.reportAgeMinutes(b));
    else if (state.sort === 'verified') reports.sort((a, b) => Number(b.verified) - Number(a.verified) || ui.reportAgeMinutes(a) - ui.reportAgeMinutes(b));
    else if (state.sort === 'area') reports.sort((a, b) => store.getAreaName(a.areaId).localeCompare(store.getAreaName(b.areaId)) || ui.reportAgeMinutes(a) - ui.reportAgeMinutes(b));
    else if (state.sort === 'oldest') reports.sort((a, b) => ui.reportAgeMinutes(b) - ui.reportAgeMinutes(a));
    else reports.sort((a, b) => ui.reportAgeMinutes(a) - ui.reportAgeMinutes(b));
    return reports;
  }

  function renderReportList() {
    const reports = visibleReports();
    ui.$('reportList').innerHTML = reports.length ? reports.map((report) => ui.reportCard(report)).join('') : '<div class="empty-state">No reports match the current filters.</div>';
    ui.$('visibleReportCount').textContent = `${reports.length} report${reports.length === 1 ? '' : 's'}`;
    ui.$('verifiedReportCount').textContent = reports.filter((report) => report.verified).length;
    ui.$('pendingReportCount').textContent = reports.filter((report) => !report.verified).length;
    ui.$('criticalReportCount').textContent = reports.filter((report) => report.severity === 'critical' || report.severity === 'high').length;
    ui.$('reportList').querySelectorAll('[data-report-id]').forEach((card) => card.classList.toggle('selected', String(card.dataset.reportId) === String(state.selectedId)));
    if (state.selectedId && !reports.some((report) => String(report.id) === String(state.selectedId))) clearSelection();
  }

  function selectFirstVisibleReport() {
    const first = visibleReports()[0];
    if (first) selectReport(first.id, false);
    else clearSelection();
  }

  function selectReport(id, scrollIntoView = true) {
    const report = store.getAllReports().find((item) => String(item.id) === String(id));
    if (!report) return;
    state.selectedId = report.id;
    ui.$('reportDetailEmpty').hidden = true;
    ui.$('reportDetailContent').hidden = false;
    ui.$('reportDetailType').textContent = ui.typeLabel(report.type);
    ui.$('reportDetailSeverity').textContent = report.severity;
    ui.$('reportDetailSeverity').className = `severity-badge ${report.severity}`;
    ui.$('reportDetailArea').textContent = store.getAreaName(report.areaId);
    ui.$('reportDetailTitle').textContent = report.title;
    ui.$('reportDetailLocation').textContent = report.location;
    ui.$('reportDetailTime').textContent = ui.relativeReportTime(report);
    ui.$('reportDetailVerification').textContent = report.verified ? (report.verifiedBy || 'Verified') : 'Pending review';
    ui.$('reportDetailStatus').textContent = report.status;
    ui.$('reportDetailConfirmations').textContent = store.getConfirmationCount(report);
    ui.$('reportDetailDescription').textContent = report.description;
    ui.$('reportDetailCoordinates').textContent = `${Number(report.lat).toFixed(5)}, ${Number(report.lng).toFixed(5)}`;
    ui.$('detailDeleteButton').hidden = report.source !== 'local';
    ui.$('detailMapLink').href = `index.html?area=${encodeURIComponent(report.areaId)}&selected=${encodeURIComponent(report.id)}`;
    ui.$('reportList').querySelectorAll('[data-report-id]').forEach((card) => card.classList.toggle('selected', String(card.dataset.reportId) === String(report.id)));
    if (scrollIntoView && window.innerWidth < 980) ui.$('reportDetailPanel').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function clearSelection() {
    state.selectedId = null;
    ui.$('reportDetailEmpty').hidden = false;
    ui.$('reportDetailContent').hidden = true;
    ui.$('reportList')?.querySelectorAll('.selected').forEach((card) => card.classList.remove('selected'));
  }

  function selectedReport() {
    return store.getAllReports().find((item) => String(item.id) === String(state.selectedId)) || null;
  }

  function renderSidebarSupport() {
    const centers = store.getScopedCenters(state.scope);
    const contacts = store.getContacts(state.scope);
    ui.$('reportsCenterCount').textContent = `${centers.filter((center) => center.status === 'open').length} open`;
    ui.$('reportsCenterList').innerHTML = centers.length ? centers.map(ui.centerCard).join('') : '<div class="empty-state">No center data for this area.</div>';
    ui.$('reportsContactList').innerHTML = contacts.map(ui.contactCard).join('');
  }

  async function shareSelected() {
    const report = selectedReport();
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
    const report = selectedReport();
    if (!report) return;
    ui.$('reportDetailConfirmations').textContent = store.confirmReport(report);
    ui.showToast('Your confirmation was saved on this device.');
  }

  function deleteSelected() {
    const report = selectedReport();
    if (!report || report.source !== 'local') return;
    store.deleteLocalReport(report.id);
    clearSelection();
    renderAll();
    ui.showToast('Your local report was deleted.');
  }

  function resetReportScroll() {
    const region = ui.$('reportScrollRegion');
    if (region) region.scrollTop = 0;
  }
})();
