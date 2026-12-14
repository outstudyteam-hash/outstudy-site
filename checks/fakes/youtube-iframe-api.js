// Test double for the YouTube IFrame Player API, with the methods Outstudy uses.
(() => {
  window.__yt = { calls: [] };
  window.YT = { PlayerState: { PLAYING: 1, PAUSED: 2 }, Player: function (el, o) {
    const f = document.createElement("iframe"); f.title = "YouTube (test double)"; f.width = o.width; f.height = o.height; el.replaceWith(f);
    window.__yt.opts = o;
    this.playVideo = () => { window.__yt.calls.push("play"); o.events.onStateChange({ data: 1 }); };
    this.pauseVideo = () => { window.__yt.calls.push("pause"); o.events.onStateChange({ data: 2 }); };
    this.getVideoData = () => ({ video_id: "jfKfPfyJRdk", title: "lofi hip hop radio", author: "Lofi Girl" });
    this.destroy = () => f.remove();
    setTimeout(() => o.events.onReady({ target: this }), 5);
  } };
  setTimeout(() => window.onYouTubeIframeAPIReady && window.onYouTubeIframeAPIReady(), 0);
})();
