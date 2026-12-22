'use strict';

const state = {
  curriculum: null,
  progress: null,
  workspaceStatus: null,
  activeModuleId: 'mod-1',
  verifying: false,
};

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatMinutes(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

let toastTimer = null;
function showToast(message) {
  const el = document.getElementById('toast');
  el.textContent = message;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2200);
}

async function copyText(text, label = 'Copied to clipboard') {
  try {
    await navigator.clipboard.writeText(text);
    showToast(label);
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    showToast(label);
  }
}

function isModuleComplete(moduleId) {
  const v = state.progress?.verifications?.[moduleId];
  const q = state.progress?.quizResults?.[moduleId];
  return Boolean(v?.passed && q?.passed);
}

async function fetchInitialData() {
  const [currRes, progRes, statusRes] = await Promise.all([
    fetch('/api/curriculum'),
    fetch('/api/progress'),
    fetch('/api/workspace/status'),
  ]);
  state.curriculum = await currRes.json();
  state.progress = await progRes.json();
  state.workspaceStatus = await statusRes.json();

  const savedHash = window.location.hash.replace('#', '');
  if (state.curriculum.modules.some((m) => m.id === savedHash)) {
    state.activeModuleId = savedHash;
  }

  renderAll();
}

async function refreshWorkspaceStatus() {
  try {
    const res = await fetch('/api/workspace/status');
    state.workspaceStatus = await res.json();
    renderTelemetry();
  } catch {
    // Ignore transient errors
  }
}

function renderTelemetry() {
  const st = state.workspaceStatus;
  if (!st) return;

  const gitChip = document.getElementById('chip-git');
  if (st.gitInitialized) {
    gitChip.textContent = `Git: ${st.branch} (${st.commitCount} commit${st.commitCount === 1 ? '' : 's'}${st.cleanTree ? ', clean' : ', modified'})`;
    gitChip.className = `chip ${st.cleanTree ? 'chip-ok' : 'chip-warn'}`;
  } else {
    gitChip.textContent = 'Git: not initialized yet';
    gitChip.className = 'chip chip-muted';
  }

  const appChip = document.getElementById('chip-app');
  if (st.appOnline) {
    appChip.textContent = `LifeSync (:3000): Online (${st.aiMode === 'gemini' ? 'Gemini AI' : 'Local Fallback'})`;
    appChip.className = 'chip chip-ok';
  } else {
    appChip.textContent = 'LifeSync (:3000): Offline';
    appChip.className = 'chip chip-muted';
  }

  const map = {
    'dot-rules': st.customizations?.rules,
    'dot-skill': st.customizations?.skill,
    'dot-mcp': st.customizations?.mcp,
    'dot-hooks': st.customizations?.hooks,
    'dot-plugin': st.customizations?.plugin,
  };
  for (const [id, active] of Object.entries(map)) {
    const el = document.getElementById(id);
    if (el) el.classList.toggle('active', Boolean(active));
  }
}

