import { esc } from "./escape";
import { icon } from "./icons";
import { COLIBRI, mascotSvg } from "./mascot";
import type { ComposerAccess, ShellOptions } from "./types";

function access(item: ComposerAccess, className: string): string {
  const classes = `${className}${item.phoneOnly ? " mzb-phone" : ""}`;
  const body = `${icon(item.icon)}<span>${esc(item.label)}</span>`;
  return item.view
    ? `<button type="button" class="${classes}" data-mzb-view="${item.view}">${body}</button>`
    : `<a class="${classes}" href="${esc(item.href ?? "/")}" data-mzb-link>${body}</a>`;
}

export function composerShell(options: ShellOptions): string {
  const agent = esc(options.agentName);
  const avatar = `<span class="mzb-avatar">${mascotSvg(COLIBRI, { wear: options.mascotWear })}</span>`;
  const pill = options.invitation
    ? `<button type="button" class="mzb-pill" data-mzb-open aria-expanded="false" aria-controls="mzb-form">${avatar}<span class="mzb-pill-wide">${esc(options.invitation.wide)}</span><span class="mzb-pill-narrow">${esc(options.invitation.narrow ?? options.invitation.wide)}</span></button>`
    : "";
  return `
<div class="mzb-note" data-mzb-note role="region" aria-label="Cookies y publicidad" tabindex="-1" hidden>
  <p><span data-mzb-note-text>${esc(options.consentText)}</span> <a href="${esc(options.privacyHref)}" data-mzb-link>Ver más</a></p>
  <div class="mzb-note-actions">
    <button type="button" data-mzb-consent="rejected">Rechazar</button>
    <button type="button" data-mzb-consent="accepted">Aceptar</button>
  </div>
</div>
<p class="mzb-sr" role="status" data-mzb-live></p>
<div class="mzb-bar">
  <div class="mzb-slot" data-mzb-slot></div>
  ${pill}
  <div class="mzb-suggestions">${options.suggestions
    .map((text) => `<button type="button" data-mzb-suggestion>${esc(text)}</button>`)
    .join("")}</div>
  <form id="mzb-form" class="mzb-row" role="search" aria-label="Buscar en el sitio" data-mzb-form autocomplete="off" novalidate>
    <button type="button" class="mzb-side mzb-desktop" popovertarget="mzb-accesses" aria-label="Accesos">${icon("grid")}</button>
    <div class="mzb-field">
      <button type="button" class="mzb-mode" popovertarget="mzb-modes" aria-label="Cambiar qué hace este campo">
        <span class="mzb-mode-search">${icon("search")}</span><span class="mzb-mode-agent">${avatar}</span>
      </button>
      <label class="mzb-sr" for="mzb-input">Buscar o escribirle a ${agent}</label>
      <input id="mzb-input" class="mzb-input" name="q" type="search" placeholder="${esc(options.placeholder)}" enterkeyhint="search" autocomplete="off">
      <button type="button" class="mzb-door" data-mzb-agent aria-label="Hablar con ${agent}">${avatar}</button>
      <button type="submit" class="mzb-send" aria-label="Enviar">${icon("up")}</button>
    </div>
    <button type="button" class="mzb-total" data-mzb-view="builder" hidden></button>
    <a class="mzb-side mzb-desktop" href="${esc(options.accountHref)}" aria-label="Cuenta" data-mzb-link>${icon("user")}</a>
  </form>
  <p class="mzb-line"><span class="mzb-dot"></span><span data-mzb-line>Buscar · al instante</span></p>
  <nav class="mzb-accesses" aria-label="Accesos rápidos">${options.accesses.map((item) => access(item, "mzb-access")).join("")}</nav>
</div>
<div id="mzb-accesses" class="mzb-pop" popover>
  <h2>Accesos</h2>
  ${options.accesses.filter((item) => !item.phoneOnly).map((item) => access(item, "mzb-option")).join("")}
</div>
<div id="mzb-modes" class="mzb-pop" popover>
  <h2>¿Qué haces con este campo?</h2>
  <button type="button" class="mzb-option" data-mzb-mode="search" aria-pressed="true">${icon("search")}<span><b>Buscar</b><small>Sin IA, al instante</small></span></button>
  <button type="button" class="mzb-option" data-mzb-mode="agent" aria-pressed="false">${avatar}<span><b>${agent}</b><small>${esc(options.agentHint ?? "Te lleva al asesor con IA")}</small></span></button>
  <button type="button" class="mzb-option" data-mzb-view="builder">${icon("sliders")}<span><b>Constructor</b><small>Arma tu plan a mano</small></span></button>
</div>`;
}
