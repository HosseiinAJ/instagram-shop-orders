import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

type PaginationProps = {
  basePath: string;
  currentPage: number;
  pageSize: number;
  searchParams?: Record<string, string | undefined>;
  totalItems: number;
};

const numberFormatter = new Intl.NumberFormat("fa-IR");

export function Pagination({
  basePath,
  currentPage,
  pageSize,
  searchParams = {},
  totalItems,
}: PaginationProps) {
  if (totalItems <= pageSize) {
    return null;
  }

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const pages = getVisiblePages(currentPage, totalPages);
  const firstItem = (currentPage - 1) * pageSize + 1;
  const lastItem = Math.min(currentPage * pageSize, totalItems);

  return (
    <nav
      aria-label="صفحه‌بندی جدول"
      className="flex flex-col gap-3 border-t border-border/70 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
    >
      <p className="text-sm font-semibold text-muted">
        نمایش {formatNumber(firstItem)} تا {formatNumber(lastItem)} از {formatNumber(totalItems)}
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <PaginationLink
          ariaLabel="صفحه قبلی"
          disabled={currentPage <= 1}
          href={createPageHref(basePath, searchParams, currentPage - 1)}
        >
          <ChevronRight aria-hidden="true" size={17} strokeWidth={2} />
          <span>قبلی</span>
        </PaginationLink>

        {pages.map((page) => (
          <Link
            aria-current={page === currentPage ? "page" : undefined}
            className={`inline-grid size-11 place-items-center rounded-full text-sm font-extrabold transition duration-200 focus:outline-none focus:ring-4 focus:ring-primary/20 ${
              page === currentPage
                ? "bg-primary text-white shadow-soft"
                : "border border-white/80 bg-white/75 text-foreground shadow-soft hover:border-primary/40 hover:text-primary"
            }`}
            href={createPageHref(basePath, searchParams, page)}
            key={page}
          >
            {formatNumber(page)}
          </Link>
        ))}

        <PaginationLink
          ariaLabel="صفحه بعدی"
          disabled={currentPage >= totalPages}
          href={createPageHref(basePath, searchParams, currentPage + 1)}
        >
          <span>بعدی</span>
          <ChevronLeft aria-hidden="true" size={17} strokeWidth={2} />
        </PaginationLink>
      </div>
    </nav>
  );
}

export function getPageFromSearchParam(value: string | undefined) {
  const page = Number(value);

  if (!Number.isFinite(page) || page < 1) {
    return 1;
  }

  return Math.trunc(page);
}

export function getPageForTotal(requestedPage: number, totalItems: number, pageSize: number) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));

  return Math.min(requestedPage, totalPages);
}

function PaginationLink({
  ariaLabel,
  children,
  disabled,
  href,
}: {
  ariaLabel: string;
  children: React.ReactNode;
  disabled: boolean;
  href: string;
}) {
  const className =
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-white/80 bg-white/75 px-4 py-2 text-sm font-extrabold text-foreground shadow-soft transition duration-200 focus:outline-none focus:ring-4 focus:ring-primary/20";

  if (disabled) {
    return (
      <span aria-disabled="true" className={`${className} cursor-not-allowed opacity-45`}>
        {children}
      </span>
    );
  }

  return (
    <Link
      aria-label={ariaLabel}
      className={`${className} hover:border-primary/40 hover:text-primary`}
      href={href}
    >
      {children}
    </Link>
  );
}

function createPageHref(
  basePath: string,
  searchParams: Record<string, string | undefined>,
  page: number,
) {
  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(searchParams)) {
    if (key !== "page" && value?.trim()) {
      params.set(key, value);
    }
  }

  if (page > 1) {
    params.set("page", String(page));
  }

  const query = params.toString();

  return query ? `${basePath}?${query}` : basePath;
}

function formatNumber(value: number) {
  return numberFormatter.format(value);
}

function getVisiblePages(currentPage: number, totalPages: number) {
  const pages = new Set<number>([1, totalPages, currentPage]);

  if (currentPage > 1) {
    pages.add(currentPage - 1);
  }

  if (currentPage < totalPages) {
    pages.add(currentPage + 1);
  }

  return Array.from(pages).sort((a, b) => a - b);
}
