const DAY_NAMES = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

let staff = [
  { id: 1, name: 'Örnek 1 (Ahmet)', off: '3' },
  { id: 2, name: 'Örnek 2 (Ayşe)', off: '6, 7' },
  { id: 3, name: 'Örnek 3 (Mehmet)', off: '' },
  { id: 4, name: 'Örnek 4 (Zeynep)', off: '10' },
  { id: 5, name: 'Örnek 5 (Can)', off: '' }
];
let nextId = 6;
let lastSchedule = [];

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function parseOffDays(str) {
  const set = new Set();
  for (const part of String(str || '').split(/[,;\s]+/)) {
    const n = Number(part.trim());
    if (Number.isInteger(n) && n >= 1 && n <= 31) set.add(n);
  }
  return set;
}

function applySavedTheme() {
  try {
    const saved = localStorage.getItem('site_theme');
    if (saved === 'light' || saved === 'dark') {
      document.documentElement.dataset.theme = saved;
    }
  } catch { /* ignore */ }
}

function renderStaffEditor() {
  const holder = document.getElementById('nos-staff-list');
  if (!holder) return;
  holder.innerHTML = staff.map((p, idx) => `
    <div class="nos-staff-row" data-staff-id="${p.id}">
      <input type="text" class="nos-staff-name" data-idx="${idx}" value="${escapeHtml(p.name)}" placeholder="İsim" maxlength="40" aria-label="Personel adı">
      <input type="text" class="nos-staff-off" data-idx="${idx}" value="${escapeHtml(p.off)}" placeholder="İzin (ör: 3, 7)" maxlength="40" aria-label="İzin günleri">
      <button type="button" class="nos-staff-del" data-del-idx="${idx}" title="Sil" ${staff.length <= 2 ? 'disabled' : ''}>✕</button>
    </div>
  `).join('');

  holder.querySelectorAll('.nos-staff-name').forEach((inp) => {
    inp.addEventListener('input', () => { staff[Number(inp.dataset.idx)].name = inp.value; });
  });
  holder.querySelectorAll('.nos-staff-off').forEach((inp) => {
    inp.addEventListener('input', () => { staff[Number(inp.dataset.idx)].off = inp.value; });
  });
  holder.querySelectorAll('[data-del-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (staff.length <= 2) return;
      staff.splice(Number(btn.dataset.delIdx), 1);
      renderStaffEditor();
    });
  });
}

function generateSchedule() {
  const startVal = document.getElementById('nos-start-date').value;
  const startDate = startVal ? new Date(`${startVal}T12:00:00`) : new Date();
  const totalDays = Math.max(1, Math.min(31, Number(document.getElementById('nos-days').value) || 14));
  const perDay = Math.max(1, Math.min(2, Number(document.getElementById('nos-per-day').value) || 1));
  const noConsecutive = Boolean(document.getElementById('nos-no-consecutive').checked);

  const activeStaff = staff
    .map((s, i) => ({
      id: s.id,
      name: String(s.name || '').trim() || `Kişi ${i + 1}`,
      offDays: parseOffDays(s.off),
      total: 0,
      weekend: 0,
      lastDay: -10
    }));

  const schedule = [];
  let conflicts = 0;

  for (let dayNum = 1; dayNum <= totalDays; dayNum++) {
    const dt = new Date(startDate.getTime() + (dayNum - 1) * 86400000);
    const wd = dt.getDay();
    const isWeekend = wd === 0 || wd === 6;
    const assignedToday = [];
    let dayConflict = false;

    for (let slot = 0; slot < perDay; slot++) {
      const notToday = activeStaff.filter((p) => !assignedToday.some((a) => a.id === p.id));
      let candidates = notToday.filter((p) => !p.offDays.has(dayNum));
      if (noConsecutive) {
        const rested = candidates.filter((p) => p.lastDay !== dayNum - 1);
        if (rested.length) {
          candidates = rested;
        } else {
          dayConflict = true;
          conflicts += 1;
        }
      }
      if (!candidates.length) {
        dayConflict = true;
        conflicts += 1;
        candidates = notToday.length ? notToday : activeStaff;
      }

      candidates.sort((a, b) => {
        const gapA = dayNum - a.lastDay;
        const gapB = dayNum - b.lastDay;
        const scoreA = (isWeekend ? a.weekend * 3 : 0) + a.total * 2 - Math.min(gapA, 10) * 0.4;
        const scoreB = (isWeekend ? b.weekend * 3 : 0) + b.total * 2 - Math.min(gapB, 10) * 0.4;
        if (Math.abs(scoreA - scoreB) > 0.01) return scoreA - scoreB;
        return a.id - b.id;
      });

      const pick = candidates[0];
      if (!pick) continue;
      pick.total += 1;
      if (isWeekend) pick.weekend += 1;
      pick.lastDay = dayNum;
      assignedToday.push({ id: pick.id, name: pick.name });
    }

    schedule.push({
      dayNum,
      date: dt.toISOString().slice(0, 10),
      dayName: DAY_NAMES[wd],
      isWeekend,
      assigned: assignedToday.map((a) => a.name),
      conflict: dayConflict
    });
  }

  lastSchedule = schedule;
  renderResults(schedule, activeStaff, conflicts);

  try {
    fetch('/api/public/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'project_click', id: 'tool_nos_demo', label: 'NOS Mini Simülatör' })
    }).catch(() => {});
  } catch { /* ignore */ }
}

