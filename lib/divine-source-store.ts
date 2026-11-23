/** A source is shared by the characters in one connected encounter. Outside combat,
 * the group can carry the same private table code from scene to scene. */
export const sourceTable = `CREATE TABLE IF NOT EXISTS divine_sources (
  scope TEXT NOT NULL, name TEXT NOT NULL, remaining INTEGER NOT NULL CHECK (remaining >= 0),
  PRIMARY KEY(scope, name)
) WITHOUT ROWID`;
const slot = "scope = ? AND name = ?";
export const sourceRead = `SELECT remaining FROM divine_sources WHERE ${slot}`;
export const sourcePredicate = ` AND COALESCE((SELECT remaining FROM divine_sources WHERE ${slot}), ?) = ?`;
// D1 executes batch statements in order in a single transaction. The preceding
// UPDATE matches exactly one authorized character at the expected revision.
export const sourceDebit = `INSERT INTO divine_sources (scope, name, remaining)
  SELECT ?, ?, ? WHERE changes() = 1
  ON CONFLICT(scope, name) DO UPDATE SET remaining = excluded.remaining`;
export function sourceCoordinates(
  id: string,
  session: { id: string; legacy?: boolean } | undefined,
  code: string | undefined,
  name: string,
) {
  const scope = code
    ? `table/${code}`
    : session && !session.legacy
      ? `encounter/${session.id}`
      : `character/${id}`;
  return [
    scope,
    name.normalize("NFKC").trim().toLocaleLowerCase("pt-BR"),
  ] as const;
}
