const { isValidDateString, getTodayDateString } = require('./validation');

function pad2(n) {
  return String(n).padStart(2, '0');
}

function getReportDateRanges(selectedDateStr) {
  const dateStr = isValidDateString(selectedDateStr) ? selectedDateStr : getTodayDateString();
  const [year, month, day] = dateStr.split('-').map(Number);

  // Daily: selected date
  const daily = {
    startDate: dateStr,
    endDate: dateStr,
  };

  // Month-to-date: 1st of selected month to selected date
  const monthToDate = {
    startDate: `${year}-${pad2(month)}-01`,
    endDate: dateStr,
  };

  // Monthly: whole previous month
  let prevYear = year;
  let prevMonth = month - 1;
  if (prevMonth === 0) {
    prevMonth = 12;
    prevYear = year - 1;
  }
  const lastDayOfPrevMonth = new Date(Date.UTC(prevYear, prevMonth, 0)).getUTCDate();
  const monthly = {
    startDate: `${prevYear}-${pad2(prevMonth)}-01`,
    endDate: `${prevYear}-${pad2(prevMonth)}-${pad2(lastDayOfPrevMonth)}`,
  };

  return {
    selectedDate: dateStr,
    daily,
    monthToDate,
    monthly,
  };
}

function computeSummaryStats(readings) {
  if (!Array.isArray(readings) || readings.length === 0) {
    return {
      count: 0,
      highest: null,
      lowest: null,
      average: null,
    };
  }

  let highest = -Infinity;
  let lowest = Infinity;
  let sum = 0;

  for (const r of readings) {
    const val = Number(r.value);
    if (val > highest) highest = val;
    if (val < lowest) lowest = val;
    sum += val;
  }

  return {
    count: readings.length,
    highest,
    lowest,
    average: Math.round((sum / readings.length) * 10) / 10,
  };
}

module.exports = {
  getReportDateRanges,
  computeSummaryStats,
};
