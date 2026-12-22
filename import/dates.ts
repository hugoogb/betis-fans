const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const RANGE = /^# Dates?\s+\w{3} (\w{3}) (\d{1,2})(?: (\d{4}))? - \w{3} (\w{3}) (\d{1,2}) (\d{4})/m

export type SeasonRange = { from: Date; to: Date }

const utcDate = (year: number, month: string, day: number) =>
  new Date(Date.UTC(year, MONTHS.indexOf(month), day))

export function seasonRange(fileText: string, file: string): SeasonRange {
  const found = RANGE.exec(fileText)
  if (!found) throw new Error(`${file}: no trae las fechas de la temporada`)
  const [, fromMonth, fromDay, fromYear, toMonth, toDay, toYear] = found
  return {
    from: utcDate(Number(fromYear ?? toYear), fromMonth, Number(fromDay)),
    to: utcDate(Number(toYear), toMonth, Number(toDay)),
  }
}

export function resolveDate(
  range: SeasonRange,
  weekday: string,
  month: string,
  day: number,
): string {
  const years = new Set([range.from.getUTCFullYear(), range.to.getUTCFullYear()])
  const dates = [...years]
    .map((year) => utcDate(year, month, day))
    .filter((date) => date >= range.from && date <= range.to)
  if (dates.length !== 1 || WEEKDAYS[dates[0].getUTCDay()] !== weekday) {
    throw new Error(`Fecha imposible en la temporada: ${weekday} ${month} ${day}`)
  }
  return dates[0].toISOString().slice(0, 10)
}
