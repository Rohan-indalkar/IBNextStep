export default function Scores({ rows, names }) {
  const total = rows.reduce((n, r) => n + r.totalMarks, 0);
  const marks = rows.reduce((n, r) => n + r.obtainedMarks, 0);
  return (
    <>
      <div className="row">
        <strong className="rate">
          {total ? Math.round((100 * marks) / total) + '% quiz marks' : 'Awaiting marks'}
        </strong>
        <span>{rows.length} completed</span>
      </div>
      <div className="learnGrid">
        {rows.map((r, i) => (
          <article className="panel stack" key={r.id || i}>
            <div className="row">
              <strong
                className={'tone ' + (r.pendingManualGrading ? 'LATE' : r.passed ? 'PRESENT' : 'ABSENT')}
              >
                {r.pendingManualGrading ? 'Grading' : r.passed ? 'Passed' : 'Needs practice'}
              </strong>
              {r.submittedAt && <small>{new Date(r.submittedAt).toLocaleDateString()}</small>}
            </div>
            <h2>{names[r.quizId] || 'Quiz result ' + (i + 1)}</h2>
            <strong className="rate">
              {r.obtainedMarks} / {r.totalMarks} marks
            </strong>
            <progress value={r.obtainedMarks} max={r.totalMarks || 1} />
            <div className="row">
              <span className="tone PRESENT">{r.correctAnswers} correct</span>
              <span className="tone ABSENT">{r.wrongAnswers} wrong</span>
            </div>
            {r.durationTakenSeconds != null && (
              <small>Time spent: {Math.ceil(r.durationTakenSeconds / 60)} min</small>
            )}
          </article>
        ))}
      </div>
    </>
  );
}
