export function formatDaysRomanian(days: number): string {
  const abs = Math.abs(days);
  if (abs === 1) {
    return '1 zi';
  }
  const mod100 = abs % 100;
  if (abs === 0 || (mod100 >= 1 && mod100 <= 19)) {
    return `${abs} zile`;
  }
  return `${abs} de zile`;
}
