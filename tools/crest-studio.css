/* ==========================================================================
   ESTILOS DEDICADOS DA OFICINA DE ESCUDOS (tools/crest-studio.html)
   Inclui estilos para SVG Próprio, Envio para a Liga e Sistema de Manuais.
   ========================================================================== */

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

:root {
  --bg-body: #0b111a;
  --bg-app: #0a1017;
  --bg-panel: #111923;
  --bg-card: #16202e;
  --bg-elevated: #1e2a3b;
  --border: #263447;
  --border-strong: #354b66;
  --text-main: #f1f5f9;
  --text-muted: #94a3b8;
  --text-dim: #64748b;
  --accent: #10b981;
  --pitch: #10b981;
  --accent-hover: #059669;
  --gold: #f59e0b;
  --blue: #3b82f6;
  --red: #ef4444;
  --purple: #a855f7;
  --radius: 10px;
  --radius-md: 10px;
}

[data-theme="light"] {
  --bg-body: #f1f5f9;
  --bg-app: #eef2f6;
  --bg-panel: #ffffff;
  --bg-card: #f8fafc;
  --bg-elevated: #e2e8f0;
  --border: #cbd5e1;
  --border-strong: #94a3b8;
  --text-main: #0f172a;
  --text-muted: #475569;
  --text-dim: #64748b;
  --pitch: #059669;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  background: var(--bg-body);
  color: var(--text-main);
  min-height: 100vh;
  line-height: 1.4;
}

.hidden {
  display: none !important;
}

.clickable {
  cursor: pointer;
}

