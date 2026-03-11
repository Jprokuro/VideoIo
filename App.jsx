import { useState, useEffect, useRef, useCallback } from "react";
import {
  Play, Pause, Heart, Eye, Search, Plus, LogOut, User, Shield,
  Home, TrendingUp, Lock, ChevronRight, CheckCircle, Video,
  Youtube, Globe, HardDrive, Tv, Film, AlertTriangle, X,
  Sparkles, Crown, Clock, MoreVertical, Share2, Trash2,
  ExternalLink, Volume2, VolumeX, Maximize2, RotateCcw,
  Flag, Bookmark, Github, Zap, RefreshCw, Users
} from "lucide-react";

/* ══════════════════════════════════════════
   CONSTANTS — hidden from casual inspection
══════════════════════════════════════════ */
const _K = ["vh","v12"].join("_");
const VID_KEY   = _K + "_vid";
const LIKE_KEY  = _K + "_lk";
const USER_KEY  = _K + "_usr";
const USERS_KEY = _K + "_urs";
const ADMIN     = atob("SnBybzk1");            // "Jpro95" obfuscated
const VEXT      = /\.(mp4|webm|mov|ogg|ogv|m4v|avi|flv|mkv|3gp)(\?.*)?$/i;

/* ══════════════════════════════════════════
   SECURITY LAYER
══════════════════════════════════════════ */
const _sec = (() => {
  let _done = false;
  return () => {
    if (_done) return; _done = true;
    document.addEventListener("contextmenu", e => e.preventDefault(), true);
    document.addEventListener("keydown", e => {
      const bad = e.key === "F12"
        || (e.ctrlKey && e.shiftKey && ["I","J","C","U","K"].includes(e.key.toUpperCase()))
        || (e.ctrlKey && ["U","S"].includes(e.key.toUpperCase()));
      if (bad) { e.preventDefault(); e.stopPropagation(); }
    }, true);
    document.addEventListener("dragstart", e => {
      if (e.target.tagName === "VIDEO") e.preventDefault();
    });
    const s = document.createElement("style");
    s.textContent = `
      *{-webkit-user-select:none!important;user-select:none!important;}
      input,textarea{-webkit-user-select:text!important;user-select:text!important;}
      video::-webkit-media-controls,video::-webkit-media-controls-enclosure{display:none!important;}
      video{pointer-events:none!important;}
    `;
    document.head.appendChild(s);
  };
})();

/* ══════════════════════════════════════════
   URL OBFUSCATION — no raw URLs in storage
══════════════════════════════════════════ */
const enc = s => {
  try { return btoa(encodeURIComponent(s).replace(/%([0-9A-F]{2})/g, (_, p) => String.fromCharCode(parseInt(p, 16)))); }
  catch { return s; }
};
const dec = s => {
  try { return decodeURIComponent(Array.from(atob(s), c => "%" + c.charCodeAt(0).toString(16).padStart(2, "0")).join("")); }
  catch { return s; }
};

/* ══════════════════════════════════════════
   STORAGE WRAPPER
══════════════════════════════════════════ */
const store = {
  async get(k, sh = false) {
    try { const r = await window.storage.get(k, sh); return r?.value ? JSON.parse(r.value) : null; } catch { return null; }
  },
  async set(k, v, sh = false) {
    try { await window.storage.set(k, JSON.stringify(v), sh); } catch {}
  },
};

const packVids   = vs => vs.map(({ url, ...r }) => ({ ...r, _x: enc(url) }));
const unpackVids = vs => vs.map(({ _x, url, ...r }) => ({ ...r, url: _x ? dec(_x) : (url || "") }));

/* ══════════════════════════════════════════
   THEME & HELPERS
══════════════════════════════════════════ */
const C = {
  bg:"#FAF8FF", card:"#FFFFFF",
  purple:"#8B5CF6", purple2:"#7C3AED",
  purpleL:"#F3F0FF", purpleM:"#DDD6FE",
  pink:"#EC4899", pinkL:"#FDF2F8", pinkM:"#FBCFE8",
  text:"#1E1B4B", sub:"#94A3B8", border:"#EDE9FF",
  gold:"#F59E0B", goldL:"#FFFBEB", goldM:"#FDE68A",
  error:"#F87171", success:"#34D399",
  s1:"rgba(139,92,246,0.08)", s2:"rgba(139,92,246,0.16)",
};

const ago = ts => {
  const m = Math.floor((Date.now() - ts) / 60000);
  if (m < 1) return "এইমাত্র";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
};

const detectType = url => {
  const u = url.toLowerCase().trim();
  if (u.includes("youtube.com") || u.includes("youtu.be")) return "youtube";
  if (u.includes("drive.google.com")) return "gdrive";
  if (u.includes("vimeo.com")) return "vimeo";
  if (u.includes("dailymotion.com")) return "dailymotion";
  return "direct";
};

