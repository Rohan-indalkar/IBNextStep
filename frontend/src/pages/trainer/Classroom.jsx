import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Badge, DataState, Meter } from '../../components/Flow';
import { idFor, list, localDate, useAction, useData } from '../../utils/workflow';
import { Coach, Heatmap } from '../../components/ProgressDesk';
import { Performance } from '../student/LearningRecord';
import api from '../../api/axiosInstance';
const base = '/trainer/work/';
function Report({ batch }) {
  const [date, change] = useState(localDate);
  const [year, month] = date.split('-');
  const root = '/trainer/attendance/batches/' + idFor(batch) + '/summary/';
  const daily = useData(date ? root + 'daily?date=' + date : null);
  const monthly = useData(date ? root + 'monthly?year=' + year + '&month=' + month : null);
  return (
    <>
      <div className="flowLine">
        <label>
          Class date
          <input
            type="date"
            value={date}
            max={localDate()}
            onChange={(e) => change(e.target.value || localDate())}
          />
        </label>
        <Link className="secondary" to={base + 'attendance?batch=' + idFor(batch) + '&date=' + date}>
          Open register
        </Link>
      </div>
      <DataState query={daily}>
        <div className="flowGrid compact">
          {['present', 'late', 'absent', 'notMarked'].map((k) => (
            <article key={k} className="flowCard">
              <span>{k === 'notMarked' ? 'Unmarked' : k}</span>
              <strong className="flowStat">{daily.data?.[k + 'Count'] ?? '—'}</strong>
            </article>
          ))}
        </div>
      </DataState>
      <h2>
        Monthly report · {year}-{month}
      </h2>
      <DataState query={monthly}>
        <div className="flowGrid">
          {list(monthly.data?.students).map((s) => (
            <article className="flowCard" key={s.studentId}>
              <Meter
                value={s.totalDays ? s.attendancePercentage : null}
                label={s.firstName + ' ' + s.lastName}
              />
              <p>
                {s.presentCount} present · {s.lateCount} late · {s.absentCount} absent
              </p>
              {s.totalDays > 0 && s.attendancePercentage < 75 && (
                <Badge tone="wait">Review attendance</Badge>
              )}
            </article>
          ))}
        </div>
        {!monthly.data?.students?.length && <p>No records in this month.</p>}
      </DataState>
    </>
  );
}
function Profile({ row, batch, back }) {
  const id = row.studentId;
  const query = useData(
    '/trainer/batches/' + idFor(batch) + '/students/' + idFor(id) + '/learning-record',
  );
  const action = useAction();
  const record = query.data;
  return (
    <>
      <div className="flowLine">
        <div>
          <h2>{row.studentName}</h2>
          <p>{row.email}</p>
        </div>
        <button className="secondary" onClick={back}>
          All students
        </button>
      </div>
      <DataState query={query}>
        <div className="flowActions">
          <Badge>Resume · {record?.resume?.[0]?.status?.replaceAll('_', ' ') || 'No upload'}</Badge>
          <Link
            className="secondary"
            to={base + 'student-evaluations?batch=' + idFor(batch) + '&student=' + idFor(id)}
          >
            Evaluate student
          </Link>
          <Link className="secondary" to={base + 'resumes?item=' + idFor(id)}>
            Review resume
          </Link>
        </div>
        <Performance record={record} quizzes={list(record?.quizzes)} />
        <Coach key={id} id={id} />
        <details className="panel">
          <summary>Add communication feedback</summary>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const body = Object.fromEntries(new FormData(form));
              for (const k of ['fluency', 'grammar', 'listening', 'pronunciation'])
                body[k] = Number(body[k]);
              if (confirm('Share this feedback with ' + row.studentName + '?'))
                action.run(
                  () => api.post('/readiness/english', { ...body, batchId: batch, studentId: id }),
                  'Feedback shared',
                  () => {
                    form.reset();
                    query.refresh();
                  },
                );
            }}
          >
            <div className="flowGrid compact">
              {['fluency', 'grammar', 'listening', 'pronunciation'].map((key) => (
                <label key={key}>
                  {key} (1–5)
                  <input type="number" min="1" max="5" name={key} required />
                </label>
              ))}
            </div>
            <label>
              Feedback
              <textarea name="feedback" maxLength={1000} required />
            </label>
            <button className="primary" disabled={action.busy}>
              Send feedback
            </button>
          </form>
        </details>
        {action.message}
      </DataState>
    </>
  );
}

