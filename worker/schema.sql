-- One row per wedding site; replies only accepted for sites that exist here.
CREATE TABLE IF NOT EXISTS sites (
  slug TEXT PRIMARY KEY,            -- e.g. ana-and-leo
  design TEXT NOT NULL,             -- e.g. garden-of-yes
  admin_token TEXT NOT NULL,        -- the couple's export key (long random string)
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS rsvps (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  site TEXT NOT NULL REFERENCES sites(slug),
  name TEXT NOT NULL,
  attending INTEGER NOT NULL,       -- 1 yes, 0 no
  note TEXT NOT NULL DEFAULT '',    -- private: only in the couple's export
  extra TEXT NOT NULL DEFAULT '{}', -- public design data: flower kind, colour...
  edit_key TEXT NOT NULL,           -- lets the guest change their own reply
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS rsvps_site ON rsvps(site);

-- Order requests from the storefront. Private: nothing reads them over the API; see them in the
-- Cloudflare dashboard (Storage & Databases > D1 > aisle-wonder > orders).
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  design TEXT NOT NULL,             -- a design's title, or "a bespoke design"
  tier TEXT NOT NULL,               -- Signature or Bespoke
  name_a TEXT NOT NULL DEFAULT '',
  name_b TEXT NOT NULL DEFAULT '',
  wedding_date TEXT NOT NULL DEFAULT '',  -- YYYY-MM-DD, or empty if not set
  email TEXT NOT NULL,
  message TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