function renderResults(schedule, activeStaff, conflicts) {
  const statusEl = document.getElementById('nos-status-badge');
  if (conflicts === 0) {
    statusEl.className = 'nos-conflict-pill ok';
    statusEl.textContent = '0 Çakışma ✓';
  } else {
    statusEl.className = 'nos-conflict-pill warn';
    statusEl.textContent = `${conflicts} Kısıt Esnetildi`;
  }

  const totalAssignments = schedule.reduce((s, d) => s + d.assigned.length, 0);
  const wkCounts = activeStaff.map((p) => p.weekend);
  const minWk = wkCounts.length ? Math.min(...wkCounts) : 0;
  const maxWk = wkCounts.length ? Math.max(...wkCounts) : 0;

  document.getElementById('nos-kpi-row').innerHTML = `
    <div class="nos-kpi"><span>Toplam Gün</span><strong>${schedule.length}</strong></div>
    <div class="nos-kpi"><span>Toplam Atama</span><strong>${totalAssignments}</strong></div>
    <div class="nos-kpi"><span>Çakışma</span><strong>${conflicts}</strong></div>
    <div class="nos-kpi"><span>Hafta Sonu Dengesi</span><strong>${minWk}–${maxWk}</strong></div>
  `;

  document.getElementById('nos-schedule-body').innerHTML = schedule.map((row) => `
    <tr class="${row.isWeekend ? 'is-weekend' : ''} ${row.conflict ? 'is-conflict' : ''}">
      <td><strong>#${row.dayNum}</strong></td>
      <td>${escapeHtml(row.date)}</td>
      <td>${escapeHtml(row.dayName)}</td>
      <td><span class="nos-day-tag ${row.isWeekend ? 'wk' : 'wd'}">${row.isWeekend ? 'Hafta Sonu' : 'Hafta İçi'}</span></td>
      <td>${row.assigned.map((n) => `<span class="nos-person-chip">${escapeHtml(n)}</span>`).join(' ')}${row.conflict ? ' <span class="nos-warn-dot" title="Kısıt nedeniyle esnetildi">!</span>' : ''}</td>
    </tr>
  `).join('');

  const maxTotal = Math.max(1, ...activeStaff.map((p) => p.total));
  document.getElementById('nos-fairness-bars').innerHTML = activeStaff.map((p) => {
    const pct = Math.round((p.total / maxTotal) * 100);
    return `
      <div class="nos-fair-row">
        <div class="nos-fair-meta">
          <strong>${escapeHtml(p.name)}</strong>
          <span>${p.total} nöbet · ${p.weekend} hafta sonu</span>
        </div>
        <div class="now-progress-track">
          <div class="now-progress-fill" style="width:${pct}%"></div>
        </div>
      </div>
    `;
  }).join('');
}

function csvCell(val) {
  let s = String(val ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replaceAll('"', '""')}"`;
}

function downloadCsv() {
  if (!lastSchedule.length) generateSchedule();
  const rows = [['Gun', 'Tarih', 'Gun Adi', 'Tur', 'Atanan Nobetci'].map(csvCell).join(',')];
  for (const r of lastSchedule) {
    rows.push([
      r.dayNum,
      r.date,
      r.dayName,
      r.isWeekend ? 'Hafta Sonu' : 'Hafta Ici',
      r.assigned.join(' / ')
    ].map(csvCell).join(','));
  }
  const blob = new Blob([`\uFEFF${rows.join('\r\n')}\r\n`], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'nos-nobet-cizelgesi.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}

function init() {
  applySavedTheme();
  const dateInp = document.getElementById('nos-start-date');
  if (dateInp && !dateInp.value) {
    dateInp.value = new Date().toISOString().slice(0, 10);
  }
  renderStaffEditor();
  generateSchedule();

  document.getElementById('nos-add-staff')?.addEventListener('click', () => {
    if (staff.length >= 20) return;
    staff.push({ id: nextId++, name: `Kişi ${staff.length + 1}`, off: '' });
    renderStaffEditor();
  });
  document.getElementById('nos-generate-btn')?.addEventListener('click', generateSchedule);
  document.getElementById('nos-csv-btn')?.addEventListener('click', downloadCsv);
  document.getElementById('nos-print-btn')?.addEventListener('click', () => window.print());
}

init();
