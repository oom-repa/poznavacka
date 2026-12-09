-- Zpětná vazba z appky: panel „Zpětná vazba“, odpovědi na otázky u určení a ruční opravy určení.
-- Zároveň se posílá jako issue do soukromého repa (lib/feedback.ts); obsah nikdy do repa appky.
CREATE TABLE feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('chyba', 'napad', 'dojem', 'otazka', 'oprava')),
  message text NOT NULL DEFAULT '',
  who text NOT NULL DEFAULT '',           -- „Kdo jste“ (demo účet je sdílený)
  referrer text NOT NULL DEFAULT '',      -- ?od=jmeno z cookie
  question text NOT NULL DEFAULT '',      -- 'spravne' | 'dalsi_fotka' u kind = 'otazka'
  rating text CHECK (rating IN ('up', 'down')),
  ref text NOT NULL DEFAULT '',           -- jedno určení = klíč fotky (sjednocuje odpověď a opravu)
  "group" text NOT NULL DEFAULT '',
  suggested text NOT NULL DEFAULT '',     -- navrženo (AI)
  corrected text NOT NULL DEFAULT '',     -- opraveno (uživatel)
  photo_path text NOT NULL DEFAULT '',    -- jen když uživatel zaškrtl „Přiložit fotku“
  page_url text NOT NULL DEFAULT '',
  app_version text NOT NULL DEFAULT '',
  user_id text NOT NULL DEFAULT '',
  user_email text NOT NULL DEFAULT '',
  user_role text NOT NULL DEFAULT '',
  user_agent text NOT NULL DEFAULT '',
  viewport text NOT NULL DEFAULT '',
  console_error text NOT NULL DEFAULT '',
  issue_url text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX feedback_created_idx ON feedback (created_at DESC);
CREATE INDEX feedback_ref_idx ON feedback (ref) WHERE ref <> '';
