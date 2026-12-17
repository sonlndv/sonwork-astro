import type { ContributionSnapshot } from './contribution-calendar.mjs';

export function contributionYear(calendar: ContributionSnapshot) {
  const year = Number(calendar.through.slice(0, 4));
  const days = calendar.days.filter((day) => day.date.startsWith(`${year}-`));
  const from = days[0].date;
  const offset = new Date(from).getUTCDay();
  const span = (Date.UTC(year + 1, 0, 1) - Date.parse(from)) / 86400000;
  const columns = Math.ceil((offset + span) / 7);
  const total = days.reduce((sum, day) => sum + day.count, 0);
  return { ...calendar, days, from, total, offset, columns };
}
