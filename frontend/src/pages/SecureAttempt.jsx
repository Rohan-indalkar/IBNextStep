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
  const [leaving, askLeave] = useState(false);
  const audio = useRef(null);
  const active = !!session && !closed,
    root = '/student/assessments/' + assessment.id;
  const queue = useRef(Promise.resolve()),
    live = useRef(false);
  function release() {
    audio.current?.close().catch(() => {});
    audio.current = null;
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
    askLeave(false);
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
        video: {
          width: { ideal: 480 },
          height: { ideal: 360 },
          facingMode: 'user',
        },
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
        const model = await Promise.race([
          createDetector().then((value) => {
            if (current !== generation.current) value.close();
            return value;
          }),
          new Promise((_, reject) =>
            setTimeout(() => reject(Error('Camera setup timed out')), 30000),
          ),
        ]);
        if (current !== generation.current) {
          model.close();
          return;
        }
        detector.current = model;
      }
    } catch {
      if (current === generation.current) {
        generation.current++;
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
      lastFrameAt = 0,
      previousTime = -1,
      lastCenter = null,
      lastChime = -Infinity;
    function chime() {
      const ctx = audio.current;
      if (!ctx || ctx.state !== 'running' || performance.now() - lastChime < 5000) return;
      lastChime = performance.now();
      const osc = ctx.createOscillator(),
        gain = ctx.createGain();
      osc.frequency.value = 660;
      gain.gain.value = 0.06;
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.32);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.33);
    }
    const timer = setInterval(() => {
      if (document.hidden) return;
      const v = video.current,
        track = stream.current?.getVideoTracks()[0];
      if (!v || !detector.current) return;
      if (
        track?.readyState === 'live' &&
        !track.muted &&
        v.currentTime === previousTime &&
        Date.now() - lastFrameAt < 1800
      )
        return;
      let issue = 'CAMERA_OFF',
        hint = '';
      if (
        track?.readyState === 'live' &&
        !track.muted &&
        v.readyState >= 2 &&
        v.currentTime !== previousTime
      ) {
        previousTime = v.currentTime;
        lastFrameAt = Date.now();
        try {
          const faces = detector.current.detectForVideo(v, performance.now()).detections;
          const n = faces.length;
          const bounds = faces[0]?.boundingBox;
          if (n === 1 && bounds) {
            const x = (bounds.originX + bounds.width / 2) / v.videoWidth;
            const y = (bounds.originY + bounds.height / 2) / v.videoHeight;
            if (
              Math.abs(x - 0.5) > 0.28 ||
              Math.abs(y - 0.5) > 0.31 ||
              bounds.width / v.videoWidth < 0.15 ||
              (faces[0].categories?.[0]?.score ?? 1) < 0.65
            )
              hint = 'Face unclear. Move closer, centre your face and improve lighting.';
            else if (lastCenter && Math.hypot(x - lastCenter.x, y - lastCenter.y) > 0.17)
              hint = 'Large movement detected. Keep your face centred.';
            lastCenter = { x, y };
          } else lastCenter = null;
          issue =
            n === 1
              ? hint.startsWith('Face unclear')
                ? 'FACE_MISSING'
                : ''
              : n
                ? 'MULTIPLE_FACES'
                : 'FACE_MISSING';
        } catch {
          issue = 'CAMERA_OFF';
        }
      }
      if (!issue) {
        frames++;
        badSince = 0;
        reported = false;
        if (hint && active) chime();
        setCamera(hint || 'One face in view');
        if (frames >= 2) setReady(true);
        return;
      }
      frames = 0;
      if (!badSince) badSince = Date.now();
      if (active && Date.now() - badSince > 1200) chime();
      setCamera(hint || descriptions[issue]);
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
      try {
        audio.current ??= new AudioContext();
        audio.current.resume().catch(() => {});
      } catch {
        /* Visual alerts remain available. */
      }
      if (!document.fullscreenElement) await box.current.requestFullscreen();
      askLeave(false);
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
      if (!live.current) return;
      askLeave(true);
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
      obj.addEventListener(event, fn, {
        capture: true,
        signal: controller.signal,
      });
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
  async function submitAndExit() {
    wait(true);
    fail('');
    try {
      await queue.current;
      if (!live.current) return;
      await api.post(root + '/complete');
      end('Assessment submitted');
    } catch (e) {
      fail(e.message || 'Could not confirm submission. Try again.');
    } finally {
      wait(false);
    }
  }
  const locked = active && (leaving || !ready || !full || blocked);
  return (
    <div className="examGuard stack" ref={box}>
      {leaving && active && (
        <section role="alertdialog" aria-labelledby="exit-title" className="exitCheck panel stack">
          <h2 id="exit-title">Submit and leave this assessment?</h2>
          <p>The timer continues. Only submitted solutions count. Leaving ends this attempt.</p>
          <button className="primary" disabled={busy} onClick={submitAndExit}>
            Yes, submit and leave
          </button>
          <button className="secondary" disabled={busy || blocked} onClick={enter}>
            No, return to assessment
          </button>
          {blocked && <button onClick={onDone}>Check assessment status</button>}
        </section>
      )}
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
            Movement or unclear video may trigger a sound. Leaving fullscreen pauses editing and
            asks whether to submit. The timer continues. Contact your trainer before starting if you
            need an alternative.
          </p>
        </section>
      )}
      {!closed && (
        <div className="panel row guardBar" style={leaving ? { display: 'none' } : undefined}>
          <video ref={video} muted playsInline aria-label="Local camera preview" />
          <span
            className={camera === 'One face in view' ? 'tone PRESENT' : 'tone LATE'}
            aria-live="polite"
          >
            {camera}
          </span>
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
          {active && !blocked && (
            <button className="secondary" disabled={busy} onClick={() => askLeave(true)}>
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
      {locked && !leaving && (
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
