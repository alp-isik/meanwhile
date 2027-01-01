// The one place that decides how a stream (HLS) plays. Chrome, Edge and Safari do it by themselves. Firefox gets the parts of the video
// from a package (hls.js), and that loads with the first such video, so nobody else pays for it.
const HLS = "application/vnd.apple.mpegurl";
// The most common kind of the parts, H.264.
const PARTS = 'video/mp4; codecs="avc1.42E01E"';
// A live video never goes back, so what has played leaves the memory soon.
const KEEP_PLAYED_S = 10;

const canPlayAlone = (video) => video.canPlayType(HLS) !== "";
const canPlayParts = () => globalThis.MediaSource?.isTypeSupported(PARTS) ?? false;

export const canPlayStreams = () => canPlayAlone(document.createElement("video")) || canPlayParts();

// Plays the stream of this address in the video. onBroken: the package gave up. What the video itself finds broken, it tells with its
// "error" event, either way. Gives a function that stops it, and then nothing loads any more.
export function playStream(video, address, onBroken) {
  let isStopped = false;
  let player;

  // A stop meanwhile is no error.
  const play = () => video.play().catch(() => {});

  async function playParts() {
    const { default: Hls } = await import("hls.js/light");
    if (isStopped) {
      return;
    }
    player = new Hls({ backBufferLength: KEEP_PLAYED_S });
    player.on(Hls.Events.MANIFEST_PARSED, play);
    player.on(Hls.Events.ERROR, (_, { fatal }) => fatal && onBroken());
    player.loadSource(address);
    player.attachMedia(video);
  }

  if (canPlayAlone(video)) {
    video.src = address;
    play();
  } else {
    playParts().catch(() => !isStopped && onBroken());
  }

  return () => {
    isStopped = true;
    player?.destroy();
    video.removeAttribute("src");
    video.load();
  };
}
