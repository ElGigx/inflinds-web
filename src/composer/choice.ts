import { esc } from "./escape";

export type ChoiceOption = { value: string; label: string; detail?: string };

const STEPS: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

export function choiceTabIndex(options: readonly { value: string }[], selected: string, value: string): 0 | -1 {
  const current = options.some((option) => option.value === selected) ? selected : options[0]?.value;
  return value === current ? 0 : -1;
}

export function choiceKeyDown(event: KeyboardEvent): void {
  if (!(event.key in STEPS) && event.key !== "Home" && event.key !== "End") return;
  const radio = (event.target as Element).closest<HTMLButtonElement>('[role="radio"]');
  const group = radio?.closest('[role="radiogroup"]');
  if (!radio || !group) return;
  const radios = Array.from(group.querySelectorAll<HTMLButtonElement>('[role="radio"]:not(:disabled)'));
  if (!radios.length) return;
  const at = radios.indexOf(radio);
  const next =
    event.key === "Home"
      ? radios[0]
      : event.key === "End"
        ? radios[radios.length - 1]
        : radios[(at + STEPS[event.key] + radios.length) % radios.length];
  event.preventDefault();
  next.focus();
  next.click();
}

export function choice(attribute: string, label: string, selected: string, options: ChoiceOption[]): string {
  const items = options
    .map(
      (option) =>
        `<button type="button" role="radio" class="choice-option" aria-checked="${option.value === selected}" tabindex="${choiceTabIndex(options, selected, option.value)}" ${attribute}="${esc(option.value)}"><span>${esc(option.label)}</span>${option.detail ? `<small>${esc(option.detail)}</small>` : ""}</button>`,
    )
    .join("");
  return `<div class="choice mzb-scroll" role="radiogroup" aria-label="${esc(label)}">${items}</div>`;
}
