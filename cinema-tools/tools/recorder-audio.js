(() => {
  if (window.parent !== window || !window.AudioContext || window.__cinemaRecordAudio) return;
  const taps = new WeakMap();
  const realms = new WeakSet();
  const open = new Set();
  const routed = new WeakSet();
  const NativeAudioContext = window.AudioContext;
  const nativeConnect = window.AudioNode.prototype.connect;
  let run = null;

  // Keep the original destination at unity. A silent Worklet output keeps its
  // pull graph alive without adding a second audible path.
  const processor = `
    class RecorderTap extends AudioWorkletProcessor {
      constructor() {
        super();
        this.size = 1024;
        this.samples = new Float32Array(this.size * 2);
        this.used = 0;
        this.packets = 0;
        this.frames = 0;
        this.ended = false;
        this.port.onmessage = () => {
          this.ended = true;
          this.flush();
          this.port.postMessage({flushed: true, packets: this.packets, frames: this.frames});
        };
      }
      flush() {
        if (!this.used) return;
        const samples = this.samples.slice(0, this.used * 2);
        this.frames += this.used;
        this.port.postMessage({packet: this.packets++, frame: this.first, samples}, [samples.buffer]);
        this.used = 0;
      }
      process(inputs, outputs) {
        if (this.ended) return false;
        // A disconnected input between short effects is a silent render quantum.
        // The default zeroed output supplies its real length, including variable blocks.
        const [left = outputs[0][0], right = left] = inputs[0];
        // Do not join noncontiguous render quanta in one PCM packet.
        if (this.used && currentFrame !== this.first + this.used) this.flush();
        if (!this.used) this.first = currentFrame;
        for (let i = 0; i < left.length; i++) {
          this.samples[this.used * 2] = left[i];
          this.samples[this.used * 2 + 1] = right[i];
          if (++this.used === this.size) {
            this.flush();
            this.first = currentFrame + i + 1;
          }
        }
        return true;
      }
    }
    registerProcessor("cinema-recorder", RecorderTap);
  `;

  const now = () => performance.timeOrigin + performance.now();

  function loadProcessor(context) {
    const url = URL.createObjectURL(new Blob([processor], {type: "text/javascript"}));
    return context.audioWorklet.addModule(url).finally(() => URL.revokeObjectURL(url));
  }

  async function warmOutput(capture) {
    const started = now();
    try {
      // This silent sink uses the original graph methods and never creates a tap.
      // Keep it running so the output device clock is already active at Run.
      const context = capture.warmContext = new NativeAudioContext();
      // Move the switch to the worklet thread into preroll, before media starts.
      capture.warmModule = loadProcessor(context);
      await capture.warmModule;
      const silence = context.createConstantSource();
      silence.offset.value = 0;
      nativeConnect.call(silence, context.destination);
      silence.start();
      let resumeError, firstClock;
      context.resume().catch(error => { resumeError = error; });
      while (!capture.stopped && now() - started < 500) {
        if (resumeError) throw resumeError;
        const stamp = context.getOutputTimestamp();
        if (context.state === 'running' && stamp.contextTime > 0 && stamp.performanceTime > 0) {
          firstClock ??= stamp.contextTime;
          if (stamp.contextTime - firstClock >= .05) {
            capture.preroll = {state: 'ready', elapsedMs: now() - started};
            return;
          }
        }
        await new Promise(resolve => setTimeout(resolve, 8));
      }
      throw new Error('The silent output clock did not advance during recorder warmup.');
    } catch (error) {
      capture.preroll = {state: 'failed', elapsedMs: now() - started, error: String(error)};
      capture.warmContext?.close().catch(() => {});
      capture.warmContext = null;
    }
  }

  function clock(tap, track) {
    const context = tap.context;
    if (context.state !== "running") return;
    const stamp = context.getOutputTimestamp();
    if (stamp.performanceTime > 0 && stamp.contextTime > 0) {
      const previous = track.clock.at(-1);
      if (!previous || stamp.contextTime > previous[0]) {
        track.clock.push([stamp.contextTime, tap.performance.timeOrigin + stamp.performanceTime]);
      }
    }
  }

  function stopTrack(tap, track) {
    if (!track.node) return;
    try { tap.disconnect.call(tap.bus, track.node); } catch {}
    tap.disconnect.call(track.node);
    track.node.port.close();
    track.node = null;
  }

  function attach(tap, capture) {
    const context = tap.context;
    if (capture.stopped || capture.tracks.some(track => track.tap === tap)) return;
    const track = {
      tap, sampleRate: context.sampleRate, requestedAt: now(),
      chunks: [], frames: 0, clock: [], errors: []
    };
    capture.tracks.push(track);
    if (!context.audioWorklet) {
      track.errors.push("AudioWorklet is unavailable on the viewer origin.");
      return;
    }
    tap.module ||= context === capture.warmContext && capture.warmModule || loadProcessor(context);
    tap.module.then(() => {
      if (capture.stopped || context.state === "closed") {
        track.errors.push("AudioContext closed before the recording tap could start.");
        return;
      }
      track.node = new tap.WorkletNode(context, "cinema-recorder", {
        numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2],
        channelCount: 2, channelCountMode: "explicit", channelInterpretation: "speakers"
      });
      track.activatedAt = now();
      track.node.onprocessorerror = () => track.errors.push("AudioWorklet processor failed.");
      track.node.port.onmessage = ({data}) => {
        if (data.flushed) {
          track.flushed?.(data);
          return;
        }
        if (track.frames >= context.sampleRate * 240) {
          if (!track.capped) track.errors.push("Exceeded the 240-second PCM capture limit.");
          track.capped = true;
          return;
        }
        if (data.packet !== track.chunks.length && !track.sequenceError) {
          track.sequenceError = true;
          track.errors.push('PCM worklet packet sequence skipped or repeated a packet.');
        }
        track.firstReceivedAt ??= now();
        track.chunks.push(data);
        track.frames += data.samples.length / 2;
      };
      tap.connect.call(tap.bus, track.node);
      tap.connect.call(track.node, context.destination);
      clock(tap, track);
    }).catch(error => track.errors.push(String(error)));
  }

  function instrument(realm) {
    const node = realm.AudioNode?.prototype;
    const Context = realm.AudioContext;
    const WorkletNode = realm.AudioWorkletNode;
    if (!node || !Context || realms.has(node)) return;
    realms.add(node);
    const connect = node.connect;
    const disconnect = node.disconnect;
    function prepareTap(context, monitorOnly=false) {
      let tap = taps.get(context);
      if (!tap) {
        const bus = context.createGain();
        if (!monitorOnly) connect.call(bus, context.destination);
        // Output timestamps belong to the window that created the AudioContext.
        // The warm sink is created in the top page, even for iframe media.
        const ownerClock = context === run?.warmContext ? window.performance : realm.performance;
        tap = {context, bus, connect, disconnect, WorkletNode, performance: ownerClock};
        taps.set(context, tap);
        open.add(tap);
        context.addEventListener("statechange", () => {
          const track = run?.tracks.find(track => track.tap === tap);
          if (track) {
            clock(tap, track);
            if (context.state === "closed") track.closedAt = now();
          }
          if (context.state === "closed") open.delete(tap);
        });
        if (run) attach(tap, run);
      }
      return tap;
    }

    // An HTML media element may play directly, bypassing the show's Web Audio
    // graph. Observe its audio track without rerouting or replaying the element.
    const createSource = Context.prototype.createMediaElementSource;
    Context.prototype.createMediaElementSource = function(element) {
      const source = createSource.call(this, element);
      routed.add(element);
      return source;
    };
    const media = realm.HTMLMediaElement.prototype;
    const play = media.play;
    media.play = function(...args) {
      const capture = run, element = this;
      if (capture && !capture.stopped && !routed.has(element) && !capture.observed.has(element)) {
        capture.observed.add(element);
        const observe = () => {
          if (capture.stopped || routed.has(element) || !element.currentSrc) return;
          const url = new URL(element.currentSrc, realm.location.href);
          if (url.origin !== location.origin || !element.captureStream) return;
          try {
            const stream = element.captureStream();
            const audio = stream.getAudioTracks();
            for (const video of stream.getVideoTracks()) video.stop();
            if (!audio.length) return;
            const context = capture.warmContext?.state === 'running'
              ? capture.warmContext : (capture.mediaContext ||= new Context());
            const tap = prepareTap(context, true);
            const source = context.createMediaStreamSource(new MediaStream(audio));
            const volume = context.createGain();
            const update = () => { volume.gain.value = element.muted ? 0 : element.volume; };
            update();
            element.addEventListener('volumechange', update);
            source.connect(volume).connect(tap.bus);
            capture.mediaPaths.push(url.protocol === 'blob:' && element.dataset.platePath
              ? element.dataset.platePath : url.pathname);
            capture.cleanup.push(() => {
              element.removeEventListener('volumechange', update);
              source.disconnect(); volume.disconnect();
              for (const track of audio) track.stop();
            });
            context.resume().catch(error => capture.mediaErrors.push(String(error)));
          } catch (error) { capture.mediaErrors.push(String(error)); }
        };
        element.addEventListener('playing', observe, {once:true});
        capture.cleanup.push(() => element.removeEventListener('playing', observe));
      }
      return play.apply(this,args);
    };

    // Arm as soon as the event creates a context. A short effect can begin in
    // the same render quantum as its first connection to the destination.
    realm.AudioContext = new Proxy(Context, {
      construct(target, args, newTarget) {
        const context = Reflect.construct(target, args, newTarget);
        if (run && !run.stopped) prepareTap(context);
        return context;
      }
    });
    node.connect = function(destination, ...ports) {
      const context = this.context;
      if (!(context instanceof Context) || destination !== context.destination)
        return connect.call(this, destination, ...ports);
      connect.call(this, prepareTap(context).bus, ...ports);
      return destination;
    };

    node.disconnect = function(...args) {
      const tap = taps.get(this.context);
      if (tap && args[0] === this.context.destination) args[0] = tap.bus;
      return disconnect.apply(this, args);
    };
  }

  function discover(realm) {
    try {
      instrument(realm);
      for (const frame of realm.document.querySelectorAll("iframe")) discover(frame.contentWindow);
    } catch {
      // Cross-origin frames never contribute audio to the private capture.
    }
  }

  instrument(window);

  function bytes64(samples) {
    const bytes = new Uint8Array(samples.buffer, samples.byteOffset, samples.byteLength);
    const parts = [];
    for (let i = 0; i < bytes.length; i += 8192) {
      parts.push(String.fromCharCode(...bytes.subarray(i, i + 8192)));
    }
    return btoa(parts.join(""));
  }

  window.__cinemaRecordAudio = {
    async begin() {
      if (run) throw new Error("A recording is already active on this viewer.");
      const capture = run = {tracks: [], stopped: false, observed:new WeakSet(), cleanup:[], mediaPaths:[], mediaErrors:[]};
      await warmOutput(capture);
      const startMs = now();
      // Observe viewer scheduling independently of CDP, which only emits changed frames.
      capture.viewerGaps = [];
      let last = startMs;
      function tick() {
        if (capture.stopped) return;
        const at = now();
        if (at - last > 100) capture.viewerGaps.push({atMs:last, durationMs:at-last});
        last = at;
        capture.raf = requestAnimationFrame(tick);
      }
      capture.raf = requestAnimationFrame(tick);
      discover(window);
      for (const tap of open) attach(tap, run);
      run.timer = setInterval(() => {
        discover(window);
        for (const track of run.tracks) clock(track.tap, track);
      }, 50);
      return startMs;
    },
    async end() {
      const capture = run;
      const endMs = now();
      capture.stopped = true;
      clearInterval(capture.timer);
      cancelAnimationFrame(capture.raf);
      await Promise.all(capture.tracks.map(async track => {
        clock(track.tap, track);
        if (!track.node || track.tap.context.state === 'closed') {
          track.flushState = track.tap.context.state === 'closed' ? 'closed' : 'not-started';
          stopTrack(track.tap, track);
          return;
        }
        const receipt = await new Promise(resolve => {
          const timeout = setTimeout(() => resolve(null), 500);
          track.flushed = data => {
            clearTimeout(timeout);
            resolve(data);
          };
          track.node.port.postMessage("flush");
        });
        track.flushed = undefined;
        if (receipt) {
          track.flushState = 'acked';
          if (receipt.packets !== track.chunks.length || receipt.frames !== track.frames) {
            track.errors.push('PCM worklet flush counts differ from the packets received.');
          }
        } else if (track.tap.context.state === 'closed') {
          track.flushState = 'closed';
        } else {
          track.flushState = 'timed-out';
          track.errors.push('PCM worklet did not acknowledge the final flush.');
        }
        stopTrack(track.tap, track);
      }));
      return {
        endMs, preroll: capture.preroll, viewerGaps:capture.viewerGaps, mediaPaths:capture.mediaPaths, mediaErrors:capture.mediaErrors,
        tracks: capture.tracks.map(({sampleRate, frames, requestedAt, activatedAt, firstReceivedAt, closedAt, chunks, clock, errors, flushState}) =>
          ({sampleRate, frames, requestedAt, activatedAt, firstReceivedAt, closedAt, chunks: chunks.length, clock, errors, flushState}))
      };
    },
    read(track, start, count) {
      return run.tracks[track].chunks.slice(start, start + count)
        .map(({packet, frame, samples}) => ({packet, frame, pcm: bytes64(samples)}));
    },
    clear() {
      if (!run) return;
      run.stopped = true;
      clearInterval(run.timer);
      cancelAnimationFrame(run.raf);
      for (const track of run.tracks) stopTrack(track.tap, track);
      for (const cleanup of run.cleanup) cleanup();
      run.mediaContext?.close().catch(()=>{});
      run.warmContext?.close().catch(()=>{});
      run = null;
    }
  };
})();
