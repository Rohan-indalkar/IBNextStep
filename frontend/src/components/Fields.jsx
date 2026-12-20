import NamePicker from './NamePicker';
import TrainerChoice from './TrainerChoice';
import { useAuth } from '../context/session';
import { schema } from '../api/operations';
import { title } from '../utils/title';
import { useState } from 'react';

function Dictionary({ value = {}, change, field }) {
  const [key, setKey] = useState('');
  return (
    <div className="wide">
      {Object.entries(value).map(([k, v]) => (
        <Fields key={k} name={k} field={field} value={v} change={(x) => change({ ...value, [k]: x })} />
      ))}
      <div className="row">
        <input
          aria-label="Skill name"
          placeholder="Skill name"
          value={key}
          onChange={(e) => setKey(e.target.value)}
        />
        <button
          className="secondary"
          type="button"
          disabled={!key.trim()}
          onClick={() => {
            change({ ...value, [key]: field.type === 'array' ? [] : '' });
            setKey('');
          }}
        >
          Add item
        </button>
      </div>
    </div>
  );
}
export default function Fields({
  name = '',
  field,
  value,
  change,
  required = false,
  courseId,
  op,
  scope = {},
}) {
  const { role } = useAuth();
  if (role === 'TRAINER' && /^(course|batch)Ids?$/.test(name))
    return <TrainerChoice {...{ name, value, change, required, courseId }} />;
  if (op && /^(id|\w+Ids?)$/.test(name)) {
    if (name === 'id' && scope.nested) return null;
    return <NamePicker {...{ role, op, name, value, change, required, scope }} />;
  }
  const s = schema(field) || {},
    label =
      {
        payload: 'Items',
        batchIds: 'Batches',
        studentIds: 'Students',
        eligibility: 'Campus eligibility requirements',
        minAttendancePercentage: 'Minimum attendance (%)',
        minQuizPercentage: 'Minimum quiz score (%)',
        minCodingPercentage: 'Minimum coding score (%)',
        minMockInterviewRating: 'Minimum mock interview (out of 10)',
        minStudentEvaluationScore: 'Minimum evaluation (out of 10)',
        requireResumeApproved: 'Require approved resume',
        scores: 'Skill ratings',
        scheduledAt: 'Date and time (local)',
      }[name] || title(name),
    list = s.type === 'array',
    file = (list ? s.items : s)?.format === 'binary';
  if (s.properties)
    return (
      <fieldset className="formGrid wide">
        {name && !['payload', 'data'].includes(name) && <legend>{label}</legend>}
        {Object.entries(s.properties)
          .filter(([key]) => scope.nested || !['page', 'size'].includes(key))
          .filter(([key]) => !scope.draft || !['publishOption', 'scheduledAt'].includes(key))
          .filter(
            ([key]) =>
              op?.group !== 'placements' ||
              ((key !== 'eligibility' || value?.type !== 'OFF_CAMPUS') &&
                (key !== 'externalApplyLink' || value?.type !== 'CAMPUS')),
          )
          .sort(([a], [b]) => Number(b === 'batchId') - Number(a === 'batchId'))
          .map(([key, v]) => (
            <Fields
              name={key}
              field={v}
              op={op}
              scope={{
                ...scope,
                ...value,
                hasBatch: scope.hasBatch || !!s.properties.batchId,
                nested: scope.nested || !!name,
              }}
              courseId={value?.courseId}
              key={key}
              required={s.required?.includes(key)}
              value={value?.[key]}
              change={(x) => {
                const updated = { ...value, [key]: x };
                if (role === 'TRAINER' && key === 'courseId' && value?.courseId !== x) {
                  delete updated.batchId;
                  delete updated.batchIds;
                }
                if (key === 'type' && op?.group === 'placements') {
                  if (x === 'OFF_CAMPUS') delete updated.eligibility;
                  if (x === 'CAMPUS') delete updated.externalApplyLink;
                }
                if (key === 'batchId' || key === 'courseId') {
                  delete updated.studentId;
                  delete updated.studentIds;
                  delete updated.entries;
                  if (op?.path.includes('/readiness/students/')) delete updated.id;
                }
                if (key === 'id') {
                  delete updated.fileId;
                  delete updated.questionId;
                  delete updated.studentId;
                }
                if (key === 'studentId') delete updated.fileId;
                if (!scope.nested && key !== 'page') delete updated.page;
                change(updated);
              }}
            />
          ))}
      </fieldset>
    );
  if (s.additionalProperties)
    return (
      <fieldset className="wide">
        <legend>{label}</legend>
        <Dictionary field={s.additionalProperties} value={value} change={change} />
      </fieldset>
    );
  if (list && s.items?.enum) {
    const selected = value || [];
    return (
      <fieldset className="wide choiceList">
        <legend>
          {label}
          {required ? ' *' : ''}
        </legend>
        <div className="choices">
          {s.items.enum.map((item) => (
            <label key={item} className="option">
              <input
                type="checkbox"
                checked={selected.includes(item)}
                onChange={(e) =>
                  change(e.target.checked ? [...selected, item] : selected.filter((v) => v !== item))
                }
              />
              <span>{item.replaceAll('_', ' ')}</span>
            </label>
          ))}
        </div>
      </fieldset>
    );
  }
  if (list && !file) {
    const items = value || [];
    return (
      <fieldset className="wide collection">
        <legend>
          {label}
          {required ? ' *' : ''}
        </legend>
        {items.map((v, i) => (
          <div
            className="row"
            key={i}
            draggable={name === 'questions'}
            onDragStart={(e) => e.dataTransfer.setData('application/x-assignment-position', String(i))}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const from = e.dataTransfer.getData('application/x-assignment-position');
              if (name === 'questions' && from !== '' && items[+from]) {
                const next = [...items];
                next.splice(i, 0, next.splice(+from, 1)[0]);
                change(next);
              }
            }}
          >
            {name === 'questions' &&
              [-1, 1].map((n) => (
                <button
                  type="button"
                  className="secondary"
                  key={n}
                  disabled={i + n < 0 || i + n >= items.length}
                  onClick={() => {
                    const next = [...items];
                    next.splice(i + n, 0, next.splice(i, 1)[0]);
                    change(next);
                  }}
                >
                  {n === -1 ? 'Move up' : 'Move down'}
                </button>
              ))}
            <Fields
              field={s.items}
              name={'Item ' + (i + 1)}
              op={op}
              scope={{ ...scope, nested: true }}
              value={v}
              change={(x) => change(items.map((a, j) => (i === j ? x : a)))}
              required
            />
            <button
              type="button"
              className="secondary"
              onClick={() => change(items.filter((_, j) => i !== j))}
            >
              Remove
            </button>
          </div>
        ))}
        <button
          className="secondary"
          type="button"
          onClick={() => change([...items, schema(s.items)?.properties ? {} : ''])}
        >
          {name === 'questions' ? '+ Add question' : '+ Add to ' + label.toLowerCase()}
        </button>
        {required && !items.length && <span className="error-text"> Add at least one item</span>}
      </fieldset>
    );
  }
  const choices = s.enum || (s.type === 'boolean' ? ['true', 'false'] : null);
  const type = file
    ? 'file'
    : s.format === 'date-time'
      ? 'datetime-local'
      : s.format === 'date'
        ? 'date'
        : s.format === 'email' || name === 'email'
          ? 'email'
          : /password/i.test(name)
            ? 'password'
            : ['number', 'integer'].includes(s.type)
              ? 'number'
              : 'text';
  const props = {
    required,
    value: value ?? s.default ?? '',
    onChange: (e) => change(e.target.value),
    minLength: s.minLength,
    maxLength: s.maxLength,
  };
  const large =
    /description|message|remarks|suggestions|sourceCode|^code$|textAnswer|feedback|questionText|instructions/i.test(
      name,
    );
  return (
    <label className={large || file ? 'wide' : ''}>
      {label}
      {required ? ' *' : ''}
      {file ? (
        <input
          required={required}
          type="file"
          multiple={list}
          onChange={(e) => change(list ? [...e.target.files] : e.target.files[0])}
        />
      ) : choices ? (
        <select {...props}>
          <option value="">Select {label.toLowerCase()}</option>
          {choices.map((c) => (
            <option key={c} value={c}>
              {title(c)}
            </option>
          ))}
        </select>
      ) : large ? (
        <textarea rows={5} {...props} />
      ) : (
        <input
          {...props}
          type={type}
          min={s.minimum}
          max={s.maximum}
          step={s.type === 'number' ? 'any' : undefined}
        />
      )}
    </label>
  );
}
