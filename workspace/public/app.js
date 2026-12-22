'use strict';

async function checkHealth() {
  const statusEl = document.getElementById('server-status');
  const aiEl = document.getElementById('ai-mode');

  try {
    const res = await fetch('/api/health');
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json();
    statusEl.textContent = 'Server Online';
    statusEl.className = 'pill pill-ok';
    aiEl.textContent =
      data.aiMode === 'gemini' ? 'AI: Gemini API Active' : 'AI: Local Fallback Mode';
    aiEl.className = data.aiMode === 'gemini' ? 'pill pill-ok' : 'pill pill-muted';
  } catch (err) {
    statusEl.textContent = 'Server Offline';
    statusEl.className = 'pill pill-muted';
    aiEl.textContent = 'AI: Unavailable';
  }
}

document.addEventListener('DOMContentLoaded', checkHealth);
