const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "27 Nov 2025"
export function formatDate(date: Date): string {
  return `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

export function readingTime(html: string): string {
  const textOnly = html.replace(/<[^>]+>/g, "");
  const wordCount = textOnly.split(/\s+/).length;
  const readingTimeMinutes = ((wordCount / 200) + 1).toFixed();
  return `${readingTimeMinutes} min read`;
}

// "Jun – Aug 2026", "Dec 2025 – Feb 2026", or "Aug 2024 – present" for work that is still going.
export function dateRange(startDate: Date, endDate: Date | string): string {
  const month = (date: Date) => MONTHS[date.getMonth()];
  const startYear = startDate.getFullYear();

  if (typeof endDate === "string") {
    const end = endDate.toLowerCase() === "current" ? "present" : endDate;
    return `${month(startDate)} ${startYear} – ${end}`;
  }
  if (startYear === endDate.getFullYear()) {
    return `${month(startDate)} – ${month(endDate)} ${startYear}`;
  }
  return `${month(startDate)} ${startYear} – ${month(endDate)} ${endDate.getFullYear()}`;
}
