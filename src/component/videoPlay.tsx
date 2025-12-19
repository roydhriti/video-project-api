import Hls from 'hls.js';
import type { Level } from 'hls.js';
import { useEffect, useRef, useState } from 'react';


interface Props {
  videoUrl: string;
  thumbnail?: string;
  baseUrl: string;
}



const VideoPlayer = ({ videoUrl, thumbnail, baseUrl }: Props) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [hls, setHls] = useState<Hls | null>(null);
  const [levels, setLevels] = useState<Level[]>([]);
  const [currentLevel, setCurrentLevel] = useState<number>(-1); // -1 = Auto
  const [showSettings, setShowSettings] = useState(false);

  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [volume, setVolume] = useState(1);
  const [showVolume, setShowVolume] = useState(false);
  const [speed, setSpeed] = useState(1);

  /* ---------------- INIT HLS ---------------- */
  useEffect(() => {
    if (!videoRef.current) return;
    const src = `${baseUrl}/${videoUrl}`;

    if (Hls.isSupported()) {
      const hlsInstance = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
      });

      hlsInstance.loadSource(src);
      hlsInstance.attachMedia(videoRef.current);

      hlsInstance.on(Hls.Events.MANIFEST_PARSED, () => {
        setLevels(hlsInstance.levels);
      });

      setHls(hlsInstance);

      return () => {
        hlsInstance.destroy();
      };
    } else if (videoRef.current.canPlayType('application/vnd.apple.mpegurl')) {
      videoRef.current.src = src;
    }
  }, [videoUrl, baseUrl]);

  /* ---------------- PLAY / PAUSE ---------------- */
  const togglePlay = () => {
    if (!videoRef.current) return;

    if (videoRef.current.paused) {
      videoRef.current.play();
      setPlaying(true);
    } else {
      videoRef.current.pause();
      setPlaying(false);
    }
  };

  /* ---------------- CHANGE QUALITY ---------------- */
  const changeQuality = (levelIndex: number) => {
    if (!hls || !videoRef.current) return;
    hls.currentLevel = levelIndex;
    setCurrentLevel(levelIndex);
    setShowSettings(false);
  };

  /* ---------------- TIME UPDATE ---------------- */
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const updateTime = () => setCurrentTime(video.currentTime);

    video.addEventListener('timeupdate', updateTime);
    video.addEventListener('loadedmetadata', () => setDuration(video.duration));

    return () => {
      video.removeEventListener('timeupdate', updateTime);
    };
  }, []);

  /* ---------------- FULLSCREEN ---------------- */
  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  };

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handler);
    return () => document.removeEventListener('fullscreenchange', handler);
  }, []);

  /* ---------------- UTILS ---------------- */
  const formatTime = (t: number) => {
    if (!t || isNaN(t)) return '0:00';
    const m = Math.floor(t / 60);
    const s = Math.floor(t % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const iconBtn: React.CSSProperties = {
    background: 'transparent',
    border: 'none',
    color: '#fff',
    fontSize: 16,
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
  };

  return (
    <div
      ref={containerRef}
      style={{
        width: isFullscreen ? '100vw' : 600,
        height: isFullscreen ? '100vh' : 'auto',
        position: 'relative',
        background: '#000',
        color: '#fff',
      }}
    >
      {/* VIDEO */}
      <video
        ref={videoRef}
        poster={thumbnail ? `${baseUrl}/${thumbnail}` : undefined}
        style={{ width: '100%', height: isFullscreen ? '100%' : 'auto' }}
        preload="metadata"
      />

      {/* CONTROLS BAR */}
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          width: '100%',
          background: 'rgba(0,0,0,0.75)',
          padding: '8px',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
        }}
      >
        {/* PLAY */}
        <button onClick={togglePlay} style={iconBtn}>
          {playing ? '⏸' : '▶️'}
        </button>

        {/* TIME */}
        <span style={{ fontSize: 12 }}>
          {formatTime(currentTime)} / {formatTime(duration)}
        </span>

        {/* SEEK */}
        <input
          type="range"
          min={0}
          max={duration || 0}
          value={currentTime}
          onChange={(e) => {
            if (videoRef.current)
              videoRef.current.currentTime = Number(e.target.value);
          }}
          style={{ flex: 1 }}
        />

        {/* VOLUME */}
        <button onClick={() => setShowVolume((prev) => !prev)}>🔊</button>
        {showVolume && (
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={(e) => {
              const v = Number(e.target.value);
              setVolume(v);
              if (videoRef.current) videoRef.current.volume = v;
            }}
          />
        )}

        {/* SETTINGS */}
        <button onClick={() => setShowSettings((s) => !s)} style={iconBtn}>
          ⚙️
        </button>

        {/* FULLSCREEN */}
        <button onClick={toggleFullscreen} style={iconBtn}>
          {isFullscreen ? '🡼' : '⛶'}
        </button>
      </div>

      {/* SETTINGS MENU */}
      {showSettings && (
        <div
          style={{
            position: 'absolute',
            bottom: 60,
            right: 10,
            background: '#1f1f1f',
            borderRadius: 6,
            padding: 10,
            minWidth: 120,
          }}
        >
          {/* SPEED */}
          <div style={{ marginBottom: 10 }}>
            <div style={{ fontSize: 12, opacity: 0.7, marginBottom: 4 }}>
              Playback speed
            </div>
            <select
              value={speed}
              onChange={(e) => {
                const s = Number(e.target.value);
                setSpeed(s);
                if (videoRef.current) videoRef.current.playbackRate = s;
              }}
              style={{
                width: '100%',
                padding: '6px',
                background: '#2a2a2a',
                color: '#fff',
                border: '1px solid #444',
                borderRadius: 4,
                outline: 'none',
                cursor: 'pointer',
              }}
            >
              <option value={0.5}>0.5x</option>
              <option value={1}>1x (Normal)</option>
              <option value={1.5}>1.5x</option>
              <option value={2}>2x</option>
            </select>
          </div>

          {/* QUALITY */}
          <div>
            <div style={{ fontSize: 12, opacity: 0.7, marginBottom: 4 }}>
              Quality
            </div>
            <select
              value={currentLevel}
              onChange={(e) => changeQuality(Number(e.target.value))}
              style={{
                width: '100%',
                padding: '6px',
                background: '#2a2a2a',
                color: '#fff',
                border: '1px solid #444',
                borderRadius: 4,
                outline: 'none',
                cursor: 'pointer',
              }}
            >
              <option value={-1}>Auto</option>
              {levels.map((level, index) => (
                <option key={index} value={index}>
                  {level.height}p
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
    </div>
  );
};

export default VideoPlayer;





// const VideoPlayer = ({ videoUrl, thumbnail, baseUrl }: Props) => {
//   const videoRef = useRef<HTMLVideoElement>(null);

//   useEffect(() => {
//     if (!videoRef.current) return;

//     let hls: Hls | null = null;
//     const src = `${baseUrl}/${videoUrl}`;

//     if (Hls.isSupported()) {
//       hls = new Hls({
//         enableWorker: true,
//         lowLatencyMode: true,
//       });
//       hls.loadSource(src);
//       hls.attachMedia(videoRef.current);
//     } else if (videoRef.current.canPlayType('application/vnd.apple.mpegurl')) {
//       // Safari (native HLS)
//       videoRef.current.src = src;
//     }

//     return () => {
//       if (hls) {
//         hls.destroy(); // VERY IMPORTANT
//       }
//     };
//   }, [videoUrl, baseUrl]);

//   return (
//     <video
//       ref={videoRef}
//       controls
//       poster={thumbnail ? `${baseUrl}/${thumbnail}` : undefined}
//       style={{ width: '100%', maxHeight: 500 }}
//       preload="metadata"
//     />
//   );
// };

// export default VideoPlayer;


