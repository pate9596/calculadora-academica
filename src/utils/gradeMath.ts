export function weightedAverage(
  grades: number[],
  percentage: number
) {
  if (grades.length === 0) return 0;
  const avg = grades.reduce((a, b) => a + b, 0) / grades.length;
  return avg * (percentage / 100);
}

export function requiredExamGrade(
  current: number,
  examWeight: number,
  pass: number
) {
  return (pass - current) / (examWeight / 100);
}
