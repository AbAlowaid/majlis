CREATE TABLE majlis.admin_events (
  id TEXT PRIMARY KEY, actor TEXT NOT NULL, action TEXT NOT NULL,
  target TEXT NOT NULL, created BIGINT NOT NULL
);
CREATE INDEX admin_history ON majlis.admin_events(created DESC);
ALTER TABLE majlis.admin_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON majlis.admin_events FROM public,anon,authenticated;
CREATE POLICY backend ON majlis.admin_events TO majlis_app USING (true) WITH CHECK (true);
GRANT SELECT,INSERT ON majlis.admin_events TO majlis_app;

-- Provision the two verified addresses separately from source control.
CREATE TABLE majlis.admin_accounts (
  slot INTEGER PRIMARY KEY CHECK (slot IN (1,2)), email TEXT NOT NULL UNIQUE
);
ALTER TABLE majlis.admin_accounts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON majlis.admin_accounts FROM public,anon,authenticated;
CREATE POLICY backend ON majlis.admin_accounts FOR SELECT TO majlis_app USING (true);
GRANT SELECT ON majlis.admin_accounts TO majlis_app;
