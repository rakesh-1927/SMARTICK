import { useId, useRef, useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import axios from "axios";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapContainer, TileLayer, Marker, Circle, useMap, useMapEvents } from "react-leaflet";
import { QRCodeSVG } from "qrcode.react";
import { supabase } from "../utils/supabaseClient";
import useUserDetails from "../hooks/useUserDetails";
import logo from "../assets/smartickk.png";

// Leaflet marker configuration
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png",
});

const APP_URL = window.location.origin;
const RADIUS_M = 100;
const DEFAULT_CENTER = [21.1592, 79.0806];
const STEPS = ["Course", "Venue", "Time", "Date", "Review"];

/* ---------- small helpers ---------- */
const pad = (n) => String(n).padStart(2, "0");
const to24 = ({ h, m, ap }) => `${pad((h % 12) + (ap === "PM" ? 12 : 0))}:${pad(m)}`;
const toDateStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fmtTime = ({ h, m, ap }) => `${h}:${pad(m)} ${ap}`;
const fmtDate = (d) =>
  d ? d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" }) : "Not chosen";
const sameDay = (a, b) =>
  a && b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/* ---------- shared styles ---------- */
const glass = "rounded-3xl border border-white/[0.12] bg-white/[0.05] backdrop-blur-xl";
const gradientBtn =
  "inline-flex items-center justify-center rounded-full bg-gradient-to-r from-[#3B82F6] to-[#5EE0F0] px-7 py-3 font-display font-semibold text-[#0A1230] shadow-[0_12px_40px_-10px_rgba(59,130,246,0.7)] transition hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-60";
const ghostBtn =
  "inline-flex items-center justify-center rounded-full border border-white/[0.12] bg-white/[0.05] px-7 py-3 font-semibold text-white transition hover:bg-white/10";
const chipBtn =
  "rounded-full border border-white/[0.12] bg-white/[0.05] px-3 py-1 text-xs text-[#9FB0D3] transition hover:border-[#5EE0F0] hover:text-white";
const inputCls =
  "w-full rounded-2xl border border-white/[0.12] bg-white/[0.06] px-4 py-3 text-white placeholder:text-[#6B7BA0] outline-none transition focus:border-[#5EE0F0] focus:bg-white/[0.09] focus:ring-4 focus:ring-[#5EE0F0]/10";

const Field = ({ label, id, area, invalid, ...props }) => (
  <div className={`grid gap-1.5 ${invalid ? "cs-shake" : ""}`}>
    <label htmlFor={id} className="text-sm font-semibold text-white">{label}</label>
    {area ? (
      <textarea id={id} rows="2" className={inputCls} {...props} />
    ) : (
      <input id={id} type="text" autoComplete="off" className={inputCls} {...props} />
    )}
  </div>
);

const Heading = ({ title, text, center }) => (
  <div className={center ? "text-center" : ""}>
    <h2 className="font-display text-2xl font-semibold text-white">{title}</h2>
    <p className="mt-1 text-sm text-[#9FB0D3]">{text}</p>
  </div>
);

/* ---------- animated clock ---------- */
const cumulative = (ref, target) => {
  if (ref.current === null) ref.current = target;
  else ref.current += ((target - ref.current) % 360 + 540) % 360 - 180;
  return ref.current;
};

const TICKS = Array.from({ length: 60 }, (_, i) => {
  const a = (i * 6 * Math.PI) / 180;
  const big = i % 5 === 0;
  const r1 = big ? 100 : 104;
  return {
    big,
    x1: 120 + r1 * Math.sin(a),
    y1: 120 - r1 * Math.cos(a),
    x2: 120 + 110 * Math.sin(a),
    y2: 120 - 110 * Math.cos(a),
  };
});

