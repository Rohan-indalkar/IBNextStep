import { useState, useEffect, useId } from 'react';
import { optionsFor, kindFor } from '../api/choices';
import { title } from '../utils/title';
import TrainerChoice from './TrainerChoice';

export function SearchChoices({
  label,
  items,
  value,
  change,
  multi = false,
  required = false,
  disabled = false,
}) {
  const group = useId();
  const [text, search] = useState('');
  const selected = multi ? value || [] : value ? [value] : [];
  const matches = items.filter(
    (r) => r.label.toLowerCase().includes(text.toLowerCase().trim()) || selected.includes(r.id),
  );
  return (
    <fieldset className="namePicker" disabled={disabled}>
      <legend>
        {label}
        {required ? ' *' : ''}
      </legend>
      <input
        type="search"
        aria-label={'Search ' + label.toLowerCase()}
        placeholder={'Search ' + label.toLowerCase() + '…'}
        value={text}
        onChange={(e) => search(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.preventDefault();
        }}
      />
      <div className="pickResults">
        {matches.map((row) => (
          <label className="option" key={row.id}>
            <input
              name={multi ? undefined : group}
              type={multi ? 'checkbox' : 'radio'}
              checked={selected.includes(row.id)}
              onChange={(e) => {
                change(
                  multi
                    ? e.target.checked
                      ? [...selected, row.id]
                      : selected.filter((id) => id !== row.id)
                    : row.id,
                );
                if (!multi) search('');
              }}
            />
            <span>{row.label}</span>
          </label>
        ))}
        {!matches.length && <p>No matching {label.toLowerCase()} found.</p>}
      </div>
      {selected.length > 0 && (
        <button type="button" className="link-btn" onClick={() => change(multi ? [] : '')}>
          Clear selection ({selected.length})
        </button>
      )}
    </fieldset>
  );
}
export default function NamePicker({ role, name, op, value, change, required, scope }) {
  const kind = kindFor(name, op),
    multi = name.endsWith('Ids');
  const [batchId, setBatch] = useState(''),
    [studentId, setStudent] = useState(''),
    [items, setItems] = useState(null),
    [retry, refresh] = useState(0),
    [error, fail] = useState(false);
  const batch = scope.batchId || batchId,
    parent = ['file', 'question'].includes(kind) ? scope.id : undefined,
    student = kind === 'file' ? scope.studentId : studentId;
  const needsStudent = kind === 'evaluation' || (role === 'ADMIN' && kind === 'application');
  const needsBatch = role === 'TRAINER' && kind === 'student';
  const blocked =
    (needsBatch && !batch) ||
    (needsStudent && !student) ||
    (['file', 'question'].includes(kind) && !parent) ||
    (kind === 'file' && op.path.includes('/submissions/') && !student);
  useEffect(() => {
    if (blocked) return;
    const ctrl = new AbortController();
    setItems(null);
    fail(false);
    optionsFor({ role, kind, batch, parent, student, op, signal: ctrl.signal })
      .then((rows) => {
        if (!ctrl.signal.aborted) setItems(rows);
      })
      .catch(() => {
        if (!ctrl.signal.aborted) fail(true);
      });
    return () => ctrl.abort();
  }, [role, kind, batch, parent, student, op, blocked, retry]);
  const label = title(kind) + (multi ? 's' : '');
  return (
    <div className="pickerStack">
      {needsBatch && !scope.hasBatch && (
        <TrainerChoice
          name="batchId"
          required={required}
          value={batchId}
          change={(id) => {
            setBatch(id);
            change(multi ? [] : '');
          }}
        />
      )}
      {needsStudent && (
        <NamePicker
          role={role}
          name="studentId"
          op={op}
          scope={{}}
          required
          value={studentId}
          change={(id) => {
            setStudent(id);
            change('');
          }}
        />
      )}
      {blocked ? (
        <p>
          Choose {needsBatch ? 'a batch' : needsStudent ? 'a student' : 'the related record'} to see
          available {label.toLowerCase()} options.
        </p>
      ) : error ? (
        <button type="button" className="secondary" onClick={() => refresh(retry + 1)}>
          Retry loading {label.toLowerCase()}
        </button>
      ) : items === null ? (
        <p role="status">Loading {label.toLowerCase()}…</p>
      ) : (
        <SearchChoices {...{ items, value, change, multi, required, label }} />
      )}
    </div>
  );
}
