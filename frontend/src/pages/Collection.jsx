import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  Building2,
  BriefcaseBusiness,
  ClipboardList,
  Video,
  SlidersHorizontal,
  Plus,
  ChartColumn,
} from 'lucide-react';
import { available, clean, execute, missing, schema, shape } from '../api/operations';
import { Badge, Meter, DataState, Pager } from '../components/Flow';
import { idFor, list, useAction, useData, when, words, downloadFile } from '../utils/workflow';
import InterviewFilters from './trainer/InterviewFilters';
import Fields from '../components/Fields';
import { useAuth } from '../context/session';

const modules = {
  assignments: {
    label: 'Assignments',
    singular: 'assignment',
    Icon: ClipboardList,
    create: 'create_1',
    edit: 'update_3',
    remove: 'delete_2',
    publish: 'publishNow_1',
    schedule: 'schedule_1',
    close: 'close',
  },
  'study-materials': {
    label: 'Study materials',
    singular: 'resource',
    Icon: BookOpen,
    create: 'upload',
    edit: 'update',
    remove: 'delete',
    publish: 'publishNow',
    schedule: 'schedule',
    unpublish: 'unpublish',
  },
  'mock-interviews': { label: 'Mock interviews', singular: 'interview', Icon: Video, create: 'create' },
  companies: {
    label: 'Companies',
    singular: 'company',
    Icon: Building2,
    create: 'create_4',
    edit: 'update_6',
  },
  placements: {
    label: 'Placement drives',
    singular: 'drive',
    Icon: BriefcaseBusiness,
    create: 'create_3',
    edit: 'update_5',
    publish: 'publish_3',
    close: 'close_1',
  },
};
const labels = {
  grade: 'Send feedback',
  cancel: 'Cancel interview',
  markConducted: 'Mark conducted',
  submitEvaluation: 'Evaluate interview',
  reschedule: 'Reschedule',
  publish_2: 'Publish feedback',
  activate: 'Activate',
  deactivate: 'Deactivate',
  uploadPdf: 'Upload brochure',
  uploadLogo: 'Upload logo',
  generateWithAi: 'Generate with AI',
  review: 'Send feedback',
};
function recordTitle(r) {
  return r.title || r.name || r.studentName || 'Untitled';
}
function localTime(v) {
  const d = new Date(v);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
function prefill(field, record) {
  const s = schema(field);
  if (record == null) return undefined;
  if (s?.properties)
    return Object.fromEntries(
      Object.entries(s.properties)
        .filter(([k]) => record[k] != null)
        .map(([k, v]) => [k, prefill(v, record[k])]),
    );
  if (s?.items) return Array.isArray(record) ? record.map((r) => prefill(s.items, r)) : [];
  if (s?.format === 'date-time') return localTime(record);
  return record;
}

export function ActionForm({ op, initial = {}, row, back, done, title }) {
  const field = schema(op.body);
  const multipart = !!field.properties?.data;
  const draft = ['assignments', 'study-materials'].includes(op.group) && multipart;
  const [body, set] = useState(() => {
    const defaults = prefill(field, multipart ? { data: row || {} } : row || {}) || {};
    if (draft) {
      defaults.data.publishOption = 'SAVE_AS_DRAFT';
      delete defaults.data.scheduledAt;
    }
    return defaults;
  });
  const dirty = useRef(false);
  const [error, fail] = useState('');
  const action = useAction();
  useEffect(() => {
    const warn = (e) => {
      if (dirty.current) {
        e.preventDefault();
        e.returnValue = true;
      }
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);
  function submit(e) {
    e.preventDefault();
    fail('');
    const args = { ...initial, payload: body };
    if (missing(shape(op), args))
      return fail('Fill in all required details, including the related records.');
    if (op.id === 'submitEvaluation' && !Object.keys(body.scores || {}).length)
      return fail('Add at least one skill score.');
    if (draft && !body.data.batchIds?.length) return fail('Select at least one batch.');
    if (draft && op.group === 'assignments' && !body.data.questions?.length)
      return fail('Add a question before saving the assignment.');
    if (
      ['cancel', 'review', 'grade', 'submitEvaluation'].includes(op.id) &&
      !confirm(title + ' for ' + recordTitle(row || {}) + '?')
    )
      return;
    action.run(
      async () => {
        const response = await execute(op, args);
        return { data: response };
      },
      'Saved',
      (result) => {
        dirty.current = false;
        done(result);
      },
    );
  }
  return (
    <form className="panel stack" onSubmit={submit}>
      <div className="flowLine">
        <h2>{title}</h2>
        <button
          type="button"
          disabled={action.busy}
          className="secondary"
          onClick={() => {
            if (!dirty.current || confirm('Discard unsaved changes?')) back();
          }}
        >
          Cancel
        </button>
      </div>
      {draft && <p>Save a draft, review the student preview, then publish or schedule.</p>}
      {op.id === 'submitEvaluation' && (
        <p>Score each skill out of 10. Review the feedback before publishing.</p>
      )}
      <Fields
        op={op}
        field={field}
        value={body}
        change={(next) => {
          dirty.current = true;
          set(next);
        }}
        scope={{ nested: true, draft }}
      />
      {error && (
        <p role="alert" className="error-text">
          {error}
        </p>
      )}
      {action.message}
      <button className="primary" disabled={action.busy}>
        {action.busy ? 'Saving…' : draft ? 'Save draft' : title}
      </button>
    </form>
  );
}
function Submissions({ row, ops }) {
  const query = useData('/trainer/assignments/' + idFor(row.id) + '/submissions');
  const [grade, pick] = useState(null);
  const action = useAction();
  return (
    <section className="stack">
      <h2>Student submissions</h2>
      {action.message}
      <DataState query={query}>
        {list(query.data).map((r) => (
          <article key={r.id} className="flowCard">
            <div className="flowLine">
              <strong>{r.studentName}</strong>
              <Badge>{words(r.status)}</Badge>
            </div>
            <small>{when(r.submittedAt)}</small>
            {list(r.answers).map((a, i) => (
              <div key={i}>
                <h3>
                  {row.questions?.find((q) => q.id === a.questionId)?.questionText ||
                    'Answer ' + (i + 1)}
                </h3>
                <p style={{ whiteSpace: 'pre-wrap' }}>{a.textAnswer}</p>
                {list(a.files).map((f) => (
                  <button
                    key={f.fileId}
                    className="secondary"
                    disabled={action.busy}
                    onClick={() =>
                      action.run(
                        () =>
                          downloadFile(
                            '/trainer/assignments/' +
                              idFor(row.id) +
                              '/submissions/' +
                              idFor(r.studentId) +
                              '/files/' +
                              idFor(f.fileId) +
                              '/download',
                            f.fileName,
                          ),
                        'Downloaded',
                      )
                    }
                  >
                    {f.fileName}
                  </button>
                ))}
              </div>
            ))}
            {r.rating != null && (
              <p>
                {r.rating}/5 · {r.feedback}
              </p>
            )}
            {grade === r.id ? (
              <ActionForm
                op={ops.grade}
                row={r}
                initial={{ id: row.id, studentId: r.studentId }}
                title="Send feedback"
                done={() => {
                  pick(null);
                  query.refresh();
                }}
                back={() => pick(null)}
              />
            ) : (
              <button className="secondary" onClick={() => pick(r.id)}>
                Review and rate
              </button>
            )}
          </article>
        ))}
        {!list(query.data).length && <p className="panel">No submissions yet.</p>}
      </DataState>
    </section>
  );
}
function Details({ group, config, ops, row, open, refresh, back }) {
  const action = useAction();
  const [preview, toggle] = useState(false);
  const [submissions, review] = useState(false);
  const draft = ['DRAFT', 'SCHEDULED'].includes(row.status);
  const live = row.status === 'PUBLISHED';
  const task = group === 'assignments',
    material = group === 'study-materials',
    mock = group === 'mock-interviews',
    company = group === 'companies',
    drive = group === 'placements';
  const files = list(row.referenceFiles || row.files);
  function mutate(id, title, values = {}, after = refresh) {
    if (!confirm(title + ' · ' + recordTitle(row) + '?')) return;
    action.run(() => execute(ops[id], { id: row.id, ...values }), title + ' saved', after);
  }
  function trigger(id, title, condition = true) {
    if (!id || !condition) return null;
    const name = title || labels[id];
    return (
      <button
        className="secondary"
        disabled={action.busy}
        onClick={() => (ops[id].body ? open(id, name) : mutate(id, name))}
      >
        {name}
      </button>
    );
  }
  return (
    <>
      <div className="flowLine">
        <button className="secondary" onClick={back}>
          ← {config.label}
        </button>
        {(task || material) && (
          <button className="secondary" onClick={() => toggle(!preview)}>
            {preview ? 'Return to review' : 'Preview as student'}
          </button>
        )}
      </div>
      <section className="flowCard">
        <div className="flowLine">
          <h2>{recordTitle(row)}</h2>
          {!preview && <Badge>{words(row.status || (row.active ? 'Active' : 'Inactive'))}</Badge>}
        </div>
        <p>
          {[
            row.courseName,
            row.batchName,
            row.companyName,
            row.topic,
            words(row.interviewType),
            row.industry,
            row.location,
            words(row.type),
            row.contentType,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
        <p style={{ whiteSpace: 'pre-wrap' }}>{row.description || row.notes}</p>
        {row.batchNames?.length > 0 && <p>Assigned to {row.batchNames.join(', ')}</p>}
        {row.dueDate && <p>Due {when(row.dueDate)}</p>}
        {row.scheduledAt && <p>Scheduled for {when(row.scheduledAt)}</p>}
        {row.applicationDeadline && <p>Apply by {when(row.applicationDeadline)}</p>}
        {row.packageLpa != null && <p>Package · {row.packageLpa} LPA</p>}
        {drive && row.eligibility && (
          <ul className="flowList">
            {Object.entries(row.eligibility)
              .filter(([, v]) => v != null)
              .map(([k, v]) => (
                <li className="flowLine" key={k}>
                  {words(k.replace(/([A-Z])/g, ' $1'))}
                  <strong>{String(v)}</strong>
                </li>
              ))}
          </ul>
        )}
        {row.pdfFileName && <p>Brochure · {row.pdfFileName}</p>}
        {[row.meetingLink, row.websiteUrl, row.externalUrl, row.externalApplyLink]
          .filter((v) => /^https?:\/\//i.test(v))
          .map((v, i) => (
            <a key={i} href={v} className="flowLink" target="_blank" rel="noreferrer">
              Open {mock ? 'meeting' : material ? 'resource' : 'website'} ↗
            </a>
          ))}
        {list(row.questions).map((q, i) => (
          <section className="flowCard" key={q.id || i}>
            <strong>
              {i + 1}. {q.questionText}
            </strong>
            {preview && <textarea disabled placeholder="Student answer" />}
          </section>
        ))}
        {files.map((f) => (
          <div className="flowLine" key={f.fileId}>
            <button
              disabled={action.busy}
              className="secondary"
              onClick={() =>
                action.run(
                  () =>
                    execute(ops[task ? 'downloadReferenceFile' : 'download'], {
                      id: row.id,
                      fileId: f.fileId,
                    }),
                  'Downloaded',
                )
              }
            >
              {f.fileName}
            </button>
            {!preview && draft && (
              <button
                disabled={action.busy}
                className="secondary"
                onClick={() =>
                  mutate(task ? 'deleteFile_1' : 'deleteFile', 'Remove file', { fileId: f.fileId })
                }
              >
                Remove file
              </button>
            )}
          </div>
        ))}
        {row.evaluation && (
          <div className="flowBanner">
            <strong>{row.evaluation.overallRating} / 10</strong>
            {Object.entries(row.evaluation.scores || {}).map(([key, n]) => (
              <Meter key={key} value={n * 10} label={key} />
            ))}
            <p>
              {[
                ...list(row.evaluation.strengths),
                ...list(row.evaluation.weaknesses),
                ...list(row.evaluation.improvementSuggestions),
                row.evaluation.additionalComments,
              ].join(' · ')}
            </p>
          </div>
        )}
      </section>
      {action.message}
      {!preview && (
        <div className="flowActions">
          {trigger(
            config.edit,
            'Edit',
            draft || company || material || (drive && row.status !== 'CLOSED'),
          )}
          {company && (
            <>
              {trigger('uploadLogo')}
              {trigger(row.active ? 'deactivate' : 'activate')}
              <Link className="secondary" to={'/hr/work/placements?company=' + idFor(row.id)}>
                Create drive
              </Link>
            </>
          )}
          {drive && trigger('uploadPdf', null, row.status !== 'CLOSED')}
          {draft && config.publish && (
            <button
              disabled={action.busy || (drive && !row.pdfFileName)}
              className="primary"
              onClick={() => mutate(config.publish, 'Publish now')}
            >
              Publish now
            </button>
          )}
          {drive && draft && !row.pdfFileName && <small>Upload a PDF brochure to publish.</small>}
          {trigger(config.schedule, 'Schedule', draft)}
          {trigger(config.close, 'Close', live)}
          {trigger(config.unpublish, 'Unpublish', live)}
          {task && !draft && (
            <button className="primary" onClick={() => review(!submissions)}>
              {submissions ? 'Hide submissions' : 'Review submissions'}
            </button>
          )}
          {drive && !draft && (
            <Link className="secondary" to={'/hr/work/applications?drive=' + idFor(row.id)}>
              View applicants
            </Link>
          )}
          {mock && (
            <>
              {trigger('reschedule', null, row.status === 'SCHEDULED')}
              {trigger('markConducted', null, row.status === 'SCHEDULED')}
              {trigger('submitEvaluation', null, ['CONDUCTED', 'EVALUATED'].includes(row.status))}
              {trigger('publish_2', null, row.status === 'EVALUATED')}
              {trigger('cancel', null, !['PUBLISHED', 'CANCELLED'].includes(row.status))}
            </>
          )}
          {draft && config.remove && (
            <button
              className="secondary"
              disabled={action.busy}
              onClick={() => mutate(config.remove, 'Delete draft', {}, back)}
            >
              Delete draft
            </button>
          )}
        </div>
      )}
      {!preview && submissions && <Submissions row={row} ops={ops} />}
    </>
  );
}
function InterviewAnalytics() {
  const query = useData('/trainer/mock-interviews/analytics');
  return (
    <DataState query={query}>
      <div className="flowGrid compact">
        {[
          'totalScheduled',
          'totalConducted',
          'totalEvaluated',
          'totalPublished',
          'totalCancelled',
          'averageOverallRating',
        ].map((k) => (
          <article key={k} className="flowCard">
            <small>{words(k.replace(/([A-Z])/g, ' $1'))}</small>
            <strong className="flowStat">{query.data?.[k] ?? '—'}</strong>
          </article>
        ))}
      </div>
    </DataState>
  );
}
export default function Collection({ group }) {
  const { role } = useAuth();
  const config = modules[group],
    Icon = config.Icon;
  const ops = Object.fromEntries(available(role, group).map((o) => [o.id, o]));
  const [params, set] = useSearchParams();
  const item = params.get('item');
  const [form, show] = useState(() =>
    group === 'placements' && params.has('company')
      ? { id: config.create, title: 'Create drive' }
      : null,
  );
  const [page, go] = useState(0),
    [filters, filter] = useState({}),
    [stats, analyze] = useState(false),
    [note, say] = useState('');
  const root = '/' + role.toLowerCase() + '/' + group;
  const search = Object.values(ops).find((op) => op.path === root && op.method === 'get');
  const isInterview = group === 'mock-interviews';
  const [filterOpen, toggleFilter] = useState(false);
  const filterToggle = useRef(null);
  const filterCount = Object.keys(filters).length;
  const criteria = clean(filters, shape(search));
  const query = useData(
    root + (item ? '/' + idFor(item) : '?' + new URLSearchParams({ page, size: 15, ...criteria })),
  );
  const rows = list(query.data);
  const resultCount = query.data?.totalElements ?? rows.length;
  function closeFilters() {
    toggleFilter(false);
    filterToggle.current?.focus();
  }
  function applyFilters(next) {
    filter(next);
    go(0);
    closeFilters();
    if (query.error) query.refresh();
  }
  const keys = search.params.filter((k) => !['size', 'page'].includes(k.name));
  function open(id, title) {
    toggleFilter(false);
    say('');
    show({ id, title });
    window.scrollTo(0, 0);
  }
  function back() {
    set({});
    show(null);
    say('');
    query.refresh();
  }
  const row = item ? query.data : null;
  const draft = group === 'assignments' || group === 'study-materials';
  return (
    <div className="workflow stack">
      <h1>{config.label}</h1>
      {!form && !item && (
        <div className="actionBar flowActions">
          <button
            className="primary"
            onClick={() =>
              open(
                config.create,
                group === 'assignments'
                  ? 'Write assignment'
                  : group === 'study-materials'
                    ? 'Upload material'
                    : 'New ' + config.singular,
              )
            }
          >
            {isInterview && <Plus size={17} aria-hidden="true" />}
            {group === 'assignments'
              ? 'Write assignment'
              : group === 'study-materials'
                ? 'Upload material'
                : 'New ' + config.singular}
          </button>
          {group === 'assignments' && (
            <button className="secondary" onClick={() => open('generateWithAi', 'Generate with AI')}>
              Generate with AI
            </button>
          )}
          {isInterview && (
            <>
              <button className="secondary" aria-expanded={stats} onClick={() => analyze(!stats)}>
                <ChartColumn size={17} aria-hidden="true" /> Interview analytics
              </button>
              <button
                className="secondary interviewFilterToggle"
                ref={filterToggle}
                aria-expanded={filterOpen}
                aria-controls={filterOpen ? 'interview-filters' : undefined}
                onClick={() => toggleFilter((open) => !open)}
              >
                <SlidersHorizontal size={16} aria-hidden="true" /> Filters
                {filterCount > 0 && <Badge>{filterCount}</Badge>}
              </button>
            </>
          )}
          {!isInterview && !!keys.length && (
            <details>
              <summary>Filter</summary>
              <Fields
                op={search}
                field={shape(search)}
                value={filters}
                change={(v) => {
                  go(0);
                  filter(
                    Object.fromEntries(Object.entries(v).filter(([, val]) => val !== '' && val != null)),
                  );
                }}
              />
              <button
                className="secondary"
                onClick={() => {
                  filter({});
                  go(0);
                }}
              >
                Clear filters
              </button>
            </details>
          )}
        </div>
      )}
      {isInterview &&
        !form &&
        !item &&
        (filterOpen ? (
          <InterviewFilters
            search={search}
            applied={filters}
            close={closeFilters}
            apply={applyFilters}
          />
        ) : (
          filterCount > 0 && (
            <div className="flowLine interviewSummary">
              <div role="status">
                <strong>
                  {query.loading
                    ? 'Finding interviews…'
                    : query.error
                      ? 'Filtered interviews'
                      : resultCount + (resultCount === 1 ? ' interview' : ' interviews')}
                </strong>
                {filters.interviewType && (
                  <Badge>{filters.interviewType === 'HR' ? 'HR' : words(filters.interviewType)}</Badge>
                )}
                {filters.status && <Badge>{words(filters.status)}</Badge>}
                {filters.scheduledFrom && <span>From {when(criteria.scheduledFrom)}</span>}
                {filters.scheduledTo && <span>To {when(criteria.scheduledTo)}</span>}
              </div>
              <button className="link-btn" onClick={() => applyFilters({})}>
                Clear filters
              </button>
            </div>
          )
        ))}
      {draft && (
        <ol className="flowSteps">
          {['Prepare draft', 'Review & preview', 'Publish or schedule', 'Track activity'].map((t, i) => (
            <li
              key={t}
              className={
                i === (!item ? 0 : ['DRAFT', 'SCHEDULED'].includes(row?.status) ? (form ? 2 : 1) : 3)
                  ? 'current'
                  : ''
              }
            >
              {t}
            </li>
          ))}
        </ol>
      )}
      {note && (
        <p role="status" className="flowSuccess">
          {note}
        </p>
      )}
      {form ? (
        <ActionForm
          key={form.id}
          op={ops[form.id]}
          title={form.title}
          initial={item ? { id: item } : {}}
          row={
            form.id === config.edit || form.id === 'reschedule'
              ? row
              : params.get('company')
                ? { companyId: params.get('company') }
                : null
          }
          back={() => {
            show(null);
            if (!item) set({});
          }}
          done={(result) => {
            show(null);
            say('Saved successfully');
            const id = result?.id || item;
            if (id) set({ item: id });
            else set({});
            query.refresh();
          }}
        />
      ) : (
        <DataState query={query}>
          {row ? (
            <Details key={item} {...{ group, config, ops, row, open, back }} refresh={query.refresh} />
          ) : (
            <>
              {stats && <InterviewAnalytics />}
              <div className="flowGrid">
                {rows.map((r) => (
                  <article className="flowCard" key={r.id}>
                    <div className="flowLine">
                      <Icon size={22} />
                      <Badge tone={r.status === 'PUBLISHED' || r.active ? 'good' : 'calm'}>
                        {words(r.status || (r.active ? 'Active' : 'Inactive'))}
                      </Badge>
                    </div>
                    <h2>{recordTitle(r)}</h2>
                    <p>
                      {[
                        r.courseName,
                        r.batchName,
                        r.companyName,
                        words(r.interviewType),
                        r.industry,
                        r.topic,
                        r.location,
                        r.contentType,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                    {r.dueDate && <small>Due {when(r.dueDate)}</small>}
                    {r.scheduledAt && <small>{when(r.scheduledAt)}</small>}
                    {r.totalSubmissions != null && (
                      <strong>
                        {r.gradedSubmissions} of {r.totalSubmissions} reviewed
                      </strong>
                    )}
                    {r.downloadCount != null && <small>{r.downloadCount} downloads</small>}
                    <div className="flowActions">
                      <button
                        className="secondary"
                        onClick={() => {
                          set({ item: r.id });
                          say('');
                        }}
                      >
                        {r.status === 'DRAFT' ? 'Review draft' : 'Open ' + config.singular}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
              {!rows.length && (
                <p className="panel">
                  {isInterview
                    ? filterCount
                      ? 'No interviews match these filters. Try another date range or clear the filters.'
                      : 'No mock interviews yet. Choose New interview to schedule one.'
                    : 'No ' + config.label.toLowerCase() + ' in this view.'}
                </p>
              )}
              <Pager data={query.data} page={page} go={go} />
            </>
          )}
        </DataState>
      )}
    </div>
  );
}
