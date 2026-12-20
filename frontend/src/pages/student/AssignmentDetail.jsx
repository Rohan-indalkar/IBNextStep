import { useState, useContext } from 'react';
import { ToastContext } from '../../context/alerts';
import { submitAssignment } from '../../api/studentAssignmentApi';
import { available, execute } from '../../api/operations';
import { Badge } from '../../components/Flow';
import { list, when } from '../../utils/workflow';
export default function AssignmentDetail({ assignment }) {
  const { show } = useContext(ToastContext),
    [busy, wait] = useState(false),
    [error, fail] = useState(''),
    [result, set] = useState(assignment.mySubmission);
  const questions = assignment.questions?.length
    ? assignment.questions
    : [{ questionText: 'Your answer' }];
  async function send(e) {
    e.preventDefault();
    const fields = new FormData(e.currentTarget),
      data = new FormData();
    const answers = questions.map((q, i) => ({
      questionId: q.id,
      textAnswer: fields.get('answer' + i),
    }));
    const files = fields.getAll('files').filter((f) => f.size > 0);
    if (!answers.some((a) => a.textAnswer.trim()) && !files.length) {
      fail('Write an answer or attach a file.');
      return;
    }
    if (!window.confirm('Submit this assignment? Answers are final once submitted.')) return;
    data.append('data', JSON.stringify({ answers }));
    files.forEach((f) => data.append('files', f));
    wait(true);
    fail('');
    try {
      const r = await submitAssignment(assignment.assignmentId, data);
      set(r.data.data);
      show('Assignment submitted');
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  const download = available('STUDENT', 'assignments').find((o) => o.path.endsWith('/download'));
  return (
    <form className="stack" onSubmit={send}>
      <h2>{assignment.title}</h2>
      <p>{assignment.description}</p>
      {assignment.referenceFiles?.map((f) => (
        <button
          className="secondary"
          type="button"
          key={f.fileId}
          onClick={() =>
            execute(download, { id: assignment.assignmentId, fileId: f.fileId }).catch((e) =>
              fail(e.message),
            )
          }
        >
          Download {f.fileName}
        </button>
      ))}
      {result ? (
        <section className="flowCard">
          <div className="flowLine">
            <Badge tone="good">{result.rating != null ? 'Reviewed' : 'Submitted'}</Badge>
            {result.submittedAt && <small>{when(result.submittedAt)}</small>}
          </div>
          {result.rating != null && <h3>Trainer rating · {result.rating} / 5</h3>}
          {result.feedback && <p style={{ whiteSpace: 'pre-wrap' }}>{result.feedback}</p>}
          {list(result.answers).map((a, i) => (
            <article key={a.questionId || i} className="flowCard">
              <strong>
                {questions.find((q) => q.id === a.questionId)?.questionText || 'Response ' + (i + 1)}
              </strong>
              <p style={{ whiteSpace: 'pre-wrap' }}>{a.textAnswer}</p>
              {list(a.files).map((file) => (
                <small key={file.fileId}>{file.fileName}</small>
              ))}
            </article>
          ))}
        </section>
      ) : (
        <>
          {questions.map((q, i) => (
            <label key={i}>
              {q.questionText}
              <textarea name={'answer' + i} rows={5} />
            </label>
          ))}
          <label>
            Attachments
            <input type="file" name="files" multiple />
          </label>
          <button className="primary" disabled={busy} aria-busy={busy}>
            Submit assignment
          </button>
        </>
      )}
      {error && <p className="error-text">{error}</p>}
    </form>
  );
}
