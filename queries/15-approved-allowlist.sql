-- Query: approved_allowlist
-- Purpose: Org-vetted apps — alerts suppressed, trust override optional
-- Publish as: approved_allowlist

SELECT * FROM (
  VALUES
    ('sola-security', 'GitHub', true, 95, 'Own security platform — org-wide access expected'),
    ('sola-security-app', 'GitHub', true, 95, 'Own security platform — org-wide access expected')
) AS t(app_pattern, platform, suppress_alerts, trust_override, approval_reason);
