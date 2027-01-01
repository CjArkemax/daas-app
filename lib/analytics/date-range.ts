import { TZDate } from '@date-fns/tz';
import { addDays, addMonths, parse, startOfDay, startOfMonth, startOfWeek } from 'date-fns';

export type DateRangeKey = 'today' | 'week' | 'month' | 'custom';



export function getRangeBounds(
  range: DateRangeKey,
  timezone: string,
  custom?: { from?: string; to?: string }
): { start: Date; end: Date } {
    //date.now (UTC)= 179856428462
  const tzNow = new TZDate(Date.now(), timezone); // still in IST 2026-12-28T19:53:00.000+05:30
  const todayStart = startOfDay(tzNow);
  const todayEnd = addDays(todayStart, 1);

  let start: Date;
  let end: Date;

  switch (range) {
    case 'week':
      start = startOfWeek(tzNow, { weekStartsOn: 1 });
      end = addDays(start, 7);
      break;
    case 'month':
      start = startOfMonth(tzNow);
      end = addMonths(start, 1);
      break;
    case 'custom':
      if (!custom?.from || !custom?.to) {
        start = todayStart;
        end = todayEnd;
      } else {
        const fromStart = startOfDay(parse(custom.from, 'yyyy-MM-dd', tzNow));
        const toStart = startOfDay(parse(custom.to, 'yyyy-MM-dd', tzNow));
        start = fromStart;
        end = addDays(toStart, 1);
      }
      break;
    case 'today':
    default:
      start = todayStart;
      end = todayEnd;
      break;
  }

  return {
    start: new Date(start.getTime()), //get time converts the IST to 17594589658 and new Date() converts that number into UTC 
    end: new Date(end.getTime()),
  };
}


