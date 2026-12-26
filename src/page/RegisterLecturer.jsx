import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { supabase } from "../utils/supabaseClient";
import AnimatedBackground from "../component/AnimatedBackground";
import Logo from "../assets/smartickk.png";

/* ---------- badge helpers ---------- */

const hashString = (s) => {
  let x = 2166136261;
  for (let i = 0; i < s.length; i++) {
    x ^= s.charCodeAt(i);
    x = Math.imul(x, 16777619);
  }
  return x >>> 0;
};

// Decorative QR-looking pattern generated from the typed details (not a real code)
const QR = 21;
const buildQr = (seed) => {
  let s = seed || 1;
  const rnd = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const cells = [];
  for (let r = 0; r < QR; r++) {
    for (let c = 0; c < QR; c++) {
      const inFinder = (r < 8 && c < 8) || (r < 8 && c > 12) || (r > 12 && c < 8);
      if (!inFinder && rnd() > 0.5) cells.push([r, c]);
    }
  }
  return cells;
};

const Finder = ({ x, y }) => (
  <>
    <rect x={x} y={y} width="7" height="7" fill="#0B2540" />
    <rect x={x + 1} y={y + 1} width="5" height="5" fill="#fff" />
    <rect x={x + 2} y={y + 2} width="3" height="3" fill="#0B2540" />
  </>
);

