import { Coach, Heatmap } from '../../components/ProgressDesk';
import RollSheet from './RollSheet';
import { SearchChoices } from '../../components/NamePicker';
import { useEffect, useState, useContext } from 'react';
import { ToastContext } from '../../context/alerts';
import api from '../../api/axiosInstance';
import Records from '../../components/Records';
const root = '/trainer/student-evaluations/';
const get = async (path) => (await api.get(path)).data.data;
export default function BatchReview({ attendance }) {
  const [dirty, setDirty] = useState(false);
  const [retry, reload] = useState(0);
  const canChange = () => !dirty || window.confirm('Discard unsaved attendance changes?');
  const [batches, setBatches] = useState(null),
    [batch, setBatch] = useState(''),
    [date, setDate] = useState(
      () =>
        new URLSearchParams(window.location.search).get('date') ||
        new Date().toLocaleDateString('sv-SE'),
    ),
    [students, setStudents] = useState(null),
    [student, setStudent] = useState(null),
    [busy, wait] = useState(false),
    [error, fail] = useState(''),
    [saved, setSaved] = useState(null);
  const { show } = useContext(ToastContext);
  useEffect(() => {
    get('/trainer/batches/mine')
      .then((list) => {
        setBatches(list);
        const id = new URLSearchParams(window.location.search).get('batch');
        const target = list.find((b) => b.id === id)?.id;
        if (attendance) setBatch(target || (list.length === 1 ? list[0].id : ''));
        else if (target) {
          setBatch(target);
          const person = new URLSearchParams(window.location.search).get('student');
          return get(root + 'batch/' + encodeURIComponent(target)).then(async (res) => {
            setStudents(res.students);
            const row = res.students.find((r) => r.studentId === person);
            if (row) await review(row);
          });
        }
      })
      .catch((e) => fail(e.message));
  }, [attendance]);
  useEffect(() => {
    if (!attendance || !batch || !date) return;
    let live = true;
    wait(true);
    fail('');
    get('/trainer/attendance/batches/' + encodeURIComponent(batch) + '/students?date=' + date)
      .then((list) => {
        if (live) setStudents(list);
      })
      .catch((e) => {
        if (live) fail(e.message);
      })
      .finally(() => {
        if (live) wait(false);
      });
    return () => {
      live = false;
    };
  }, [attendance, batch, date, retry]);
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
    setDirty(false);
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
          correctionReason: form.get('correctionReason')?.trim(),
          entries,
        });
        show('Attendance saved');
        setDirty(false);
        setStudents(null);
        reload(retry + 1);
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
          if (!attendance) task(load);
          else if (error) reload(retry + 1);
        }}
      >
        <label>
          Batch
          <select
            required
            disabled={busy}
            value={batch}
            onChange={(e) => {
              if (!canChange()) return;
              clear();
              setBatch(e.target.value);
            }}
          >
            <option value="">
              {!batches ? 'Loading batches…' : batches.length ? 'Choose a batch' : 'No assigned batches'}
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
                if (!canChange()) return;
                clear();
                setDate(e.target.value);
              }}
            />
          </label>
        )}
        {(!attendance || error) && (
          <button className="primary wide" aria-busy={busy} disabled={!batch || busy}>
            {attendance ? 'Retry loading' : 'Load students'}
          </button>
        )}
      </form>
      {error && (
        <p className="error-text" role="alert">
          {error}
        </p>
      )}
      {attendance && busy && (
        <p role="status">{students ? 'Saving attendance...' : 'Loading students...'}</p>
      )}
      {attendance && !batch && batches?.length > 0 && (
        <section className="panel stack">
          <h2>Choose a class</h2>
          <div className="pickClass">
            {batches.map((b) => (
              <button key={b.id} className="secondary" onClick={() => setBatch(b.id)}>
                {b.name} <small>{b.studentCount} students</small>
              </button>
            ))}
          </div>
        </section>
      )}
      {students?.length === 0 && <p className="empty">There are no students in this batch.</p>}
      {students?.length > 0 && (
        <form className="panel stack" onSubmit={send}>
          {attendance ? (
            <RollSheet students={students} busy={busy} onDirty={setDirty} dirty={dirty} />
          ) : (
            <>
              <Heatmap students={students} choose={(row) => task(() => review(row))} />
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
                  <Coach id={student.row.studentId} />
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
