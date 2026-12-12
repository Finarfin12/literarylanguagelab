// Typed SQL literals for reviewed, offline seed exports. Never connects to a database.
export const sqlText = value => {
  if (typeof value !== 'string' || value.includes('\0')) throw Error('Expected PostgreSQL text');
  return "'" + value.replaceAll("'", "''") + "'";
};
export const sqlJson = value => sqlText(JSON.stringify(value)) + '::jsonb';
export function activityKeyInsert(revisionId, key) {
  if (!Number.isInteger(key.ordinal) || key.ordinal < 1 || key.ordinal > 3) throw Error('Invalid ordinal');
  return `INSERT INTO journey_private.activity_keys(revision_id,activity_id,ordinal,type,prompt,answer,explanation,option_rationales,expected_display) VALUES(${sqlText(revisionId)},${sqlText(key.activity_id)},${key.ordinal},${sqlText(key.type)},${sqlJson(key.prompt)},${sqlJson(key.answer)},${sqlText(key.explanation)},${sqlJson(key.option_rationales)},${sqlText(key.expected_display)});`;
}
