"use client";

import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import type { CSSProperties } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  formatJalaliDate,
  formatPersianNumber,
  getJalaliMonthLength,
  parseJalaliDate,
  toGregorianDate,
  toJalaliDate,
} from "@/lib/jalali-date";

type PersianDatePickerProps = {
  ariaDescribedBy?: string;
  ariaInvalid?: boolean;
  id: string;
  label: string;
  onChange: (value: string) => void;
  value: string;
};

type PickerView = "days" | "months" | "years";

const jalaliMonths = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];

const weekDays = ["ش", "ی", "د", "س", "چ", "پ", "ج"];

export function PersianDatePicker({
  ariaDescribedBy,
  ariaInvalid,
  id,
  label,
  onChange,
  value,
}: PersianDatePickerProps) {
  const pickerRef = useRef<HTMLDivElement | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const selectedDate = useMemo(() => parseJalaliDate(value), [value]);
  const today = useMemo(getTodayJalali, []);
  const initialVisibleDate = selectedDate ?? today;
  const [open, setOpen] = useState(false);
  const [visibleYear, setVisibleYear] = useState(initialVisibleDate.year);
  const [visibleMonth, setVisibleMonth] = useState(initialVisibleDate.month);
  const [pickerView, setPickerView] = useState<PickerView>("days");
  const [yearRangeStart, setYearRangeStart] = useState(getYearRangeStart(initialVisibleDate.year));
  const [dropdownStyle, setDropdownStyle] = useState<CSSProperties>({});

  useEffect(() => {
    if (!selectedDate) {
      return;
    }

    setVisibleYear(selectedDate.year);
    setVisibleMonth(selectedDate.month);
    setYearRangeStart(getYearRangeStart(selectedDate.year));
  }, [selectedDate]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;

      if (!pickerRef.current?.contains(target) && !dropdownRef.current?.contains(target)) {
        setOpen(false);
        setPickerView("days");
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

    function syncDropdownPosition() {
      const rect = triggerRef.current?.getBoundingClientRect();

      if (!rect) {
        return;
      }

      setDropdownStyle({
        left: rect.left,
        minWidth: Math.max(rect.width, 288),
        top: rect.bottom + 8,
        width: rect.width,
      });
    }

    syncDropdownPosition();
    window.addEventListener("resize", syncDropdownPosition);
    window.addEventListener("scroll", syncDropdownPosition, true);

    return () => {
      window.removeEventListener("resize", syncDropdownPosition);
      window.removeEventListener("scroll", syncDropdownPosition, true);
    };
  }, [open]);

  const calendarDays = useMemo(() => {
    const daysInMonth = getJalaliMonthLength(visibleYear, visibleMonth);
    const firstDayOffset = getJalaliWeekdayIndex(visibleYear, visibleMonth, 1);

    return [
      ...Array.from({ length: firstDayOffset }, (_, offset) => ({
        day: null,
        key: `leading-${visibleYear}-${visibleMonth}-${offset}`,
      })),
      ...Array.from({ length: daysInMonth }, (_, index) => ({
        day: index + 1,
        key: `day-${visibleYear}-${visibleMonth}-${index + 1}`,
      })),
    ];
  }, [visibleMonth, visibleYear]);

  const yearRange = useMemo(
    () => Array.from({ length: 12 }, (_, index) => yearRangeStart + index),
    [yearRangeStart],
  );

  function showPreviousMonth() {
    setPickerView("days");

    if (visibleMonth === 1) {
      setVisibleYear((year) => year - 1);
      setVisibleMonth(12);
      return;
    }

    setVisibleMonth((month) => month - 1);
  }

  function showNextMonth() {
    setPickerView("days");

    if (visibleMonth === 12) {
      setVisibleYear((year) => year + 1);
      setVisibleMonth(1);
      return;
    }

    setVisibleMonth((month) => month + 1);
  }

  function selectDay(day: number) {
    onChange(formatJalaliDate({ day, month: visibleMonth, year: visibleYear }));
    setOpen(false);
    setPickerView("days");
  }

  return (
    <div className="relative w-full" ref={pickerRef}>
      <label className="block text-sm font-bold text-foreground" htmlFor={id}>
        {label}
      </label>
      <button
        aria-describedby={ariaDescribedBy}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-invalid={ariaInvalid}
        className="mt-2 flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 rounded-[1.35rem] border border-white/90 bg-white/78 px-3 text-right text-foreground shadow-soft transition duration-200 hover:bg-white focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/15"
        id={id}
        onClick={() => setOpen((current) => !current)}
        ref={triggerRef}
        type="button"
      >
        <span className={value ? "font-bold" : "text-muted/60"}>
          {value ? toPersianDigits(value) : "انتخاب تاریخ"}
        </span>
        <CalendarDays aria-hidden="true" className="text-muted" size={18} strokeWidth={2} />
      </button>

      {open
        ? createPortal(
            <div
              aria-label="انتخاب تاریخ"
              className="fixed z-[9999] rounded-[1.5rem] border border-white/90 bg-white/95 p-3 shadow-panel backdrop-blur-2xl"
              ref={dropdownRef}
              role="dialog"
              style={dropdownStyle}
            >
              <div className="flex items-center justify-between gap-2">
                <button
                  aria-label="ماه قبل"
                  className="grid size-10 cursor-pointer place-items-center rounded-[1rem] border border-border/70 bg-white text-foreground shadow-soft transition duration-200 hover:border-primary/40 focus:outline-none focus:ring-4 focus:ring-primary/15"
                  onClick={showPreviousMonth}
                  type="button"
                >
                  <ChevronRight aria-hidden="true" size={18} strokeWidth={2} />
                </button>
                <div className="grid flex-1 grid-cols-[minmax(0,1fr)_5rem] gap-2 rounded-[1rem] bg-surface-soft p-1">
                  <button
                    aria-pressed={pickerView === "months"}
                    className={`min-h-9 cursor-pointer rounded-[0.85rem] px-3 text-sm font-extrabold transition duration-200 focus:outline-none focus:ring-4 focus:ring-primary/15 ${
                      pickerView === "months"
                        ? "bg-white text-primary shadow-soft"
                        : "text-foreground"
                    }`}
                    onClick={() => setPickerView((view) => (view === "months" ? "days" : "months"))}
                    type="button"
                  >
                    {jalaliMonths[visibleMonth - 1]}
                  </button>
                  <button
                    aria-pressed={pickerView === "years"}
                    className={`min-h-9 cursor-pointer rounded-[0.85rem] px-2 text-sm font-extrabold transition duration-200 focus:outline-none focus:ring-4 focus:ring-primary/15 ${
                      pickerView === "years"
                        ? "bg-white text-primary shadow-soft"
                        : "text-foreground"
                    }`}
                    onClick={() => {
                      setYearRangeStart(getYearRangeStart(visibleYear));
                      setPickerView((view) => (view === "years" ? "days" : "years"));
                    }}
                    type="button"
                  >
                    {formatPersianNumber(visibleYear)}
                  </button>
                </div>
                <button
                  aria-label="ماه بعد"
                  className="grid size-10 cursor-pointer place-items-center rounded-[1rem] border border-border/70 bg-white text-foreground shadow-soft transition duration-200 hover:border-primary/40 focus:outline-none focus:ring-4 focus:ring-primary/15"
                  onClick={showNextMonth}
                  type="button"
                >
                  <ChevronLeft aria-hidden="true" size={18} strokeWidth={2} />
                </button>
              </div>

              {pickerView === "months" ? (
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {jalaliMonths.map((month, index) => (
                    <button
                      className={`min-h-10 cursor-pointer rounded-[1rem] border px-2 text-sm font-bold transition duration-200 focus:outline-none focus:ring-4 focus:ring-primary/15 ${
                        visibleMonth === index + 1
                          ? "border-primary bg-primary text-white"
                          : "border-border/70 bg-white text-foreground hover:bg-primary-soft"
                      }`}
                      key={month}
                      onClick={() => {
                        setVisibleMonth(index + 1);
                        setPickerView("days");
                      }}
                      type="button"
                    >
                      {month}
                    </button>
                  ))}
                </div>
              ) : null}

              {pickerView === "years" ? (
                <div className="mt-3">
                  <div className="mb-2 flex items-center justify-between rounded-[1rem] bg-surface-soft px-2 py-1">
                    <button
                      aria-label="۱۲ سال قبل"
                      className="grid size-9 cursor-pointer place-items-center rounded-[0.85rem] text-muted hover:bg-white hover:text-foreground"
                      onClick={() => setYearRangeStart((start) => start - 12)}
                      type="button"
                    >
                      <ChevronRight aria-hidden="true" size={17} strokeWidth={2} />
                    </button>
                    <span className="text-xs font-bold text-muted">
                      {formatPersianNumber(yearRange[0])} تا{" "}
                      {formatPersianNumber(yearRange[yearRange.length - 1])}
                    </span>
                    <button
                      aria-label="۱۲ سال بعد"
                      className="grid size-9 cursor-pointer place-items-center rounded-[0.85rem] text-muted hover:bg-white hover:text-foreground"
                      onClick={() => setYearRangeStart((start) => start + 12)}
                      type="button"
                    >
                      <ChevronLeft aria-hidden="true" size={17} strokeWidth={2} />
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {yearRange.map((year) => (
                      <button
                        className={`min-h-10 cursor-pointer rounded-[1rem] border px-2 text-sm font-bold transition duration-200 focus:outline-none focus:ring-4 focus:ring-primary/15 ${
                          visibleYear === year
                            ? "border-primary bg-primary text-white"
                            : "border-border/70 bg-white text-foreground hover:bg-primary-soft"
                        }`}
                        key={year}
                        onClick={() => {
                          setVisibleYear(year);
                          setYearRangeStart(getYearRangeStart(year));
                          setPickerView("months");
                        }}
                        type="button"
                      >
                        {formatPersianNumber(year)}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {pickerView === "days" ? (
                <div className="mt-3 grid grid-cols-7 gap-1 text-center">
                  {weekDays.map((day) => (
                    <span className="py-1 text-xs font-extrabold text-muted" key={day}>
                      {day}
                    </span>
                  ))}
                  {calendarDays.map(({ day, key }) =>
                    day ? (
                      <button
                        className={`grid size-10 cursor-pointer place-items-center rounded-[1rem] text-sm font-extrabold transition duration-200 focus:outline-none focus:ring-4 focus:ring-primary/15 ${
                          selectedDate?.year === visibleYear &&
                          selectedDate.month === visibleMonth &&
                          selectedDate.day === day
                            ? "bg-primary text-white"
                            : today.year === visibleYear &&
                                today.month === visibleMonth &&
                                today.day === day
                              ? "bg-primary-soft text-primary"
                              : "text-foreground hover:bg-primary-soft"
                        }`}
                        key={key}
                        onClick={() => selectDay(day)}
                        type="button"
                      >
                        {formatPersianNumber(day)}
                      </button>
                    ) : (
                      <span className="size-10" key={key} />
                    ),
                  )}
                </div>
              ) : null}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}

function getTodayJalali() {
  const today = new Date();

  return toJalaliDate({
    day: today.getDate(),
    month: today.getMonth() + 1,
    year: today.getFullYear(),
  });
}

function getJalaliWeekdayIndex(year: number, month: number, day: number) {
  const gregorianDate = toGregorianDate({ day, month, year });
  const date = new Date(gregorianDate.year, gregorianDate.month - 1, gregorianDate.day);

  return (date.getDay() + 1) % 7;
}

function getYearRangeStart(year: number) {
  return year - (((year % 12) + 12) % 12);
}

function toPersianDigits(value: string) {
  return value.replace(/\d/g, (digit) => formatPersianNumber(Number(digit)));
}
