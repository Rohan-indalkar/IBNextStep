import { useEffect, useState, useRef } from 'react';
import {
  ArrowUp,
  History,
  Maximize2,
  Minimize2,
  Minus,
  Mic,
  Plus,
  RotateCw,
  Sparkles,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import api from '../../api/axiosInstance';
import { streamChat } from './stream';
import Reply, { CopyButton } from './Reply';

const path = '/student/ai-mentor/history';
const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
function Icon({ label, children, ...props }) {
  return (
    <button type="button" title={label} aria-label={label} {...props}>
      {children}
    </button>
  );
}

export default function Chat({ mode, setMode }) {
  const [threads, setThreads] = useState([]);
  const [history, showHistory] = useState(false);
  const [id, setId] = useState(null);
  const [records, setRecords] = useState(false);
  const [turns, setTurns] = useState([]);
  const [draft, setDraft] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [paused, pause] = useState(false);
  const [listening, listen] = useState(false);
  const [loading, load] = useState(false);
  const request = useRef(null),
    speech = useRef(null),
    input = useRef(null),
    feed = useRef(null);
  const follow = useRef(true);
  const busy = !!status || loading;

  useEffect(() => {
    const ctrl = new AbortController();
    load(true);
    api
      .get(path, { signal: ctrl.signal })
      .then(({ data }) => {
        if (data.paused) pause(true);
        else setThreads(data.threads || []);
      })
      .catch(() => {
        if (!ctrl.signal.aborted) setError('History unavailable. Try reopening the chat.');
      })
      .finally(() => {
        if (!ctrl.signal.aborted) load(false);
      });
    return () => {
      ctrl.abort();
      request.current?.abort();
      speech.current?.abort();
    };
  }, []);
  useEffect(() => {
    if (mode === 'mini') speech.current?.abort();
    else if (!history) input.current?.focus({ preventScroll: true });
  }, [mode, history]);
  useEffect(() => {
    if (feed.current && follow.current) feed.current.scrollTop = feed.current.scrollHeight;
  }, [turns, status, mode, history, error]);

  async function open(thread) {
    speech.current?.abort();
    setError('');
    load(true);
    try {
      const data = thread ? (await api.get(path + '/' + thread.id)).data : {};
      if (data.paused) {
        pause(true);
        return;
      }
      setTurns(data.turns || []);
      setId(thread?.id || null);
      setRecords(!!thread?.records);
      setDraft('');
      follow.current = true;
      showHistory(false);
    } catch {
      setError('Could not load this conversation.');
    } finally {
      load(false);
    }
  }

  async function remove(thread) {
    if (!window.confirm('Delete this conversation permanently?')) return;
    load(true);
    try {
      await api.delete(path + '/' + thread.id);
      setThreads((list) => list.filter((t) => t.id !== thread.id));
      if (thread.id === id) await open();
    } catch {
      setError('Could not delete this conversation.');
    } finally {
      load(false);
    }
  }

  async function send(value) {
    const question = value.trim();
    if (busy || request.current || !question || paused) return;
    speech.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    follow.current = true;
    const prior = turns.filter((t) => !t.failed);
    let answer = '';
    setDraft('');
    setError('');
    setStatus('Connecting');
    setTurns([...prior, { question, answer }]);
    try {
      await streamChat({ id, question, records }, controller.signal, (event) => {
        if (event.paused) {
          pause(true);
          setTurns([]);
          return;
        }
        if (event.status) setStatus(event.status);
        if (event.delta) {
          setStatus('Writing reply');
          answer += event.delta;
          setTurns([...prior, { question, answer }]);
        }
        if (event.done) {
          const thread = threads.find((t) => t.id === event.done) || {
            id: event.done,
            title: question.slice(0, 100),
            records,
          };
          setId(event.done);
          setThreads((list) => [thread, ...list.filter((t) => t.id !== event.done)]);
        }
      });
    } catch (e) {
      setError(
        controller.signal.aborted
          ? 'Stopped receiving this reply.'
          : e.message || 'Could not connect.',
      );
      setTurns([...prior, { question, answer, failed: true }]);
      setDraft((current) => current || question);
    } finally {
      request.current = null;
      setStatus('');
    }
  }

  function dictate() {
    if (listening) {
      speech.current?.stop();
      return;
    }
    const mic = new Speech();
    mic.lang = navigator.language;
    mic.onresult = (e) =>
      setDraft((s) => (s + ' ' + e.results[0][0].transcript).trim().slice(0, 4000));
    mic.onerror = (e) => {
      if (e.error !== 'aborted')
        setError('Voice unavailable. Check microphone permission or type instead.');
    };
    mic.onend = () => listen(false);
    speech.current = mic;
    try {
      mic.start();
      listen(true);
      setError('');
    } catch {
      listen(false);
      setError('Microphone unavailable.');
    }
  }

  const last = turns.at(-1);
  const minimize = () => setMode('mini');
  return (
    <section
      className={'mentor ' + mode}
      role="dialog"
      aria-label="IBNextStep AI"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          if (history) showHistory(false);
          else minimize();
        }
      }}
    >
      <div className="mentor-top">
        <strong>
          <Sparkles /> IBNextStep AI
        </strong>
        <Icon label="New chat" disabled={busy} onClick={() => open()}>
          <Plus />
        </Icon>
        <Icon
          label={history ? 'Back to chat' : 'Chat history'}
          disabled={busy}
          aria-pressed={history}
          onClick={() => {
            speech.current?.abort();
            showHistory(!history);
          }}
        >
          <History />
        </Icon>
        <Icon
          label={mode === 'full' ? 'Restore' : 'Full screen'}
          onClick={() => setMode(mode === 'full' ? 'open' : 'full')}
        >
          {mode === 'full' ? <Minimize2 /> : <Maximize2 />}
        </Icon>
        <Icon label="Minimize" onClick={minimize}>
          <Minus />
        </Icon>
        <Icon label="Close chat" onClick={() => setMode('closed')}>
          <X />
        </Icon>
      </div>
      {paused ? (
        <div className="mentor-intro">
          Chat is paused during assessments. Finish your attempt and reopen the assistant.
        </div>
      ) : history ? (
        <div className="mentor-feed">
          <h3>Conversations</h3>
          {!threads.length && <p>Your saved chats will appear here.</p>}
          {threads.map((t) => (
            <div className="mentor-row" key={t.id}>
              <button disabled={busy} onClick={() => open(t)}>
                {t.title}
              </button>
              <Icon label="Delete conversation" disabled={busy} onClick={() => remove(t)}>
                <Trash2 />
              </Icon>
            </div>
          ))}
        </div>
      ) : (
        <>
          <div
            ref={feed}
            className="mentor-feed"
            onScroll={(e) => {
              const el = e.currentTarget;
              follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 72;
            }}
          >
            {!turns.length && (
              <div className="mentor-intro">
                <Sparkles />
                <h2>What can I help with?</h2>
                <p>Ask in any language, from coding questions to interview practice.</p>
                {(records
                  ? [
                      'Summarize my attendance',
                      'Which assignments are pending?',
                      'How can I improve my readiness?',
                    ]
                  : [
                      'Explain Java inheritance with an example',
                      'Practice a job interview with me',
                      'Plan a week of SQL practice',
                    ]
                ).map((q) => (
                  <button key={q} disabled={busy} onClick={() => send(q)}>
                    {q}
                    <ArrowUp />
                  </button>
                ))}
              </div>
            )}
            {turns.map(({ question, answer }, i) => (
              <div key={i} className="mentor-turn">
                <div className="mentor-question">{question}</div>
                {answer && (
                  <>
                    <Reply text={answer} />
                    <CopyButton text={answer} label="Copy answer" />
                  </>
                )}
              </div>
            ))}
            {status && (
              <div role="status" className="mentor-status">
                <Sparkles />
                {status}
              </div>
            )}
            {!busy && last && (
              <button onClick={() => send(last.question)}>
                <RotateCw />
                {last.failed ? 'Retry' : 'Regenerate'}
              </button>
            )}
          </div>
          <div className="mentor-bottom">
            <label>
              <input
                type="checkbox"
                checked={records}
                disabled={!!id || busy}
                onChange={(e) => setRecords(e.target.checked)}
              />
              Use my records {id && '- fixed for this chat'}
            </label>
            <small>
              Gemini receives chat context{records ? ' and requested academic summaries' : ''}.
              Chats are saved. Avoid sensitive details.
            </small>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(draft);
              }}
            >
              <textarea
                ref={input}
                aria-label="Ask anything"
                placeholder="Ask anything..."
                rows={2}
                maxLength={4000}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    send(draft);
                  }
                }}
              />
              {Speech && (
                <Icon
                  label={listening ? 'Stop listening' : 'Voice input'}
                  disabled={busy}
                  aria-pressed={listening}
                  onClick={dictate}
                >
                  <Mic />
                </Icon>
              )}
              {status ? (
                <Icon label="Stop generating" onClick={() => request.current?.abort()}>
                  <Square />
                </Icon>
              ) : (
                <Icon label="Send message" type="submit" disabled={!draft.trim() || loading}>
                  <ArrowUp />
                </Icon>
              )}
            </form>
          </div>
        </>
      )}
      {error && <div role="alert">{error}</div>}
    </section>
  );
}
