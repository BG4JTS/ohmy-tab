/**
 * Pure offline, zero-dependency system data helpers for declarative widgets
 * (daily deterministic seed & holiday/workday countdowns).
 */

export interface DailySeedContext {
  dateKey: string;
  dayHash: number;
  year: number;
  month: number;
  day: number;
  weekday: number;
  isWeekend: boolean;
  fortuneIndex: number;
  luckyNumber: number;
  luckyColor: string;
  luckyColorEn: string;
  yiIndex: number;
  jiIndex: number;
}

export interface HolidayCountdownContext {
  isWeekend: boolean;
  isOffWork: boolean;
  offWorkHours: number;
  offWorkMinutes: number;
  offWorkLabel: string;
  daysToFriday: number;
  daysToPayday: number;
  paydayDay: number;
  weekProgressPercent: number;
  nextHolidayName: string;
  nextHolidayNameEn: string;
  nextHolidayDate: string;
  daysToNextHoliday: number;
}

const LUCKY_COLORS: ReadonlyArray<{ zh: string; en: string }> = [
  { zh: '青黛蓝', en: 'Indigo' },
  { zh: '矿石青', en: 'Sage' },
  { zh: '琥珀暖', en: 'Amber' },
  { zh: '珊瑚粉', en: 'Coral' },
  { zh: '松针绿', en: 'Pine' },
  { zh: '雾灰紫', en: 'Slate Violet' },
  { zh: '海盐白', en: 'Sea Salt' },
  { zh: '焦糖棕', en: 'Caramel' },
];

// Curated public holidays (2026–2027) for zero-network offline countdowns
const HOLIDAY_CALENDAR: ReadonlyArray<{
  date: string;
  zh: string;
  en: string;
}> = [
  { date: '2026-01-01', zh: '元旦', en: "New Year's Day" },
  { date: '2026-02-17', zh: '春节', en: 'Spring Festival' },
  { date: '2026-04-05', zh: '清明节', en: 'Qingming Festival' },
  { date: '2026-05-01', zh: '劳动节', en: 'Labor Day' },
  { date: '2026-06-19', zh: '端午节', en: 'Dragon Boat Festival' },
  { date: '2026-09-25', zh: '中秋节', en: 'Mid-Autumn Festival' },
  { date: '2026-10-01', zh: '国庆节', en: 'National Day' },
  { date: '2027-01-01', zh: '元旦', en: "New Year's Day" },
  { date: '2027-02-06', zh: '春节', en: 'Spring Festival' },
  { date: '2027-04-05', zh: '清明节', en: 'Qingming Festival' },
  { date: '2027-05-01', zh: '劳动节', en: 'Labor Day' },
  { date: '2027-06-09', zh: '端午节', en: 'Dragon Boat Festival' },
  { date: '2027-09-15', zh: '中秋节', en: 'Mid-Autumn Festival' },
  { date: '2027-10-01', zh: '国庆节', en: 'National Day' },
  { date: '2028-01-01', zh: '元旦', en: "New Year's Day" },
];

function fnv1aHash(str: string): number {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function buildDailySeedContext(now: Date = new Date()): DailySeedContext {
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const day = now.getDate();
  const weekday = now.getDay();
  const dateKey = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const dayHash = fnv1aHash(`omt-day:${dateKey}`);
  const color = LUCKY_COLORS[dayHash % LUCKY_COLORS.length] ?? {
    zh: '青黛蓝',
    en: 'Indigo',
  };

  return {
    dateKey,
    dayHash,
    year,
    month,
    day,
    weekday,
    isWeekend: weekday === 0 || weekday === 6,
    fortuneIndex: dayHash % 5,
    luckyNumber: (dayHash % 9) + 1,
    luckyColor: color.zh,
    luckyColorEn: color.en,
    yiIndex: (dayHash >>> 3) % 10,
    jiIndex: (dayHash >>> 7) % 10,
  };
}

export function buildHolidayCountdownContext(
  now: Date = new Date(),
  offWorkHour = 18,
  paydayDay = 25,
): HolidayCountdownContext {
  const safeOffHour = Math.max(0, Math.min(23, Math.round(offWorkHour)));
  const safePayday = Math.max(1, Math.min(28, Math.round(paydayDay)));
  const weekday = now.getDay();
  const isWeekend = weekday === 0 || weekday === 6;

  // Off-work countdown
  const offTarget = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    safeOffHour,
    0,
    0,
  );
  const diffMin = Math.max(
    0,
    Math.ceil((offTarget.getTime() - now.getTime()) / 60_000),
  );
  const isOffWork = isWeekend || now.getTime() >= offTarget.getTime();
  const offWorkHours = Math.floor(diffMin / 60);
  const offWorkMinutes = diffMin % 60;
  const offWorkLabel = isWeekend
    ? '周末休息中'
    : isOffWork
      ? '已下班'
      : `${offWorkHours}h ${offWorkMinutes}m`;

  // Days to Friday (Mon=1..Fri=5)
  const daysToFriday = weekday <= 5 && weekday >= 1 ? 5 - weekday : 0;

  // Days to payday
  const todayMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
  ).getTime();
  const thisMonthPayday = new Date(now.getFullYear(), now.getMonth(), safePayday);
  const nextPayday =
    thisMonthPayday.getTime() >= todayMidnight
      ? thisMonthPayday
      : new Date(now.getFullYear(), now.getMonth() + 1, safePayday);
  const daysToPayday = Math.round((nextPayday.getTime() - todayMidnight) / 86_400_000);

  // Week progress (Mon 00:00 → Sun 24:00)
  const mondayOffset = weekday === 0 ? 6 : weekday - 1;
  const elapsedWeekHours = mondayOffset * 24 + now.getHours() + now.getMinutes() / 60;
  const weekProgressPercent = Math.max(
    0,
    Math.min(100, Math.round((elapsedWeekHours / (7 * 24)) * 100)),
  );

  // Next public holiday
  let nextHoliday: { date: string; zh: string; en: string } = {
    date: '2028-01-01',
    zh: '元旦',
    en: "New Year's Day",
  };
  for (const h of HOLIDAY_CALENDAR) {
    const hMs = Date.parse(`${h.date}T00:00:00`);
    if (hMs >= todayMidnight) {
      nextHoliday = h;
      break;
    }
  }
  const daysToNextHoliday = Math.max(
    0,
    Math.round(
      (Date.parse(`${nextHoliday.date}T00:00:00`) - todayMidnight) / 86_400_000,
    ),
  );

  return {
    isWeekend,
    isOffWork,
    offWorkHours,
    offWorkMinutes,
    offWorkLabel,
    daysToFriday,
    daysToPayday,
    paydayDay: safePayday,
    weekProgressPercent,
    nextHolidayName: nextHoliday.zh,
    nextHolidayNameEn: nextHoliday.en,
    nextHolidayDate: nextHoliday.date,
    daysToNextHoliday,
  };
}
