// Standard display format across the app: DD-MM-YY. Input dates come from
// the backend as ISO strings (YYYY-MM-DD) - this is a plain string
// transform, not a timezone-aware parse, so it can't misinterpret a date
// by shifting a day the way `new Date(iso)` sometimes does.
export function formatDateDDMMYY(isoDate) {
  if (!isoDate) return "";
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
  if (!match) return isoDate;
  const [, year, month, day] = match;
  return `${day}-${month}-${year.slice(2)}`;
}
