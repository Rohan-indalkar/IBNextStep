// Normalize formatting, identifiers and literal values. Compare token seven-grams
// only within the same question and language. This is a review aid, not a verdict.
const reserved = new Set(
  'if else elif return for in while try catch except finally def class function const var let public static private void int String double float char long boolean bool new import from break continue switch case default throw throws True False true false null None and or not print println include using namespace std'.split(
    ' ',
  ),
);
function fingerprints(code) {
  const tokens = (
    code.match(
      /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*|[a-zA-Z_$][\w$]*|\d+|[^\s]/g,
    ) || []
  )
    .filter((t) => !t.startsWith('//') && !t.startsWith('/*') && !t.startsWith('#'))
    .map((t) =>
      reserved.has(t) ? t : /^[a-zA-Z_$]/.test(t) ? 'ID' : /^["'0-9]/.test(t) ? 'VAL' : t,
    );
  const set = new Set();
  if (tokens.length >= 40)
    for (let i = 6; i < tokens.length; i++) set.add(tokens.slice(i - 6, i + 1).join(' '));
  return set;
}
export function compareSolutions(rows) {
  const groups = new Map(),
    pairs = [];
  for (const r of rows) {
    if (!r.code || r.runOnly) continue;
    const key = r.questionId + '-' + r.language;
    if (!groups.has(key)) groups.set(key, new Map());
    const group = groups.get(key),
      old = group.get(r.studentId);
    if (!old || Date.parse(r.createdAt) > Date.parse(old.createdAt)) group.set(r.studentId, r);
  }
  for (const group of groups.values()) {
    const previous = [];
    for (const row of group.values()) {
      const set = fingerprints(row.code);
      if (!set.size) continue;
      for (const other of previous) {
        if (Math.min(set.size, other.set.size) < 0.8 * Math.max(set.size, other.set.size)) continue;
        let same = 0;
        for (const token of set) if (other.set.has(token)) same++;
        const score = same / (set.size + other.set.size - same);
        if (score >= 0.8) pairs.push({ a: other.row, b: row, percent: Math.round(score * 100) });
      }
      previous.push({ row, set });
    }
  }
  return pairs.sort((a, b) => b.percent - a.percent);
}
