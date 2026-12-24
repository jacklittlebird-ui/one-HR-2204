-- One-time owner-approved adjustment, 24 December 2026.
-- Guard prevents repeating the doubling after successful execution.
WITH baseline AS MATERIALIZED (
  SELECT * FROM public.performance_bonus_records
  WHERE year = '2026' AND quarter = 'Q4'
), guard AS (
  SELECT count(*) = 830 AND sum(amount) = 6137379.41
    AND count(*) FILTER (WHERE gross_salary IS NULL OR percentage IS NULL) = 0
    AND (SELECT count(*) FROM public.performance_reviews r
      JOIN baseline b ON r.employee_id=b.employee_id AND r.year=b.year AND r.quarter=b.quarter) = 830 AS allowed
  FROM baseline
), adjusted AS (
  UPDATE public.performance_bonus_records b
  SET percentage = CASE WHEN old.gross_salary < 20000 THEN 120 ELSE least(old.percentage * 2, 120) END,
      amount = round(old.gross_salary * (CASE WHEN old.gross_salary < 20000 THEN 120 ELSE least(old.percentage * 2, 120) END) / 100, 2)
  FROM baseline old, guard g
  WHERE b.id = old.id AND g.allowed
  RETURNING b.employee_id, b.year, b.quarter, b.percentage, b.amount
), reviews AS (
  UPDATE public.performance_reviews r
  SET bonus_percentage = a.percentage
  FROM adjusted a
  WHERE r.employee_id = a.employee_id AND r.year = a.year AND r.quarter = a.quarter
  RETURNING r.id
)
SELECT (SELECT count(*) FROM adjusted) AS adjusted_bonuses,
       (SELECT count(*) FROM reviews) AS adjusted_reviews,
       (SELECT sum(amount) FROM adjusted) AS adjusted_total;