const LecturerBadge = ({ fullName, email, phone, created }) => {
  const stageRef = useRef(null);
  const badgeRef = useRef(null);
  const reduce = useRef(false);

  useEffect(() => {
    reduce.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  const seed = hashString(`${fullName}|${email}|${phone}`);
  const cells = useMemo(() => buildQr(seed), [seed]);
  const lecturerId = `SMK-${(seed % 900000) + 100000}`;
  const initials =
    fullName
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join("") || "?";

  const onMove = (e) => {
    if (reduce.current || !stageRef.current || !badgeRef.current) return;
    const r = stageRef.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    const b = badgeRef.current;
    b.style.transform = `rotateY(${(x - 0.5) * 26}deg) rotateX(${-(y - 0.5) * 22}deg)`;
    b.style.setProperty("--mx", `${x * 100}%`);
    b.style.setProperty("--my", `${y * 100}%`);
  };
  const onLeave = () => {
    if (badgeRef.current) {
      badgeRef.current.style.transform = "rotateY(-10deg) rotateX(5deg)";
    }
  };

  return (
    <div>
      <div
        ref={stageRef}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        className="grid place-items-center p-2.5 [perspective:1000px]"
      >
        <div
          ref={badgeRef}
          style={{ transform: "rotateY(-10deg) rotateX(5deg)" }}
          className="relative w-[min(330px,86vw)] overflow-hidden rounded-[28px] border border-white/20 bg-gradient-to-br from-[#16224F] to-[#0C1331] p-[22px] shadow-[0_40px_80px_-30px_rgba(59,130,246,0.65)] transition-transform duration-150 ease-out"
        >
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(circle at var(--mx,30%) var(--my,20%), rgba(255,255,255,0.22), transparent 45%)",
            }}
          />
          <div className="mx-auto mb-[18px] h-2 w-16 rounded-full bg-[#060A18] shadow-[inset_0_1px_3px_rgba(0,0,0,0.6)]" />

          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 font-display text-[0.95rem] font-semibold text-white">
              <img src={Logo} alt="" className="h-6 w-6 object-contain" />
              smartickk
            </span>
            <span className="rounded-full bg-cyan-300/15 px-3 py-1 text-[0.72rem] font-semibold text-cyan-300">
              Lecturer
            </span>
          </div>

          <div className="my-[22px] flex items-center gap-3.5">
            <div className="flex h-[62px] w-[62px] shrink-0 items-center justify-center rounded-[18px] bg-gradient-to-br from-blue-500 to-cyan-300 font-display text-[1.35rem] font-bold text-[#04122B]">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="break-words font-display text-[1.15rem] font-semibold text-white">
                {fullName.trim() || "Your name"}
              </p>
              <p className="mt-0.5 break-all text-[0.84rem] text-[#A9B8D9]">
                {email.trim() || "you@college.edu"}
              </p>
              <p className="mt-0.5 break-all text-[0.84rem] text-[#A9B8D9]">
                {phone.trim() || "Phone number"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5 border-t border-white/10 pt-4">
            <svg
              viewBox={`0 0 ${QR} ${QR}`}
              shapeRendering="crispEdges"
              aria-hidden="true"
              className="h-[76px] w-[76px] shrink-0 rounded-[10px] bg-white p-[5px]"
            >
              <Finder x={0} y={0} />
              <Finder x={14} y={0} />
              <Finder x={0} y={14} />
              {cells.map(([r, c]) => (
                <rect key={`${r}-${c}`} x={c} y={r} width="1" height="1" fill="#0B2540" />
              ))}
            </svg>
            <div>
              <p className="text-[0.72rem] text-[#A9B8D9]">Lecturer ID preview</p>
              <p className="mt-0.5 font-display text-[1.05rem] font-semibold tracking-wide text-white">
                {lecturerId}
              </p>
            </div>
          </div>

          <div
            className={`rb-stamp absolute bottom-24 right-4 rounded-[10px] border-[3px] border-emerald-400 bg-[#060A18]/60 px-3 py-1.5 font-display text-sm font-bold text-emerald-400 ${
              created ? "rb-stamp-on" : ""
            }`}
          >
            ACCOUNT CREATED
          </div>
        </div>
      </div>
      <p className="mt-3 text-center text-sm text-[#A9B8D9]">
        The badge changes with your details. It’s a preview only.
      </p>
    </div>
  );
};

/* ---------- page ---------- */

const inputClass =
  "w-full rounded-[14px] border border-white/10 bg-white/[0.05] px-3.5 py-3 text-white outline-none transition-all placeholder:text-[#6F82A8] focus:border-cyan-300/60 focus:bg-white/[0.08] focus:ring-4 focus:ring-cyan-300/10";
const labelClass = "mb-1.5 block text-sm font-medium text-[#C5D3F0]";

const RegisterLecturer = () => {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [created, setCreated] = useState(false);
  const timerRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const previous = document.body.style.backgroundColor;
    document.body.style.backgroundColor = "#060A18";
    return () => {
      document.body.style.backgroundColor = previous;
      clearTimeout(timerRef.current);
    };
  }, []);

  const handleRegister = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      setIsLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
            phone_number: phoneNumber,
          },
        },
      });

      if (error) throw error;

      // The database trigger inserts the profile automatically.
      let destination;
      if (data.session) {
        toast.success("Registration successful!");
        destination = "/classSchedule";
      } else {
        toast.success("Check your email to confirm your account.");
        destination = "/loginLecturer";
      }

      // Show the "account created" stamp briefly, then go to the same page as before
      setCreated(true);
      timerRef.current = setTimeout(() => navigate(destination), 1400);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const pwType = showPw ? "text" : "password";

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#060A18] text-[#E6EDFF]">
      <AnimatedBackground />

      <div className="relative z-10 mx-auto max-w-6xl px-5 pb-12">
        <header className="flex items-center justify-between py-5">
          <Link
            to="/"
            className="text-sm font-medium text-[#B4C3E3] transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300"
          >
            ← Back to home
          </Link>
          <span className="flex items-center gap-2 font-display text-lg font-semibold text-white">
            <img src={Logo} alt="" className="h-8 w-8 object-contain" />
            smartickk
          </span>
        </header>

        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
          <form
            onSubmit={handleRegister}
            className="rounded-[26px] border border-white/10 bg-white/[0.05] p-6 shadow-[0_30px_80px_-30px_rgba(139,92,246,0.5)] backdrop-blur-xl sm:p-7"
          >
            <h1 className="font-display text-3xl font-bold leading-tight text-white sm:text-4xl">
              Create your lecturer account
            </h1>
            <p className="mb-6 mt-2 text-[#A9B8D9]">
              Watch your badge fill in as you type.
            </p>

            <div className="grid gap-3.5">
              <div>
                <label htmlFor="fullName" className={labelClass}>Full name</label>
                <input
                  id="fullName"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  autoComplete="name"
                  placeholder="Your full name"
                  required
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="email" className={labelClass}>Email</label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  placeholder="you@college.edu"
                  required
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="phoneNumber" className={labelClass}>Phone number</label>
                <input
                  id="phoneNumber"
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  autoComplete="tel"
                  placeholder="Your phone number"
                  required
                  className={inputClass}
                />
              </div>
              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="password" className={labelClass}>Password</label>
                  <input
                    id="password"
                    type={pwType}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                    placeholder="Password"
                    required
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="confirmPassword" className={labelClass}>Confirm</label>
                  <input
                    id="confirmPassword"
                    type={pwType}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                    placeholder="Repeat password"
                    required
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex cursor-pointer items-center gap-2 text-sm text-[#A9B8D9]">
                  <input
                    type="checkbox"
                    checked={showPw}
                    onChange={(e) => setShowPw(e.target.checked)}
                    className="h-4 w-4 accent-cyan-300"
                  />
                  Show passwords
                </label>
                {confirmPassword && (
                  <span
                    aria-live="polite"
                    className={`text-xs ${
                      confirmPassword === password ? "text-emerald-300" : "text-rose-300"
                    }`}
                  >
                    {confirmPassword === password
                      ? "Passwords match"
                      : "Passwords don’t match yet"}
                  </span>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading || created}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-blue-500 to-cyan-300 px-6 py-3.5 font-semibold text-[#04122B] shadow-[0_10px_40px_-10px_rgba(34,211,238,0.6)] transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300 disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0"
            >
              {isLoading && (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#04122B]/30 border-t-[#04122B]" />
              )}
              {created ? "Account created" : isLoading ? "Creating..." : "Create account"}
            </button>

            <p className="mt-4 text-center text-sm text-[#A9B8D9]">
              Already have an account?{" "}
              <Link
                to="/loginLecturer"
                className="font-semibold text-cyan-300 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300"
              >
                Login
              </Link>
            </p>
          </form>

          <LecturerBadge
            fullName={fullName}
            email={email}
            phone={phoneNumber}
            created={created}
          />
        </div>
      </div>
    </div>
  );
};

export default RegisterLecturer;