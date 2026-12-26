import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { supabase } from "../utils/supabaseClient";
import AnimatedBackground from "../component/AnimatedBackground";
import Logo from "../assets/smartickk.png";

/* ---------- sample live feed (placeholder data, for show only) ---------- */

const TOTAL = 48;

const makeItem = (id) => {
  const ok = id % 7 !== 0;
  const matric = `2024/${String(((id * 3) % TOTAL) + 1).padStart(3, "0")}`;
  const distance = ok ? 4 + ((id * 37) % 86) : 120 + ((id * 53) % 180);
  return { id, ok, matric, distance };
};

const initialItems = () => [4, 3, 2, 1].map(makeItem);
const initialCount = () => initialItems().filter((i) => i.ok).length;

const LiveFeed = () => {
  const [items, setItems] = useState(initialItems);
  const [count, setCount] = useState(initialCount);
  const idRef = useRef(4);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const timer = setInterval(() => {
      idRef.current += 1;
      const item = makeItem(idRef.current);
      setItems((prev) => [item, ...prev].slice(0, 5));
      if (item.ok) setCount((c) => (c >= TOTAL ? 1 : c + 1));
    }, 1700);

    return () => clearInterval(timer);
  }, []);

  return (
    <div
      aria-label="Sample live attendance feed"
      className="max-w-md rounded-3xl border border-white/10 bg-white/[0.05] p-5 shadow-[0_30px_80px_-30px_rgba(59,130,246,0.5)] backdrop-blur-xl"
    >
      <div className="mb-3.5 flex items-center justify-between">
        <span className="flex items-center gap-2 font-display text-[0.95rem] font-semibold text-white">
          <span className="relative flex h-2.5 w-2.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
          </span>
          Live attendance
        </span>
        <span className="text-sm text-[#A9B8D9]">
          <b className="font-display text-xl text-white">{count}</b> of {TOTAL} present
        </span>
      </div>

      <div className="mb-3.5 h-1.5 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-300 transition-[width] duration-500"
          style={{ width: `${(count / TOTAL) * 100}%` }}
        />
      </div>

      <ul className="flex h-[290px] flex-col gap-2 overflow-hidden">
        {items.map((item) => (
          <li
            key={item.id}
            className="lf-in flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.04] px-3 py-2.5"
          >
            <span
              className={`flex h-[34px] w-[34px] shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                item.ok
                  ? "bg-emerald-400/20 text-emerald-300"
                  : "bg-rose-400/20 text-rose-300"
              }`}
            >
              {item.ok ? "✓" : "×"}
            </span>
            <span className="flex-1 text-[0.92rem] font-medium text-white">
              {item.matric}
              <small className="block text-[0.78rem] font-normal text-[#A9B8D9]">
                {item.distance} m from class
              </small>
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                item.ok
                  ? "bg-emerald-400/15 text-emerald-200"
                  : "bg-rose-400/15 text-rose-200"
              }`}
            >
              {item.ok ? "Present" : "Out of range"}
            </span>
          </li>
        ))}
      </ul>

      <p className="mt-3 text-xs text-[#7F92B8]">
        Sample activity with placeholder numbers.
      </p>
    </div>
  );
};

/* ---------- page ---------- */

const inputClass =
  "w-full rounded-[14px] border border-white/10 bg-white/[0.05] px-3.5 py-3 text-white outline-none transition-all placeholder:text-[#6F82A8] focus:border-cyan-300/60 focus:bg-white/[0.08] focus:ring-4 focus:ring-cyan-300/10";
const labelClass = "mb-1.5 block text-sm font-medium text-[#C5D3F0]";

const LoginLecturer = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const previous = document.body.style.backgroundColor;
    document.body.style.backgroundColor = "#060A18";
    return () => {
      document.body.style.backgroundColor = previous;
    };
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      toast.success("Login successful");
      navigate("/classDetails");
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setIsLoading(false);
    }
  };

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

        <div className="grid min-h-[70vh] items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
          {/* Left: live feed (large screens only) */}
          <div className="hidden lg:block">
            <h1 className="font-display text-5xl font-bold leading-[1.06] tracking-tight text-white">
              Your classes are waiting.
            </h1>
            <p className="mb-7 mt-4 max-w-md text-lg leading-relaxed text-[#A9B8D9]">
              Log in to schedule classes, show your QR code and watch attendance
              come in.
            </p>
            <LiveFeed />
          </div>

          {/* Right: login form */}
          <form
            onSubmit={handleLogin}
            className="mx-auto w-full max-w-md rounded-[26px] border border-white/10 bg-white/[0.05] p-7 shadow-[0_30px_80px_-30px_rgba(139,92,246,0.5)] backdrop-blur-xl"
          >
            <h2 className="font-display text-3xl font-bold text-white">
              Welcome back!
            </h2>
            <p className="mb-6 mt-1 text-[#A9B8D9]">Log in to continue.</p>

            <div className="grid gap-4">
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
                <label htmlFor="password" className={labelClass}>Password</label>
                <input
                  id="password"
                  type={showPw ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  placeholder="Your password"
                  required
                  className={inputClass}
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-sm text-[#A9B8D9]">
                <input
                  type="checkbox"
                  checked={showPw}
                  onChange={(e) => setShowPw(e.target.checked)}
                  className="h-4 w-4 accent-cyan-300"
                />
                Show password
              </label>

              {error && (
                <p role="alert" className="text-sm text-rose-300">
                  {error}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-blue-500 to-cyan-300 px-6 py-3.5 font-semibold text-[#04122B] shadow-[0_10px_40px_-10px_rgba(34,211,238,0.6)] transition-all duration-200 hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300 disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0"
            >
              {isLoading && (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#04122B]/30 border-t-[#04122B]" />
              )}
              {isLoading ? "Logging in..." : "Login"}
            </button>

            <p className="mt-5 text-center text-sm text-[#A9B8D9]">
              Don’t have an account?{" "}
              <Link
                to="/registerLecturer"
                className="font-semibold text-cyan-300 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300"
              >
                Register Now
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
};

export default LoginLecturer;