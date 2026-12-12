export function buildDownloadFilename(
  name: string | undefined,
  variant: "Professional" | "Simple",
  ext: string,
): string {
  const safeName = (name || "Resume")
    .trim()
    .replace(/\s+/g, "_")
    .replace(/[^A-Za-z0-9_-]/g, "");
  return `${safeName}_Resume_${variant}.${ext}`;
}

export function urlFixer(url: string | undefined) {
  if (!url) return "";
  return `https://${url.replace(/^https?:\/\//, "")}`;
}

export function parseMonthYear(str?: string): Date {
  if (!str) return new Date();
  if (/present|current|now/i.test(str)) return new Date();
  const months: Record<string, number> = {
    jan: 0,
    feb: 1,
    mar: 2,
    apr: 3,
    may: 4,
    jun: 5,
    jul: 6,
    aug: 7,
    sep: 8,
    sept: 8,
    oct: 9,
    nov: 10,
    dec: 11,
  };
  const match = str.match(/([a-zA-Z]+)\.?\s*(\d{4})/);
  if (!match) return new Date();
  const m = months[match[1].toLowerCase()] ?? 0;
  const y = parseInt(match[2], 10);
  return new Date(y, m, 1);
}

const ONGOING = /present|current|now/i;

/**
 * Total months worked across all roles, counting each role from its start
 * month to its end month (inclusive). Roles without an end date, or ending in
 * "Present"/"Current"/"Now", run to the current month. Overlapping roles are
 * merged so shared months are counted once.
 */
export function calculateMonthsOfExperience(
  experience?: Array<{ from?: string; to?: string }>,
): number {
  if (!experience || experience.length === 0) return 0;

  const now = new Date();
  const monthIndex = (d: Date) => d.getFullYear() * 12 + d.getMonth();
  const nowIndex = monthIndex(now);

  const ranges = experience
    .filter((e) => e?.from && /\d{4}/.test(e.from))
    .map((e) => {
      const start = monthIndex(parseMonthYear(e.from));
      const end =
        !e.to || ONGOING.test(e.to) || !/\d{4}/.test(e.to)
          ? nowIndex
          : monthIndex(parseMonthYear(e.to));
      return [start, Math.min(Math.max(end, start), nowIndex)] as const;
    })
    .sort((x, y) => x[0] - y[0]);

  let total = 0;
  let curStart = -1;
  let curEnd = -2;
  for (const [start, end] of ranges) {
    if (start > curEnd + 1) {
      if (curStart >= 0) total += curEnd - curStart + 1;
      curStart = start;
      curEnd = end;
    } else {
      curEnd = Math.max(curEnd, end);
    }
  }
  if (curStart >= 0) total += curEnd - curStart + 1;
  return total;
}

/** Whole years of experience (rounded down); 0 when under a year or none. */
export function calculateYearsOfExperience(
  experience?: Array<{ from?: string; to?: string }>,
): number {
  return Math.floor(calculateMonthsOfExperience(experience) / 12);
}

/**
 * Split text like "A · B | C" into text parts and separator parts so the
 * separators ("|", "·", "•") can be styled separately.
 */
export function splitSeparators(
  text: string | undefined,
): { text: string; sep: boolean }[] {
  if (!text) return [];
  return text
    .split(/(\s*[|·•]\s*)/)
    .filter((part) => part !== "")
    .map((part) => ({ text: part, sep: /^\s*[|·•]\s*$/.test(part) }));
}
