import { skillLevels, unratedLabel } from "../lib/skill-levels";

export function SkillLevelField({ value }) {
  return (
    <label className="field">
      Skill level
      <select name="skillLevel" defaultValue={value || ""}>
        <option value="">{unratedLabel}</option>
        {skillLevels.map((level) => (
          <option key={level} value={level}>{level}</option>
        ))}
      </select>
    </label>
  );
}

export function SkillTag({ level }) {
  return level ? <span className="tag skill-tag">{level}</span> : null;
}
