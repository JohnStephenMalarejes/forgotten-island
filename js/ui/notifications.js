// ============================================================================
// Notification Toast System
// ============================================================================

export class Notifications {
  constructor() {
    this.stack = document.getElementById('notification-stack');
  }

  show(title, message, type = 'info', durationMs = 3600) {
    if (!this.stack) return;

    const el = document.createElement('div');
    el.className = `toast-item toast-${type}`;
    el.innerHTML = `
      <div class="toast-title">${this._escape(title)}</div>
      <div>${this._escape(message)}</div>
    `;
    this.stack.appendChild(el);

    window.setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.2s';
      window.setTimeout(() => el.remove(), 220);
    }, durationMs);
  }

  _escape(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }
}
