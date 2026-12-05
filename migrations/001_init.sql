-- Poznávačka: nálezy (lifelist) a počítadlo identifikací.
-- Uživatelé žijí v neon_auth (Neon Auth); tady jen jejich id jako text.
CREATE EXTENSION IF NOT EXISTS unaccent;

CREATE TABLE observations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  storage_path text NOT NULL,
  "group" text NOT NULL CHECK ("group" IN ('ptak', 'rostlina', 'houba', 'hmyz', 'ryba', 'savec', 'jine')),
  name_cs text NOT NULL,
  name_lat text NOT NULL DEFAULT '',
  confidence text NOT NULL DEFAULT 'stredni' CHECK (confidence IN ('vysoka', 'stredni', 'nizka')),
  alternatives jsonb NOT NULL DEFAULT '[]',
  description text NOT NULL DEFAULT '',
  observed_at date NOT NULL DEFAULT current_date,
  place text NOT NULL DEFAULT '',
  note text NOT NULL DEFAULT '',
  manually_corrected boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX observations_user_idx ON observations (user_id, observed_at DESC);

-- Druhy = unikátní český název v rámci uživatele (po ruční opravě se sbírka přepočítá sama).
CREATE VIEW species AS
SELECT
  user_id,
  name_cs,
  max(name_lat) AS name_lat,
  (array_agg("group" ORDER BY observed_at DESC, created_at DESC))[1] AS "group",
  count(*)::int AS finds,
  min(observed_at) AS first_seen,
  max(observed_at) AS last_seen,
  (array_agg(storage_path ORDER BY observed_at DESC, created_at DESC))[1] AS storage_path
FROM observations
GROUP BY user_id, name_cs;

-- Kolik identifikací (volání AI) uživatel v daném měsíci spotřeboval.
CREATE TABLE identification_usage (
  user_id text NOT NULL,
  month text NOT NULL, -- 'RRRR-MM'
  count int NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, month)
);
