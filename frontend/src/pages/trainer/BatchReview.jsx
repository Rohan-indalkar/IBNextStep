import { SearchChoices } from '../../components/NamePicker';
import { useEffect, useState, useContext } from 'react';
import { ToastContext } from '../../context/alerts';
import api from '../../api/axiosInstance';
import Records from '../../components/Records';
const root = '/trainer/student-evaluations/';
const get = async (path) => (await api.get(path)).data.data;
export default function BatchReview({ attendance }) {
  const [marks, setMarks] = useState({});
  const [batches, setBatches] = useState(null),
    [batch, setBatch] = useState(''),
    [date, setDate] = useState(() => new Date().toLocaleDateString('sv-SE')),
    [students, setStudents] = useState(null),
    [student, setStudent] = useState(null),
    [busy, wait] = useState(false),
    [error, fail] = useState(''),
    [saved, setSaved] = useState(null);
  const { show } = useContext(ToastContext);
  useEffect(() => {
    get('/trainer/batches/mine')
      .then(setBatches)
      .catch((e) => fail(e.message));
  }, []);
  async function task(fn) {
    wait(true);
    fail('');
    try {
      await fn();
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  function clear() {
    setMarks({});
    setStudents(null);
    setStudent(null);
    setSaved(null);
  }
  async function load() {
    clear();
    const id = encodeURIComponent(batch);
    setStudents(
      attendance
        ? await get('/trainer/attendance/batches/' + id + '/students?date=' + date)
        : (await get(root + 'batch/' + id)).students,
    );
  }
  async function review(row) {
    setStudent(null);
    setSaved(null);
    const [rubric, metrics, existing] = await Promise.all([
      get(root + 'rubric'),
      get(root + 'metrics/' + encodeURIComponent(row.studentId)),
      row.lastEvaluationId ? get(root + encodeURIComponent(row.lastEvaluationId)) : null,
    ]);
    setStudent({ row, rubric, metrics, existing });
  }
  function send(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    task(async () => {
      if (attendance) {
        const entries = students.map((s, i) => ({
          studentId: s.studentId,
          status: form.get('status' + i),
          remarks: form.get('remarks' + i),
        }));
        const edit = form.get('action') === 'edit';
        await api[edit ? 'put' : 'post']('/trainer/attendance/' + (edit ? 'edit' : 'mark'), {
          batchId: batch,
          date,
          entries,
        });
        show('Attendance saved');
        await load();
      } else {
        const { existing, row, rubric } = student;
        const override = form.get('override');
        const data = {
          remarks: form.get('remarks'),
          skillScores: Object.fromEntries(
            rubric.skills.map((key, i) => [key, Number(form.get('score' + i))]),
          ),
          finalEligibleOverride: override === '' ? undefined : override === 'yes',
          overrideReason: form.get('reason'),
        };
        const result = await api[existing ? 'put' : 'post'](
          root + encodeURIComponent(existing?.id || row.studentId),
          data,
        );
        show('Evaluation saved');
        await load();
        setSaved(result.data.data);
      }
    });
  }
  return (
    <div className="stack">
      <h1>{attendance ? 'Attendance' : 'Student evaluations'}</h1>
      <form
        className="panel formGrid"
        onSubmit={(e) => {
          e.preventDefault();
          task(load);
        }}
      >
        <label>
          Batch
          <select
            required
            disabled={busy}
            value={batch}
            onChange={(e) => {
              clear();
              setBatch(e.target.value);
            }}
          >
            <option value="">
              {!batches
                ? 'Loading batches…'
                : batches.length
                  ? 'Choose a batch'
                  : 'No assigned batches'}
            </option>
            {batches?.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </label>
        {attendance && (
          <label>
            Class date
            <input
              type="date"
              required
              disabled={busy}
              value={date}
              onChange={(e) => {
                clear();
                setDate(e.target.value);
              }}
            />
          </label>
        )}
        <button className="primary wide" aria-busy={busy} disabled={!batch || busy}>
          Load students
        </button>
      </form>
      {error && (
        <p className="error-text" role="alert">
          {error}
        </p>
      )}
      {students?.length === 0 && <p className="empty">There are no students in this batch.</p>}
      {students?.length > 0 && (
        <form className="panel stack" onSubmit={send}>
          {attendance ? (
            <>
              <div className="row rollSummary">
                {['PRESENT', 'ABSENT', 'LATE'].map((v) => (
                  <strong key={v} className={'tone ' + v}>
                    {students.filter((s) => (marks[s.studentId] || s.status) === v).length}{' '}
                    {v.toLowerCase()}
                  </strong>
                ))}
                <button
                  type="button"
                  className="secondary"
                  onClick={() =>
                    setMarks(
                      Object.fromEntries(
                        students.map((s) => [
                          s.studentId,
                          marks[s.studentId] || s.status || 'PRESENT',
                        ]),
                      ),
                    )
                  }
                >
                  Mark remaining present
                </button>
              </div>
              {students.map((s, i) => (
                <fieldset className="formGrid collection" key={s.studentId}>
                  <legend>
                    {s.firstName} {s.lastName} · {s.email}
                  </legend>
                  <div className="rollChoices">
                    {['PRESENT', 'ABSENT', 'LATE'].map((v) => (
                      <label key={v}>
                        <input
                          type="radio"
                          required
                          name={'status' + i}
                          value={v}
                          checked={(marks[s.studentId] || s.status) === v}
                          onChange={() => setMarks({ ...marks, [s.studentId]: v })}
                        />
                        <span className={v}>{v.toLowerCase()}</span>
                      </label>
                    ))}
                  </div>
                  <label>
                    Remarks
                    <input name={'remarks' + i} defaultValue={s.remarks} />
                  </label>
                </fieldset>
              ))}
              <label>
                Save mode
                <select
                  name="action"
                  defaultValue={students.some((s) => s.status) ? 'edit' : 'mark'}
                >
                  <option value="mark">New attendance</option>
                  <option value="edit">Correct existing attendance</option>
                </select>
              </label>
              <button className="primary" disabled={busy}>
                Save attendance
              </button>
            </>
          ) : (
            <>
              <SearchChoices
                label="Student"
                disabled={busy}
                required
                value={student?.row.studentId}
                items={students.map((r) => ({
                  id: r.studentId,
                  label: [r.studentName, r.email, r.evaluatedByMyRubric ? 'Evaluated' : 'Pending']
                    .filter(Boolean)
                    .join(' / '),
                }))}
                change={(id) => {
                  const row = students.find((s) => s.studentId === id);
                  if (row) task(() => review(row));
                  else setStudent(null);
                }}
              />
              {student && (
                <div className="stack" key={student.row.studentId}>
                  <h2>Readiness and eligibility thresholds</h2>
                  <Records data={student.metrics} />
                  <h2>{student.rubric.trainerType} rubric</h2>
                  <div className="formGrid">
                    {student.rubric.skills.map((s, i) => (
                      <label key={s}>
                        {s} (0–10)
                        <input
                          type="number"
                          name={'score' + i}
                          min="0"
                          max="10"
                          required
                          defaultValue={student.existing?.skillScores?.[s]}
                        />
                      </label>
                    ))}
                  </div>
                  <label>
                    Remarks
                    <textarea required name="remarks" defaultValue={student.existing?.remarks} />
                  </label>
                  <label>
                    Placement eligibility
                    <select
                      name="override"
                      defaultValue={
                        student.existing?.overrideReason
                          ? student.existing.finalEligible
                            ? 'yes'
                            : 'no'
                          : ''
                      }
                    >
                      <option value="">Use calculated eligibility</option>
                      <option value="yes">Eligible</option>
                      <option value="no">Ineligible</option>
                    </select>
                  </label>
                  <label>
                    Reason for changing eligibility
                    <input name="reason" defaultValue={student.existing?.overrideReason} />
                  </label>
                  <button disabled={busy || !student.rubric.skills.length} className="primary">
                    {student.existing ? 'Update' : 'Submit'} evaluation
                  </button>
                </div>
              )}
              {saved && <Records data={saved} />}
            </>
          )}
        </form>
      )}
    </div>
  );
}
