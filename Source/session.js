// SPDX-License-Identifier: MIT
// What Jago Workscape needs from a studio in one of its tabs: read the set, put one back, say whether it has
// changed, and rest while another tab is in front. Source/WorkspaceClient.cs calls these.
export function installSession({capture, restore, state, pause, theme, themes}) {
  window.JagoSession = {
    async capture() {
      if (state().recording) throw Error('Stop the recording before saving the workspace.');
      return {studio: 'workshop', name: state().name, document: capture()};
    },
    restore,
    status() {
      const now = state();
      return {studio: 'workshop', name: now.name || 'Untitled set', dirty: now.dirty, revision: now.revision, pending: now.recording, idleFor: Date.now() - now.edited, theme: document.documentElement.dataset.theme};
    },
    // A recording keeps going behind another tab; playing motion does not.
    focus(active) { if (!active && !state().recording) pause(); }
  };
  window.JagoSharedThemes = {apply(name) {
    const known = themes().find(t => t.toLowerCase() === String(name).toLowerCase());
    if (known) theme(known);
    return !!known;
  }};
}
