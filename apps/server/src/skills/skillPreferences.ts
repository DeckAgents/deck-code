import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Path from "effect/Path";
import * as SqlClient from "effect/sql/SqlClient";

/**
 * Reads disabled skill directories from `skill_preferences` when SqlClient is available.
 * Returns lowercase directory paths for case-insensitive matching across Windows/macOS/Linux.
 */
export const readDisabledSkillDirectories = Effect.fn("readDisabledSkillDirectories")(
  function* () {
    const sqlOption = yield* Effect.serviceOption(SqlClient.SqlClient);
    if (Option.isNone(sqlOption)) return new Set<string>();

    const rows = yield* sqlOption.value<{ readonly skill_id: string }>`
      SELECT skill_id FROM skill_preferences WHERE enabled = 0
    `.pipe(Effect.orElseSucceed(() => [] as ReadonlyArray<{ readonly skill_id: string }>));

    const disabled = new Set<string>();
    for (const row of rows) {
      const sepIndex = row.skill_id.indexOf(":");
      if (sepIndex >= 0) {
        disabled.add(row.skill_id.slice(sepIndex + 1).toLowerCase());
      }
    }
    return disabled;
  },
);

export function filterEnabledProviderSkills<T extends { readonly path: string }>(
  path: Path.Path,
  skills: ReadonlyArray<T>,
  disabledDirectories: ReadonlySet<string>,
): ReadonlyArray<T> {
  if (disabledDirectories.size === 0) return skills;
  return skills.filter((skill) => {
    const lowerPath = skill.path.toLowerCase();
    const lowerDir = path.dirname(skill.path).toLowerCase();
    return !disabledDirectories.has(lowerPath) && !disabledDirectories.has(lowerDir);
  });
}
