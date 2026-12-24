-- Read-only integration checks for the applied, one-time Q4 adjustment.
-- Every row must return passed=true; execute via the Cloud read-query tool.
WITH b AS (
  SELECT * FROM public.performance_bonus_records WHERE year='2026' AND quarter='Q4'
)
SELECT 'saved_scope_and_total' AS test,
  count(*)=830 AND sum(amount)=13017681.39 AS passed FROM b
UNION ALL
SELECT 'below_20000_fixed_120',
  count(*)=732 AND bool_and(percentage=120 AND amount=round(gross_salary*1.2,2))
  FROM b WHERE gross_salary<20000
UNION ALL
SELECT 'at_least_20000_capped_120',
  count(*)=98 AND bool_and(percentage<=120 AND amount=round(gross_salary*percentage/100,2))
    AND sum(amount)=3415281.39
  FROM b WHERE gross_salary>=20000
UNION ALL
SELECT 'reviews_match_saved_rates',
  count(*)=830 AND bool_and(r.bonus_percentage=b.percentage)
  FROM b JOIN public.performance_reviews r
    ON r.employee_id=b.employee_id AND r.year=b.year AND r.quarter=b.quarter;