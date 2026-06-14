-- Query: vendor_research_queue
-- Purpose: Apps needing agentic vendor reputation research
-- Publish as: vendor_research_queue
-- Run Sola AI against each row using prompts/06-sola-vendor-research-agent.md

SELECT
  c.app_name,
  c.client_id,
  c.platform,
  c.permission_raw,
  c.composite_score,
  c.vendor_trust,
  c.vendor_tier,
  c.reputation_status,
  c.authorized_users,
  c.all_scopes,
  CASE
    WHEN r.vendor_key IS NOT NULL THEN 'RESEARCHED'
    WHEN c.reputation_status = 'REPUTATION_REVIEW_REQUIRED' THEN 'PENDING_RESEARCH'
    WHEN c.vendor_trust <= 39 THEN 'PENDING_RESEARCH'
    ELSE 'CURATED_LIST'
  END AS research_status,
  r.research_reasoning,
  r.sources_cited,
  r.researched_at
FROM composite_oauth_risk_scores c
LEFT JOIN vendor_reputation_research r
  ON LOWER(c.app_name) LIKE '%' || r.vendor_key || '%'
WHERE
  c.reputation_status = 'REPUTATION_REVIEW_REQUIRED'
  OR c.vendor_trust <= 39
  OR r.vendor_key IS NULL AND c.vendor_tier IN ('T4', 'T5')
ORDER BY c.composite_score DESC;
