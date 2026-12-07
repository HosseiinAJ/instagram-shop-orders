"use client";

import { Check, ChevronDown } from "lucide-react";
import type { CSSProperties } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

export type SelectOption<T extends string = string> = {
  disabled?: boolean;
  label: string;
  value: T;
};

type SelectBoxProps<T extends string = string> = {
  ariaLabel?: string;
  id: string;
  isClearable?: boolean;
  label?: string;
  menuPlacement?: "auto" | "bottom" | "top";
  name?: string;
  onChange?: (selectedOption: SelectOption<T> | null) => void;
  options: SelectOption<T>[];
  placeholder?: string;
  value?: string;
};

export function SelectBox<T extends string = string>({
  ariaLabel,
  id,
  isClearable = true,
  label,
  menuPlacement = "bottom",
  name,
  onChange,
  options,
  placeholder = "انتخاب کنید...",
  value,
}: SelectBoxProps<T>) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [selectedValue, setSelectedValue] = useState(value ?? "");
  const [menuStyle, setMenuStyle] = useState<CSSProperties>({});
  const selectedOption = useMemo(
    () => options.find((option) => option.value === selectedValue) ?? null,
    [options, selectedValue],
  );

  useEffect(() => {
    setSelectedValue(value ?? "");
  }, [value]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;

      if (!wrapperRef.current?.contains(target) && !menuRef.current?.contains(target)) {
        setOpen(false);
      }
    }

    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    function syncMenuPosition() {
      const rect = triggerRef.current?.getBoundingClientRect();

      if (!rect) {
        return;
      }

      const gap = 8;
      const menuHeight = menuRef.current?.offsetHeight ?? 0;
      const spaceBelow = window.innerHeight - rect.bottom - gap;
      const spaceAbove = rect.top - gap;
      const shouldOpenUp =
        menuPlacement === "top" ||
        (menuPlacement === "auto" && menuHeight > spaceBelow && spaceAbove > spaceBelow);
      const availableSpace = Math.max(120, shouldOpenUp ? spaceAbove : spaceBelow);

      setMenuStyle({
        bottom: shouldOpenUp ? window.innerHeight - rect.top + gap : undefined,
        left: rect.left,
        maxHeight: availableSpace,
        overflowY: "auto",
        top: shouldOpenUp ? undefined : rect.bottom + gap,
        width: rect.width,
      });
    }

    syncMenuPosition();
    window.addEventListener("resize", syncMenuPosition);
    window.addEventListener("scroll", syncMenuPosition, true);

    return () => {
      window.removeEventListener("resize", syncMenuPosition);
      window.removeEventListener("scroll", syncMenuPosition, true);
    };
  }, [menuPlacement, open]);

  function selectOption(option: SelectOption<T> | null) {
    if (option?.disabled) {
      return;
    }

    setSelectedValue(option?.value ?? "");
    onChange?.(option);
    setOpen(false);
  }

  return (
    <div className="relative w-full" ref={wrapperRef}>
      {name ? <input name={name} type="hidden" value={selectedValue} /> : null}
      {label ? (
        <label className="block text-sm font-bold text-foreground" htmlFor={id}>
          {label}
        </label>
      ) : null}
      <button
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={ariaLabel}
        className="mt-2 flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 rounded-[1.35rem] border border-white/90 bg-white/78 px-3 text-right text-foreground shadow-soft transition duration-200 hover:bg-white focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15"
        id={id}
        onClick={() => setOpen((current) => !current)}
        ref={triggerRef}
        type="button"
      >
        <span className={selectedOption ? "font-bold" : "text-muted/60"}>
          {selectedOption?.label ?? placeholder}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={`text-muted transition duration-200 ${open ? "rotate-180" : ""}`}
          size={18}
          strokeWidth={2}
        />
      </button>

      {open
        ? createPortal(
            <div
              className="fixed z-[9999] overflow-hidden rounded-[1.35rem] border border-white/90 bg-white/95 p-1 shadow-panel backdrop-blur-2xl"
              ref={menuRef}
              role="listbox"
              style={menuStyle}
            >
              {isClearable ? (
                <button
                  className="flex min-h-11 w-full cursor-pointer items-center justify-between rounded-[1rem] px-3 text-right text-sm font-bold text-muted transition duration-200 hover:bg-surface-soft hover:text-foreground focus:outline-none focus:ring-4 focus:ring-primary/15"
                  onClick={() => selectOption(null)}
                  type="button"
                >
                  همه
                </button>
              ) : null}
              {options.map((option) => {
                const selected = option.value === selectedValue;

                return (
                  <button
                    aria-selected={selected}
                    className={`flex min-h-11 w-full cursor-pointer items-center justify-between rounded-[1rem] px-3 text-right text-sm font-bold transition duration-200 focus:outline-none focus:ring-4 focus:ring-primary/15 ${
                      selected
                        ? "bg-primary text-white"
                        : "text-foreground hover:bg-primary-soft hover:text-primary"
                    } ${option.disabled ? "cursor-not-allowed opacity-50" : ""}`}
                    disabled={option.disabled}
                    key={option.value}
                    onClick={() => selectOption(option)}
                    role="option"
                    type="button"
                  >
                    <span>{option.label}</span>
                    {selected ? <Check aria-hidden="true" size={17} strokeWidth={2} /> : null}
                  </button>
                );
              })}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
