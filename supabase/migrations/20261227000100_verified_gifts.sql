CREATE TABLE majlis.participants (uid TEXT PRIMARY KEY, name TEXT NOT NULL, phone TEXT NOT NULL, city TEXT NOT NULL, marketing INTEGER NOT NULL, updated BIGINT NOT NULL);
CREATE TABLE majlis.sessions (key TEXT PRIMARY KEY, uid TEXT NOT NULL, expires BIGINT NOT NULL);
CREATE INDEX sessions_expiry ON majlis.sessions(expires);
CREATE TABLE majlis.proprietors (room TEXT PRIMARY KEY REFERENCES majlis.rooms(id) ON DELETE CASCADE, uid TEXT NOT NULL);
CREATE TABLE majlis.entries (room TEXT NOT NULL REFERENCES majlis.rooms(id) ON DELETE CASCADE, uid TEXT NOT NULL, gift TEXT UNIQUE NOT NULL, PRIMARY KEY(room,uid));
CREATE TABLE majlis.rewards (uid TEXT NOT NULL, campaign TEXT NOT NULL, room TEXT UNIQUE NOT NULL, code TEXT UNIQUE NOT NULL, redeemed BIGINT, PRIMARY KEY(uid,campaign));
DO $$
DECLARE t text;
BEGIN
FOREACH t IN ARRAY ARRAY['participants','sessions','proprietors','entries','rewards'] LOOP
EXECUTE format('ALTER TABLE majlis.%I ENABLE ROW LEVEL SECURITY', t);
EXECUTE format('REVOKE ALL ON majlis.%I FROM public,anon,authenticated',t);
EXECUTE format('CREATE POLICY backend ON majlis.%I TO majlis_app USING (true) WITH CHECK (true)',t);
EXECUTE format('GRANT SELECT,INSERT ON majlis.%I TO majlis_app',t);
END LOOP;
END $$;
GRANT UPDATE ON majlis.participants,majlis.rewards TO majlis_app;
GRANT DELETE ON majlis.sessions TO majlis_app;
