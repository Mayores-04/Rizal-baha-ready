(() => {
  'use strict';

  const STORAGE_REPORTS = 'bahaready_rizal_local_reports_v4';
  const STORAGE_CONFIRMATIONS = 'bahaready_rizal_confirmations_v4';
  const STORAGE_SCOPE = 'bahaready_rizal_scope_v4';

  let database = null;
  let loadPromise = null;

  function loadJSON(key, fallback) {
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || 'null');
      return parsed ?? fallback;
    } catch (_) {
      return fallback;
    }
  }

  async function init() {
    if (database) return database;
    if (loadPromise) return loadPromise;

    loadPromise = (async () => {
      if (location.protocol !== 'file:') {
        try {
          const response = await fetch('data/db.json', { cache: 'no-store' });
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          database = await response.json();
          return database;
        } catch (error) {
          console.warn('BahaReady: using bundled fallback data.', error);
        }
      }

      database = window.BAHAREADY_SEED;
      if (!database) throw new Error('BahaReady seed data is unavailable.');
      return database;
    })();

    return loadPromise;
  }

  function db() {
    if (!database) throw new Error('Call BahaReadyStore.init() before reading data.');
    return database;
  }

  function getArea(id) {
    return db().areas.find((area) => area.id === id) || null;
  }

  function getAreaName(id) {
    return getArea(id)?.name || 'Rizal';
  }

  function getScope() {
    const stored = localStorage.getItem(STORAGE_SCOPE) || 'all';
    return stored === 'all' || getArea(stored) ? stored : 'all';
  }

  function setScope(scope) {
    const valid = scope === 'all' || getArea(scope) ? scope : 'all';
    localStorage.setItem(STORAGE_SCOPE, valid);
    return valid;
  }

  function getLocalReports() {
    const value = loadJSON(STORAGE_REPORTS, []);
    return Array.isArray(value) ? value : [];
  }

  function getAllReports() {
    return [...getLocalReports(), ...db().reports];
  }

  function getScopedReports(scope = getScope()) {
    const reports = getAllReports();
    return scope === 'all' ? reports : reports.filter((report) => report.areaId === scope);
  }

  function getAllCenters() {
    return db().evacuationCenters;
  }

  function getScopedCenters(scope = getScope()) {
    return scope === 'all' ? getAllCenters() : getAllCenters().filter((center) => center.areaId === scope);
  }

  function getScopeStatus(scope = getScope()) {
    return scope === 'all' ? db().provinceSummary : getArea(scope);
  }

  function saveLocalReport(report) {
    const reports = getLocalReports();
    reports.unshift(report);
    localStorage.setItem(STORAGE_REPORTS, JSON.stringify(reports));
    return report;
  }

  function deleteLocalReport(id) {
    const current = getLocalReports();
    const next = current.filter((report) => String(report.id) !== String(id));
    localStorage.setItem(STORAGE_REPORTS, JSON.stringify(next));
    return current.length !== next.length;
  }

  function getConfirmationOverrides() {
    const value = loadJSON(STORAGE_CONFIRMATIONS, {});
    return value && typeof value === 'object' ? value : {};
  }

  function getConfirmationCount(report) {
    const overrides = getConfirmationOverrides();
    return overrides[String(report.id)] ?? Number(report.confirmations || 0);
  }

  function confirmReport(report) {
    const overrides = getConfirmationOverrides();
    const next = getConfirmationCount(report) + 1;
    overrides[String(report.id)] = next;
    localStorage.setItem(STORAGE_CONFIRMATIONS, JSON.stringify(overrides));
    return next;
  }

  function getContacts(scope = getScope()) {
    const national = db().contacts.filter((contact) => contact.areaId === 'all');
    if (scope === 'all') {
      return [...national, ...db().contacts.filter((contact) => contact.areaId === 'cainta')];
    }
    return [...national, ...db().contacts.filter((contact) => contact.areaId === scope)];
  }

  function exportSnapshot(scope = getScope()) {
    const snapshot = {
      exportedAt: new Date().toISOString(),
      scope,
      selectedArea: scope === 'all' ? 'All Rizal' : getAreaName(scope),
      note: 'Academic prototype data. Demo incidents are not official advisories.',
      reports: getScopedReports(scope),
      evacuationCenters: getScopedCenters(scope),
      localReports: getLocalReports()
    };

    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `bahaready-${scope}-snapshot.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  window.BahaReadyStore = {
    init,
    db,
    getArea,
    getAreaName,
    getScope,
    setScope,
    getLocalReports,
    getAllReports,
    getScopedReports,
    getAllCenters,
    getScopedCenters,
    getScopeStatus,
    saveLocalReport,
    deleteLocalReport,
    getConfirmationCount,
    confirmReport,
    getContacts,
    exportSnapshot
  };
})();
