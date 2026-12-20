import { CircleCheck, CircleX } from 'lucide-react';

const messages = {
  COMPILATION_ERROR: 'Compilation error',
  RUNTIME_ERROR: 'Runtime error',
  TIME_LIMIT_EXCEEDED: 'Time limit exceeded',
  MEMORY_LIMIT_EXCEEDED: 'Memory limit exceeded',
  WRONG_ANSWER: 'Wrong answer',
};

function Output({ label, value }) {
  return (
    <div className="caseOutput">
      <strong>{label}</strong>
      <pre>{value == null || value === '' ? 'No output' : value}</pre>
    </div>
  );
}

export default function ExecutionResults({ result }) {
  const submitted = Array.isArray(result.testCaseResults);
  const cases = (submitted ? result.testCaseResults : result.results) || [];
  const visible = cases.filter((item) => !item.hidden);
  const passed = cases.filter((item) => item.passed).length;
  const compilationFailed = result.compiled === false || result.status === 'COMPILATION_ERROR';
  const correct = !compilationFailed && cases.length > 0 && passed === cases.length;
  const Icon = correct ? CircleCheck : CircleX;
  const title = compilationFailed
    ? 'Compilation error'
    : submitted
      ? 'Solution submitted'
      : correct
        ? 'All public tests passed'
        : messages[visible.find((item) => !item.passed)?.status] || 'Check your output';
  return (
    <>
      <div className="row">
        <h3 className={'runTitle ' + (correct ? 'success' : 'failure')}>
          <Icon size={19} aria-hidden="true" />
          {title}
        </h3>
        {cases.length > 0 && (
          <span>
            {passed} of {cases.length} passed
          </span>
        )}
        {submitted && <strong>{result.marksAwarded} marks</strong>}
      </div>
      {result.compilationOutput && <Output label="Compiler message" value={result.compilationOutput} />}
      {!compilationFailed &&
        visible.map((item, i) => (
          <article className="publicCase" key={item.testCaseId || i}>
            <strong>
              Test {i + 1} · {item.passed ? 'Passed' : messages[item.status] || 'Failed'}
            </strong>
            {item.status === 'TIME_LIMIT_EXCEEDED' && (
              <p>
                The runner stopped this test before it finished. Check your code for slow loops. If a
                simple program keeps timing out, let your trainer know.
              </p>
            )}
            {item.errorOutput && <Output label="Program messages" value={item.errorOutput} />}
            <div className="caseValues">
              <Output label="Your output" value={item.actualOutput} />
              <Output label="Expected output" value={item.expectedOutput} />
              {item.input != null && <Output label="Input" value={item.input} />}
            </div>
          </article>
        ))}
      {submitted && cases.length > visible.length && (
        <small>
          Includes {cases.length - visible.length} hidden test(s). Only public examples are shown.
        </small>
      )}
    </>
  );
}
