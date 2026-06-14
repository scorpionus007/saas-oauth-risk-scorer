-- Query: vendor_reputation_research
-- Purpose: Researched vendor trust overrides (manual rows — add after researching unknown apps)
-- Publish as: vendor_reputation_research
-- Precedence: researched_trust OVERRIDES vendor_reputation_lookup

SELECT
  vendor_key,
  researched_trust,
  researched_tier,
  research_reasoning,
  sources_cited,
  researched_at
FROM (
  SELECT
    CAST(NULL AS VARCHAR) AS vendor_key,
    CAST(NULL AS INTEGER) AS researched_trust,
    CAST(NULL AS VARCHAR) AS researched_tier,
    CAST(NULL AS VARCHAR) AS research_reasoning,
    CAST(NULL AS VARCHAR) AS sources_cited,
    CAST(NULL AS TIMESTAMP) AS researched_at
) AS empty_schema
WHERE false;

-- To add a researched vendor, replace the query body with UNION ALL rows, e.g.:
-- SELECT 'unknown_app_name', 35, 'T4', 'No GW marketplace. Small web presence.', 'web search', CURRENT_TIMESTAMP
