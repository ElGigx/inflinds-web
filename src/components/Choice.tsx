"use client";

import { choiceKeyDown, choiceTabIndex, type ChoiceOption } from "@/composer/choice";

export default function Choice<Value extends string>({
  label,
  value,
  options,
  onChange,
  className = "",
}: {
  label: string;
  value: Value;
  options: (Omit<ChoiceOption, "value"> & { value: Value })[];
  onChange: (value: Value) => void;
  className?: string;
}) {
  return (
    <div
      className={`choice ${className}`}
      role="radiogroup"
      aria-label={label}
      onKeyDown={(event) => choiceKeyDown(event.nativeEvent)}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          className="choice-option"
          aria-checked={option.value === value}
          tabIndex={choiceTabIndex(options, value, option.value)}
          onClick={() => onChange(option.value)}
        >
          <span>{option.label}</span>
          {option.detail && <small>{option.detail}</small>}
        </button>
      ))}
    </div>
  );
}
