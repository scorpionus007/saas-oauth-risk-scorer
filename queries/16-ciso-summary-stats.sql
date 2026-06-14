-- Query: ciso_summary_stats
-- Purpose: Single-row KPIs for manual CISO canvas (no AI)
-- Publish as: ciso_summary_stats
-- Depends on: composite_oauth_risk_scores

SELECT
  COUNT(*)::int AS total_apps,
  COUNT(*) FILTER (WHERE risk_tier = 'Critical')::int AS critical_count,
  COUNT(*) FILTER (WHERE risk_tier = 'High')::int AS high_count,
  COUNT(*) FILTER (WHERE risk_tier = 'Medium')::int AS medium_count,
  COUNT(*) FILTER (WHERE risk_tier = 'Low')::int AS low_count,
  COUNT(*) FILTER (WHERE reputation_status = 'REPUTATION_REVIEW_REQUIRED')::int AS pending_research,
  COUNT(*) FILTER (WHERE alert_status IN ('P0', 'P1'))::int AS active_alerts,
  COUNT(*) FILTER (WHERE alert_suppressed = true)::int AS allowlisted_apps
FROM composite_oauth_risk_scores;
