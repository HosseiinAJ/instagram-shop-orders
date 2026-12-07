export type DateParts = {
  day: number;
  month: number;
  year: number;
};

const jalaliBreaks = [
  -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394,
  2456, 3178,
];

const persianNumberFormatter = new Intl.NumberFormat("fa-IR", {
  useGrouping: false,
});

export function formatPersianNumber(value: number) {
  return persianNumberFormatter.format(value);
}

export function getJalaliMonthLength(year: number, month: number) {
  if (month <= 6) {
    return 31;
  }

  if (month <= 11) {
    return 30;
  }

  return isLeapJalaliYear(year) ? 30 : 29;
}

export function isValidJalaliDate(year: number, month: number, day: number) {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return false;
  }

  if (year < 1 || month < 1 || month > 12 || day < 1) {
    return false;
  }

  return day <= getJalaliMonthLength(year, month);
}

export function parseJalaliDate(value: string) {
  const match = value.trim().match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/);

  if (!match) {
    return null;
  }

  const [, year, month, day] = match;
  const parts = {
    day: Number(day),
    month: Number(month),
    year: Number(year),
  };

  return isValidJalaliDate(parts.year, parts.month, parts.day) ? parts : null;
}

export function parseGregorianDate(value: string) {
  const match = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);

  if (!match) {
    return null;
  }

  const [, year, month, day] = match;
  const parts = {
    day: Number(day),
    month: Number(month),
    year: Number(year),
  };

  return isValidGregorianDate(parts.year, parts.month, parts.day) ? parts : null;
}

export function formatJalaliDate(date: DateParts) {
  return `${date.year}/${String(date.month).padStart(2, "0")}/${String(date.day).padStart(2, "0")}`;
}

export function formatGregorianDate(date: DateParts) {
  return `${date.year}-${String(date.month).padStart(2, "0")}-${String(date.day).padStart(2, "0")}`;
}

export function compareDateParts(first: DateParts, second: DateParts) {
  if (first.year !== second.year) {
    return first.year - second.year;
  }

  if (first.month !== second.month) {
    return first.month - second.month;
  }

  return first.day - second.day;
}

export function dateToGregorianDateParts(date: Date): DateParts {
  return {
    day: date.getDate(),
    month: date.getMonth() + 1,
    year: date.getFullYear(),
  };
}

export function gregorianDatePartsToLocalDate(date: DateParts) {
  return new Date(date.year, date.month - 1, date.day);
}

export function getCurrentJalaliMonthGregorianRange(now = new Date()) {
  const todayGregorian = dateToGregorianDateParts(now);
  const todayJalali = toJalaliDate(todayGregorian);
  const monthStartGregorian = toGregorianDate({
    day: 1,
    month: todayJalali.month,
    year: todayJalali.year,
  });

  return {
    from: monthStartGregorian,
    to: todayGregorian,
  };
}

export function gregorianDateStringToJalali(value: null | string | undefined) {
  if (!value) {
    return "";
  }

  const gregorianDate = parseGregorianDate(value);

  if (!gregorianDate) {
    return "";
  }

  return formatJalaliDate(toJalaliDate(gregorianDate));
}

export function jalaliDateStringToGregorian(value: string) {
  const jalaliDate = parseJalaliDate(value);

  if (!jalaliDate) {
    return "";
  }

  return formatGregorianDate(toGregorianDate(jalaliDate));
}

export function formatJalaliDisplayDate(date: Date | null) {
  if (!date) {
    return "ثبت نشده";
  }

  return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function toGregorianDate(jalaliDate: DateParts): DateParts {
  return d2g(j2d(jalaliDate.year, jalaliDate.month, jalaliDate.day));
}

export function toJalaliDate(gregorianDate: DateParts): DateParts {
  return d2j(g2d(gregorianDate.year, gregorianDate.month, gregorianDate.day));
}

function isLeapJalaliYear(year: number) {
  return jalCal(year).leap === 0;
}

function isValidGregorianDate(year: number, month: number, day: number) {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
    return false;
  }

  const date = new Date(year, month - 1, day);

  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

function div(a: number, b: number) {
  return Math.trunc(a / b);
}

function mod(a: number, b: number) {
  return a - Math.trunc(a / b) * b;
}

function jalCal(jalaliYear: number) {
  const breaksLength = jalaliBreaks.length;
  const gregorianYear = jalaliYear + 621;
  let leapJ = -14;
  let jp = jalaliBreaks[0];
  let jump = 0;

  if (jalaliYear < jp || jalaliYear >= jalaliBreaks[breaksLength - 1]) {
    throw new Error("Invalid Jalali year.");
  }

  let jm = jp;

  for (let index = 1; index < breaksLength; index += 1) {
    jm = jalaliBreaks[index];
    jump = jm - jp;

    if (jalaliYear < jm) {
      break;
    }

    leapJ += div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }

  let n = jalaliYear - jp;
  leapJ += div(n, 33) * 8 + div(mod(n, 33) + 3, 4);

  if (mod(jump, 33) === 4 && jump - n === 4) {
    leapJ += 1;
  }

  const leapG = div(gregorianYear, 4) - div((div(gregorianYear, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;

  if (jump - n < 6) {
    n = n - jump + div(jump + 4, 33) * 33;
  }

  let leap = mod(mod(n + 1, 33) - 1, 4);

  if (leap === -1) {
    leap = 4;
  }

  return {
    gregorianYear,
    leap,
    march,
  };
}

function g2d(year: number, month: number, day: number) {
  const d =
    div((year + div(month - 8, 6) + 100100) * 1461, 4) +
    div(153 * mod(month + 9, 12) + 2, 5) +
    day -
    34840408;

  return d - div(div(year + 100100 + div(month - 8, 6), 100) * 3, 4) + 752;
}

function d2g(jdn: number): DateParts {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const day = div(mod(i, 153), 5) + 1;
  const month = mod(div(i, 153), 12) + 1;
  const year = div(j, 1461) - 100100 + div(8 - month, 6);

  return { day, month, year };
}

function j2d(year: number, month: number, day: number) {
  const { gregorianYear, march } = jalCal(year);

  return g2d(gregorianYear, 3, march) + (month - 1) * 31 - div(month, 7) * (month - 7) + day - 1;
}

function d2j(jdn: number): DateParts {
  const gregorian = d2g(jdn);
  let year = gregorian.year - 621;
  const { gregorianYear, march } = jalCal(year);
  const jdn1f = g2d(gregorianYear, 3, march);
  let dayOfYear = jdn - jdn1f;

  if (dayOfYear >= 0) {
    if (dayOfYear <= 185) {
      return {
        day: mod(dayOfYear, 31) + 1,
        month: 1 + div(dayOfYear, 31),
        year,
      };
    }
  } else {
    year -= 1;
    dayOfYear += 179;

    if (jalCal(year).leap === 1) {
      dayOfYear += 1;
    }
  }

  return {
    day: mod(dayOfYear - 186, 30) + 1,
    month: 7 + div(dayOfYear - 186, 30),
    year,
  };
}
