"use client";

import { useEffect, useRef, useState } from "react";
import {
  compareDateParts,
  gregorianDateStringToJalali,
  jalaliDateStringToGregorian,
  parseGregorianDate,
} from "@/lib/jalali-date";
import { PersianDatePicker } from "./persian-date-picker";

type DateRangeFieldsProps = {
  dateFrom?: string;
  dateTo?: string;
  validateRange?: boolean;
};

export function DateRangeFields({ dateFrom, dateTo, validateRange = false }: DateRangeFieldsProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [jalaliFrom, setJalaliFrom] = useState(gregorianDateStringToJalali(dateFrom));
  const [jalaliTo, setJalaliTo] = useState(gregorianDateStringToJalali(dateTo));
  const [error, setError] = useState("");
  const gregorianFrom = jalaliDateStringToGregorian(jalaliFrom);
  const gregorianTo = jalaliDateStringToGregorian(jalaliTo);

  useEffect(() => {
    const form = wrapperRef.current?.closest("form");

    if (!form || !validateRange) {
      return;
    }

    function handleSubmit(event: SubmitEvent) {
      const from = parseGregorianDate(gregorianFrom);
      const to = parseGregorianDate(gregorianTo);
      const invalidRange = Boolean(from && to && compareDateParts(from, to) > 0);

      if (!invalidRange) {
        setError("");
        return;
      }

      event.preventDefault();
      setError("تاریخ شروع نباید بعد از تاریخ پایان باشد.");
    }

    form.addEventListener("submit", handleSubmit);

    return () => form.removeEventListener("submit", handleSubmit);
  }, [gregorianFrom, gregorianTo, validateRange]);

  function updateFrom(value: string) {
    setJalaliFrom(value);
    setError("");
  }

  function updateTo(value: string) {
    setJalaliTo(value);
    setError("");
  }

  return (
    <div className="contents" ref={wrapperRef}>
      <input name="dateFrom" type="hidden" value={gregorianFrom} />
      <input name="dateTo" type="hidden" value={gregorianTo} />
      <PersianDatePicker
        ariaDescribedBy={error ? "dateRangeError" : undefined}
        ariaInvalid={Boolean(error)}
        id="dateFromPicker"
        label="از تاریخ"
        onChange={updateFrom}
        value={jalaliFrom}
      />
      <PersianDatePicker
        ariaDescribedBy={error ? "dateRangeError" : undefined}
        ariaInvalid={Boolean(error)}
        id="dateToPicker"
        label="تا تاریخ"
        onChange={updateTo}
        value={jalaliTo}
      />
      {error ? (
        <p
          className="text-sm font-bold leading-7 text-destructive md:col-span-2"
          id="dateRangeError"
          role="alert"
        >
          {error}
        </p>
      ) : null}
    </div>
  );
}
