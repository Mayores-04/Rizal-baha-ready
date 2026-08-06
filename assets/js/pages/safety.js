(() => {
  'use strict';

  const store = window.BahaReadyStore;
  const ui = window.BahaReadyUI;
  let scope = 'all';

  store.init().then(init).catch(console.error);

  function init() {
    scope = store.getScope();
    ui.fillAreaSelect(ui.$('safetyAreaSelect'), true, scope);
    ui.$('safetyAreaSelect')?.addEventListener('change', () => {
      scope = store.setScope(ui.$('safetyAreaSelect').value);
      window.BahaReadyShell?.syncScopeSelectors(scope);
      renderContacts();
    });
    window.addEventListener('bahaready:scope-changed', (event) => {
      scope = event.detail.scope;
      if (ui.$('safetyAreaSelect')) ui.$('safetyAreaSelect').value = scope;
      renderContacts();
    });
    renderTips();
    renderContacts();
  }

  function renderTips() {
    const tips = store.db().safetyTips;
    ui.$('safetyGrid').innerHTML = tips.map((tip, index) => `<article class="safety-card">
      <span class="safety-number">${String(index + 1).padStart(2, '0')}</span>
      <h3>${ui.escapeHTML(tip.title)}</h3>
      <p>${ui.escapeHTML(tip.description)}</p>
    </article>`).join('');
  }

  function renderContacts() {
    const area = scope === 'all' ? null : store.getArea(scope);
    const contacts = store.getContacts(scope);
    ui.$('safetyContactTitle').textContent = area ? `${area.name} emergency contacts` : 'Rizal emergency directory';
    ui.$('safetyContactDescription').textContent = area
      ? `Showing the national emergency number and the available directory entry for ${area.name}.`
      : 'Showing national emergency access and the supplied Cainta rescue directory.';
    ui.$('safetyContactList').innerHTML = contacts.map(ui.contactCard).join('');
  }
})();