.studio-shell {
  max-width: 1440px;
  margin: 0 auto;
  padding: 12px 16px 28px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

/* ==========================================================================
   TOPBAR
   ========================================================================== */
.studio-topbar {
  background: var(--bg-panel);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 10px 14px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.topbar-left {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.studio-brand {
  display: flex;
  align-items: center;
  gap: 10px;
}

.studio-badge {
  width: 34px;
  height: 34px;
  border-radius: 8px;
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
}

.studio-brand h1 {
  font-size: 16px;
  font-weight: 800;
  line-height: 1.15;
}

.studio-sub {
  font-size: 11.5px;
  color: var(--text-muted);
}

.topbar-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

/* ==========================================================================
   BOTÕES
   ========================================================================== */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 7px 12px;
  border-radius: 7px;
  border: 1px solid var(--border);
  background: var(--bg-elevated);
  color: var(--text-main);
  font-size: 12.5px;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
  transition: filter 0.15s ease, border-color 0.15s ease;
  white-space: nowrap;
}

.btn:hover:not(:disabled) {
  filter: brightness(1.1);
  border-color: var(--text-dim);
}

.btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.btn-sm {
  padding: 6px 10px;
  font-size: 12px;
}

.btn-xs {
  padding: 4px 8px;
  font-size: 11.5px;
}

.btn-icon {
  padding: 6px 9px;
}

.btn-primary {
  background: var(--accent);
  border-color: var(--accent);
  color: #ffffff;
}

.btn-gold {
  background: var(--gold);
  border-color: var(--gold);
  color: #0f172a;
  font-weight: 700;
}

.btn-danger-ghost {
  color: var(--red);
  border-color: rgba(239, 68, 68, 0.35);
}

.btn-danger-ghost:hover:not(:disabled) {
  background: rgba(239, 68, 68, 0.14);
  border-color: var(--red);
}

.btn-manual-ctx {
  border-radius: 999px;
  border-color: var(--border-strong);
}

.btn-manual-ctx:hover {
  border-color: var(--accent);
  color: var(--accent);
}

/* ==========================================================================
   STATUS & VALIDAÇÃO
   ========================================================================== */
.status-strip {
  background: var(--bg-panel);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 8px 14px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.status-counters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.counter-pill {
  font-size: 11.5px;
  font-weight: 700;
  padding: 3px 9px;
  border-radius: 999px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  color: var(--text-main);
}

.counter-pill.ok {
  border-color: rgba(16, 185, 129, 0.45);
  color: var(--accent);
}

.status-alerts {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  font-size: 12px;
}

.alert-badge {
  padding: 3px 9px;
  border-radius: 6px;
  font-size: 11.5px;
  font-weight: 600;
}

.alert-badge.ok {
  background: rgba(16, 185, 129, 0.14);
  color: var(--accent);
  border: 1px solid rgba(16, 185, 129, 0.3);
}

.alert-badge.warn {
  background: rgba(239, 68, 68, 0.15);
  color: #fca5a5;
  border: 1px solid rgba(239, 68, 68, 0.4);
}

[data-theme="light"] .alert-badge.warn {
  color: #b91c1c;
}

/* ==========================================================================
   GRID PRINCIPAL
   ========================================================================== */
.studio-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr);
  gap: 14px;
  align-items: start;
}

.editor-column {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.card {
  background: var(--bg-panel);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 14px;
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}

.card-header h2 {
  font-size: 17px;
  font-weight: 800;
}

.card-header h3 {
  font-size: 14px;
  font-weight: 700;
}

.inline-actions {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  align-items: center;
}

/* ==========================================================================
   PREVIEW STAGE
   ========================================================================== */
.preview-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.svg-active-pill {
  font-size: 10.5px;
  font-weight: 700;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(168, 85, 247, 0.16);
  color: var(--purple);
  border: 1px solid rgba(168, 85, 247, 0.55);
}

.preview-meta {
  font-size: 12px;
  color: var(--text-muted);
}

.preview-toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.stars-control {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--text-muted);
}

.stars-control input[type="range"] {
  width: 72px;
  accent-color: var(--gold);
}

.preview-stage {
  border-radius: 10px;
  border: 1px solid var(--border);
  padding: 18px 12px;
  display: grid;
  grid-template-columns: 1.5fr 1fr 0.9fr 0.85fr;
  gap: 10px;
  align-items: end;
  justify-items: center;
  transition: background 0.15s ease;
}

.preview-stage.theme-dark {
  background: radial-gradient(circle at top, #182536, #0d1520);
  color: #cbd5e1;
}

.preview-stage.theme-light {
  background: radial-gradient(circle at top, #ffffff, #e2e8f0);
  color: #334155;
}

.preview-slot {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.preview-slot span {
  font-size: 11px;
  font-weight: 600;
  opacity: 0.85;
  text-align: center;
}

.contrast-bar {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-top: 10px;
}

.contrast-chip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 10px;
  border-radius: 7px;
  border: 1px solid var(--border);
  font-size: 11.5px;
}

.contrast-chip.dark-bg {
  background: #111923;
  color: #cbd5e1;
}

.contrast-chip.light-bg {
  background: #ffffff;
  color: #334155;
}

.contrast-sample {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-weight: 700;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}

.contrast-line {
  width: 28px;
  height: 4px;
  border-radius: 99px;
  display: inline-block;
}

.preview-quick-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid var(--border);
}

/* ==========================================================================
   MODO PROCEDURAL vs SVG PRÓPRIO
   ========================================================================== */
.mode-switch {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
  padding: 4px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 8px;
  margin-bottom: 12px;
}

.mode-tab {
  padding: 7px 10px;
  border-radius: 6px;
  border: 1px solid transparent;
  background: transparent;
  color: var(--text-muted);
  font-size: 12.5px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.15s ease;
}

.mode-tab:hover {
  color: var(--text-main);
}

.mode-tab.active {
  background: var(--accent);
  color: #ffffff;
}

.svg-override-notice {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  background: rgba(168, 85, 247, 0.12);
  border: 1px solid rgba(168, 85, 247, 0.45);
  border-radius: 8px;
  padding: 8px 10px;
  font-size: 12px;
  margin-bottom: 10px;
}

.svg-upload-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 10px;
}

.svg-meter-box {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 9px 10px;
  margin-bottom: 10px;
}

.svg-meter-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  font-size: 11.5px;
  color: var(--text-muted);
  margin-bottom: 6px;
}

.svg-meter-badge {
  font-weight: 800;
  font-size: 11.5px;
  color: var(--text-main);
}

.svg-meter-badge.ok { color: var(--accent); }
.svg-meter-badge.warn { color: var(--gold); }
.svg-meter-badge.high { color: #fb923c; }
.svg-meter-badge.too-large,
.svg-meter-badge.error { color: var(--red); }

.svg-meter-bar {
  height: 7px;
  border-radius: 999px;
  background: var(--bg-body);
  border: 1px solid var(--border);
  overflow: hidden;
}

.svg-meter-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--accent);
  transition: width 0.2s ease, background 0.2s ease;
}

.svg-meter-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 6px;
  font-size: 10.5px;
  color: var(--text-muted);
}

.svg-code-area {
  width: 100%;
  min-height: 118px;
  max-height: 220px;
  padding: 9px 10px;
  border-radius: 7px;
  border: 1px solid var(--border);
  background: var(--bg-body);
  color: var(--text-main);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11.5px;
  resize: vertical;
  outline: none;
}

.svg-code-area:focus {
  border-color: var(--accent);
}

