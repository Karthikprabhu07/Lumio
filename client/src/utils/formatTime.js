const IST_TIMEZONE = "Asia/Kolkata";

function parseValidDate(dateInput) {
  if (!dateInput) return null;
  const date = dateInput instanceof Date ? dateInput : new Date(dateInput);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function getIstDateKey(dateInput) {
  const date = parseValidDate(dateInput);
  if (!date) return "";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: IST_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function getPreviousIstDateKey(istDateKey) {
  const [y, m, d] = istDateKey.split("-").map(Number);
  if (!y || !m || !d) return "";
  const prevUtc = new Date(Date.UTC(y, m - 1, d - 1));
  return prevUtc.toISOString().slice(0, 10);
}

export function formatMessageTime(dateInput, fallback = "") {
  const date = parseValidDate(dateInput);
  if (!date) return fallback || "";
  return date
    .toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
      timeZone: IST_TIMEZONE,
    })
    .replace(/\s+/g, " ")
    .toUpperCase();
}

export function formatDateDivider(dateInput) {
  const date = parseValidDate(dateInput) || new Date();
  const targetKey = getIstDateKey(date);
  const todayKey = getIstDateKey(new Date());
  const yesterdayKey = getPreviousIstDateKey(todayKey);

  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: IST_TIMEZONE,
    month: "short",
    day: "2-digit",
    year: "numeric",
  }).formatToParts(date);

  const month = (parts.find((p) => p.type === "month")?.value || "").toUpperCase();
  const day = parts.find((p) => p.type === "day")?.value || "";
  const year = parts.find((p) => p.type === "year")?.value || "";
  const currentYear = todayKey.slice(0, 4);

  if (targetKey === todayKey) return `TODAY • ${month} ${day}`;
  if (targetKey === yesterdayKey) return `YESTERDAY • ${month} ${day}`;
  if (targetKey.slice(0, 4) === currentYear) return `${month} ${day}`;
  return `${month} ${day}, ${year}`;
}

export function formatSidebarTime(dateInput, fallback = "") {
  const date = parseValidDate(dateInput);
  if (!date) return fallback || "";

  const targetKey = getIstDateKey(date);
  const todayKey = getIstDateKey(new Date());
  if (targetKey === todayKey) {
    return formatMessageTime(date, fallback);
  }

  const yesterdayKey = getPreviousIstDateKey(todayKey);
  if (targetKey === yesterdayKey) {
    return "Yesterday";
  }

  const differentYear = targetKey.slice(0, 4) !== todayKey.slice(0, 4);
  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    ...(differentYear ? { year: "2-digit" } : {}),
    timeZone: IST_TIMEZONE,
  });
}