export default function Classroom({ group }) {
  const [params, set] = useSearchParams();
  const batches = useData('/trainer/batches/mine'),
    courses = useData('/trainer/courses');
  const rows = list(batches.data);
  const batch = params.get('batch') || rows[0]?.id;
  const needsRoster = ['students', 'progress', 'readiness'].includes(group);
  const roster = useData(
    needsRoster && batch ? '/trainer/student-evaluations/batch/' + idFor(batch) : null,
  );
  const students = list(roster.data?.students);
  const person = students.find((s) => s.studentId === params.get('student'));
  const title = {
    batches: 'My batches',
    students: 'Students',
    courses: 'Courses',
    progress: 'Student progress',
    'attendance-history': 'Attendance history',
    readiness: 'Placement readiness',
  }[group];
  return (
    <div className="workflow stack">
      <h1>{title}</h1>
      <DataState query={batches}>
        {['batches', 'courses'].includes(group) ? (
          <DataState query={courses}>
            <div className="flowGrid">
              {(group === 'batches' ? rows : list(courses.data)).map((r) => (
                <article key={r.id} className="flowCard">
                  <h2>{r.name}</h2>
                  {group === 'courses' ? (
                    <>
                      <p>{r.description}</p>
                      {rows
                        .filter((b) => b.courseId === r.id)
                        .map((b) => (
                          <Link
                            key={b.id}
                            className="secondary"
                            to={base + 'students?batch=' + idFor(b.id)}
                          >
                            {b.name} →
                          </Link>
                        ))}
                      <Link className="flowLink" to={base + 'study-materials'}>
                        Share materials →
                      </Link>
                    </>
                  ) : (
                    <>
                      <p>
                        {list(courses.data).find((c) => c.id === r.courseId)?.name} ·{' '}
                        {r.studentCount ?? 0} students
                      </p>
                      <div className="flowActions">
                        {['students', 'attendance', 'progress'].map((k) => (
                          <Link key={k} className="secondary" to={base + k + '?batch=' + idFor(r.id)}>
                            {k[0].toUpperCase() + k.slice(1)}
                          </Link>
                        ))}
                      </div>
                    </>
                  )}
                </article>
              ))}
            </div>
            {!(group === 'batches' ? rows : list(courses.data)).length && (
              <p className="panel">No assigned {group}.</p>
            )}
          </DataState>
        ) : (
          <>
            <label>
              Batch
              <select value={batch || ''} onChange={(e) => set({ batch: e.target.value })}>
                {rows.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>
            {!rows.length && <p>No assigned batches.</p>}
            {batch &&
              (group === 'attendance-history' ? (
                <Report batch={batch} />
              ) : (
                <DataState query={roster}>
                  {person ? (
                    <Profile
                      key={person.studentId}
                      row={person}
                      batch={batch}
                      back={() => set({ batch })}
                    />
                  ) : (
                    <>
                      {group === 'readiness' && (
                        <p>
                          Review training gaps and give feedback. Eligibility for a specific job is
                          checked against that drive’s rules.
                        </p>
                      )}
                      {group !== 'students' && students.length > 0 && (
                        <Heatmap
                          students={students}
                          choose={(r) => set({ batch, student: r.studentId })}
                        />
                      )}
                      <div className="flowGrid">
                        {students.map((s) => (
                          <article className="flowCard" key={s.studentId}>
                            <h3>{s.studentName}</h3>
                            <p>{s.email}</p>
                            <div className="flowLine">
                              <Badge tone={s.evaluatedByMyRubric ? 'good' : 'wait'}>
                                {s.evaluatedByMyRubric ? 'Evaluated' : 'Pending review'}
                              </Badge>
                              <button
                                className="secondary"
                                onClick={() => set({ batch, student: s.studentId })}
                              >
                                Open profile
                              </button>
                            </div>
                          </article>
                        ))}
                      </div>
                      {!students.length && <p>No students in this batch.</p>}
                    </>
                  )}
                </DataState>
              ))}
          </>
        )}
      </DataState>
    </div>
  );
}