const ClockPicker = ({ value, onChange }) => {
  const { h, m, ap } = value;
  const uid = useId().replace(/:/g, "");
  const [mode, setMode] = useState("h");
  const svgRef = useRef(null);
  const dragging = useRef(false);
  const angH = useRef(null);
  const angM = useRef(null);
  const isH = mode === "h";
  const rotH = cumulative(angH, (h % 12) * 30 + m * 0.5);
  const rotM = cumulative(angM, m * 6);

  const setFromPointer = (e) => {
    const r = svgRef.current.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    const a = ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;

    if (isH) {
      const v = Math.round(a / 30) % 12;
      onChange({ ...value, h: v === 0 ? 12 : v });
    } else {
      onChange({ ...value, m: Math.round(a / 6) % 60 });
    }
  };

  const onKeyDown = (e) => {
    const d = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    if (isH) onChange({ ...value, h: ((h - 1 + d + 12) % 12) + 1 });
    else onChange({ ...value, m: (m + d + 60) % 60 });
  };

  const timeBtn = (active) =>
    `rounded-xl px-2 py-0.5 transition ${active ? "bg-white/10 text-white ring-1 ring-[#5EE0F0]" : "text-[#9FB0D3]"}`;

  return (
    <div className="grid w-full justify-items-center gap-3">
      <svg
        ref={svgRef}
        viewBox="-6 -6 252 252"
        className="w-full max-w-[300px] cursor-pointer touch-none overflow-visible"
        role="slider"
        aria-label="Class start time. Drag the hand."
        aria-valuetext={fmtTime(value)}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={(e) => {
          dragging.current = true;
          try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* ignore */ }
          setFromPointer(e);
        }}
        onPointerMove={(e) => dragging.current && setFromPointer(e)}
        onPointerUp={() => {
          if (!dragging.current) return;
          dragging.current = false;
          if (isH) setMode("m");
        }}
      >
        <defs>
          <linearGradient id={`cg${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#3B82F6" />
            <stop offset="1" stopColor="#5EE0F0" />
          </linearGradient>
          <radialGradient id={`cr${uid}`}>
            <stop offset="0" stopColor="#5EE0F0" stopOpacity=".22" />
            <stop offset="1" stopColor="#5EE0F0" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle className="cs-breathe" cx="120" cy="120" r="124" fill={`url(#cr${uid})`} />
        <circle cx="120" cy="120" r="116" fill="rgba(255,255,255,.04)" stroke="rgba(255,255,255,.12)" />

        {TICKS.map((t, i) => (
          <line
            key={i}
            x1={t.x1}
            y1={t.y1}
            x2={t.x2}
            y2={t.y2}
            stroke={t.big ? "rgba(255,255,255,.4)" : "rgba(255,255,255,.18)"}
            strokeWidth={t.big ? 2 : 1}
          />
        ))}

        {Array.from({ length: 12 }, (_, k) => {
          const i = k + 1;
          const v = isH ? i : i === 12 ? 0 : i * 5;
          const a = (i * 30 * Math.PI) / 180;
          const on = isH ? h === i : m === v;

          return (
            <text
              key={i}
              x={120 + 84 * Math.sin(a)}
              y={120 - 84 * Math.cos(a)}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize="12.5"
              fontWeight={on ? 700 : 500}
              fill={on ? "#0A1230" : "#9FB0D3"}
              style={{ pointerEvents: "none" }}
            >
              {isH ? v : pad(v)}
            </text>
          );
        })}

        <g className="cs-hand" style={{ transform: `rotate(${rotH}deg)`, transformOrigin: "120px 120px", opacity: isH ? 1 : 0.5 }}>
          <line x1="120" y1="120" x2="120" y2={isH ? 36 : 62} stroke={`url(#cg${uid})`} strokeWidth="6" strokeLinecap="round" />
          <circle cx="120" cy={isH ? 36 : 62} r={isH ? 17 : 9} fill={`url(#cg${uid})`} />
        </g>

        <g className="cs-hand" style={{ transform: `rotate(${rotM}deg)`, transformOrigin: "120px 120px", opacity: isH ? 0.5 : 1 }}>
          <line x1="120" y1="120" x2="120" y2={isH ? 58 : 30} stroke={`url(#cg${uid})`} strokeWidth="3" strokeLinecap="round" />
          <circle cx="120" cy={isH ? 58 : 30} r={isH ? 9 : 17} fill={`url(#cg${uid})`} />
        </g>

        <circle cx="120" cy="120" r="7" fill="#EAF2FF" />
        <circle cx="120" cy="120" r="3" fill="#0A1230" />
      </svg>

      <div className="flex items-center gap-3">
        <div className="flex items-baseline font-display text-4xl font-bold tabular-nums text-white">
          <button type="button" className={timeBtn(isH)} onClick={() => setMode("h")}>{pad(h)}</button>
          <span className="text-[#6B7BA0]">:</span>
          <button type="button" className={timeBtn(!isH)} onClick={() => setMode("m")}>{pad(m)}</button>
        </div>

        <div className="relative grid overflow-hidden rounded-xl border border-white/[0.12]">
          <i
            className="absolute inset-x-0 top-0 h-1/2 bg-[#5EE0F0] transition-transform duration-300"
            style={{ transform: ap === "AM" ? "translateY(0)" : "translateY(100%)" }}
          />
          {["AM", "PM"].map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => onChange({ ...value, ap: v })}
              className={`relative z-10 px-3 py-1.5 font-mono text-xs font-semibold transition ${ap === v ? "text-[#0A1230]" : "text-[#9FB0D3]"}`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ---------- calendar ---------- */
const CalendarPicker = ({ value, onChange }) => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const base = value || today;
  const [view, setView] = useState(new Date(base.getFullYear(), base.getMonth(), 1));
  const [popKey, setPopKey] = useState(0);

  const choose = (d) => {
    setPopKey((k) => k + 1);
    setView(new Date(d.getFullYear(), d.getMonth(), 1));
    onChange(d);
  };

  const plusDays = (n) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + n);
  const first = (view.getDay() + 6) % 7;
  const days = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
  const navBtn = "h-9 w-9 rounded-full border border-white/[0.12] bg-white/[0.05] text-white transition hover:scale-110 hover:border-[#5EE0F0]";

  return (
    <div className="grid w-full gap-3">
      <div className="flex items-center justify-between">
        <button type="button" aria-label="Previous month" className={navBtn} onClick={() => setView(new Date(view.getFullYear(), view.getMonth() - 1, 1))}>‹</button>
        <b className="font-display text-lg text-white">{view.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</b>
        <button type="button" aria-label="Next month" className={navBtn} onClick={() => setView(new Date(view.getFullYear(), view.getMonth() + 1, 1))}>›</button>
      </div>

      <div className="cs-rise grid grid-cols-7 gap-1" key={`${view.getFullYear()}-${view.getMonth()}`}>
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
          <span key={d} className="py-1 text-center font-mono text-[11px] uppercase text-[#6B7BA0]">{d}</span>
        ))}

        {Array.from({ length: first }, (_, i) => <i key={`b${i}`} />)}

        {Array.from({ length: days }, (_, i) => {
          const d = new Date(view.getFullYear(), view.getMonth(), i + 1);
          const sel = sameDay(d, value);
          const isToday = sameDay(d, today);

          return (
            <button
              key={sel ? `s${popKey}-${i}` : i}
              type="button"
              disabled={d < today}
              aria-label={d.toDateString()}
              aria-pressed={sel}
              onClick={() => choose(d)}
              className={`relative aspect-square rounded-xl text-sm tabular-nums transition
                ${sel ? "cs-pop bg-gradient-to-br from-[#3B82F6] to-[#5EE0F0] font-bold text-[#0A1230] shadow-[0_8px_24px_-6px_rgba(59,130,246,0.8)]"
                  : "text-white hover:scale-110 hover:bg-white/10 disabled:cursor-default disabled:text-white/20 disabled:hover:scale-100 disabled:hover:bg-transparent"}`}
            >
              {i + 1}
              {isToday && !sel && <span className="absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-[#5EE0F0]" />}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" className={chipBtn} onClick={() => choose(today)}>Today</button>
        <button type="button" className={chipBtn} onClick={() => choose(plusDays(1))}>Tomorrow</button>
        <button type="button" className={chipBtn} onClick={() => choose(plusDays(7))}>Next week</button>
      </div>

      <div className="text-sm text-[#9FB0D3]">{value ? fmtDate(value) : "No date chosen yet"}</div>
    </div>
  );
};

/* ---------- map ---------- */
const reverseGeocode = async (lat, lon) => {
  try {
    const { data } = await axios.get("https://nominatim.openstreetmap.org/reverse", {
      params: { format: "json", lat, lon },
    });
    return (data.display_name || "Unknown location").split(",").slice(0, 3).join(",").trim();
  } catch (err) {
    console.error("Reverse geocoding failed:", err);
    return "Unknown location";
  }
};

const ClickHandler = ({ onPick }) => {
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) });
  return null;
};

const FlyTo = ({ position }) => {
  const map = useMap();
  useEffect(() => {
    if (position) map.flyTo(position, Math.max(map.getZoom(), 16), { duration: 0.8 });
  }, [position, map]);
  return null;
};

const VenueMap = ({ value, onChange }) => {
  const [detecting, setDetecting] = useState(false);
  const pos = value ? [value.lat, value.lng] : null;

  const pick = async (lat, lng) => {
    onChange({ name: "Finding place name...", lat, lng });
    const name = await reverseGeocode(lat, lng);
    onChange({ name, lat, lng });
  };

  const detect = () => {
    if (!navigator.geolocation) return toast.error("Geolocation is not supported.");

    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        await pick(coords.latitude, coords.longitude);
        setDetecting(false);
      },
      (err) => {
        toast.error(err.message);
        setDetecting(false);
      },
      { enableHighAccuracy: true }
    );
  };

  return (
    <div className="grid w-full gap-3">
      <div className="cs-dark-map relative isolate h-[320px] overflow-hidden rounded-2xl border border-white/[0.12] sm:h-[380px]">
        <MapContainer center={pos || DEFAULT_CENTER} zoom={15} style={{ height: "100%", width: "100%" }}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ClickHandler onPick={pick} />
          <FlyTo position={pos} />
          {pos && (
            <>
              <Marker position={pos} />
              <Circle
                center={pos}
                radius={RADIUS_M}
                pathOptions={{
                  color: "#5EE0F0",
                  weight: 1.6,
                  dashArray: "7 7",
                  fillColor: "#3B82F6",
                  fillOpacity: 0.14,
                }}
              />
            </>
          )}
        </MapContainer>

        <button
          type="button"
          onClick={detect}
          disabled={detecting}
          className="absolute right-3 top-3 z-[500] rounded-full bg-gradient-to-r from-[#3B82F6] to-[#5EE0F0] px-4 py-2 text-[13px] font-semibold text-[#0A1230] shadow-lg disabled:opacity-60"
        >
          {detecting ? "Locating..." : "Use my location"}
        </button>

        {!pos && (
          <div className="pointer-events-none absolute bottom-3 left-3 z-[500] rounded-full border border-white/[0.12] bg-[#060A18]/75 px-3 py-1 text-xs text-[#9FB0D3]">
            Tap the map to place the pin
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="font-mono text-xs text-[#9FB0D3]">VENUE</div>
          <b className="font-display text-white">{value ? value.name : "No venue selected"}</b>
        </div>
        <div className="text-right font-mono text-xs text-[#9FB0D3]">
          <div>ATTENDANCE RADIUS {RADIUS_M} m</div>
          <div>{value ? `${value.lat.toFixed(5)}°N  ${value.lng.toFixed(5)}°E` : "-"}</div>
        </div>
      </div>

      {value && (
        <Field
          label="Venue name (you can edit it)"
          id="venueName"
          placeholder="e.g. Computer Lab 3"
          value={value.name}
          onChange={(e) => onChange({ ...value, name: e.target.value })}
        />
      )}
    </div>
  );
};

/* ---------- QR popup ---------- */
const QRPopup = ({ qrData, summary, onClose, onDone }) => {
  const linkRef = useRef(null);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(qrData);
      toast.success("Link copied");
    } catch {
      const r = document.createRange();
      r.selectNodeContents(linkRef.current);
      const s = window.getSelection();
      s.removeAllRanges();
      s.addRange(r);
      toast("Press Ctrl+C to copy");
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] grid place-items-center overflow-auto bg-[#030612]/80 p-5 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Class created"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="cs-rise grid w-full max-w-md justify-items-center gap-4 rounded-[28px] border border-white/[0.12] bg-gradient-to-b from-[#16224f] to-[#0c1537] p-7 text-center">
        <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-[#4ADE9A]">
          <i className="h-2 w-2 animate-ping rounded-full bg-[#4ADE9A]" />
          Class created
        </div>

        <h2 className="font-display text-2xl font-semibold text-white">
          {summary.title} · {summary.code}
        </h2>

        <div className="font-mono text-xs text-[#9FB0D3]">
          {summary.venue} · {summary.time} · {summary.date}
        </div>

        <div className="cs-wipe relative aspect-square w-full max-w-[260px] rounded-[22px] bg-[#F4F8FF] p-[18px]">
          <QRCodeSVG
            value={qrData}
            size={256}
            level="M"
            fgColor="#0A1230"
            bgColor="#F4F8FF"
            style={{ width: "100%", height: "100%" }}
          />
          <i className="cs-brk absolute left-1.5 top-1.5 h-7 w-7 rounded-tl-xl border-l-[3px] border-t-[3px] border-[#3B82F6]" />
          <i className="cs-brk absolute right-1.5 top-1.5 h-7 w-7 rounded-tr-xl border-r-[3px] border-t-[3px] border-[#3B82F6]" />
          <i className="cs-brk absolute bottom-1.5 left-1.5 h-7 w-7 rounded-bl-xl border-b-[3px] border-l-[3px] border-[#3B82F6]" />
          <i className="cs-brk absolute bottom-1.5 right-1.5 h-7 w-7 rounded-br-xl border-b-[3px] border-r-[3px] border-[#3B82F6]" />
          <i className="cs-scan absolute inset-x-2.5 h-[3px] rounded bg-gradient-to-r from-transparent via-[#5EE0F0] to-transparent shadow-[0_0_18px_#5EE0F0]" />
        </div>

        <div className="flex w-full items-center gap-2 rounded-2xl border border-white/[0.12] bg-white/[0.05] py-2 pl-4 pr-2">
          <code ref={linkRef} className="min-w-0 flex-1 truncate font-mono text-xs text-[#9FB0D3]">
            {qrData}
          </code>
          <button type="button" onClick={copy} className="rounded-xl bg-[#5EE0F0] px-3.5 py-1.5 text-[13px] font-semibold text-[#0A1230]">
            Copy
          </button>
        </div>

        <p className="text-[13px] text-[#9FB0D3]">
          Students scan this QR to open the attendance page. They can mark attendance only within {RADIUS_M} m of the venue.
        </p>

        {/* NEW BUTTON: Open student attendance page on this computer */}
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            className={gradientBtn}
            onClick={() => window.open(qrData, "_blank", "noopener,noreferrer")}
          >
            Open Student Page
          </button>

          <button type="button" className={ghostBtn} onClick={onDone}>
            Done
          </button>

          <button type="button" className={ghostBtn} onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------- main page ---------- */
const ClassSchedule = () => {
  const navigate = useNavigate();
  const { userDetails } = useUserDetails();

  const [step, setStep] = useState(0);
  const [formData, setFormData] = useState({
    courseTitle: "",
    courseCode: "",
    note: "",
  });
  const [venue, setVenue] = useState(null);
  const [time, setTime] = useState({ h: 9, m: 30, ap: "AM" });
  const [date, setDate] = useState(null);
  const [qrData, setQrData] = useState("");
  const [isQRModalOpen, setIsQRModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [shake, setShake] = useState(0);

  const setField = (name) => (e) =>
    setFormData({ ...formData, [name]: e.target.value });

  const stepError = (i) => {
    if (i === 0 && !formData.courseTitle.trim()) return "Add a course title first.";
    if (i === 0 && !formData.courseCode.trim()) return "Add a course code first.";
    if (i === 1 && !venue) return "Tap the map to select a venue.";
    if (i === 3 && !date) return "Choose a date for the class.";
    return null;
  };

  const goTo = (target) => {
    if (target > step) {
      for (let i = step; i < target; i++) {
        const err = stepError(i);
        if (err) {
          toast.error(err);
          setShake((s) => s + 1);
          setStep(i);
          return;
        }
      }
    }
    setStep(Math.max(0, Math.min(STEPS.length - 1, target)));
  };

  const handleSubmit = async () => {
    if (!userDetails || !userDetails.lecturer_id) {
      return toast.error("User not logged in or details loading...");
    }

    for (let i = 0; i < 4; i++) {
      const err = stepError(i);
      if (err) {
        toast.error(err);
        setStep(i);
        return;
      }
    }

    setIsSaving(true);

    const { courseTitle, courseCode, note } = formData;
    const dateStr = toDateStr(date);
    const locationGeography = `SRID=4326;POINT(${venue.lng} ${venue.lat})`;

    const { data, error } = await supabase
      .from("classes")
      .insert([
        {
          course_title: courseTitle.trim(),
          course_code: courseCode.trim(),
          time: new Date(`${dateStr}T${to24(time)}`).toISOString(),
          date: new Date(dateStr).toISOString(),
          location: locationGeography,
          note,
          lecturer_id: userDetails.lecturer_id,
          location_name: venue.name,
        },
      ])
      .select("course_id");

    setIsSaving(false);

    if (error) return toast.error(error.message);

    toast.success("Class created!");

    const generatedCourseId = data[0]?.course_id;

    setQrData(
      `${APP_URL}/attendance?courseId=${generatedCourseId}&courseCode=${encodeURIComponent(courseCode.trim())}&lat=${venue.lat}&lng=${venue.lng}`
    );

    setIsQRModalOpen(true);
  };

  const summaryRows = [
    ["Course", `${formData.courseTitle || "-"} · ${formData.courseCode || "-"}`],
    ["Venue", venue?.name || "Not selected"],
    ["Time", fmtTime(time)],
    ["Date", fmtDate(date)],
  ];

  return (
    <div className="relative min-h-screen font-sans text-white">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#060A18]">
        <div className="bg-orb bg-orb-1" />
        <div className="bg-orb bg-orb-2" />
        <div className="bg-orb bg-orb-3" />
        <div className="bg-grid absolute inset-0" />
        <div className="bg-vignette absolute inset-0" />
      </div>

      <div className="relative z-10 mx-auto max-w-5xl px-4 pb-16 pt-5 sm:px-6">
        <header className="mb-6 flex items-center justify-between">
          <Link to="/classDetails" className="flex items-center gap-2.5 font-display text-xl font-semibold text-white">
            <img src={logo} alt="" className="h-8 w-8 object-contain" />
            smartickk
          </Link>

          <Link to="/classDetails" className="rounded-full border border-white/[0.12] bg-white/[0.05] px-4 py-2 text-sm font-medium text-white transition hover:border-[#5EE0F0]">
            Back
          </Link>
        </header>

        <div className="mb-6 grid gap-1.5">
          <div className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#5EE0F0]">
            Create class
          </div>
          <h1 className="font-display text-3xl font-bold leading-tight sm:text-5xl">
            Schedule a class. <span className="lp-gradient-text">Share one QR.</span>
          </h1>
          <p className="max-w-xl text-[#9FB0D3]">
            Set the course, venue, time and date. Students scan the QR and can mark attendance only within {RADIUS_M} m of the venue.
          </p>
        </div>

        <div className="grid items-start gap-5 md:grid-cols-[220px_minmax(0,1fr)]">
          <nav className={`${glass} flex gap-1 p-2 md:grid md:p-4`} aria-label="Steps">
            {STEPS.map((s, i) => (
              <button
                key={s}
                type="button"
                onClick={() => goTo(i)}
                className={`flex flex-1 flex-col items-center gap-1 rounded-2xl px-1 py-2 text-[11px] transition md:flex-row md:gap-3 md:px-3 md:py-3 md:text-sm
                  ${i === step ? "bg-white/10 text-white" : "text-[#9FB0D3]"}`}
              >
                <i
                  className={`grid h-7 w-7 flex-none place-items-center rounded-full font-mono text-xs not-italic
                    ${i < step ? "bg-[#4ADE9A] text-[#0A1230]" : i === step ? "bg-gradient-to-br from-[#3B82F6] to-[#5EE0F0] text-[#0A1230]" : "border border-white/[0.12]"}`}
                >
                  {i < step ? "✓" : i + 1}
                </i>
                {s}
              </button>
            ))}
          </nav>

          <section className={`${glass} grid min-h-[460px] content-start gap-5 overflow-hidden p-4 sm:p-7`}>
            <div className="h-1 overflow-hidden rounded bg-white/10">
              <i
                className="block h-full bg-gradient-to-r from-[#3B82F6] to-[#5EE0F0] transition-all duration-500"
                style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
              />
            </div>

            <div className="cs-rise grid justify-items-center gap-5" key={step}>
              {step === 0 && (
                <div className="grid w-full gap-5">
                  <Heading title="Which class is this?" text="Name it the way students know it." />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field
                      key={`t${shake}`}
                      label="Course title"
                      id="courseTitle"
                      placeholder="e.g. Data Structures"
                      value={formData.courseTitle}
                      onChange={setField("courseTitle")}
                      invalid={shake > 0 && !formData.courseTitle.trim()}
                    />
                    <Field
                      key={`c${shake}`}
                      label="Course code"
                      id="courseCode"
                      placeholder="e.g. CO3101"
                      value={formData.courseCode}
                      onChange={setField("courseCode")}
                      invalid={shake > 0 && !formData.courseCode.trim()}
                    />
                  </div>
                  <Field
                    area
                    label="Note for students (optional)"
                    id="note"
                    placeholder="e.g. Bring your lab journal"
                    value={formData.note}
                    onChange={setField("note")}
                  />
                </div>
              )}

              {step === 1 && (
                <div className="grid w-full gap-5">
                  <Heading title="Where will it happen?" text="Tap the map. The dashed circle is the 100 m attendance zone." />
                  <VenueMap value={venue} onChange={setVenue} />
                </div>
              )}

              {step === 2 && (
                <>
                  <Heading center title="What time does it start?" text="Drag the hand to the hour, then to the minute." />
                  <div className="w-full max-w-[340px]">
                    <ClockPicker value={time} onChange={setTime} />
                  </div>
                </>
              )}

              {step === 3 && (
                <>
                  <Heading center title="Which day?" text="Past dates are disabled." />
                  <div className="w-full max-w-[400px]">
                    <CalendarPicker value={date} onChange={setDate} />
                  </div>
                </>
              )}

              {step === 4 && (
                <div className="grid w-full gap-5">
                  <Heading center title="Check and create" text="Everything look right?" />
                  <div className="grid gap-2.5">
                    {summaryRows.concat(formData.note ? [["Note", formData.note]] : []).map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-3 rounded-2xl border border-white/[0.12] bg-white/[0.05] px-4 py-3">
                        <small className="text-[#9FB0D3]">{k}</small>
                        <b className="break-words text-right font-display">{v}</b>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-auto flex justify-between gap-3">
              {step > 0 ? (
                <button type="button" className={ghostBtn} onClick={() => setStep(step - 1)}>
                  Back
                </button>
              ) : (
                <span />
              )}

              {step < STEPS.length - 1 ? (
                <button type="button" className={gradientBtn} onClick={() => goTo(step + 1)}>
                  Continue →
                </button>
              ) : (
                <button type="button" className={gradientBtn} onClick={handleSubmit} disabled={isSaving}>
                  {isSaving ? "Creating..." : "Generate QR"}
                </button>
              )}
            </div>
          </section>
        </div>
      </div>

      {isQRModalOpen && (
        <QRPopup
          qrData={qrData}
          summary={{
            title: formData.courseTitle,
            code: formData.courseCode,
            venue: venue?.name,
            time: fmtTime(time),
            date: date ? date.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "",
          }}
          onClose={() => setIsQRModalOpen(false)}
          onDone={() => navigate("/classDetails")}
        />
      )}
    </div>
  );
};

export default ClassSchedule;