function renderSidebar() {
  const mods = state.curriculum.modules;
  const completedMods = mods.filter((m) => isModuleComplete(m.id));
  const remainingMins = mods
    .filter((m) => !isModuleComplete(m.id))
    .reduce((sum, m) => sum + m.durationMinutes, 0);

  document.getElementById('progress-label').textContent =
    `${completedMods.length} / ${mods.length} Modules Complete`;
  document.getElementById('time-remaining').textContent =
    remainingMins === 0 ? 'Course Complete!' : `${formatMinutes(remainingMins)} left`;
  document.getElementById('progress-fill').style.width =
    `${Math.round((completedMods.length / mods.length) * 100)}%`;

  const listEl = document.getElementById('module-list');
  listEl.innerHTML = mods
    .map((m) => {
      const done = isModuleComplete(m.id);
      const active = m.id === state.activeModuleId;
      const vPassed = state.progress?.verifications?.[m.id]?.passed;
      const qPassed = state.progress?.quizResults?.[m.id]?.passed;
      let statusNote = `${m.durationMinutes}m`;
      if (done) statusNote += ' · Complete';
      else if (vPassed || qPassed) statusNote += ' · In progress';

      return `
        <button class="module-nav-item ${active ? 'active' : ''} ${done ? 'done' : ''}" data-module-id="${m.id}" type="button">
          <span class="mod-num">${done ? '✓' : m.number}</span>
          <div>
            <div class="mod-nav-title">${escapeHtml(m.title)}</div>
            <div class="mod-nav-sub">
              <span>${escapeHtml(m.badge)}</span>
              <span>•</span>
              <span>${escapeHtml(statusNote)}</span>
            </div>
          </div>
        </button>
      `;
    })
    .join('');

  listEl.querySelectorAll('.module-nav-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeModuleId = btn.dataset.moduleId;
      window.location.hash = state.activeModuleId;
      renderSidebar();
      renderLesson();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
}

function renderLesson() {
  const mods = state.curriculum.modules;
  const modIndex = mods.findIndex((m) => m.id === state.activeModuleId);
  const mod = mods[modIndex] || mods[0];
  const prevMod = mods[modIndex - 1] || null;
  const nextMod = mods[modIndex + 1] || null;

  const savedQuiz = state.progress?.quizResults?.[mod.id] || null;
  const savedVerify = state.progress?.verifications?.[mod.id] || null;
  const completed = isModuleComplete(mod.id);

  const root = document.getElementById('lesson-root');

  const conceptsHtml = mod.concepts
    .map(
      (c) => `
      <div class="concept-block">
        <h4>${escapeHtml(c.heading)}</h4>
        <p>${escapeHtml(c.body)}</p>
        ${
          c.analogy
            ? `<div class="analogy-callout"><strong>Mental Model:</strong> ${escapeHtml(c.analogy)}</div>`
            : ''
        }
      </div>
    `
    )
    .join('');

  const stepsHtml = mod.steps
    .map((s, idx) => {
      const checked = Boolean(state.progress?.completedSteps?.[s.id]);
      return `
        <div class="step-item ${checked ? 'checked' : ''}">
          <label class="step-head">
            <input type="checkbox" class="step-checkbox" data-step-id="${escapeHtml(s.id)}" ${checked ? 'checked' : ''} />
            <span class="step-title">Step ${idx + 1}: ${escapeHtml(s.title)}</span>
          </label>
          <div class="step-body">
            <p>${escapeHtml(s.instructions)}</p>
            ${
              s.command
                ? `
              <div class="snippet-box snippet-cmd">
                <div class="snippet-header">
                  <span>Linux Terminal (bash)</span>
                  <button class="btn btn-ghost btn-sm copy-btn" data-copy="${escapeHtml(s.command)}" data-label="Terminal command copied!" type="button">Copy</button>
                </div>
                <pre>${escapeHtml(s.command)}</pre>
              </div>
            `
                : ''
            }
            ${
              s.prompt
                ? `
              <div class="snippet-box snippet-prompt">
                <div class="snippet-header">
                  <span>Antigravity CLI (agy) Prompt</span>
                  <button class="btn btn-secondary btn-sm copy-btn" data-copy="${escapeHtml(s.prompt)}" data-label="agy prompt copied!" type="button">Copy Prompt</button>
                </div>
                <pre>${escapeHtml(s.prompt)}</pre>
              </div>
            `
                : ''
            }
            ${
              s.whyThisPrompt
                ? `<div class="why-prompt"><strong>Why this prompt works:</strong> ${escapeHtml(s.whyThisPrompt)}</div>`
                : ''
            }
          </div>
        </div>
      `;
    })
    .join('');

  const hintsHtml = mod.hints
    .map(
      (h) => `
      <details>
        <summary>Hint ${h.level}: ${escapeHtml(h.label)}</summary>
        ${h.text ? `<p>${escapeHtml(h.text)}</p>` : ''}
        ${h.code ? `<pre>${escapeHtml(h.code)}</pre>` : ''}
      </details>
    `
    )
    .join('');

  const quizHtml = mod.quiz
    .map((q, qIdx) => {
      const prevRes = savedQuiz?.results?.find((r) => r.id === q.id);
      return `
        <div class="quiz-question">
          <p class="quiz-q-text">${qIdx + 1}. ${escapeHtml(q.question)}</p>
          ${q.options
            .map((opt, oIdx) => {
              const isSelected = prevRes?.selected === oIdx;
              return `
                <label class="quiz-option">
                  <input type="radio" name="${escapeHtml(q.id)}" value="${oIdx}" ${isSelected ? 'checked' : ''} />
                  <span>${escapeHtml(opt)}</span>
                </label>
              `;
            })
            .join('')}
          ${
            prevRes
              ? `<div class="quiz-feedback ${prevRes.isCorrect ? 'ok' : 'err'}">
                  <strong>${prevRes.isCorrect ? 'Correct!' : 'Not quite:'}</strong> ${escapeHtml(prevRes.explanation)}
                </div>`
              : ''
          }
        </div>
      `;
    })
    .join('');

  const verifyChecksHtml = savedVerify
    ? `
      <div class="verify-checks">
        ${savedVerify.checks
          .map(
            (c) => `
            <div class="verify-row ${c.passed ? 'pass' : 'fail'}">
              <span class="verify-icon">${c.passed ? '✓' : '✗'}</span>
              <div>
                <div class="verify-label">${escapeHtml(c.label)}</div>
                <div class="verify-detail">${escapeHtml(c.detail)}</div>
                ${!c.passed && c.hint ? `<div class="verify-hint"><strong>Tip:</strong> ${escapeHtml(c.hint)}</div>` : ''}
              </div>
            </div>
          `
          )
          .join('')}
      </div>
    `
    : `<p class="muted" style="margin-top:0.75rem;font-size:0.9rem;">Click <strong>Verify My Work</strong> after completing the hands-on steps to run live automated checks against your <code>workspace/</code> directory.</p>`;

  root.innerHTML = `
    <section class="lesson-header">
      <div class="badge-row">
        <span class="badge">Module ${mod.number} · ${escapeHtml(mod.badge)}</span>
        <span class="duration-pill">Estimated time: ~${mod.durationMinutes} min</span>
        ${completed ? `<span class="chip chip-ok">Module Complete ✓</span>` : ''}
      </div>
      <h2>${escapeHtml(mod.title)}</h2>
      <p class="lesson-summary">${escapeHtml(mod.summary)}</p>
      <div class="objectives-box">
        <h3>What You'll Accomplish</h3>
        <ul>
          ${mod.objectives.map((o) => `<li>${escapeHtml(o)}</li>`).join('')}
        </ul>
      </div>
    </section>

    <section class="section-card">
      <h3 class="section-title">Key Concepts</h3>
      ${conceptsHtml}
    </section>

    <section class="section-card">
      <h3 class="section-title">Hands-On Lab (in <code>workspace/</code>)</h3>
      ${stepsHtml}
    </section>

    <section class="section-card hints-list">
      <h3 class="section-title">Stuck? Progressive Hints</h3>
      ${hintsHtml}
    </section>

    <section class="section-card">
      <h3 class="section-title">
        <span>Knowledge Check</span>
        ${
          savedQuiz
            ? `<span class="chip ${savedQuiz.passed ? 'chip-ok' : 'chip-warn'}">${savedQuiz.score}/${savedQuiz.total} Correct</span>`
            : ''
        }
      </h3>
      <form id="quiz-form">
        ${quizHtml}
        <button class="btn btn-primary" type="submit">Check My Answers</button>
      </form>
    </section>

    <section class="section-card">
      <h3 class="section-title">
        <span>Live Workspace Verification</span>
        ${
          savedVerify
            ? `<span class="chip ${savedVerify.passed ? 'chip-ok' : 'chip-warn'}">${savedVerify.passedCount}/${savedVerify.totalCount} Checks Passing</span>`
            : ''
        }
      </h3>
      <button id="verify-btn" class="btn btn-primary" type="button" ${state.verifying ? 'disabled' : ''}>
        ${state.verifying ? 'Running Live Checks...' : 'Verify My Work'}
      </button>
      ${verifyChecksHtml}
      ${
        completed
          ? `
        <div class="module-complete-banner">
          <div>
            <strong>Module ${mod.number} Complete!</strong> Both your live workspace checks and knowledge check passed.
          </div>
          ${
            nextMod
              ? `<button id="go-next-mod" class="btn btn-primary" type="button">Continue to Module ${nextMod.number} →</button>`
              : `<span><strong>Congratulations — you shipped LifeSync v1.0.0!</strong></span>`
          }
        </div>
      `
          : ''
      }
    </section>

    <div class="nav-footer">
      ${
        prevMod
          ? `<button id="prev-mod-btn" class="btn btn-ghost" type="button">← Module ${prevMod.number}: ${escapeHtml(prevMod.title)}</button>`
          : '<span></span>'
      }
      ${
        nextMod
          ? `<button id="next-mod-btn" class="btn btn-secondary" type="button">Module ${nextMod.number}: ${escapeHtml(nextMod.title)} →</button>`
          : ''
      }
    </div>
  `;

  // Wire copy buttons
  root.querySelectorAll('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', () => copyText(btn.dataset.copy, btn.dataset.label));
  });

  // Wire step checkboxes
  root.querySelectorAll('.step-checkbox').forEach((cb) => {
    cb.addEventListener('change', async () => {
      const res = await fetch('/api/progress/step', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stepId: cb.dataset.stepId, completed: cb.checked }),
      });
      state.progress = await res.json();
      cb.closest('.step-item').classList.toggle('checked', cb.checked);
    });
  });

  // Wire quiz submission
  document.getElementById('quiz-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const answers = {};
    for (const q of mod.quiz) {
      const val = formData.get(q.id);
      if (val !== null) answers[q.id] = Number(val);
    }
    const res = await fetch(`/api/quiz/${mod.id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answers }),
    });
    const graded = await res.json();
    state.progress.quizResults[mod.id] = graded;
    showToast(graded.passed ? 'Quiz passed!' : `Score: ${graded.score}/${graded.total} — review feedback`);
    renderSidebar();
    renderLesson();
  });

  // Wire live verification button
  document.getElementById('verify-btn').addEventListener('click', async () => {
    state.verifying = true;
    renderLesson();
    try {
      const res = await fetch(`/api/verify/${mod.id}`, { method: 'POST' });
      const result = await res.json();
      state.progress.verifications[mod.id] = result;
      await refreshWorkspaceStatus();
      showToast(
        result.passed
          ? `All ${result.totalCount} live checks passed!`
          : `${result.passedCount}/${result.totalCount} checks passed — see tips below`
      );
    } catch (err) {
      showToast(`Verification error: ${err.message}`);
    } finally {
      state.verifying = false;
      renderSidebar();
      renderLesson();
    }
  });

  // Wire nav buttons
  const goToMod = (id) => {
    state.activeModuleId = id;
    window.location.hash = id;
    renderSidebar();
    renderLesson();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  document.getElementById('prev-mod-btn')?.addEventListener('click', () => goToMod(prevMod.id));
  document.getElementById('next-mod-btn')?.addEventListener('click', () => goToMod(nextMod.id));
  document.getElementById('go-next-mod')?.addEventListener('click', () => goToMod(nextMod.id));
}

function renderCheatSheet(filter = '') {
  const q = filter.trim().toLowerCase();
  const body = document.getElementById('cheatsheet-body');
  const sections = state.curriculum.cheatSheet
    .map((group) => {
      const filtered = group.items.filter(
        (item) =>
          !q ||
          item.cmd.toLowerCase().includes(q) ||
          item.desc.toLowerCase().includes(q) ||
          group.category.toLowerCase().includes(q)
      );
      if (filtered.length === 0) return '';
      return `
        <div class="cheat-group">
          <h3>${escapeHtml(group.category)}</h3>
          ${filtered
            .map(
              (item) => `
              <div class="cheat-row">
                <code class="cheat-cmd">${escapeHtml(item.cmd)}</code>
                <span>${escapeHtml(item.desc)}</span>
                <button class="btn btn-ghost btn-sm cheat-copy" data-copy="${escapeHtml(item.cmd)}" type="button">Copy</button>
              </div>
            `
            )
            .join('')}
        </div>
      `;
    })
    .filter(Boolean)
    .join('');

  body.innerHTML = sections || '<p class="muted">No matching commands found.</p>';
  body.querySelectorAll('.cheat-copy').forEach((btn) => {
    btn.addEventListener('click', () => copyText(btn.dataset.copy, 'Command copied!'));
  });
}

function renderAll() {
  renderTelemetry();
  renderSidebar();
  renderLesson();
  renderCheatSheet();
}

function initControls() {
  // Sidebar collapse persistence
  const shellEl = document.getElementById('app-shell');
  const toggleSidebarBtn = document.getElementById('toggle-sidebar');
  const collapseSidebarBtn = document.getElementById('collapse-sidebar');

  const applySidebarState = (collapsed) => {
    shellEl.classList.toggle('sidebar-collapsed', collapsed);
    toggleSidebarBtn.textContent = collapsed ? '☰ Show Menu' : '☰ Hide Menu';
    toggleSidebarBtn.setAttribute('aria-expanded', String(!collapsed));
    localStorage.setItem('agy-academy-sidebar-collapsed', collapsed ? '1' : '0');
  };

  applySidebarState(localStorage.getItem('agy-academy-sidebar-collapsed') === '1');

  toggleSidebarBtn.addEventListener('click', () => {
    applySidebarState(!shellEl.classList.contains('sidebar-collapsed'));
  });
  collapseSidebarBtn.addEventListener('click', () => applySidebarState(true));

  // Theme persistence
  const savedTheme = localStorage.getItem('agy-academy-theme') || 'light';
  document.documentElement.setAttribute('data-theme', savedTheme);
  const themeBtn = document.getElementById('toggle-theme');
  const syncThemeLabel = () => {
    const cur = document.documentElement.getAttribute('data-theme');
    themeBtn.textContent = cur === 'dark' ? 'Light Mode' : 'Dark Mode';
  };
  syncThemeLabel();

  themeBtn.addEventListener('click', () => {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('agy-academy-theme', next);
    syncThemeLabel();
  });

  // Cheat Sheet modal
  const modal = document.getElementById('cheatsheet-modal');
  const filterInput = document.getElementById('cheatsheet-filter');
  document.getElementById('open-cheatsheet').addEventListener('click', () => {
    modal.classList.remove('hidden');
    filterInput.focus();
  });
  document.getElementById('close-cheatsheet').addEventListener('click', () => {
    modal.classList.add('hidden');
  });
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.add('hidden');
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') modal.classList.add('hidden');
  });
  filterInput.addEventListener('input', () => renderCheatSheet(filterInput.value));

  // Refresh workspace telemetry
  document.getElementById('refresh-status').addEventListener('click', async () => {
    await refreshWorkspaceStatus();
    showToast('Workspace status refreshed');
  });

  // Reset portal progress
  document.getElementById('reset-progress').addEventListener('click', async () => {
    if (!window.confirm('Reset your saved Course Portal checkboxes, quiz scores, and verification badges? (Your code inside workspace/ will NOT be touched.)')) {
      return;
    }
    const res = await fetch('/api/progress/reset', { method: 'POST' });
    state.progress = await res.json();
    renderAll();
    showToast('Portal progress reset');
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initControls();
  fetchInitialData();
});
