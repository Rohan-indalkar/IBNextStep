import { useState, useEffect } from 'react';
import { listCourses } from '../api/trainerCourseApi';
import { myBatches } from '../api/trainerBatchApi';

export default function TrainerChoice({ name, value, change, required, courseId }) {
  const course = name.startsWith('course'),
    multi = name.endsWith('Ids');
  const [rows, set] = useState(null),
    [retry, refresh] = useState(0),
    [error, fail] = useState(false);
  const label = course ? 'Course' : 'Batch';
  useEffect(() => {
    let live = true;
    fail(false);
    const request = course ? listCourses : myBatches;
    request()
      .then((r) => {
        if (live) set(r.data.data || []);
      })
      .catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
    };
  }, [course, retry]);
  const options = (rows || []).filter(
    (b) => course || !courseId || !b.courseId || b.courseId === courseId,
  );
  const status = error
    ? 'Could not load options'
    : !rows
      ? 'Loading…'
      : !options.length
        ? course
          ? 'No courses available'
          : courseId
            ? 'No assigned batches for this course'
            : 'No assigned batches'
        : null;
  const caption =
    (course ? (multi ? 'Courses' : 'Course') : multi ? 'Batches' : 'Batch') + (required ? ' *' : '');
  const display = (b) => b.name + (b.startDate ? ' · ' + b.startDate : '');
  const selected = value || [];
  return (
    <div className={multi ? 'wide' : 'choiceField'}>
      {multi ? (
        <fieldset className="choiceList">
          <legend>{caption}</legend>
          {status ? (
            <p role="status">{status}</p>
          ) : (
            <>
              <div className="selectionSummary">
                <span>{selected.length} selected</span>
                <button
                  className="link-btn"
                  type="button"
                  onClick={() => change(selected.length ? [] : options.map((b) => b.id))}
                >
                  {selected.length ? 'Clear selection' : 'Select all'}
                </button>
              </div>
              <div className="choices">
                {options.map((b) => (
                  <label className="option" key={b.id}>
                    <input
                      type="checkbox"
                      checked={selected.includes(b.id)}
                      onChange={(e) =>
                        change(
                          e.target.checked ? [...selected, b.id] : selected.filter((id) => id !== b.id),
                        )
                      }
                    />
                    <span>{display(b)}</span>
                  </label>
                ))}
              </div>
            </>
          )}
        </fieldset>
      ) : (
        <label>
          {caption}
          <select value={value || ''} required={required} onChange={(e) => change(e.target.value)}>
            <option value="">
              {status ||
                (required ? 'Select a ' + label.toLowerCase() : course ? 'All courses' : 'All batches')}
            </option>
            {options.map((b) => (
              <option key={b.id} value={b.id}>
                {display(b)}
              </option>
            ))}
          </select>
        </label>
      )}
      {error && (
        <button type="button" className="link-btn" onClick={() => refresh(retry + 1)}>
          Retry
        </button>
      )}
    </div>
  );
}
