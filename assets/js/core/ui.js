(() => {
  'use strict';

  const iconPaths = {
    flood: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8c2.2-1.8 4.2-1.8 6 0s3.8 1.8 6 0 4.2-1.8 6 0M3 14c2.2-1.8 4.2-1.8 6 0s3.8 1.8 6 0 4.2-1.8 6 0"/></svg>',
    road: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10l2 18H5L7 3Z"/><path d="M12 6v4M12 14v4"/></svg>',
    drainage: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M6 11h12M8 15h8M10 19h4"/></svg>',
    rescue: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M3 12h18"/></svg>',
    center: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 11 9-7 9 7"/><path d="M5 10v10h14V10M9 20v-6h6v6"/></svg>',
    location: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>',
    search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.3-3.3"/></svg>'
  };

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>'"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' })[char]);
  }

  function typeLabel(type) {
    return ({ flood: 'Flood', road: 'Road', drainage: 'Drainage', rescue: 'Rescue', evacuation: 'Evacuation' })[type] || 'Report';
  }

  function typeIcon(type) {
    return iconPaths[type] || iconPaths.flood;
  }

  function severityRank(value) {
    return ({ low: 1, moderate: 2, high: 3, critical: 4 })[value] || 0;
  }

  function alertRank(value) {
    return ({ low: 1, moderate: 2, elevated: 3, high: 4 })[value] || 0;
  }

  function reportAgeMinutes(report) {
    return report.createdAt
      ? Math.max(0, (Date.now() - Number(report.createdAt)) / 60000)
      : Number(report.createdMinutesAgo || 0);
  }

  function relativeMinutes(minutes, withPrefix = false) {
    const value = Math.max(0, Math.round(Number(minutes || 0)));
    let text = 'just now';
    if (value >= 60) {
      const hours = Math.floor(value / 60);
      text = `${hours} hr${hours === 1 ? '' : 's'} ago`;
    } else if (value >= 1) {
      text = `${value} min${value === 1 ? '' : 's'} ago`;
    }
    return withPrefix ? `Updated ${text}` : text.charAt(0).toUpperCase() + text.slice(1);
  }

  function relativeReportTime(report) {
    return relativeMinutes(reportAgeMinutes(report));
  }

  function fillAreaSelect(select, includeAll = true, selected = null) {
    if (!select) return;
    const store = window.BahaReadyStore;
    const current = selected ?? store.getScope();
    const areas = store.db().areas.slice().sort((a, b) => a.name.localeCompare(b.name));
    select.innerHTML = `${includeAll ? '<option value="all">All Rizal</option>' : '<option value="">Select area</option>'}${areas.map((area) => `<option value="${area.id}">${escapeHTML(area.name)}</option>`).join('')}`;
    select.value = includeAll ? current : (current === 'all' ? '' : current);
  }

  function reportCard(report, options = {}) {
    const store = window.BahaReadyStore;
    const compact = options.compact ? ' compact' : '';
    return `<article class="report-card${compact}" data-report-id="${escapeHTML(report.id)}" tabindex="0" role="button" aria-label="View ${escapeHTML(report.title)}">
      <span class="report-type-icon ${report.type}-bg">${typeIcon(report.type)}</span>
      <span class="report-card-copy">
        <span class="report-card-title-row"><h3>${escapeHTML(report.title)}</h3><span class="severity-badge ${escapeHTML(report.severity)}">${escapeHTML(report.severity)}</span></span>
        <p class="report-location">${escapeHTML(report.location)}</p>
        <span class="report-meta"><span class="report-area-label">${escapeHTML(store.getAreaName(report.areaId))}</span><span>${relativeReportTime(report)}</span><span class="verification-badge ${report.verified ? '' : 'pending'}">${report.verified ? 'Verified' : 'Pending review'}</span></span>
      </span>
      <span class="type-badge">${escapeHTML(typeLabel(report.type))}</span>
    </article>`;
  }

  function centerCard(center) {
    const percentage = Math.min(100, Math.round((Number(center.occupied || 0) / Math.max(1, Number(center.capacity || 1))) * 100));
    return `<article class="center-item">
      <div class="center-item-header"><div><h4>${escapeHTML(center.name)}</h4><p>${escapeHTML(center.location)}</p></div><span class="status-badge ${escapeHTML(center.status)}">${escapeHTML(center.status)}</span></div>
      <div class="center-capacity"><span>${Number(center.occupied || 0)} occupied</span><strong>${Number(center.capacity || 0)} capacity</strong></div>
      <div class="capacity-track"><span style="width:${percentage}%"></span></div>
      <div class="center-services">${(center.services || []).map((service) => `<span>${escapeHTML(service)}</span>`).join('')}</div>
    </article>`;
  }

  function contactIcon(contact) {
    if (/police/i.test(contact.label)) return '<svg viewBox="0 0 24 24"><path d="M12 3 5 6v5c0 4.5 2.8 8 7 10 4.2-2 7-5.5 7-10V6l-7-3Z"/><path d="M9 11h6M12 8v6"/></svg>';
    if (/fire/i.test(contact.label)) return '<svg viewBox="0 0 24 24"><path d="M12 3c3 4 5 6 5 10a5 5 0 0 1-10 0c0-2 1-4 3-6 0 3 2 4 2 4 2-2 1-5 0-8Z"/></svg>';
    if (contact.channel === 'Messenger') return '<svg viewBox="0 0 24 24"><path d="M4 4h16v12H8l-4 4V4Z"/><path d="m8 11 3-3 2 2 3-3"/></svg>';
    return '<svg viewBox="0 0 24 24"><path d="M6.5 3h3l1.5 4-2 1.5a15 15 0 0 0 6.5 6.5L17 13l4 1.5v3c0 1.4-1.1 2.5-2.5 2.5C10.5 20 4 13.5 4 5.5 4 4.1 5.1 3 6.5 3Z"/></svg>';
  }

  function contactCard(contact) {
    const primary = contact.tel
      ? `<a href="tel:${escapeHTML(contact.tel)}">${escapeHTML(contact.display)}</a>`
      : `<span>${escapeHTML(contact.display)}</span>`;
    const alternate = contact.alternate
      ? `<span aria-hidden="true">|</span><a href="tel:${escapeHTML(contact.alternateTel || '')}">${escapeHTML(contact.alternate)}</a>`
      : '';
    return `<article class="emergency-contact-item">
      <span class="contact-icon">${contactIcon(contact)}</span>
      <span class="contact-copy"><strong>${escapeHTML(contact.label)}</strong><span class="contact-links">${primary}${alternate}</span><small>${escapeHTML(contact.note || contact.verifiedLabel || '')}</small></span>
    </article>`;
  }

  let toastTimer = null;
  function showToast(message) {
    const toast = $('toast');
    if (!toast) return;
    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add('show');
    toastTimer = setTimeout(() => toast.classList.remove('show'), 3200);
  }

  function activateCardKeyboard(container, selector, callback) {
    if (!container) return;
    container.addEventListener('keydown', (event) => {
      const card = event.target.closest(selector);
      if (!card || (event.key !== 'Enter' && event.key !== ' ')) return;
      event.preventDefault();
      callback(card, event);
    });
  }

  window.BahaReadyUI = {
    $,
    escapeHTML,
    typeLabel,
    typeIcon,
    severityRank,
    alertRank,
    reportAgeMinutes,
    relativeMinutes,
    relativeReportTime,
    fillAreaSelect,
    reportCard,
    centerCard,
    contactCard,
    showToast,
    activateCardKeyboard,
    icons: iconPaths
  };
})();
