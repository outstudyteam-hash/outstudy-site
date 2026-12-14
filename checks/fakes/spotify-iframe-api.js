// Test double for Spotify's iFrame API (https://developer.spotify.com/documentation/embeds/references/iframe-api).
// Same methods and events as the real one, so the checks can run without reaching Spotify.
(() => {
  window.__sp = { calls: [], uri: "" };
  const TRACK = "spotify:track:4uLU6hMCjMI75M1A2tKUQC";
  const api = { createController(el, opts, cb) {
    const f = document.createElement("iframe"); f.title = "Spotify (test double)"; f.style.height = (opts.height || 152) + "px"; f.style.background = "#1ED760"; el.replaceWith(f);
    const L = {}; let paused = true; window.__sp.uri = opts.uri;
    const emit = (n, data) => (L[n] || []).forEach(fn => fn({ data }));
    const state = () => ({ isPaused: paused, isBuffering: false, duration: window.__sp.duration || 180000, position: 0, playingURI: TRACK });
    const c = {
      addListener(n, fn) { (L[n] = L[n] || []).push(fn); if (n === "ready") setTimeout(() => fn({}), 5); },
      play() { paused = false; window.__sp.calls.push("play"); emit("playback_update", state()); },
      resume() { this.play(); },
      pause() { paused = true; window.__sp.calls.push("pause"); emit("playback_update", state()); },
      togglePlay() { paused ? this.play() : this.pause(); },
      loadUri(u) { window.__sp.uri = u; }, loadEntity(u) { window.__sp.uri = u; },
      destroy() { window.__sp.calls.push("destroy"); f.remove(); }
    };
    window.__sp.ctrl = c; cb(c);
  } };
  setTimeout(() => window.onSpotifyIframeApiReady(api), 0);
})();