.svg-feedback {
  margin-top: 8px;
  padding: 8px 10px;
  border-radius: 7px;
  font-size: 12px;
  line-height: 1.45;
  border: 1px solid var(--border);
  background: var(--bg-card);
}

.svg-feedback.ok {
  border-color: rgba(16, 185, 129, 0.45);
  background: rgba(16, 185, 129, 0.1);
}

.svg-feedback.warn {
  border-color: rgba(245, 158, 11, 0.5);
  background: rgba(245, 158, 11, 0.12);
}

.svg-feedback.error {
  border-color: rgba(239, 68, 68, 0.55);
  background: rgba(239, 68, 68, 0.14);
}

.colors-section-label {
  margin-top: 14px;
  padding-top: 10px;
  border-top: 1px solid var(--border);
  font-size: 11.5px;
  font-weight: 700;
  color: var(--text-muted);
}

/* ==========================================================================
   FORMULÁRIOS E CORES
   ========================================================================== */
.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.field.span-2 {
  grid-column: span 2;
}

.field label {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--text-muted);
}

.field input[type="text"],
.field select,
.catalog-controls input[type="search"] {
  width: 100%;
  padding: 7px 10px;
  border-radius: 7px;
  border: 1px solid var(--border);
  background: var(--bg-card);
  color: var(--text-main);
  font-size: 13px;
  outline: none;
}

.field input[type="text"]:focus,
.field select:focus,
.catalog-controls input[type="search"]:focus {
  border-color: var(--accent);
}

.field input[type="range"] {
  width: 100%;
  accent-color: var(--accent);
  margin-top: 6px;
}

.colors-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin-top: 10px;
}

.color-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.color-field label {
  font-size: 11px;
  font-weight: 600;
  color: var(--text-muted);
}

.color-input-row {
  display: flex;
  align-items: center;
  gap: 6px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 7px;
  padding: 3px 6px;
}

.color-input-row input[type="color"] {
  width: 28px;
  height: 26px;
  border: none;
  background: transparent;
  cursor: pointer;
  padding: 0;
  flex-shrink: 0;
}

.color-input-row input[type="text"] {
  width: 100%;
  min-width: 0;
  border: none;
  background: transparent;
  color: var(--text-main);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
  outline: none;
}

.palettes-section {
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.palettes-label {
  font-size: 11.5px;
  font-weight: 600;
  color: var(--text-muted);
}

.palettes-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.palette-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 4px 8px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--bg-card);
  color: var(--text-main);
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
}

.palette-btn:hover {
  border-color: var(--accent);
}

.palette-dots {
  display: inline-flex;
  gap: 2px;
}

.palette-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  border: 1px solid rgba(148, 163, 184, 0.5);
}

/* ==========================================================================
   CATÁLOGO DE CLUBES
   ========================================================================== */
.catalog-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.catalog-count {
  font-size: 12px;
  color: var(--text-muted);
  font-weight: 600;
}

.catalog-controls {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.filter-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.filter-pill {
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--bg-card);
  color: var(--text-muted);
  font-size: 11.5px;
  font-weight: 700;
  cursor: pointer;
}

.filter-pill.active {
  background: var(--accent);
  border-color: var(--accent);
  color: #ffffff;
}

.catalog-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(215px, 1fr));
  gap: 8px;
  max-height: 820px;
  overflow-y: auto;
  padding-right: 4px;
}

.club-item {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--bg-card);
  cursor: pointer;
  text-align: left;
  color: var(--text-main);
  transition: border-color 0.12s ease, background 0.12s ease;
}

.club-item:hover {
  border-color: var(--text-dim);
}

.club-item.selected {
  border-color: var(--accent);
  background: rgba(16, 185, 129, 0.12);
}

.club-item.has-warning {
  border-color: rgba(239, 68, 68, 0.7);
}

.club-item-info {
  min-width: 0;
  flex: 1;
}