const getEmbed = (url, type) => {
  const u = url.trim();
  if (type === "youtube") {
    let id = "";
    if (u.includes("youtu.be/")) id = u.split("youtu.be/")[1]?.split("?")[0] || "";
    else if (u.includes("/shorts/")) id = u.split("/shorts/")[1]?.split("?")[0] || "";
    else { const m = u.match(/[?&]v=([^&]+)/); id = m?.[1] || ""; }
    return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1&playsinline=1`;
  }
  if (type === "gdrive") { const m = u.match(/\/d\/([a-zA-Z0-9_-]+)/); return `https://drive.google.com/file/d/${m?.[1] || ""}/preview`; }
  if (type === "vimeo") { const m = u.match(/vimeo\.com\/(\d+)/); return `https://player.vimeo.com/video/${m?.[1] || ""}?autoplay=1`; }
  if (type === "dailymotion") { const m = u.match(/video\/([a-zA-Z0-9]+)/); return `https://www.dailymotion.com/embed/video/${m?.[1] || ""}?autoplay=1`; }
  return url;
};

const getYtThumb = url => {
  let id = "";
  if (url.includes("youtu.be/")) id = url.split("youtu.be/")[1]?.split("?")[0] || "";
  else if (url.includes("/shorts/")) id = url.split("/shorts/")[1]?.split("?")[0] || "";
  else { const m = url.match(/[?&]v=([^&]+)/); id = m?.[1] || ""; }
  return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : "";
};

/* ══════════════════════════════════════════
   SEED VIDEOS
══════════════════════════════════════════ */
const SEEDS = [
  { id: "s1", title: "Big Buck Bunny", desc: "Classic open-source animated film.",
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
    author: ADMIN, ts: Date.now() - 3600000 * 72, likes: 57, views: 389 },
  { id: "s2", title: "Elephants Dream", desc: "First Blender open movie project.",
    url: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
    author: ADMIN, ts: Date.now() - 3600000 * 24, likes: 31, views: 204 },
];

/* ══════════════════════════════════════════
   UI COMPONENTS
══════════════════════════════════════════ */

function Sheet({ open, onClose, children }) {
  if (!open) return null;
  return (
    <div onClick={onClose} style={{ position:"fixed", inset:0, zIndex:300, background:"rgba(15,10,40,.38)", backdropFilter:"blur(12px)", display:"flex", alignItems:"flex-end", justifyContent:"center" }}>
      <div onClick={e => e.stopPropagation()} style={{ width:"100%", maxWidth:520, background:C.card, borderRadius:"32px 32px 0 0", padding:"8px 0 0", maxHeight:"92vh", overflowY:"auto", boxShadow:"0 -20px 60px rgba(139,92,246,.18)", animation:"sheetUp .28s cubic-bezier(.34,1.4,.64,1)" }}>
        <div style={{ width:36, height:4, background:C.purpleM, borderRadius:99, margin:"0 auto 18px" }}/>
        <div style={{ padding:"0 20px 44px" }}>{children}</div>
      </div>
    </div>
  );
}

function TypeBadge({ url }) {
  const t = detectType(url);
  const mp = {
    youtube:    { icon:<Youtube size={9}/>,    label:"YouTube", bg:"#FEF2F2", color:"#EF4444" },
    gdrive:     { icon:<HardDrive size={9}/>,  label:"Drive",   bg:"#EFF6FF", color:"#3B82F6" },
    vimeo:      { icon:<Tv size={9}/>,         label:"Vimeo",   bg:"#F0FDF4", color:"#22C55E" },
    dailymotion:{ icon:<Film size={9}/>,       label:"DM",      bg:"#FFF7ED", color:"#F97316" },
    direct:     { icon:<Video size={9}/>,      label:"Video",   bg:C.purpleL, color:C.purple  },
  };
  const b = mp[t] || mp.direct;
  return <span style={{ display:"inline-flex", alignItems:"center", gap:3, background:b.bg, color:b.color, fontSize:10, fontWeight:800, padding:"3px 7px", borderRadius:99 }}>{b.icon}{b.label}</span>;
}

/* ══════════════════════════════════
   SOFT YOUTUBE PLAYER
══════════════════════════════════ */
function YoutubePlayer({ url }) {
  const [active, setActive] = useState(false);
  const [hov,    setHov]    = useState(false);
  const [imgOk,  setImgOk]  = useState(true);
  const thumb = getYtThumb(url);

  if (active) return (
    <div style={{ position:"relative", paddingBottom:"56.25%", background:"#0c0c14" }}>
      <iframe src={getEmbed(url,"youtube")}
        style={{ position:"absolute", inset:0, width:"100%", height:"100%", border:"none" }}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        allowFullScreen/>
    </div>
  );

  return (
    <div
      onMouseEnter={()=>setHov(true)}
      onMouseLeave={()=>setHov(false)}
      onClick={() => setActive(true)}
      style={{
        position:"relative", cursor:"pointer",
        overflow:"hidden", aspectRatio:"16/9", minHeight:190,
        background:"linear-gradient(160deg,#1a1030 0%,#0e0820 100%)",
        transition:"transform .35s cubic-bezier(.25,.46,.45,.94)",
        transform: hov ? "scale(1.008)" : "scale(1)",
      }}>

      {/* soft blurred bg wash */}
      {thumb && imgOk && (
        <img src={thumb} alt="" onError={()=>setImgOk(false)}
          style={{
            position:"absolute", inset:"-12%", width:"124%", height:"124%",
            objectFit:"cover", pointerEvents:"none",
            filter:"blur(32px) brightness(.22) saturate(1.6)",
          }}/>
      )}

      {/* main thumbnail — soft fade in */}
      {thumb && imgOk
        ? <img src={thumb} alt="" onError={()=>setImgOk(false)}
            style={{
              position:"absolute", inset:0, width:"100%", height:"100%",
              objectFit:"cover", display:"block",
              opacity: hov ? 0.92 : 0.72,
              transform: hov ? "scale(1.035)" : "scale(1)",
              transition:"transform .8s cubic-bezier(.25,.46,.45,.94), opacity .5s ease",
            }}/>
        : <div style={{
            position:"absolute", inset:0,
            display:"flex", alignItems:"center", justifyContent:"center",
            background:"linear-gradient(145deg,#1e1040,#0e0628)",
          }}>
            <Youtube size={48} color="rgba(255,255,255,.08)" strokeWidth={1}/>
          </div>
      }

      {/* soft vignette overlay */}
      <div style={{
        position:"absolute", inset:0, pointerEvents:"none",
        background:"linear-gradient(180deg, rgba(10,5,25,.5) 0%, transparent 28%, transparent 55%, rgba(6,3,16,.75) 100%)",
        transition:"opacity .4s",
      }}/>

      {/* subtle purple tint on hover */}
      {hov && (
        <div style={{
          position:"absolute", inset:0, pointerEvents:"none",
          background:"radial-gradient(ellipse 70% 60% at 50% 50%, rgba(139,92,246,.07) 0%, transparent 100%)",
        }}/>
      )}

      {/* ── TOP PILL ── */}
      <div style={{
        position:"absolute", top:12, left:12, right:12,
        display:"flex", alignItems:"center", justifyContent:"space-between",
        opacity: hov ? 1 : 0.8, transition:"opacity .35s",
      }}>
        <div style={{
          display:"flex", alignItems:"center", gap:5,
          background:"rgba(220,38,38,.82)", backdropFilter:"blur(12px)",
          padding:"4px 10px 4px 8px", borderRadius:99,
          boxShadow:"0 2px 12px rgba(220,38,38,.3)",
        }}>
          <Youtube size={11} fill="white" color="white" strokeWidth={0}/>
          <span style={{ fontSize:9, fontWeight:900, color:"#fff", letterSpacing:.8 }}>YOUTUBE</span>
        </div>

        <a href={url} target="_blank" rel="noreferrer" onClick={e=>e.stopPropagation()}
          style={{
            display:"flex", alignItems:"center", gap:4,
            background:"rgba(255,255,255,.12)", backdropFilter:"blur(14px)",
            border:"1px solid rgba(255,255,255,.16)",
            color:"rgba(255,255,255,.85)", fontSize:9, fontWeight:700,
            padding:"4px 10px", borderRadius:99, textDecoration:"none",
            transition:"background .2s",
          }}>
          <ExternalLink size={9}/>খুলুন
        </a>
      </div>

      {/* ── SOFT CENTER PLAY ── */}
      <div style={{
        position:"absolute", inset:0,
        display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center",
        gap:14, pointerEvents:"none",
      }}>
        {/* soft glow halo */}
        <div style={{
          position:"absolute",
          width: hov ? 160 : 120, height: hov ? 160 : 120, borderRadius:"50%",
          background:"radial-gradient(circle, rgba(139,92,246,.18) 0%, transparent 70%)",
          transition:"all .55s cubic-bezier(.25,.46,.45,.94)",
          animation: hov ? "softPulse 2s ease-in-out infinite" : "softPulse 3s ease-in-out infinite",
        }}/>

        {/* frosted glass play button */}
        <div style={{
          width: hov ? 68 : 60, height: hov ? 68 : 60, borderRadius:"50%",
          background: hov
            ? "linear-gradient(145deg, rgba(255,255,255,.28), rgba(255,255,255,.14))"
            : "linear-gradient(145deg, rgba(255,255,255,.18), rgba(255,255,255,.07))",
          backdropFilter:"blur(20px)",
          border:`1.5px solid ${hov ? "rgba(255,255,255,.45)" : "rgba(255,255,255,.25)"}`,
          display:"flex", alignItems:"center", justifyContent:"center",
          boxShadow: hov
            ? "0 8px 32px rgba(0,0,0,.4), inset 0 1px 0 rgba(255,255,255,.3)"
            : "0 4px 20px rgba(0,0,0,.3), inset 0 1px 0 rgba(255,255,255,.2)",
          transform: hov ? "scale(1.08)" : "scale(1)",
          transition:"all .4s cubic-bezier(.34,1.3,.64,1)",
        }}>
          <Play size={hov?27:23} fill="white" color="white" style={{ marginLeft: hov?4:3 }}/>
        </div>

        {/* label pill */}
        <div style={{
          background:"rgba(0,0,0,.38)", backdropFilter:"blur(16px)",
          border:"1px solid rgba(255,255,255,.1)",
          padding:"5px 14px", borderRadius:99,
          display:"flex", alignItems:"center", gap:6,
          opacity: hov ? 1 : 0.7, transition:"opacity .35s",
        }}>
          <div style={{
            width:5, height:5, borderRadius:"50%",
            background:"#ef4444",
            animation:"softBlink 2s ease-in-out infinite",
            boxShadow:"0 0 6px rgba(239,68,68,.7)",
          }}/>
          <span style={{ fontSize:10, fontWeight:700, color:"rgba(255,255,255,.85)" }}>
            ট্যাপ করে দেখুন
          </span>
        </div>
      </div>

      <style>{`
        @keyframes softPulse{0%,100%{opacity:.6;transform:scale(1)}50%{opacity:1;transform:scale(1.1)}}
        @keyframes softBlink{0%,100%{opacity:1}50%{opacity:.3}}
      `}</style>
    </div>
  );
}

/* ══════════════════════════════════════════
   ULTRA-PREMIUM CUSTOM VIDEO PLAYER
══════════════════════════════════════════ */
function CustomPlayer({ url }) {
  const wrapRef  = useRef(null);
  const vidRef   = useRef(null);
  const barRef   = useRef(null);
  const timerRef = useRef(null);
  const lastTap  = useRef(0);

  const [play,     setPlay]     = useState(false);
  const [err,      setErr]      = useState(false);
  const [buffering,setBuf]      = useState(false);
  const [muted,    setMuted]    = useState(false);
  const [vol,      setVol]      = useState(1);
  const [progress, setProgress] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [current,  setCurrent]  = useState(0);
  const [duration, setDur]      = useState(0);
  const [ctrl,     setCtrl]     = useState(true);
  const [speed,    setSpeed]    = useState(1);
  const [showSpd,  setShowSpd]  = useState(false);
  const [showVol,  setShowVol]  = useState(false);
  const [seeking,  setSeeking]  = useState(false);
  const [hPct,     setHPct]     = useState(null);
  const [flash,    setFlash]    = useState(null);
  const [isFs,     setIsFs]     = useState(false);
  const [ended,    setEnded]    = useState(false);
  const [barHov,   setBarHov]   = useState(false);
  const [ripples,  setRipples]  = useState([]);

  const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2];

  const fmt = s => {
    if (!s || isNaN(s)) return "0:00";
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sc = String(Math.floor(s % 60)).padStart(2, "0");
    return h > 0 ? `${h}:${String(m).padStart(2,"0")}:${sc}` : `${m}:${sc}`;
  };

  /* auto-hide controls */
  const showCtrl = useCallback(() => {
    setCtrl(true); clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setCtrl(false); setShowSpd(false); setShowVol(false);
    }, 3200);
  }, []);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  /* fullscreen listener */
  useEffect(() => {
    const fn = () => setIsFs(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", fn);
    return () => document.removeEventListener("fullscreenchange", fn);
  }, []);

  const doFlash = (side, label) => {
    setFlash({ side, label });
    setTimeout(() => setFlash(null), 650);
  };

  /* play / pause */
  const toggle = useCallback(() => {
    const v = vidRef.current; if (!v || err) return;
    if (play) {
      v.pause(); setPlay(false); setCtrl(true); clearTimeout(timerRef.current);
    } else {
      setBuf(true);
      v.play().then(() => { setPlay(true); setEnded(false); setBuf(false); showCtrl(); })
               .catch(() => { setErr(true); setBuf(false); });
    }
  }, [play, err, showCtrl]);

  /* tap / double-tap */
  const handleTap = e => {
    if (e.type === "touchend") e.preventDefault();
    const now = Date.now();
    const rect = wrapRef.current?.getBoundingClientRect();
    if (!rect) return;
    const tx = e.changedTouches?.[0]?.clientX ?? e.clientX;
    const ty = e.changedTouches?.[0]?.clientY ?? e.clientY;
    const cx = tx - rect.left;
    const side = cx < rect.width * 0.38 ? "left" : cx > rect.width * 0.62 ? "right" : "center";

    // add ripple
    const rid = Date.now() + Math.random();
    setRipples(r => [...r, { id: rid, x: tx - rect.left, y: ty - rect.top }]);
    setTimeout(() => setRipples(r => r.filter(p => p.id !== rid)), 700);

    if (now - lastTap.current < 290) {
      lastTap.current = 0;
      if (side === "center") return;
      const v = vidRef.current; if (!v) return;
      const delta = side === "right" ? 10 : -10;
      v.currentTime = Math.max(0, Math.min(v.duration || 0, v.currentTime + delta));
      doFlash(side, delta > 0 ? "+10s" : "−10s");
      showCtrl();
    } else {
      lastTap.current = now;
      setTimeout(() => { if (lastTap.current === now) toggle(); }, 295);
    }
  };

  /* seek bar */
  const getPct = e => {
    const r = barRef.current?.getBoundingClientRect(); if (!r) return 0;
    const x = e.touches?.[0]?.clientX ?? e.clientX;
    return Math.max(0, Math.min(1, (x - r.left) / r.width));
  };
  const onSeekDown = e => {
    e.stopPropagation(); setSeeking(true);
    const pct = getPct(e);
    setProgress(pct * 100);
    if (vidRef.current) vidRef.current.currentTime = pct * (vidRef.current.duration || 0);
  };
  const onSeekMove = e => {
    if (!seeking) { setHPct(getPct(e) * 100); return; }
    const pct = getPct(e);
    setProgress(pct * 100);
    if (vidRef.current) vidRef.current.currentTime = pct * (vidRef.current.duration || 0);
  };
  const onSeekUp = () => setSeeking(false);

  /* volume */
  const setVolume = v => {
    setVol(v);
    if (vidRef.current) { vidRef.current.volume = v; vidRef.current.muted = v === 0; }
    setMuted(v === 0);
  };

  /* fullscreen */
  const toggleFs = () => {
    const el = wrapRef.current;
    if (!document.fullscreenElement) el?.requestFullscreen?.().catch(()=>{});
    else document.exitFullscreen?.();
  };

  const displayProg = progress;

  /* ── Error State ── */
  if (err) return (
    <div style={{
      display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center",
      gap:14, minHeight:200,
      background:"linear-gradient(160deg,#130d24 0%,#0c0818 100%)",
    }}>
      <div style={{
        width:56, height:56, borderRadius:20,
        background:"rgba(248,113,113,.1)",
        border:"1px solid rgba(248,113,113,.18)",
        display:"flex", alignItems:"center", justifyContent:"center",
      }}>
        <AlertTriangle size={24} color="#F87171" strokeWidth={1.5}/>
      </div>
      <div style={{ textAlign:"center" }}>
        <div style={{ fontSize:13, fontWeight:800, color:"rgba(255,255,255,.55)", marginBottom:4 }}>ভিডিও লোড হয়নি</div>
        <div style={{ fontSize:11, color:"rgba(255,255,255,.28)", lineHeight:1.8 }}>লিংক সঠিক কিনা দেখুন</div>
      </div>
    </div>
  );

  return (
    <div ref={wrapRef}
      onMouseMove={showCtrl}
      onMouseLeave={() => play && setCtrl(false)}
      style={{
        position:"relative",
        background:"linear-gradient(180deg,#0e0820 0%,#09061a 100%)",
        userSelect:"none", overflow:"hidden",
        aspectRatio:"16/9", minHeight:200,
        outline:"none",
        cursor: ctrl ? "default" : "none",
        fontFamily:"Nunito,sans-serif",
      }}>

      {/* ── VIDEO ── */}
      <video ref={vidRef} src={url} preload="metadata" playsInline muted={muted}
        controlsList="nodownload nofullscreen noremoteplayback"
        disablePictureInPicture
        onContextMenu={e => e.preventDefault()}
        onWaiting={()  => setBuf(true)}
        onCanPlay={()  => setBuf(false)}
        onPlaying={()  => setBuf(false)}
        onError={()    => { setErr(true); setPlay(false); setBuf(false); }}
        onEnded={()    => { setPlay(false); setCtrl(true); setEnded(true); }}
        onTimeUpdate={() => {
          const v = vidRef.current; if (!v) return;
          const d = v.duration || 0;
          setCurrent(v.currentTime);
          if (!seeking) setProgress(d ? v.currentTime / d * 100 : 0);
          if (v.buffered.length)
            setBuffered(d ? v.buffered.end(v.buffered.length - 1) / d * 100 : 0);
        }}
        onLoadedMetadata={() => { if (vidRef.current) { setDur(vidRef.current.duration); vidRef.current.volume = vol; } }}
        style={{ width:"100%", height:"100%", display:"block", objectFit:"contain" }}
      />

      {/* soft vignette */}
      <div style={{
        position:"absolute", inset:0, pointerEvents:"none",
        background:"radial-gradient(ellipse 100% 90% at 50% 50%, transparent 55%, rgba(0,0,0,.25) 100%)",
      }}/>

      {/* ── TAP AREA ── */}
      <div onClick={handleTap} onTouchEnd={handleTap}
        style={{ position:"absolute", inset:0, zIndex:2 }}/>

      {/* ── RIPPLES ── */}
      {ripples.map(r => (
        <div key={r.id} style={{
          position:"absolute", borderRadius:"50%",
          left:r.x, top:r.y, width:12, height:12, marginLeft:-6, marginTop:-6,
          background:"rgba(255,255,255,.2)",
          animation:"softRipple .6s ease-out forwards",
          pointerEvents:"none", zIndex:4,
        }}/>
      ))}

      {/* ── DOUBLE-TAP FLASH ── */}
      {flash && (
        <div style={{
          position:"absolute", inset:0, zIndex:6, pointerEvents:"none",
          display:"flex", alignItems:"center",
          justifyContent: flash.side === "left" ? "flex-start" : "flex-end",
        }}>
          <div style={{
            width:"45%", height:"100%",
            background: flash.side === "left"
              ? "linear-gradient(90deg,rgba(139,92,246,.22),transparent)"
              : "linear-gradient(270deg,rgba(139,92,246,.22),transparent)",
            display:"flex", flexDirection:"column",
            alignItems:"center", justifyContent:"center", gap:10,
            animation:"softFlash .5s ease forwards",
          }}>
            <div style={{
              width:46, height:46, borderRadius:"50%",
              background:"rgba(255,255,255,.12)", backdropFilter:"blur(12px)",
              border:"1px solid rgba(255,255,255,.2)",
              display:"flex", alignItems:"center", justifyContent:"center",
              animation:"softPop .28s cubic-bezier(.34,1.5,.64,1)",
            }}>
              {flash.side === "left"
                ? <RotateCcw size={19} color="white" strokeWidth={2}/>
                : <div style={{transform:"scaleX(-1)",display:"flex"}}><RotateCcw size={19} color="white" strokeWidth={2}/></div>}
            </div>
            <span style={{
              color:"rgba(255,255,255,.9)", fontSize:13, fontWeight:800,
              background:"rgba(0,0,0,.3)", backdropFilter:"blur(8px)",
              padding:"3px 12px", borderRadius:99, letterSpacing:.3,
            }}>{flash.label}</span>
          </div>
        </div>
      )}

      {/* ── BUFFERING ── */}
      {buffering && (
        <div style={{
          position:"absolute", inset:0, zIndex:5,
          display:"flex", alignItems:"center", justifyContent:"center",
          pointerEvents:"none",
        }}>
          <div style={{ position:"relative", width:44, height:44 }}>
            <div style={{
              position:"absolute", inset:0, borderRadius:"50%",
              border:"2px solid rgba(139,92,246,.15)",
              borderTopColor:"rgba(139,92,246,.7)",
              animation:"spin .9s linear infinite",
            }}/>
            <div style={{
              position:"absolute", inset:7, borderRadius:"50%",
              border:"1.5px solid rgba(236,72,153,.12)",
              borderTopColor:"rgba(236,72,153,.6)",
              animation:"spin 1.3s linear infinite reverse",
            }}/>
          </div>
        </div>
      )}

      {/* ── SOFT PLAY / REPLAY OVERLAY ── */}
      {!play && !buffering && (
        <div style={{
          position:"absolute", inset:0, zIndex:3,
          display:"flex", flexDirection:"column",
          alignItems:"center", justifyContent:"center", gap:16,
          background:"rgba(8,4,20,.45)",
          pointerEvents:"none",
          backdropFilter:"blur(1px)",
        }}>
          {/* outer soft glow */}
          <div style={{
            position:"absolute",
            width:140, height:140, borderRadius:"50%",
            background:"radial-gradient(circle, rgba(139,92,246,.14) 0%, transparent 68%)",
            animation: ended ? "none" : "softPulse 2.8s ease-in-out infinite",
          }}/>

          {/* play button — frosted glass */}
          <div style={{
            width:70, height:70, borderRadius:"50%",
            background:"linear-gradient(145deg, rgba(255,255,255,.22), rgba(255,255,255,.1))",
            backdropFilter:"blur(24px)",
            border:"1.5px solid rgba(255,255,255,.3)",
            display:"flex", alignItems:"center", justifyContent:"center",
            boxShadow:"0 8px 32px rgba(0,0,0,.35), inset 0 1px 0 rgba(255,255,255,.25)",
            animation:"softPopIn .32s cubic-bezier(.34,1.4,.64,1)",
          }}>
            {ended
              ? <RefreshCw size={26} color="white" strokeWidth={2}/>
              : <Play size={28} fill="white" color="white" style={{ marginLeft:4 }}/>}
          </div>

          {ended && (
            <span style={{
              color:"rgba(255,255,255,.6)", fontSize:11, fontWeight:700,
              background:"rgba(0,0,0,.35)", backdropFilter:"blur(8px)",
              padding:"4px 14px", borderRadius:99,
            }}>আবার দেখুন</span>
          )}
        </div>
      )}

      {/* ══════════════════════════════════
          CONTROLS OVERLAY — soft frosted
      ══════════════════════════════════ */}
      <div style={{
        position:"absolute", bottom:0, left:0, right:0, zIndex:7,
        opacity: ctrl ? 1 : 0,
        transform: ctrl ? "translateY(0)" : "translateY(4px)",
        transition:"opacity .3s ease, transform .3s ease",
        pointerEvents: ctrl ? "auto" : "none",
      }}>
        {/* soft gradient curtain */}
        <div style={{
          position:"absolute", inset:0, pointerEvents:"none",
          background:"linear-gradient(transparent 0%, rgba(5,2,16,.5) 30%, rgba(5,2,16,.93) 100%)",
        }}/>

        <div style={{ position:"relative", padding:"40px 13px 12px" }}>

          {/* ─── SEEK BAR ─── */}
          <div
            onMouseEnter={()=>setBarHov(true)}
            onMouseLeave={()=>{ setBarHov(false); setHPct(null); }}
            onClick={e => e.stopPropagation()}
            style={{ position:"relative", marginBottom:11 }}>

            {/* time tooltip */}
            {hPct !== null && (
              <div style={{
                position:"absolute",
                bottom:"calc(100% + 12px)",
                left:`${Math.max(5, Math.min(91, hPct))}%`,
                transform:"translateX(-50%)",
                background:"rgba(12,6,28,.92)", backdropFilter:"blur(16px)",
                border:"1px solid rgba(139,92,246,.35)",
                color:"rgba(255,255,255,.9)", fontSize:11, fontWeight:800,
                padding:"5px 12px", borderRadius:10, pointerEvents:"none",
                whiteSpace:"nowrap",
                boxShadow:"0 4px 18px rgba(0,0,0,.5)",
              }}>
                {fmt((hPct / 100) * (duration || 0))}
                <div style={{
                  position:"absolute", top:"100%", left:"50%",
                  transform:"translateX(-50%)",
                  borderLeft:"4px solid transparent", borderRight:"4px solid transparent",
                  borderTop:"4px solid rgba(139,92,246,.5)",
                }}/>
              </div>
            )}

            {/* track */}
            <div ref={barRef}
              onMouseMove={onSeekMove} onMouseLeave={() => setHPct(null)}
              onMouseDown={onSeekDown} onMouseUp={onSeekUp}
              onTouchStart={onSeekDown} onTouchMove={onSeekMove} onTouchEnd={onSeekUp}
              style={{
                height: barHov || seeking ? 6 : 3,
                borderRadius:99,
                background:"rgba(255,255,255,.12)",
                cursor:"pointer", position:"relative", overflow:"visible",
                transition:"height .2s ease",
              }}>

              {/* buffered */}
              <div style={{
                position:"absolute", inset:0, width:`${buffered}%`,
                background:"rgba(255,255,255,.18)", borderRadius:99,
                transition:"width .4s", pointerEvents:"none",
              }}/>

              {/* hover ghost fill */}
              {hPct !== null && !seeking && (
                <div style={{
                  position:"absolute", inset:0, width:`${hPct}%`,
                  background:"rgba(255,255,255,.15)", borderRadius:99, pointerEvents:"none",
                }}/>
              )}

              {/* played — soft gradient */}
              <div style={{
                position:"absolute", inset:0, width:`${displayProg}%`,
                background:`linear-gradient(90deg, ${C.purple}, ${C.pink})`,
                borderRadius:99, pointerEvents:"none",
                transition: seeking ? "none" : "width .1s linear",
                boxShadow:"0 0 6px rgba(139,92,246,.35)",
              }}/>

              {/* soft thumb */}
              <div style={{
                position:"absolute", top:"50%",
                left:`${displayProg}%`,
                transform:"translate(-50%,-50%)",
                width: seeking ? 18 : (barHov ? 14 : 10),
                height: seeking ? 18 : (barHov ? 14 : 10),
                borderRadius:"50%", background:"#fff",
                boxShadow: seeking
                  ? `0 0 0 3px rgba(139,92,246,.6), 0 3px 12px rgba(0,0,0,.5)`
                  : `0 0 0 2px rgba(139,92,246,.5), 0 2px 8px rgba(0,0,0,.4)`,
                transition:"width .18s, height .18s",
                pointerEvents:"none",
              }}/>
            </div>
          </div>

          {/* ─── CONTROLS ROW ─── */}
          <div style={{ display:"flex", alignItems:"center", gap:4 }}
            onClick={e => e.stopPropagation()}>

            {/* Play/Pause */}
            <SBtn onClick={toggle}>
              {play
                ? <Pause size={16} fill="white" color="white"/>
                : <Play  size={16} fill="white" color="white" style={{marginLeft:1}}/>}
            </SBtn>

            {/* –10s */}
            <SBtn onClick={()=>{ const v=vidRef.current; if(v) v.currentTime=Math.max(0,v.currentTime-10); doFlash("left","−10s"); }}>
              <RotateCcw size={13} strokeWidth={2}/>
            </SBtn>

            {/* +10s */}
            <SBtn onClick={()=>{ const v=vidRef.current; if(v) v.currentTime=Math.min(v.duration||0,v.currentTime+10); doFlash("right","+10s"); }}>
              <div style={{transform:"scaleX(-1)",display:"flex"}}><RotateCcw size={13} strokeWidth={2}/></div>
            </SBtn>

            {/* Volume */}
            <div style={{ position:"relative" }}
              onMouseEnter={()=>setShowVol(true)} onMouseLeave={()=>setShowVol(false)}>
              <SBtn onClick={()=>{ const nm=!muted; setMuted(nm); if(vidRef.current) vidRef.current.muted=nm; }}>
                {muted||vol===0
                  ? <VolumeX size={14} strokeWidth={2}/>
                  : <Volume2 size={14} strokeWidth={2} style={{opacity: vol < 0.5 ? .6 : 1}}/>}
              </SBtn>
              {showVol && (
                <div style={{
                  position:"absolute", bottom:"calc(100% + 8px)", left:"50%",
                  transform:"translateX(-50%)",
                  background:"rgba(10,5,24,.92)", backdropFilter:"blur(18px)",
                  border:"1px solid rgba(255,255,255,.1)",
                  borderRadius:16, padding:"14px 11px 10px",
                  boxShadow:"0 12px 36px rgba(0,0,0,.55)",
                  display:"flex", flexDirection:"column", alignItems:"center", gap:8,
                }}>
                  <div style={{
                    height:70, width:4, borderRadius:99,
                    background:"rgba(255,255,255,.1)", position:"relative", cursor:"pointer",
                  }}
                    onClick={e => {
                      const r = e.currentTarget.getBoundingClientRect();
                      setVolume(1 - Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)));
                    }}>
                    <div style={{
                      position:"absolute", bottom:0, left:0, right:0,
                      height:`${(muted?0:vol)*100}%`,
                      background:`linear-gradient(to top,${C.purple},${C.pink})`,
                      borderRadius:99, pointerEvents:"none",
                    }}/>
                    <div style={{
                      position:"absolute", left:"50%",
                      bottom:`${(muted?0:vol)*100}%`, transform:"translate(-50%,50%)",
                      width:11, height:11, borderRadius:"50%", background:"#fff",
                      boxShadow:`0 0 0 2px rgba(139,92,246,.55)`,
                      pointerEvents:"none",
                    }}/>
                  </div>
                  <span style={{ fontSize:9, color:"rgba(255,255,255,.4)", fontWeight:700 }}>
                    {muted ? "0" : Math.round(vol*100)}%
                  </span>
                </div>
              )}
            </div>

            {/* Time */}
            <span style={{ flex:1, minWidth:0, fontSize:11, fontWeight:700, letterSpacing:.2 }}>
              <span style={{ color:"rgba(255,255,255,.9)" }}>{fmt(current)}</span>
              <span style={{ color:"rgba(255,255,255,.22)", margin:"0 4px" }}>/</span>
              <span style={{ color:"rgba(255,255,255,.4)", fontSize:10 }}>{fmt(duration)}</span>
            </span>

            {/* Speed */}
            <div style={{ position:"relative" }}>
              <button onClick={()=>setShowSpd(s=>!s)} style={{
                height:26, padding:"0 9px",
                background: showSpd
                  ? `linear-gradient(135deg,${C.purple},${C.pink})`
                  : "rgba(255,255,255,.09)",
                border:`1px solid ${showSpd ? "transparent" : "rgba(255,255,255,.12)"}`,
                borderRadius:8, cursor:"pointer",
                color: showSpd ? "#fff" : "rgba(255,255,255,.7)",
                fontSize:11, fontWeight:900, fontFamily:"Nunito,sans-serif",
                transition:"all .22s",
              }}>
                {speed}×
              </button>
              {showSpd && (
                <div style={{
                  position:"absolute", bottom:"calc(100% + 8px)", right:0,
                  background:"rgba(8,4,20,.96)", backdropFilter:"blur(20px)",
                  border:"1px solid rgba(255,255,255,.1)",
                  borderRadius:14, overflow:"hidden",
                  boxShadow:"0 12px 36px rgba(0,0,0,.6)",
                }}>
                  {SPEEDS.map(s2 => (
                    <button key={s2} onClick={()=>{
                      setSpeed(s2);
                      if(vidRef.current) vidRef.current.playbackRate = s2;
                      setShowSpd(false);
                    }} style={{
                      display:"flex", alignItems:"center", gap:8,
                      width:"100%", padding:"8px 20px",
                      background: speed===s2 ? `linear-gradient(135deg,${C.purple},${C.pink})` : "none",
                      border:"none", cursor:"pointer",
                      color: speed===s2 ? "#fff" : "rgba(255,255,255,.55)",
                      fontSize:12, fontWeight:800, fontFamily:"Nunito,sans-serif",
                      borderBottom:"1px solid rgba(255,255,255,.05)",
                      transition:"background .15s",
                    }}>
                      {speed===s2 && <div style={{ width:4, height:4, borderRadius:"50%", background:"#fff", flexShrink:0 }}/>}
                      {s2}×
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Fullscreen */}
            <SBtn onClick={toggleFs}>
              {isFs
                ? <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,.8)" strokeWidth="2.5"><path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/></svg>
                : <Maximize2 size={13} strokeWidth={2}/>}
            </SBtn>
          </div>
        </div>
      </div>

      <style>{`
        @keyframes softRipple{0%{transform:scale(1);opacity:.6}100%{transform:scale(18);opacity:0}}
        @keyframes softFlash{0%{opacity:1}70%{opacity:.6}100%{opacity:0}}
        @keyframes softPop{from{transform:scale(.6);opacity:0}to{transform:scale(1);opacity:1}}
        @keyframes softPopIn{from{transform:scale(.65);opacity:0}to{transform:scale(1);opacity:1}}
        @keyframes softPulse{0%,100%{opacity:.55;transform:scale(1)}50%{opacity:1;transform:scale(1.12)}}
      `}</style>
    </div>
  );
}

/* Soft icon button */
function SBtn({ onClick, children }) {
  return (
    <button onClick={onClick}
      style={{
        width:32, height:32, borderRadius:10,
        background:"rgba(255,255,255,.08)",
        border:"1px solid rgba(255,255,255,.09)",
        backdropFilter:"blur(10px)",
        cursor:"pointer", color:"rgba(255,255,255,.78)",
        display:"flex", alignItems:"center", justifyContent:"center",
        transition:"all .22s cubic-bezier(.34,1.3,.64,1)", flexShrink:0,
        fontFamily:"Nunito,sans-serif",
      }}
      onMouseEnter={e=>{
        e.currentTarget.style.background="rgba(139,92,246,.22)";
        e.currentTarget.style.borderColor="rgba(139,92,246,.38)";
        e.currentTarget.style.transform="scale(1.1)";
        e.currentTarget.style.color="#fff";
      }}
      onMouseLeave={e=>{
        e.currentTarget.style.background="rgba(255,255,255,.08)";
        e.currentTarget.style.borderColor="rgba(255,255,255,.09)";
        e.currentTarget.style.transform="scale(1)";
        e.currentTarget.style.color="rgba(255,255,255,.78)";
      }}>
      {children}
    </button>
  );
}

function VideoPlayer({ url }) {
  const type = detectType(url);
  if (type === "youtube") return <YoutubePlayer url={url}/>;
  if (type !== "direct") return (
    <div style={{ position:"relative", paddingBottom:"56.25%", background:"#080810",
      boxShadow:"0 0 0 1px rgba(139,92,246,.15)" }}>
      <iframe src={getEmbed(url,type)}
        style={{ position:"absolute", inset:0, width:"100%", height:"100%", border:"none" }}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        allowFullScreen loading="lazy"/>
    </div>
  );
  return <CustomPlayer url={url}/>;
}

/* Three-dot card menu */
function CardMenu({ v, open, onClose, onDelete, onSave, saved, canDelete, showToast }) {
  if (!open) return null;
  const Row = ({ icon, label, color, onClick, danger, last }) => (
    <button onClick={() => { onClick?.(); onClose(); }} style={{ display:"flex", alignItems:"center", gap:13, width:"100%", padding:"12px 0", background:"none", border:"none", borderBottom:last?"none":`1px solid ${C.border}`, cursor:"pointer", fontFamily:"Nunito,sans-serif", color:danger?"#EF4444":(color||C.text) }}>
      <div style={{ width:37, height:37, borderRadius:12, background:danger?"#FEF2F2":(color?`${color}18`:C.purpleL), display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>{icon}</div>
      <span style={{ fontWeight:700, fontSize:14, flex:1, textAlign:"left" }}>{label}</span>
      <ChevronRight size={13} color={C.sub}/>
    </button>
  );
  return (
    <div onClick={onClose} style={{ position:"fixed", inset:0, zIndex:500, background:"rgba(15,10,40,.4)", backdropFilter:"blur(12px)", display:"flex", alignItems:"flex-end", justifyContent:"center" }}>
      <div onClick={e => e.stopPropagation()} style={{ width:"100%", maxWidth:520, background:C.card, borderRadius:"28px 28px 0 0", padding:"8px 0 0", boxShadow:"0 -20px 60px rgba(139,92,246,.15)", animation:"sheetUp .28s cubic-bezier(.34,1.4,.64,1)" }}>
        <div style={{ width:36, height:4, background:C.purpleM, borderRadius:99, margin:"0 auto 14px" }}/>
        <div style={{ padding:"0 20px" }}>
          <div style={{ display:"flex", alignItems:"center", gap:12, background:C.purpleL, borderRadius:15, padding:"11px 13px", marginBottom:12, border:`1px solid ${C.border}` }}>
            <div style={{ width:38, height:38, borderRadius:12, background:`linear-gradient(135deg,${C.purple},${C.pink})`, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}><Video size={17} color="white" strokeWidth={1.8}/></div>
            <div style={{ minWidth:0 }}>
              <div style={{ fontWeight:800, fontSize:13, color:C.text, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{v.title}</div>
              <div style={{ fontSize:11, color:C.sub, fontWeight:600, marginTop:1 }}>{v.author} · {v.views} views</div>
            </div>
          </div>
          <Row icon={<Share2 size={15} color={C.purple} strokeWidth={2}/>} label="লিংক কপি করুন" onClick={() => { try { navigator.clipboard.writeText(v.url); } catch {} showToast("লিংক কপি হয়েছে!"); }}/>
          <Row icon={<Bookmark size={15} color={saved?C.gold:C.purple} strokeWidth={2}/>} label={saved?"সেভ থেকে সরান":"পরে দেখার জন্য সেভ"} color={saved?C.gold:undefined} onClick={() => { onSave(v.id); showToast(saved?"সেভ সরানো হয়েছে":"সেভ হয়েছে!"); }}/>
          <Row icon={<Flag size={15} color="#F97316" strokeWidth={2}/>} label="রিপোর্ট করুন" color="#F97316" onClick={() => showToast("রিপোর্ট পাঠানো হয়েছে")}/>
          {canDelete && <Row icon={<Trash2 size={15} color="#EF4444" strokeWidth={2}/>} label="ভিডিও ডিলিট করুন" danger onClick={() => { onDelete(v.id); showToast("ভিডিও মুছে ফেলা হয়েছে"); }} last/>}
        </div>
        <button onClick={onClose} style={{ display:"flex", alignItems:"center", justifyContent:"center", width:"calc(100% - 40px)", margin:"12px 20px 32px", padding:"12px", background:C.purpleL, border:`1px solid ${C.border}`, borderRadius:14, fontWeight:800, fontSize:14, color:C.purple, cursor:"pointer", fontFamily:"Nunito,sans-serif", gap:8 }}>
          <X size={14} strokeWidth={2.5}/>বাতিল
        </button>
      </div>
    </div>
  );
}

function Card({ v, liked, onLike, onDelete, saved, onSave, canDelete, showToast }) {
  const [more, setMore] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [vidActive, setVidActive] = useState(false);
  const isAP = v.author === ADMIN;
  return (
    <>
      <div style={{ background:C.card, borderRadius:24, marginBottom:12, overflow:"hidden",
        border:`1px solid ${vidActive ? "rgba(139,92,246,.35)" : C.border}`,
        boxShadow: vidActive
          ? `0 0 0 3px rgba(139,92,246,.08), 0 8px 32px rgba(139,92,246,.15)`
          : `0 2px 16px ${C.s1}`,
        transition:"box-shadow .3s, border-color .3s" }}>
        <div style={{ display:"flex", alignItems:"center", gap:10, padding:"13px 13px 9px" }}>
          <div style={{ width:40, height:40, borderRadius:14, flexShrink:0, background:isAP?`linear-gradient(135deg,${C.gold},#FB923C)`:`linear-gradient(135deg,${C.purple},${C.pink})`, display:"flex", alignItems:"center", justifyContent:"center", boxShadow:isAP?`0 4px 12px rgba(245,158,11,.3)`:`0 4px 12px ${C.s2}` }}>
            {isAP ? <Crown size={18} color="white" strokeWidth={2}/> : <User size={18} color="white" strokeWidth={2}/>}
          </div>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ display:"flex", alignItems:"center", gap:6 }}>
              <span style={{ fontWeight:800, fontSize:14, color:C.text }}>{v.author}</span>
              {isAP && <span style={{ display:"inline-flex", alignItems:"center", gap:3, background:C.goldL, color:C.gold, fontSize:10, fontWeight:800, padding:"2px 7px", borderRadius:99, border:`1px solid ${C.goldM}` }}><Crown size={8}/>Admin</span>}
            </div>
            <div style={{ display:"flex", alignItems:"center", gap:4, marginTop:2 }}>
              <Clock size={10} color={C.sub} strokeWidth={2}/>
              <span style={{ fontSize:11, color:C.sub, fontWeight:600 }}>{ago(v.ts)}</span>
            </div>
          </div>
          <TypeBadge url={v.url}/>
          <button onClick={() => setMenuOpen(true)} style={{ width:32, height:32, borderRadius:10, background:C.purpleL, border:`1px solid ${C.border}`, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", marginLeft:4, flexShrink:0 }}>
            <MoreVertical size={14} color={C.sub} strokeWidth={2}/>
          </button>
        </div>
        <div style={{ padding:"0 13px 11px" }}>
          <div style={{ fontWeight:800, fontSize:15, color:C.text, lineHeight:1.4, marginBottom:4 }}>{v.title}</div>
          {v.desc && <div style={{ fontSize:12, color:C.sub, lineHeight:1.6, fontWeight:500 }}>
            {more || v.desc.length < 90 ? v.desc : <>{v.desc.slice(0,90)}<span onClick={() => setMore(true)} style={{ color:C.purple, fontWeight:700, cursor:"pointer" }}> ...আরো</span></>}
          </div>}
        </div>
        {/* player wrapper with activate detection */}
        <div onClick={() => setVidActive(true)}>
          <VideoPlayer url={v.url}/>
        </div>
        <div style={{ display:"flex", alignItems:"center", gap:8, padding:"11px 13px" }}>
          <button onClick={() => onLike(v.id)} style={{ display:"flex", alignItems:"center", gap:6, background:liked?C.pinkL:C.purpleL, border:`1px solid ${liked?C.pinkM:C.purpleM}`, borderRadius:12, padding:"8px 13px", cursor:"pointer", fontWeight:700, fontSize:13, color:liked?C.pink:C.purple, fontFamily:"Nunito,sans-serif", transition:"all .2s" }}>
            <Heart size={14} fill={liked?"#EC4899":"none"} color={liked?C.pink:C.purple} strokeWidth={2}/>{v.likes+(liked?1:0)}
          </button>
          <div style={{ display:"flex", alignItems:"center", gap:6, background:C.purpleL, border:`1px solid ${C.purpleM}`, borderRadius:12, padding:"8px 13px", fontSize:13, fontWeight:700, color:C.purple }}>
            <Eye size={14} strokeWidth={2}/>{v.views}
          </div>
          <button onClick={() => { onSave(v.id); showToast(saved?"সেভ সরানো হয়েছে":"সেভ হয়েছে!"); }} style={{ display:"flex", alignItems:"center", marginLeft:"auto", background:saved?C.goldL:C.purpleL, border:`1px solid ${saved?C.goldM:C.purpleM}`, borderRadius:12, padding:"8px 11px", cursor:"pointer", color:saved?C.gold:C.sub, fontFamily:"Nunito,sans-serif" }}>
            <Bookmark size={14} fill={saved?C.gold:"none"} strokeWidth={2}/>
          </button>
        </div>
      </div>
      <CardMenu v={v} open={menuOpen} onClose={() => setMenuOpen(false)} onDelete={onDelete} onSave={onSave} saved={saved} canDelete={canDelete} showToast={showToast}/>
    </>
  );
}

/* Add Form — available to ALL users */
function AddForm({ onDone, onClose, authorName, isAdmin }) {
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [urlType, setUrlType] = useState(null);

  const inp = { width:"100%", padding:"12px 13px", background:C.purpleL, border:`1.5px solid ${C.border}`, borderRadius:13, fontSize:14, color:C.text, fontFamily:"Nunito,sans-serif", fontWeight:600, marginBottom:11, display:"block" };

  const checkUrl = u => { setUrl(u); setErr(""); if (u.trim().length > 8) setUrlType(detectType(u.trim())); else setUrlType(null); };

  const typeInfo = {
    youtube:    { icon:<Youtube size={13}/>,   label:"YouTube",      color:"#EF4444", bg:"#FEF2F2" },
    gdrive:     { icon:<HardDrive size={13}/>, label:"Google Drive", color:"#3B82F6", bg:"#EFF6FF" },
    vimeo:      { icon:<Tv size={13}/>,        label:"Vimeo",        color:"#22C55E", bg:"#F0FDF4" },
    dailymotion:{ icon:<Film size={13}/>,      label:"Dailymotion",  color:"#F97316", bg:"#FFF7ED" },
    direct:     { icon:<Video size={13}/>,     label:"Video File",   color:C.purple,  bg:C.purpleL },
  };

  const submit = () => {
    if (!url.trim()) { setErr("ভিডিও লিংক দিন"); return; }
    if (!title.trim()) { setErr("টাইটেল দিন"); return; }
    setBusy(true); setErr("");
    setTimeout(() => { onDone({ id:`v${Date.now()}`, url:url.trim(), title:title.trim(), desc:desc.trim(), author:authorName, ts:Date.now(), likes:0, views:0 }); setBusy(false); }, 400);
  };

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:18 }}>
        <div>
          <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:4 }}>
            <div style={{ width:34, height:34, borderRadius:12, background:`linear-gradient(135deg,${C.purple},${C.pink})`, display:"flex", alignItems:"center", justifyContent:"center" }}><Plus size={18} color="white" strokeWidth={2.5}/></div>
            <span style={{ fontWeight:900, fontSize:18, color:C.text }}>ভিডিও শেয়ার করুন</span>
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:5, marginLeft:42 }}>
            {isAdmin ? <Crown size={11} color={C.gold}/> : <User size={11} color={C.sub}/>}
            <span style={{ fontSize:11, color:isAdmin?C.gold:C.sub, fontWeight:700 }}>{authorName}</span>
          </div>
        </div>
        <button onClick={onClose} style={{ width:34, height:34, borderRadius:11, background:C.purpleL, border:`1px solid ${C.border}`, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer" }}><X size={15} color={C.sub}/></button>
      </div>

      <div style={{ display:"flex", flexWrap:"wrap", gap:6, marginBottom:15 }}>
        {[{icon:<Youtube size={10}/>,label:"YouTube",c:"#EF4444",bg:"#FEF2F2"},{icon:<Video size={10}/>,label:"MP4",c:C.purple,bg:C.purpleL},{icon:<HardDrive size={10}/>,label:"Drive",c:"#3B82F6",bg:"#EFF6FF"},{icon:<Tv size={10}/>,label:"Vimeo",c:"#22C55E",bg:"#F0FDF4"},{icon:<Globe size={10}/>,label:"যেকোনো",c:C.sub,bg:"#F8FAFC"}].map((t,i)=>(
          <span key={i} style={{ display:"inline-flex", alignItems:"center", gap:4, background:t.bg, color:t.c, fontSize:10, fontWeight:700, padding:"4px 9px", borderRadius:99 }}>{t.icon}{t.label}</span>
        ))}
      </div>

      <label style={{ fontWeight:700, fontSize:11, color:C.sub, display:"block", marginBottom:4, letterSpacing:.5 }}>টাইটেল</label>
      <input style={inp} placeholder="ভিডিওর নাম লিখুন..." value={title} onChange={e=>setTitle(e.target.value)}/>

      <label style={{ fontWeight:700, fontSize:11, color:C.sub, display:"block", marginBottom:4, letterSpacing:.5 }}>ভিডিও লিংক</label>
      <input style={{...inp, borderColor:urlType?C.purple:C.border}} placeholder="https://..." value={url} onChange={e=>checkUrl(e.target.value)}/>

      {urlType && typeInfo[urlType] && (
        <div style={{ display:"flex", alignItems:"center", gap:8, background:typeInfo[urlType].bg, border:`1px solid ${typeInfo[urlType].color}30`, borderRadius:11, padding:"9px 13px", marginBottom:11, marginTop:-8 }}>
          <CheckCircle size={13} color={typeInfo[urlType].color} strokeWidth={2.5}/>
          <span style={{ fontSize:12, fontWeight:700, color:typeInfo[urlType].color }}>{typeInfo[urlType].label} শনাক্ত হয়েছে</span>
        </div>
      )}

      <label style={{ fontWeight:700, fontSize:11, color:C.sub, display:"block", marginBottom:4, letterSpacing:.5 }}>বিবরণ <span style={{ fontWeight:400 }}>(ঐচ্ছিক)</span></label>
      <textarea style={{...inp, minHeight:78, resize:"vertical"}} placeholder="ভিডিওটি সম্পর্কে লিখুন..." value={desc} onChange={e=>setDesc(e.target.value)}/>

      {err && <div style={{ display:"flex", alignItems:"center", gap:7, color:C.error, fontSize:13, fontWeight:700, marginBottom:11 }}><AlertTriangle size={13}/>{err}</div>}

      <button onClick={submit} disabled={busy} style={{ width:"100%", padding:"13px", background:busy?C.purpleM:`linear-gradient(135deg,${C.purple},${C.pink})`, border:"none", borderRadius:15, color:"#fff", fontWeight:900, fontSize:15, cursor:busy?"not-allowed":"pointer", fontFamily:"Nunito,sans-serif", boxShadow:busy?"none":`0 8px 24px rgba(139,92,246,.35)`, display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}>
        {busy ? <><div style={{ width:15, height:15, borderRadius:"50%", border:"2px solid rgba(255,255,255,.4)", borderTopColor:"#fff", animation:"spin .7s linear infinite" }}/>যোগ হচ্ছে...</> : <><Sparkles size={16}/>পাবলিশ করুন</>}
      </button>
    </div>
  );
}

/* AI metadata generator */
async function aiMeta(filename) {
  try {
    const clean = filename.replace(/\.[^.]+$/, "").replace(/[-_]/g, " ").replace(/\b\w/g, c => c.toUpperCase());
    const res = await fetch("https://api.anthropic.com/v1/messages", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({ model:"claude-sonnet-4-20250514", max_tokens:200, messages:[{role:"user",content:`Filename: "${clean}". Bengali title (max 7 words) and description (max 18 words). JSON only: {"title":"...","desc":"..."}`}] }) });
    const d = await res.json();
    return JSON.parse((d.content?.[0]?.text||"{}").replace(/```json|```/g,"").trim());
  } catch { return null; }
}

/* GitHub AI Import Panel */
function GitHubPanel({ onClose, onImport, showToast, existingUrls }) {
  const [owner,setOwner] = useState("");
  const [repo,setRepo] = useState("");
  const [token,setToken] = useState("");
  const [folder,setFolder] = useState("");
  const [scanning,setScanning] = useState(false);
  const [found,setFound] = useState([]);
  const [status,setStatus] = useState("");
  const [aiLoading,setAiLoading] = useState(false);

  const inp = { width:"100%", padding:"11px 13px", background:C.purpleL, border:`1.5px solid ${C.border}`, borderRadius:12, fontSize:13, color:C.text, fontFamily:"Nunito,sans-serif", fontWeight:600, marginBottom:10, display:"block" };

  const scan = async () => {
    if (!owner.trim()||!repo.trim()) { showToast("Owner ও Repo দিন"); return; }
    setScanning(true); setFound([]); setStatus("স্ক্যান হচ্ছে...");
    const hdrs = { Accept:"application/vnd.github+json" };
    if (token.trim()) hdrs["Authorization"] = `Bearer ${token.trim()}`;
    const dig = async p => {
      try {
        const r = await fetch(`https://api.github.com/repos/${owner.trim()}/${repo.trim()}/contents/${p}`,{headers:hdrs});
        if (!r.ok) throw new Error(`${r.status}`);
        const items = await r.json();
        const vids = [];
        for (const item of items) {
          if (item.type==="file"&&VEXT.test(item.name)) vids.push({name:item.name,url:item.download_url,path:item.path,size:item.size});
          else if (item.type==="dir") vids.push(...await dig(item.path));
        }
        return vids;
      } catch(e) { setStatus(`ত্রুটি: ${e.message}`); return []; }
    };
    const all = await dig(folder.trim()||"");
    const fresh = all.filter(v => !existingUrls.has(v.url));
    setFound(fresh);
    setStatus(all.length===0?"কোনো ভিডিও নেই":`${all.length}টি পাওয়া গেছে (${fresh.length}টি নতুন)`);
    setScanning(false);
  };

  const importAll = async () => {
    if (!found.length) { showToast("কোনো নতুন ভিডিও নেই"); return; }
    setAiLoading(true);
    const toAdd = [];
    for (const f of found) {
      setStatus(`AI: "${f.name}"...`);
      const meta = await aiMeta(f.name);
      toAdd.push({ id:`gh_${Date.now()}_${Math.random().toString(36).slice(2,6)}`, url:f.url, title:meta?.title||f.name.replace(/\.[^.]+$/,""), desc:meta?.desc||"", author:ADMIN, ts:Date.now(), likes:0, views:0 });
    }
    onImport(toAdd);
    setStatus(`✅ ${toAdd.length}টি ইম্পোর্ট হয়েছে`);
    setAiLoading(false);
    showToast(`${toAdd.length}টি ভিডিও যোগ হয়েছে!`,true);
  };

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <div style={{ width:38, height:38, borderRadius:13, background:"linear-gradient(135deg,#1f2937,#374151)", display:"flex", alignItems:"center", justifyContent:"center" }}><Github size={20} color="white" strokeWidth={1.8}/></div>
          <div><div style={{ fontWeight:900, fontSize:17, color:C.text }}>GitHub ইম্পোর্ট</div><div style={{ display:"flex", alignItems:"center", gap:4 }}><Zap size={10} color={C.gold}/><span style={{ fontSize:11, color:C.gold, fontWeight:700 }}>AI-Powered</span></div></div>
        </div>
        <button onClick={onClose} style={{ width:32, height:32, borderRadius:10, background:C.purpleL, border:`1px solid ${C.border}`, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer" }}><X size={14} color={C.sub}/></button>
      </div>
      <label style={{ fontWeight:700, fontSize:11, color:C.sub, display:"block", marginBottom:4, letterSpacing:.5 }}>OWNER</label>
      <input style={inp} placeholder="username" value={owner} onChange={e=>setOwner(e.target.value)}/>
      <label style={{ fontWeight:700, fontSize:11, color:C.sub, display:"block", marginBottom:4, letterSpacing:.5 }}>REPOSITORY</label>
      <input style={inp} placeholder="my-videos" value={repo} onChange={e=>setRepo(e.target.value)}/>
      <label style={{ fontWeight:700, fontSize:11, color:C.sub, display:"block", marginBottom:4, letterSpacing:.5 }}>FOLDER <span style={{ fontWeight:400 }}>(খালি = root)</span></label>
      <input style={inp} placeholder="videos/2024" value={folder} onChange={e=>setFolder(e.target.value)}/>
      <label style={{ fontWeight:700, fontSize:11, color:C.sub, display:"block", marginBottom:4, letterSpacing:.5 }}>TOKEN <span style={{ fontWeight:400 }}>(private repo)</span></label>
      <input style={inp} type="password" placeholder="ghp_xxxx (optional)" value={token} onChange={e=>setToken(e.target.value)}/>
      {status && <div style={{ display:"flex", alignItems:"center", gap:8, background:C.goldL, border:`1px solid ${C.goldM}`, borderRadius:11, padding:"9px 13px", marginBottom:12 }}>
        {(scanning||aiLoading) && <div style={{ width:13, height:13, borderRadius:"50%", border:`2px solid ${C.purpleM}`, borderTopColor:C.purple, animation:"spin .7s linear infinite", flexShrink:0 }}/>}
        <span style={{ fontSize:12, fontWeight:700, color:C.text }}>{status}</span>
      </div>}
      {found.length>0 && <div style={{ background:C.purpleL, border:`1px solid ${C.purpleM}`, borderRadius:13, padding:"11px 13px", marginBottom:13, maxHeight:150, overflowY:"auto" }}>
        <div style={{ fontWeight:800, fontSize:11, color:C.purple, marginBottom:8 }}>{found.length}টি নতুন:</div>
        {found.map((f,i)=><div key={i} style={{ display:"flex", alignItems:"center", gap:7, padding:"5px 0", borderBottom:i<found.length-1?`1px solid ${C.border}`:"none" }}>
          <Video size={12} color={C.purple} strokeWidth={2}/><span style={{ fontSize:11, color:C.text, fontWeight:600, flex:1, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{f.name}</span>
          <span style={{ fontSize:10, color:C.sub }}>{f.size?(f.size/1024/1024).toFixed(1)+"MB":""}</span>
        </div>)}
      </div>}
      <div style={{ display:"flex", gap:10 }}>
        <button onClick={scan} disabled={scanning||aiLoading} style={{ flex:1, padding:"12px", background:scanning?C.purpleM:"linear-gradient(135deg,#1f2937,#374151)", border:"none", borderRadius:13, color:"#fff", fontWeight:800, fontSize:13, cursor:scanning?"not-allowed":"pointer", fontFamily:"Nunito,sans-serif", display:"flex", alignItems:"center", justifyContent:"center", gap:6 }}>
          {scanning?<><div style={{ width:13, height:13, borderRadius:"50%", border:"2px solid rgba(255,255,255,.4)", borderTopColor:"#fff", animation:"spin .7s linear infinite" }}/>স্ক্যান...</>:<><RefreshCw size={13}/>স্ক্যান</>}
        </button>
        {found.length>0 && <button onClick={importAll} disabled={aiLoading||scanning} style={{ flex:1, padding:"12px", background:aiLoading?C.purpleM:`linear-gradient(135deg,${C.purple},${C.pink})`, border:"none", borderRadius:13, color:"#fff", fontWeight:800, fontSize:13, cursor:aiLoading?"not-allowed":"pointer", fontFamily:"Nunito,sans-serif", display:"flex", alignItems:"center", justifyContent:"center", gap:6, boxShadow:`0 6px 20px rgba(139,92,246,.35)` }}>
          {aiLoading?<><div style={{ width:13, height:13, borderRadius:"50%", border:"2px solid rgba(255,255,255,.4)", borderTopColor:"#fff", animation:"spin .7s linear infinite" }}/>AI...</>:<><Zap size={13}/>AI ইম্পোর্ট</>}
        </button>}
      </div>
    </div>
  );
}

/* Login Screen */
function LoginScreen({ onLogin }) {
  const [name,setName] = useState("");
  const [err,setErr] = useState("");
  const [focused,setFocused] = useState(false);
  const isA = name.trim() === ADMIN;

  const submit = () => {
    const n = name.trim();
    if (!n) { setErr("নাম দিন"); return; }
    if (n.length < 2) { setErr("কমপক্ষে ২ অক্ষর দিন"); return; }
    onLogin(n);
  };

  return (
    <div style={{ minHeight:"100vh", width:"100%", background:`radial-gradient(ellipse at 20% 20%,${C.purpleL} 0%,transparent 60%),radial-gradient(ellipse at 80% 80%,${C.pinkL} 0%,transparent 60%),${C.bg}`, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"24px 20px" }}>
      <div style={{ textAlign:"center", marginBottom:38 }}>
        <div style={{ width:88, height:88, borderRadius:28, background:`linear-gradient(135deg,${C.purple},${C.pink})`, display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 16px", boxShadow:`0 16px 48px rgba(139,92,246,.3)` }}><Video size={40} color="white" strokeWidth={1.5}/></div>
        <div style={{ fontWeight:900, fontSize:30, color:C.text, letterSpacing:-0.8 }}>VideoHub</div>
        <div style={{ fontSize:13, color:C.sub, fontWeight:600, marginTop:4 }}>সবার জন্য · যেকোনো ফরম্যাট</div>
      </div>
      <div style={{ width:"100%", maxWidth:360, background:C.card, borderRadius:28, padding:"24px 22px", boxShadow:`0 8px 48px ${C.s1}`, border:`1px solid ${C.border}` }}>
        <div style={{ fontWeight:900, fontSize:20, color:C.text, marginBottom:4 }}>স্বাগতম 👋</div>
        <div style={{ fontSize:13, color:C.sub, marginBottom:18, fontWeight:500 }}>যেকোনো নামে লগইন করে ভিডিও শেয়ার করুন</div>
        <div style={{ position:"relative", marginBottom:11 }}>
          <div style={{ position:"absolute", left:14, top:"50%", transform:"translateY(-50%)", color:isA?C.gold:C.sub }}>{isA?<Crown size={17} strokeWidth={2}/>:<User size={17} strokeWidth={2}/>}</div>
          <input value={name} onChange={e=>{setName(e.target.value);setErr("");}} onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)} onKeyDown={e=>e.key==="Enter"&&submit()} placeholder="আপনার নাম লিখুন..."
            style={{ width:"100%", padding:"13px 13px 13px 44px", background:C.purpleL, border:`2px solid ${focused?(isA?C.gold:C.purple):C.border}`, borderRadius:14, fontSize:15, color:C.text, fontFamily:"Nunito,sans-serif", fontWeight:700, outline:"none", boxSizing:"border-box", transition:"border-color .2s" }}/>
        </div>
        {isA && <div style={{ display:"flex", alignItems:"center", gap:10, background:C.goldL, border:`1px solid ${C.goldM}`, borderRadius:13, padding:"10px 13px", marginBottom:12 }}>
          <Shield size={15} color={C.gold} strokeWidth={2}/>
          <div><div style={{ fontSize:13, fontWeight:800, color:"#92400E" }}>Admin অ্যাক্সেস</div><div style={{ fontSize:11, color:"#B45309", fontWeight:500 }}>সব ফিচার ও কন্ট্রোল আনলক</div></div>
        </div>}
        {err && <div style={{ display:"flex", alignItems:"center", gap:7, color:C.error, fontSize:13, fontWeight:700, marginBottom:11 }}><AlertTriangle size={13}/>{err}</div>}
        <button onClick={submit} style={{ width:"100%", padding:"13px", background:`linear-gradient(135deg,${C.purple},${C.pink})`, border:"none", borderRadius:14, color:"#fff", fontWeight:800, fontSize:15, cursor:"pointer", fontFamily:"Nunito,sans-serif", boxShadow:`0 8px 24px rgba(139,92,246,.3)`, display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}>
          প্রবেশ করুন <ChevronRight size={17} strokeWidth={2.5}/>
        </button>
      </div>
      <div style={{ marginTop:16, display:"flex", alignItems:"center", gap:6, color:C.sub }}>
        <Globe size={12} strokeWidth={2}/><span style={{ fontSize:11, fontWeight:600 }}>সারাবিশ্বে দেখা যাবে</span>
      </div>
    </div>
  );
}

/* Admin Control Panel */
function ProfileSheet({ user, onLogout, onClose, allVideos, allUsers, onDeleteVideo, onDeleteUser, showToast }) {
  const isAdmin = user === ADMIN;
  const [aTab, setATab] = useState("users");
  const myVids = allVideos.filter(v => v.author === user);

  return (
    <div>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
        <span style={{ fontWeight:900, fontSize:18, color:C.text }}>{isAdmin?"কন্ট্রোল প্যানেল":"প্রোফাইল"}</span>
        <button onClick={onClose} style={{ width:32, height:32, borderRadius:10, background:C.purpleL, border:`1px solid ${C.border}`, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer" }}><X size={14} color={C.sub}/></button>
      </div>

      <div style={{ display:"flex", alignItems:"center", gap:12, background:isAdmin?C.goldL:C.purpleL, border:`1px solid ${isAdmin?C.goldM:C.purpleM}`, borderRadius:18, padding:"13px 14px", marginBottom:14 }}>
        <div style={{ width:48, height:48, borderRadius:15, flexShrink:0, background:isAdmin?`linear-gradient(135deg,${C.gold},#FB923C)`:`linear-gradient(135deg,${C.purple},${C.pink})`, display:"flex", alignItems:"center", justifyContent:"center", boxShadow:isAdmin?`0 6px 18px rgba(245,158,11,.3)`:`0 6px 18px ${C.s2}` }}>
          {isAdmin?<Crown size={22} color="white" strokeWidth={1.5}/>:<User size={22} color="white" strokeWidth={1.5}/>}
        </div>
        <div style={{ flex:1 }}>
          <div style={{ fontWeight:900, fontSize:17, color:C.text }}>{user}</div>
          <div style={{ display:"flex", alignItems:"center", gap:7, marginTop:4 }}>
            <span style={{ display:"inline-flex", alignItems:"center", gap:4, background:isAdmin?C.goldM:C.purpleM, color:isAdmin?"#92400E":C.purple2, fontSize:11, fontWeight:800, padding:"2px 9px", borderRadius:99 }}>
              {isAdmin?<Crown size={9}/>:<User size={9}/>}{isAdmin?"Super Admin":"Member"}
            </span>
            <span style={{ fontSize:11, color:C.sub, fontWeight:600 }}>{myVids.length}টি ভিডিও</span>
          </div>
        </div>
      </div>

      {isAdmin && (
        <div style={{ marginBottom:14 }}>
          <div style={{ display:"flex", gap:8, marginBottom:11 }}>
            {[["users","সদস্য",<Users size={12}/>],["videos","সব ভিডিও",<Video size={12}/>]].map(([k,l,ic])=>(
              <button key={k} onClick={()=>setATab(k)} style={{ display:"flex", alignItems:"center", gap:5, flex:1, padding:"8px 0", borderRadius:12, border:"none", cursor:"pointer", justifyContent:"center", background:aTab===k?`linear-gradient(135deg,${C.purple},${C.pink})`:C.purpleL, color:aTab===k?"#fff":C.purple, fontWeight:800, fontSize:12, fontFamily:"Nunito,sans-serif" }}>{ic}{l}</button>
            ))}
          </div>

          {aTab==="users" && (
            <div style={{ background:"white", borderRadius:14, overflow:"hidden", border:`1px solid ${C.border}`, maxHeight:200, overflowY:"auto" }}>
              {allUsers.length===0
                ? <div style={{ padding:16, textAlign:"center", color:C.sub, fontSize:12, fontWeight:600 }}>কোনো সদস্য নেই</div>
                : allUsers.map((u,i)=>(
                <div key={u.name} style={{ display:"flex", alignItems:"center", gap:10, padding:"10px 12px", borderBottom:i<allUsers.length-1?`1px solid ${C.border}`:"none" }}>
                  <div style={{ width:32, height:32, borderRadius:10, flexShrink:0, background:u.name===ADMIN?`linear-gradient(135deg,${C.gold},#FB923C)`:`linear-gradient(135deg,${C.purple},${C.pink})`, display:"flex", alignItems:"center", justifyContent:"center" }}>
                    {u.name===ADMIN?<Crown size={14} color="white" strokeWidth={2}/>:<User size={14} color="white" strokeWidth={2}/>}
                  </div>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontWeight:800, fontSize:13, color:C.text, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{u.name}</div>
                    <div style={{ fontSize:10, color:C.sub }}>{u.videoCount}টি ভিডিও · {ago(u.joinedAt)}</div>
                  </div>
                  {u.name!==ADMIN && (
                    <button onClick={()=>{onDeleteUser(u.name);showToast(`${u.name} ডিলিট হয়েছে`);}} style={{ width:28, height:28, borderRadius:8, background:"#FEF2F2", border:"1px solid #FECACA", display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer" }}>
                      <Trash2 size={12} color="#EF4444" strokeWidth={2}/>
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {aTab==="videos" && (
            <div style={{ background:"white", borderRadius:14, overflow:"hidden", border:`1px solid ${C.border}`, maxHeight:200, overflowY:"auto" }}>
              {allVideos.length===0
                ? <div style={{ padding:16, textAlign:"center", color:C.sub, fontSize:12, fontWeight:600 }}>কোনো ভিডিও নেই</div>
                : allVideos.map((v,i)=>(
                <div key={v.id} style={{ display:"flex", alignItems:"center", gap:10, padding:"10px 12px", borderBottom:i<allVideos.length-1?`1px solid ${C.border}`:"none" }}>
                  <div style={{ width:32, height:32, borderRadius:10, background:C.purpleL, flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center" }}><Video size={14} color={C.purple} strokeWidth={2}/></div>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontWeight:700, fontSize:12, color:C.text, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{v.title}</div>
                    <div style={{ fontSize:10, color:C.sub }}>{v.author} · {v.views} views</div>
                  </div>
                  <button onClick={()=>{onDeleteVideo(v.id);showToast("ভিডিও মুছে ফেলা হয়েছে");}} style={{ width:28, height:28, borderRadius:8, background:"#FEF2F2", border:"1px solid #FECACA", display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", flexShrink:0 }}>
                    <Trash2 size={12} color="#EF4444" strokeWidth={2}/>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div style={{ background:C.purpleL, border:`1px solid ${C.border}`, borderRadius:14, padding:"12px 14px", marginBottom:14 }}>
        <div style={{ fontWeight:800, fontSize:11, color:C.sub, letterSpacing:.5, marginBottom:10 }}>পারমিশন</div>
        {[
          {icon:<Eye size={13}/>,   label:"ভিডিও দেখা",          ok:true},
          {icon:<Plus size={13}/>,  label:"ভিডিও আপলোড",         ok:true},
          {icon:<Heart size={13}/>, label:"লাইক ও সেভ",           ok:true},
          {icon:<Trash2 size={13}/>,label:"যেকোনো ভিডিও মুছা",   ok:isAdmin},
          {icon:<Shield size={13}/>,label:"সদস্য ম্যানেজ",        ok:isAdmin},
        ].map((p,i,a)=>(
          <div key={i} style={{ display:"flex", alignItems:"center", gap:8, marginBottom:i<a.length-1?8:0 }}>
            <div style={{ color:C.sub }}>{p.icon}</div>
            <span style={{ flex:1, fontSize:12, fontWeight:600, color:C.text }}>{p.label}</span>
            <CheckCircle size={13} color={p.ok?C.success:C.border} strokeWidth={2.5}/>
          </div>
        ))}
      </div>

      <button onClick={onLogout} style={{ width:"100%", padding:"13px", background:"#FFF5F5", border:"1px solid #FECACA", borderRadius:14, color:"#EF4444", fontWeight:800, fontSize:14, cursor:"pointer", fontFamily:"Nunito,sans-serif", display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}>
        <LogOut size={15} strokeWidth={2}/> লগআউট
      </button>
    </div>
  );
}

/* ══════════════════════════════════════════
   MAIN APP
══════════════════════════════════════════ */
export default function App() {
  useEffect(() => { _sec(); }, []);

  const [user,setUser] = useState(null);
  const [videos,setVideos] = useState([]);
  const [likes,setLikes] = useState(new Set());
  const [savedVids,setSavedVids] = useState(new Set());
  const [usersReg,setUsersReg] = useState([]);
  const [tab,setTab] = useState("feed");
  const [search,setSearch] = useState("");
  const [showAdd,setShowAdd] = useState(false);
  const [showProfile,setShowProfile] = useState(false);
  const [showGithub,setShowGithub] = useState(false);
  const [loading,setLoading] = useState(true);
  const [toast,setToast] = useState(null);
  const isAdmin = user === ADMIN;

  useEffect(() => {
    (async () => {
      const su = await store.get(USER_KEY, false);
      if (su) setUser(su);
      const sv = await store.get(VID_KEY, true);
      setVideos(sv && sv.length ? unpackVids(sv) : SEEDS);
      const lk = await store.get(LIKE_KEY, false);
      if (lk) setLikes(new Set(lk));
      const urs = await store.get(USERS_KEY, true);
      if (urs) setUsersReg(urs);
      setLoading(false);
    })();
  }, []);

  const didInit = useRef(false);
  useEffect(() => {
    if (!loading) { if (didInit.current) store.set(VID_KEY, packVids(videos), true); didInit.current = true; }
  }, [videos, loading]);

  useEffect(() => {
    if (!loading && usersReg.length > 0) store.set(USERS_KEY, usersReg, true);
  }, [usersReg, loading]);

  const showToast = useCallback((msg, isGold = false) => {
    setToast({ msg, isGold }); setTimeout(() => setToast(null), 2800);
  }, []);

  const handleLogin = useCallback(async name => {
    setUser(name);
    await store.set(USER_KEY, name, false);
    setUsersReg(prev => prev.find(u => u.name === name) ? prev : [...prev, { name, joinedAt: Date.now(), videoCount: 0 }]);
    showToast(name === ADMIN ? `স্বাগতম, ${name}!` : `স্বাগতম, ${name}!`, name === ADMIN);
  }, [showToast]);

  const handleLogout = useCallback(async () => {
    await store.set(USER_KEY, null, false);
    setUser(null); setShowProfile(false);
  }, []);

  const handleAdd = useCallback(v => {
    setVideos(prev => [v, ...prev]);
    setUsersReg(prev => prev.map(u => u.name === v.author ? { ...u, videoCount: u.videoCount + 1 } : u));
    setShowAdd(false);
    showToast("ভিডিও পাবলিশ হয়েছে!");
  }, [showToast]);

  const handleLike = useCallback(id => {
    setLikes(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); store.set(LIKE_KEY, [...n], false); return n; });
  }, []);

  const handleSave = useCallback(id => {
    setSavedVids(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }, []);

  const handleDeleteVideo = useCallback(id => {
    setVideos(prev => { const u = prev.filter(v => v.id !== id); store.set(VID_KEY, packVids(u), true); return u; });
  }, []);

  const handleDeleteUser = useCallback(name => {
    setVideos(prev => { const u = prev.filter(v => v.author !== name); store.set(VID_KEY, packVids(u), true); return u; });
    setUsersReg(prev => { const u = prev.filter(u => u.name !== name); store.set(USERS_KEY, u, true); return u; });
  }, []);

  const handleImport = useCallback(newVids => {
    setVideos(prev => { const m = [...newVids, ...prev]; store.set(VID_KEY, packVids(m), true); return m; });
    setShowGithub(false);
  }, []);

  const list = videos
    .filter(v => !search || v.title.toLowerCase().includes(search.toLowerCase()) || v.author.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => tab === "trending" ? (b.likes + b.views) - (a.likes + a.views) : b.ts - a.ts);

  if (!user && !loading) return <LoginScreen onLogin={handleLogin}/>;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Nunito:wght@400;500;600;700;800;900&display=swap');
        *{font-family:'Nunito',sans-serif;box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent;}
        html,body,#root{width:100%;min-height:100vh;background:${C.bg};overflow-x:hidden;}
        input,textarea{outline:none;}
        ::-webkit-scrollbar{width:3px;}::-webkit-scrollbar-thumb{background:${C.purpleM};border-radius:99px;}
        @keyframes spin{to{transform:rotate(360deg)}}
        @keyframes sheetUp{from{transform:translateY(100%);opacity:0}to{transform:translateY(0);opacity:1}}
        @keyframes toastIn{from{opacity:0;transform:translateX(-50%) translateY(12px)}to{opacity:1;transform:translateX(-50%) translateY(0)}}
      `}</style>

      <div style={{ background:C.bg, minHeight:"100vh", width:"100%", paddingBottom:"calc(72px + env(safe-area-inset-bottom,16px))", overflowX:"hidden" }}>

        {/* HEADER */}
        <div style={{ position:"sticky", top:0, zIndex:100, background:"rgba(250,248,255,.93)", backdropFilter:"blur(20px)", borderBottom:`1px solid ${C.border}`, padding:"11px 14px 10px" }}>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:10 }}>
            <div style={{ display:"flex", alignItems:"center", gap:10 }}>
              <div style={{ width:34, height:34, borderRadius:11, background:`linear-gradient(135deg,${C.purple},${C.pink})`, display:"flex", alignItems:"center", justifyContent:"center", boxShadow:`0 4px 12px ${C.s2}` }}><Video size={17} color="white" strokeWidth={1.8}/></div>
              <div style={{ fontWeight:900, fontSize:18, color:C.text, letterSpacing:-0.3 }}>VideoHub</div>
            </div>
            <div style={{ display:"flex", alignItems:"center", gap:8 }}>
              <button onClick={()=>setShowAdd(true)} style={{ display:"flex", alignItems:"center", gap:6, background:`linear-gradient(135deg,${C.purple},${C.pink})`, border:"none", borderRadius:12, padding:"8px 12px", color:"#fff", fontWeight:800, fontSize:12, cursor:"pointer", fontFamily:"Nunito,sans-serif", boxShadow:`0 4px 14px rgba(139,92,246,.35)` }}>
                <Plus size={14} strokeWidth={2.5}/>শেয়ার
              </button>
              <button onClick={()=>setShowProfile(true)} style={{ width:36, height:36, borderRadius:12, background:isAdmin?`linear-gradient(135deg,${C.gold},#FB923C)`:`linear-gradient(135deg,${C.purple},${C.pink})`, border:"none", display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", boxShadow:isAdmin?`0 4px 12px rgba(245,158,11,.3)`:`0 4px 12px ${C.s2}` }}>
                {isAdmin?<Crown size={16} color="white" strokeWidth={2}/>:<User size={16} color="white" strokeWidth={2}/>}
              </button>
            </div>
          </div>
          <div style={{ position:"relative" }}>
            <div style={{ position:"absolute", left:12, top:"50%", transform:"translateY(-50%)", color:C.sub }}><Search size={14} strokeWidth={2}/></div>
            <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="ভিডিও বা নাম খুঁজুন..." style={{ width:"100%", padding:"10px 13px 10px 35px", background:C.purpleL, border:`1.5px solid ${C.border}`, borderRadius:13, fontSize:13, color:C.text, fontFamily:"Nunito,sans-serif", fontWeight:600 }}/>
          </div>
        </div>

        {/* Admin banner */}
        {isAdmin && (
          <div style={{ margin:"11px 14px 0", background:`linear-gradient(135deg,${C.goldL},${C.pinkL})`, borderRadius:16, padding:"10px 14px", border:`1px solid ${C.goldM}`, display:"flex", alignItems:"center", gap:11 }}>
            <div style={{ width:34, height:34, borderRadius:11, background:`linear-gradient(135deg,${C.gold},#FB923C)`, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}><Crown size={17} color="white" strokeWidth={1.8}/></div>
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ fontWeight:800, fontSize:13, color:"#92400E" }}>Admin Mode সক্রিয়</div>
              <div style={{ fontSize:11, color:"#B45309", fontWeight:500, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>সব কন্ট্রোল · ভিডিও ও সদস্য ম্যানেজ</div>
            </div>
            <button onClick={()=>setShowGithub(true)} style={{ display:"flex", alignItems:"center", gap:4, background:"linear-gradient(135deg,#1f2937,#374151)", border:"none", borderRadius:10, padding:"7px 10px", color:"#fff", fontWeight:800, fontSize:11, cursor:"pointer", fontFamily:"Nunito,sans-serif", flexShrink:0, boxShadow:"0 4px 12px rgba(0,0,0,.25)" }}>
              <Github size={12}/><Zap size={10} color={C.goldM}/>AI
            </button>
          </div>
        )}

        {/* TABS */}
        <div style={{ display:"flex", gap:8, padding:"11px 14px 4px" }}>
          {[["feed",<Home size={13} strokeWidth={2.5}/>,"ফিড"],["trending",<TrendingUp size={13} strokeWidth={2.5}/>,"ট্রেন্ডিং"]].map(([k,ic,label])=>(
            <button key={k} onClick={()=>setTab(k)} style={{ display:"flex", alignItems:"center", gap:6, padding:"8px 15px", borderRadius:99, border:"none", cursor:"pointer", fontFamily:"Nunito,sans-serif", fontWeight:800, fontSize:12, background:tab===k?`linear-gradient(135deg,${C.purple},${C.pink})`:C.purpleL, color:tab===k?"#fff":C.purple, boxShadow:tab===k?`0 4px 14px ${C.s2}`:"none", transition:"all .2s" }}>{ic}{label}</button>
          ))}
        </div>

        {/* LIST */}
        <div style={{ padding:"8px 14px" }}>
          {loading ? (
            <div style={{ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:70, gap:12, color:C.sub }}>
              <div style={{ width:40, height:40, borderRadius:"50%", border:`3px solid ${C.purpleM}`, borderTopColor:C.purple, animation:"spin .7s linear infinite" }}/>
              <span style={{ fontWeight:600, fontSize:14 }}>লোড হচ্ছে...</span>
            </div>
          ) : list.length === 0 ? (
            <div style={{ textAlign:"center", padding:"60px 20px" }}>
              <div style={{ width:72, height:72, borderRadius:24, background:C.purpleL, display:"flex", alignItems:"center", justifyContent:"center", margin:"0 auto 16px" }}><Video size={32} color={C.purple} strokeWidth={1.5}/></div>
              <div style={{ fontWeight:900, fontSize:17, color:C.text, marginBottom:6 }}>কোনো ভিডিও নেই</div>
              <div style={{ color:C.sub, fontSize:13, fontWeight:500 }}>প্রথম ভিডিও শেয়ার করুন!</div>
            </div>
          ) : list.map(v => (
            <Card key={v.id} v={v} liked={likes.has(v.id)} onLike={handleLike}
              onDelete={handleDeleteVideo} saved={savedVids.has(v.id)} onSave={handleSave}
              canDelete={isAdmin || v.author === user}
              showToast={showToast}/>
          ))}
        </div>

        {/* BOTTOM NAV */}
        <nav style={{ position:"fixed", bottom:0, left:0, right:0, zIndex:100, background:"rgba(255,255,255,.97)", backdropFilter:"blur(20px)", borderTop:`1px solid ${C.border}`, display:"flex", justifyContent:"space-around", alignItems:"center", paddingTop:8, paddingBottom:"calc(12px + env(safe-area-inset-bottom, 8px))", width:"100%" }}>
          {[
            { icon:<Home size={20} strokeWidth={2}/>, iconA:<Home size={20} strokeWidth={2.5} fill={C.purple} color={C.purple}/>, label:"ফিড", key:"feed" },
            { icon:<div style={{ width:50, height:50, borderRadius:"50%", background:`linear-gradient(135deg,${C.purple},${C.pink})`, display:"flex", alignItems:"center", justifyContent:"center", marginTop:-20, boxShadow:`0 6px 20px rgba(139,92,246,.4)` }}><Plus size={22} color="white" strokeWidth={2.5}/></div>, label:"শেয়ার", action:()=>setShowAdd(true) },
            { icon:<User size={20} strokeWidth={2}/>, iconA:<User size={20} strokeWidth={2.5} fill={C.purple} color={C.purple}/>, label:"প্রোফাইল", action:()=>setShowProfile(true) },
          ].map((item, i) => (
            <button key={i} onClick={item.action||(()=>setTab(item.key))} style={{ display:"flex", flexDirection:"column", alignItems:"center", gap:3, background:"none", border:"none", cursor:"pointer", fontFamily:"Nunito,sans-serif", fontSize:10, fontWeight:700, color:!item.action&&tab===item.key?C.purple:C.sub, padding:"0 16px", minWidth:60 }}>
              {i===1?item.icon:(!item.action&&tab===item.key?item.iconA:item.icon)}
              {item.label}
            </button>
          ))}
        </nav>
      </div>

      <Sheet open={showAdd} onClose={()=>setShowAdd(false)}>
        <AddForm onDone={handleAdd} onClose={()=>setShowAdd(false)} authorName={user} isAdmin={isAdmin}/>
      </Sheet>

      <Sheet open={showProfile} onClose={()=>setShowProfile(false)}>
        <ProfileSheet user={user} onLogout={handleLogout} onClose={()=>setShowProfile(false)} allVideos={videos} allUsers={usersReg} onDeleteVideo={handleDeleteVideo} onDeleteUser={handleDeleteUser} showToast={showToast}/>
      </Sheet>

      <Sheet open={showGithub && isAdmin} onClose={()=>setShowGithub(false)}>
        <GitHubPanel onClose={()=>setShowGithub(false)} onImport={handleImport} showToast={showToast} existingUrls={new Set(videos.map(v=>v.url))}/>
      </Sheet>

      {toast && (
        <div style={{ position:"fixed", bottom:92, left:"50%", transform:"translateX(-50%)", background:toast.isGold?`linear-gradient(135deg,${C.gold},#FB923C)`:`linear-gradient(135deg,${C.purple},${C.pink})`, color:"#fff", padding:"11px 22px", borderRadius:99, fontWeight:800, fontSize:13, zIndex:400, boxShadow:`0 8px 28px rgba(139,92,246,.4)`, animation:"toastIn .25s ease", whiteSpace:"nowrap", display:"flex", alignItems:"center", gap:8 }}>
          <Sparkles size={14}/>{toast.msg}
        </div>
      )}
    </>
  );
}
