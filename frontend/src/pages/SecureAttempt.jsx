import { useEffect, useEffectEvent, useRef, useState } from 'react';
import api from '../api/axiosInstance';
import CodingAttempt from './CodingAttempt';
import { createDetector } from './faceCheck';

import { mobileDevice } from './mobileDevice';
function stop(stream) {
  stream?.getTracks().forEach((t) => t.stop());
}
const descriptions = {
  TAB_SWITCH: 'Tab hidden',
  WINDOW_MINIMIZED: 'Window lost focus',
  FULLSCREEN_EXIT: 'Left fullscreen',
  COPY_ATTEMPT: 'Copy or cut blocked',
  PASTE_ATTEMPT: 'Paste or drop blocked',
  DEV_TOOLS_SHORTCUT: 'Developer shortcut blocked',
  CAMERA_OFF: 'Camera unavailable',
  FACE_MISSING: 'Face out of view',
  MULTIPLE_FACES: 'Multiple faces in view',
};

export default function SecureAttempt({ assessment, onDone }) {
  const box = useRef(null),
    video = useRef(null),
    stream = useRef(null),
    detector = useRef(null),
    generation = useRef(0);
  const [camera, setCamera] = useState('Camera off'),
    [ready, setReady] = useState(false),
    [busy, wait] = useState(false);
  const [session, setSession] = useState(null),
    [error, fail] = useState(''),
    [full, setFull] = useState(false);
  const [closed, close] = useState(''),
    [message, notify] = useState(''),
    [strikes, count] = useState(0);
  const [remaining, time] = useState(null),
    [blocked, block] = useState(false);
  const active = !!session && !closed,
    root = '/student/assessments/' + assessment.id;
  const queue = useRef(Promise.resolve()),
    live = useRef(false);
  function release() {
    generation.current++;
    stop(stream.current);
    stream.current = null;
    detector.current?.close();
    detector.current = null;
    if (document.fullscreenElement === box.current && box.current)
      document.exitFullscreen().catch(() => {});
  }
  function end(reason) {
    live.current = false;
    close(reason);
    release();
  }
  useEffect(
    () => () => {
      live.current = false;
      release();
    },
    [],
  );
  async function enable() {
    fail('');
    wait(true);
    setReady(false);
    setCamera('Checking camera...');
    const current = ++generation.current;
    stop(stream.current);
    stream.current = null;
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 480 }, height: { ideal: 360 }, facingMode: 'user' },
        audio: false,
      });
      if (current !== generation.current) {
        stop(media);
        return;
      }
      stream.current = media;
      video.current.srcObject = media;
      await video.current.play();
      if (!detector.current) {
        const model = await createDetector();
        if (current !== generation.current) {
          model.close();
          return;
        }
        detector.current = model;
      }
    } catch {
      if (current === generation.current) {
        stop(stream.current);
        stream.current = null;
        setCamera('Camera off');
        fail(
          'Camera check unavailable. Allow camera access and use a supported desktop browser. Contact your trainer if the check fails.',
        );
      }
    } finally {
      wait(false);
    }
  }
  const report = useEffectEvent((type) => {
    if (!live.current) return;
    notify(descriptions[type]);
    queue.current = queue.current.then(async () => {
      if (!live.current) return;
      try {
        const { data } = await api.post(root + '/warning', { type }, { timeout: 12000 });
        if (!live.current) return;
        if (data.data.autoSubmitted) {
          end('Automatically submitted after three violations.');
          return;
        }
        count(data.data.strikes);
      } catch {
        if (live.current) {
          block(true);
          fail('Could not confirm the warning. Reopen this assessment to check its status.');
        }
      }
    });
  });
  useEffect(() => {
    if (closed) return;
    let badSince = 0,
      reported = false,
      frames = 0,
      previousTime = -1;
    const timer = setInterval(() => {
      if (document.hidden) return;
      const v = video.current,
        track = stream.current?.getVideoTracks()[0];
      if (!v || !detector.current) return;
      let issue = 'CAMERA_OFF';
      if (
        track?.readyState === 'live' &&
        !track.muted &&
        v.readyState >= 2 &&
        v.currentTime !== previousTime
      ) {
        previousTime = v.currentTime;
        try {
          const n = detector.current.detectForVideo(v, performance.now()).detections.length;
          issue = n === 1 ? '' : n ? 'MULTIPLE_FACES' : 'FACE_MISSING';
        } catch {
          issue = 'CAMERA_OFF';
        }
      }
      if (!issue) {
        frames++;
        badSince = 0;
        reported = false;
        setCamera('One face in view');
        if (frames >= 2) setReady(true);
        return;
      }
      frames = 0;
      if (!badSince) badSince = Date.now();
      setCamera(descriptions[issue]);
      if (!active || issue === 'CAMERA_OFF' || Date.now() - badSince >= 4000) setReady(false);
      if (active && !reported && Date.now() - badSince >= 6000) {
        report(issue);
        reported = true;
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [active, closed, root]);
  async function enter() {
    fail('');
    wait(true);
    try {
      await box.current.requestFullscreen();
      setFull(true);
      if (!session) {
        if (!stream.current?.getVideoTracks().some((t) => t.readyState === 'live'))
          throw Error('Reconnect your camera.');
        const { data } = await api.post(root + '/start');
        if (!box.current) return;
        const s = data.data;
        count(
          [
            'tabSwitchCount',
            'windowMinimizedCount',
            'fullscreenExitCount',
            'copyAttemptCount',
            'pasteAttemptCount',
          ].reduce((n, k) => n + (s[k] || 0), 0),
        );
        setSession(s);
        live.current = true;
        setFull(document.fullscreenElement === box.current);
      }
    } catch (e) {
      fail(e.message || 'Fullscreen required');
      setFull(false);
      if (!session && document.fullscreenElement) document.exitFullscreen().catch(() => {});
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    if (!active) return;
    const deadline = Math.min(
      Date.parse(assessment.endTime),
      Date.parse(session.startedAt) + assessment.durationMinutes * 60000,
    );
    const update = () => {
      const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      time(seconds);
      if (seconds === 0) end('Time expired. The server closes expired attempts automatically.');
    };
    update();
    const timer = setInterval(update, 1000);
    let lastLoss = -Infinity,
      blurTimer;
    function loss(type) {
      const now = performance.now();
      if (now - lastLoss > 1500) report(type);
      lastLoss = now;
    }
    function visibility() {
      if (document.hidden) loss('TAB_SWITCH');
    }
    function fullscreen() {
      const inside = document.fullscreenElement === box.current;
      setFull(inside);
      if (!inside && live.current) loss('FULLSCREEN_EXIT');
    }
    function blur() {
      clearTimeout(blurTimer);
      blurTimer = setTimeout(() => {
        if (!document.hidden && !document.hasFocus()) loss('WINDOW_MINIMIZED');
      }, 700);
    }
    function beforeInput(e) {
      if (
        ['insertFromPaste', 'insertFromDrop', 'insertFromPasteAsQuotation'].includes(e.inputType)
      ) {
        prevent(e);
        report('PASTE_ATTEMPT');
      }
    }
    function prevent(e) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
    function clipboard(e) {
      prevent(e);
      report(['paste', 'drop'].includes(e.type) ? 'PASTE_ATTEMPT' : 'COPY_ATTEMPT');
    }
    function key(e) {
      const k = e.key.toLowerCase(),
        mod = e.metaKey || e.ctrlKey;
      if (
        k === 'f12' ||
        (((e.ctrlKey && e.shiftKey) || (e.metaKey && e.altKey)) && ['i', 'j', 'c'].includes(k))
      ) {
        prevent(e);
        if (!e.repeat) report('DEV_TOOLS_SHORTCUT');
      } else if ((mod && ['x', 'c', 'v', 'insert'].includes(k)) || (e.shiftKey && k === 'insert')) {
        prevent(e);
        if (!e.repeat)
          report(k === 'v' || (e.shiftKey && k === 'insert') ? 'PASTE_ATTEMPT' : 'COPY_ATTEMPT');
      } else if (mod && ['k', 'p', 's', 'u'].includes(k)) prevent(e);
    }
    const controller = new AbortController();
    const listen = (obj, event, fn) =>
      obj.addEventListener(event, fn, { capture: true, signal: controller.signal });
    listen(window, 'blur', blur);
    listen(document, 'visibilitychange', visibility);
    listen(document, 'fullscreenchange', fullscreen);
    listen(window, 'keydown', key);
    listen(window, 'beforeinput', beforeInput);
    listen(window, 'contextmenu', prevent);
    for (const event of ['copy', 'cut', 'paste', 'drop']) listen(window, event, clipboard);
    return () => {
      controller.abort();
      clearInterval(timer);
      clearTimeout(blurTimer);
    };
  }, [active, session, assessment, root]);
  if (mobileDevice()) return <p>Use a laptop or desktop to take this assessment.</p>;
  const locked = active && (!ready || !full || blocked);
  return (
    <div className="examGuard stack" ref={box}>
      {!session && (
        <section className="panel stack">
          <h2>{assessment.title}</h2>
          <strong>Desktop assessment rules</strong>
          <p>
            Stay in fullscreen and keep this window focused. Switching tabs, leaving fullscreen,
            losing focus or trying to copy, cut, paste or drop code counts toward three combined
            warnings. The third warning ends the attempt. Only submitted solutions earn points.
          </p>
          <p>
            Camera access is required. One face must stay visible. Video is processed locally,
            without recording or uploading images. Your trainer can review event times, developer
            shortcuts and similarities between submissions.
          </p>
          <p>
            Camera interruptions pause editing, not the timer. Contact your trainer before starting
            if you need an alternative.
          </p>
        </section>
      )}
      {!closed && (
        <div className="panel row guardBar">
          <video ref={video} muted playsInline aria-label="Local camera preview" />
          <span aria-live="polite">{camera}</span>
          {active && (
            <>
              <strong>Warnings {strikes}/3</strong>
              <span role="status">{message}</span>
              <b>
                {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}
              </b>
            </>
          )}
          {(!ready || !session) && (
            <button className="secondary" disabled={busy} onClick={enable}>
              {stream.current ? 'Restart camera' : 'Enable camera'}
            </button>
          )}
          {!full && !blocked && (
            <button
              className="primary"
              disabled={!ready || busy || !document.fullscreenEnabled}
              onClick={enter}
            >
              {session ? 'Restore fullscreen' : 'Enter fullscreen and start'}
            </button>
          )}
          {!document.fullscreenEnabled && <p>Fullscreen is unavailable in this browser.</p>}
          {locked && !blocked && (
            <button
              className="secondary"
              onClick={() => {
                if (
                  confirm(
                    'Leave the assessment and stop the camera? Only saved drafts will be restored. The timer continues.',
                  )
                ) {
                  end('You left the assessment. The timer continues until the deadline.');
                }
              }}
            >
              Leave assessment
            </button>
          )}
          {(!session || blocked) && (
            <button className="secondary" disabled={busy && !!session} onClick={onDone}>
              Back to assessments
            </button>
          )}
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      {locked && (
        <p role="alert">
          Editing paused. Restore fullscreen and keep one face visible. The timer continues.
        </p>
      )}
      {closed && closed !== 'finished' && (
        <div className="panel stack">
          <h2>{closed}</h2>
          <button className="primary" onClick={onDone}>
            All assessments
          </button>
        </div>
      )}
      {session && (!closed || closed === 'finished') && (
        <div inert={locked} className={locked ? 'guardLocked' : ''}>
          <CodingAttempt
            assessment={assessment}
            session={session}
            onDone={onDone}
            onFinish={() => end('finished')}
          />
        </div>
      )}
    </div>
  );
}