.club-item-name {
  font-size: 12.5px;
  font-weight: 700;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.club-item-sub {
  font-size: 11px;
  color: var(--text-muted);
  display: flex;
  align-items: center;
  gap: 5px;
  margin-top: 2px;
}

.div-tag {
  display: inline-block;
  padding: 1px 5px;
  border-radius: 4px;
  font-size: 10px;
  font-weight: 800;
}

.div-tag.div-0 { background: rgba(245, 158, 11, 0.2); color: #f59e0b; }
.div-tag.div-1 { background: rgba(59, 130, 246, 0.2); color: #60a5fa; }
.div-tag.div-2 { background: rgba(16, 185, 129, 0.2); color: #34d399; }
.div-tag.div-3 { background: rgba(148, 163, 184, 0.2); color: #94a3b8; }

.svg-mini-tag {
  display: inline-block;
  padding: 1px 4px;
  border-radius: 4px;
  font-size: 9.5px;
  font-weight: 800;
  background: rgba(168, 85, 247, 0.18);
  color: var(--purple);
}

.warn-icon {
  color: var(--red);
  font-size: 13px;
  flex-shrink: 0;
}

/* ==========================================================================
   MODAIS (EXPORTAÇÃO, ENVIAR PARA O JOGO & MANUAL 📖)
   ========================================================================== */
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(2, 6, 23, 0.75);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  z-index: 1000;
}

.modal-box {
  width: 100%;
  max-width: 780px;
  max-height: 90vh;
  overflow-y: auto;
  background: var(--bg-panel);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.modal-box.modal-wide {
  max-width: 900px;
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.modal-close {
  border: none;
  background: var(--bg-elevated);
  color: var(--text-main);
  width: 30px;
  height: 30px;
  border-radius: 7px;
  cursor: pointer;
  font-size: 14px;
  flex-shrink: 0;
}

.modal-desc {
  font-size: 12.5px;
  color: var(--text-muted);
}

#exportCodeArea {
  width: 100%;
  height: 360px;
  padding: 10px;
  border-radius: 8px;
  border: 1px solid var(--border);
  background: var(--bg-body);
  color: var(--text-main);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11.5px;
  resize: vertical;
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.send-club-summary {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 9px;
  background: var(--bg-card);
  border: 1px solid var(--border);
}

.send-option-card {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 9px;
  padding: 12px;
}

.send-option-card.primary {
  border-color: rgba(16, 185, 129, 0.55);
}

.send-option-title {
  font-size: 13.5px;
  font-weight: 800;
  margin-bottom: 4px;
}

/* Sistema de Manuais (📖) compartilhado */
.manual-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.manual-tab {
  padding: 6px 12px;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--bg-card);
  color: var(--text-muted);
  font-size: 12px;
  font-weight: 700;
  cursor: pointer;
}

.manual-tab.active {
  background: var(--accent);
  border-color: var(--accent);
  color: #ffffff;
}

.manual-body {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.manual-topic-heading {
  font-size: 15.5px;
  font-weight: 800;
}

.manual-section {
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 9px;
  padding: 12px 14px;
  font-size: 13px;
}

.manual-section h4 {
  font-size: 13.5px;
  font-weight: 800;
  margin-bottom: 6px;
  color: var(--accent);
}

.manual-list,
.manual-sublist {
  margin-left: 18px;
  display: flex;
  flex-direction: column;
  gap: 5px;
  margin-top: 6px;
}

.manual-section code {
  background: var(--bg-body);
  border: 1px solid var(--border);
  padding: 1px 5px;
  border-radius: 4px;
  font-size: 11.5px;
}

.manual-grid-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 6px;
}

.manual-badge {
  font-size: 11.5px;
  font-weight: 700;
  padding: 3px 9px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--bg-panel);
}

.manual-badge.ok { border-color: var(--accent); color: var(--accent); }
.manual-badge.warn { border-color: var(--gold); color: var(--gold); }
.manual-badge.high { border-color: #f97316; color: #fb923c; }
.manual-badge.err { border-color: var(--red); color: var(--red); }

.studio-toast {
  position: fixed;
  bottom: 18px;
  left: 50%;
  transform: translateX(-50%) translateY(20px);
  background: var(--bg-elevated);
  color: var(--text-main);
  border: 1px solid var(--accent);
  padding: 8px 16px;
  border-radius: 999px;
  font-size: 12.5px;
  font-weight: 600;
  opacity: 0;
  pointer-events: none;
  transition: opacity 0.2s ease, transform 0.2s ease;
  z-index: 1200;
}

.studio-toast.show {
  opacity: 1;
  transform: translateX(-50%) translateY(0);
}

/* ==========================================================================
   RESPONSIVIDADE (CELULAR E TABLET)
   ========================================================================== */
@media (max-width: 980px) {
  .studio-grid {
    grid-template-columns: 1fr;
  }

  .catalog-grid {
    max-height: 460px;
  }
}

@media (max-width: 600px) {
  .studio-shell {
    padding: 8px 10px 24px;
  }

  .preview-stage {
    grid-template-columns: repeat(2, 1fr);
    gap: 14px;
  }

  .contrast-bar {
    grid-template-columns: 1fr;
  }

  .colors-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .form-grid {
    grid-template-columns: 1fr;
  }

  .field.span-2 {
    grid-column: span 1;
  }
}