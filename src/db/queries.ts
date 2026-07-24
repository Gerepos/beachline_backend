// Date -> "YYYY-MM-DD HH:mm" string for the Tournaments.start timestamp column.
// Kept from the original insert layer; still used by tournamentQueries.ts.
export function formatToTimestamp(date: Date) {
  function zeroPad(d: string | number) {
    return ('0' + d).slice(-2)
  }

  // 2016-06-22 19:10
  return `${date.getFullYear()}-${zeroPad(date.getMonth() + 1)}-${zeroPad(
    date.getDate()
  )} ${zeroPad(date.getHours())}:${zeroPad(date.getMinutes())}`
}
