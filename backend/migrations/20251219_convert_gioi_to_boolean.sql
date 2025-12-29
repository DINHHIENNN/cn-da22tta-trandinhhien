-- Migration: convert `gioi` column in `nguoidung` table to BOOLEAN
-- IMPORTANT: backup your DB before running this script.
-- Run in psql or via your DB admin tool against the target database.

BEGIN;

-- Convert common textual/integer variants to boolean. Map any other values to FALSE (Nữ)
ALTER TABLE nguoidung
  ALTER COLUMN gioi TYPE boolean
  USING (
    CASE
      WHEN lower(trim(coalesce(gioi::text, ''))) IN ('1','t','true','yes') THEN TRUE
      WHEN lower(trim(coalesce(gioi::text, ''))) IN ('0','f','false','no') THEN FALSE
      ELSE FALSE
    END
  );

-- Ensure column is NOT NULL and default to FALSE
ALTER TABLE nguoidung
  ALTER COLUMN gioi SET DEFAULT FALSE;
ALTER TABLE nguoidung
  ALTER COLUMN gioi SET NOT NULL;

COMMIT;

-- After running: restart backend and verify updates with
-- SELECT manguoidung, gioi FROM nguoidung WHERE manguoidung = '<your-id>';
