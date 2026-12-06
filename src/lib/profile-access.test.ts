import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const profileMigration = readFileSync(
  new URL("../../drizzle/migrations/0003_scope_profile_reads_and_safe_directory.sql", import.meta.url),
  "utf8",
);
const directoryMigration = readFileSync(
  new URL("../../drizzle/migrations/0004_bound_profile_search_queries.sql", import.meta.url),
  "utf8",
);

describe("profile access controls", () => {
  it("restricts direct profile reads to the signed-in owner", () => {
    expect(profileMigration).toMatch(/DROP POLICY IF EXISTS profiles_authenticated_select/i);
    expect(profileMigration).toMatch(
      /CREATE POLICY profiles_self_select[\s\S]*?USING \(auth\.uid\(\) = user_id\)/i,
    );
    expect(profileMigration).toMatch(/REVOKE SELECT ON public\.profiles FROM anon/i);
  });

  it("returns only the approved public profile fields", () => {
    const resultColumns = directoryMigration.match(/RETURNS TABLE \(([\s\S]*?)\)\s*LANGUAGE/i)?.[1] ?? "";
    const fields = resultColumns
      .split(",")
      .map((column) => column.trim().split(/\s+/)[0]);

    expect(fields).toEqual([
      "user_id",
      "username",
      "display_name",
      "avatar_url",
      "created_at",
      "house_privacy",
      "house_name",
    ]);
  });

  it("requires sign-in and keeps short searches from listing profiles", () => {
    expect(directoryMigration).toMatch(/IF auth\.uid\(\) IS NULL THEN/i);
    expect(directoryMigration).toMatch(/REVOKE ALL ON FUNCTION public\.list_visible_profiles[\s\S]*FROM PUBLIC, anon/i);
    expect(directoryMigration).toMatch(/GRANT EXECUTE ON FUNCTION public\.list_visible_profiles[\s\S]*TO authenticated/i);
    expect(directoryMigration).toMatch(/length\(btrim\(_query\)\) >= 2/i);
  });
});