/**
 * Pure user-data migrations. Migrations are deliberately lazy: loading a v1
 * workspace normalizes it in memory, and the migrated v2 payload is written only
 * after the next successful mutation. This avoids storage writes during startup
 * and keeps the original payload intact until the user changes something.
 */

/**
 * Migrates a stored workspace payload to the current schema. Only v1 -> v2 is
 * supported today. The input is never mutated. Applying the migration repeatedly
 * produces the same logical result.
 *
 * @param {unknown} parsed
 * @returns {unknown}
 */
export function migrateUserData(parsed) {
  if (
    !parsed ||
    typeof parsed !== 'object' ||
    Array.isArray(parsed)
  ) {
    return parsed
  }

  if (parsed.schemaVersion === 1) {
    return {
      ...parsed,
      schemaVersion: 2,
      scenarios: parsed.scenarios === undefined ? [] : parsed.scenarios,
    }
  }

  return parsed
}
