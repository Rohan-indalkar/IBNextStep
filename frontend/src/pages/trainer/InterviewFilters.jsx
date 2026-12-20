import { useState } from 'react';
import { CalendarClock, X } from 'lucide-react';
import { shape } from '../../api/operations';
import NamePicker from '../../components/NamePicker';
import TrainerChoice from '../../components/TrainerChoice';
import { words } from '../../utils/workflow';

const zone = Intl.DateTimeFormat().resolvedOptions().timeZone?.replace('Asia/Calcutta', 'Asia/Kolkata');

// Keep native controls in local time. The list request serializes the submitted
// values through the same schema as the create and reschedule forms.
export default function InterviewFilters({ search, applied, apply, close }) {
  const [draft, setDraft] = useState(applied);
  const { properties } = shape(search);
  const { scheduledFrom: from, scheduledTo: to } = draft;
  const reversed = from && to && new Date(from) > new Date(to);

  function update(name, value) {
    setDraft((previous) => {
      const next = { ...previous };
      if (name === 'batchId') delete next.studentId;
      if (value) next[name] = value;
      else delete next[name];
      return next;
    });
  }

  return (
    <form
      className="panel interviewFilters"
      id="interview-filters"
      aria-label="Filter mock interviews"
      onSubmit={(event) => {
        event.preventDefault();
        if (!reversed) apply(draft);
      }}
    >
      <div className="interviewFilterHeader">
        <h2>Filter interviews</h2>
        <button type="button" className="secondary" aria-label="Close filters" onClick={close}>
          <X size={18} aria-hidden="true" />
        </button>
      </div>
      <div className="interviewFilterGrid">
        <div className="interviewPeople">
          <TrainerChoice name="batchId" value={draft.batchId} change={(id) => update('batchId', id)} />
          {draft.batchId ? (
            <NamePicker
              key={draft.batchId}
              op={search}
              role="TRAINER"
              name="studentId"
              scope={{ batchId: draft.batchId, hasBatch: true }}
              value={draft.studentId}
              change={(id) => update('studentId', id)}
            />
          ) : (
            <small>Choose a batch to filter by student.</small>
          )}
        </div>
        <div className="interviewCriteria">
          <div className="interviewPair">
            {['interviewType', 'status'].map((key) => (
              <label key={key}>
                {key === 'status' ? 'Status' : 'Interview type'}
                <select value={draft[key] || ''} onChange={(e) => update(key, e.target.value)}>
                  <option value="">{key === 'status' ? 'All statuses' : 'All types'}</option>
                  {properties[key].enum.map((value) => (
                    <option key={value} value={value}>
                      {value === 'HR' ? value : words(value)}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <div className="interviewPair">
            <label>
              Scheduled from
              <input
                type="datetime-local"
                value={from || ''}
                onChange={(e) => update('scheduledFrom', e.target.value)}
                aria-describedby="interview-zone"
              />
            </label>
            <label>
              Scheduled to
              <input
                type="datetime-local"
                value={to || ''}
                onChange={(e) => update('scheduledTo', e.target.value)}
                aria-invalid={!!reversed}
                aria-describedby={reversed ? 'interview-range-error' : 'interview-zone'}
              />
            </label>
          </div>
          <small id="interview-zone">
            <CalendarClock size={16} aria-hidden="true" />
            Local time{zone ? ' · ' + zone : ''}
          </small>
          {reversed && (
            <p className="error-text" id="interview-range-error" role="alert">
              The end time must be on or after the start time.
            </p>
          )}
          <div className="flowActions">
            <button type="button" className="secondary" onClick={() => apply({})}>
              Clear filters
            </button>
            <button type="submit" className="primary" disabled={!!reversed}>
              Apply filters
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
