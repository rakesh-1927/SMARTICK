import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FiCalendar, FiCheckCircle, FiClock, FiUsers } from "react-icons/fi";
import AnimatedBackground from "../component/AnimatedBackground";
import logo from "../assets/smartickk.png";

/* ---------- small helpers ---------- */

const btnPrimary =
  "inline-flex items-center justify-center rounded-full bg-gradient-to-r from-blue-500 to-cyan-300 px-8 py-3.5 font-semibold text-[#04122B] shadow-[0_10px_40px_-10px_rgba(34,211,238,0.6)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_50px_-8px_rgba(34,211,238,0.85)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300";
const btnGhost =
  "inline-flex items-center justify-center rounded-full border border-white/20 bg-white/[0.06] px-8 py-3.5 font-semibold text-white backdrop-blur transition-all duration-200 hover:-translate-y-0.5 hover:border-white/40 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300";
const glass =
  "rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-xl";

// Slightly pulls a button toward the cursor (desktop mouse only, never with reduced motion)
const Magnetic = ({ children }) => {
  const ref = useRef(null);
  const enabled = useRef(false);

  useEffect(() => {
    enabled.current =
      window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  const clamp = (v) => Math.max(-8, Math.min(8, v));
  const onMove = (e) => {
    if (!enabled.current) return;
    const r = ref.current.getBoundingClientRect();
    const x = clamp((e.clientX - (r.left + r.width / 2)) * 0.18);
    const y = clamp((e.clientY - (r.top + r.height / 2)) * 0.18);
    ref.current.style.transform = `translate(${x}px, ${y}px)`;
  };
  const onLeave = () => {
    if (ref.current) ref.current.style.transform = "";
  };

  return (
    <span
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className="inline-block transition-transform duration-200 ease-out"
    >
      {children}
    </span>
  );
};

// Fades content in the first time it scrolls into view
const Reveal = ({ children, delay = 0, className = "" }) => {
  const ref = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`lp-reveal ${shown ? "is-shown" : ""} ${className}`}
      style={{ "--d": `${delay}ms` }}
    >
      {children}
    </div>
  );
};

const CollegeBadge = ({ width = "w-72 sm:w-96" }) => (
  <div
    className={`${width} aspect-[464/240] overflow-hidden rounded-2xl bg-white shadow-[0_10px_40px_-12px_rgba(34,211,238,0.4)]`}
  >
    <img
      src="/ghrcem-logo.png"
      alt="G H Raisoni College of Engineering and Management, Nagpur"
      className="h-full w-full object-cover"
    />
  </div>
);

/* ---------- content ---------- */

const navLinks = [
  ["Features", "#features"],
  ["How it works", "#how"],
  ["Preview", "#preview"],
];

const features = [
  {
    icon: FiCheckCircle,
    title: "Attendance tracking",
    text: "Students scan a QR code and their location is checked, so attendance only counts from inside the class zone.",
  },
  {
    icon: FiCalendar,
    title: "Class management",
    text: "Schedule classes, set the venue on the map, and open any class to show its code.",
  },
  {
    icon: FiUsers,
    title: "Student records",
    text: "Every class keeps its own attendance list with names and matric numbers, ready to export to Excel or CSV.",
  },
  {
    icon: FiClock,
    title: "Class history",
    text: "Look back at previous classes and their attendance lists whenever you need them.",
  },
];

const steps = [
  {
    title: "Create a class",
    text: "Add the course details and pick the class location.",
  },
  {
    title: "Share the QR code",
    text: "Show the code in class. Students scan it and allow location access.",
  },
  {
    title: "Review and export",
    text: "Check who is present, then download the list as Excel or CSV.",
  },
];

const sampleRows = [
  ["2024/001", "09:02", "12 m", true],
  ["2024/002", "09:03", "38 m", true],
  ["2024/003", "09:04", "64 m", true],
  ["2024/004", "09:05", "212 m", false],
  ["2024/005", "09:06", "9 m", true],
];

/* ---------- page ---------- */

const LandingPage = () => {
  const [scrolled, setScrolled] = useState(false);

  // Dark page background, restored when leaving this page
  useEffect(() => {
    const previous = document.body.style.backgroundColor;
    document.body.style.backgroundColor = "#060A18";
    return () => {
      document.body.style.backgroundColor = previous;
    };
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#060A18] text-[#E6EDFF]">
      <AnimatedBackground />

      {/* Everything below sits above the background */}
      <div className="relative z-10">
        {/* Navigation */}
        <header
          className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
            scrolled
              ? "border-b border-white/10 bg-[#060A18]/80 backdrop-blur-xl"
              : "border-b border-transparent bg-transparent"
          }`}
        >
          <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
            <Link to="/" className="flex items-center gap-2.5">
              <img src={logo} alt="" className="h-9 w-9 object-contain" />
              <span className="font-display text-lg font-semibold text-white">
                smartickk
              </span>
            </Link>

            <div className="hidden items-center gap-8 md:flex">
              {navLinks.map(([label, href]) => (
                <a
                  key={href}
                  href={href}
                  className="text-sm font-medium text-[#B4C3E3] transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300"
                >
                  {label}
                </a>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <Link
                to="/loginLecturer"
                className="rounded-full px-4 py-2 text-sm font-medium text-[#D5E0F7] transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300"
              >
                Login
              </Link>
              <Link
                to="/registerLecturer"
                className="rounded-full border border-white/20 bg-white/10 px-5 py-2 text-sm font-semibold text-white transition-all hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300"
              >
                Register
              </Link>
            </div>
          </nav>
        </header>

        <main>
          {/* Hero */}
          <section className="flex min-h-screen items-center justify-center px-5 pb-20 pt-28 text-center">
            <div className="mx-auto max-w-4xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 py-1.5 text-xs font-medium tracking-wide text-[#C5D6FF] backdrop-blur">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-300" />
                SMARTICKK • SMART ATTENDANCE MANAGEMENT
              </span>

              <h1 className="font-display mt-7 text-[2.6rem] font-bold leading-[1.05] tracking-tight text-white sm:text-6xl lg:text-7xl">
                Attendance Management.{" "}
                <span className="lp-gradient-text inline-block">Reimagined.</span>
              </h1>

              <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-[#B4C3E3] md:text-xl">
                Simplify attendance tracking, manage classes effortlessly, and
                keep every student record organized — all in one intelligent
                platform.
              </p>

              <div className="mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row">
                <Magnetic>
                  <Link to="/registerLecturer" className={btnPrimary}>
                    Get Started →
                  </Link>
                </Magnetic>
                <a href="#features" className={btnGhost}>
                  Explore Features
                </a>
              </div>

              <p className="mt-6 text-sm text-[#9FB0D3]">
                Built for smarter classrooms and effortless attendance tracking.
              </p>

              <div className="mt-12 flex flex-col items-center gap-3">
                <span className="text-xs text-[#9FB0D3]">Developed at</span>
                <CollegeBadge />
              </div>
            </div>
          </section>

          {/* Features */}
          <section id="features" className="scroll-mt-24 px-5 py-20">
            <div className="mx-auto max-w-6xl">
              <Reveal>
                <h2 className="font-display max-w-2xl text-3xl font-semibold leading-tight text-white md:text-4xl">
                  Everything a class needs to take attendance
                </h2>
              </Reveal>
              <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {features.map(({ icon: Icon, title, text }, i) => (
                  <Reveal key={title} delay={i * 100}>
                    <div
                      className={`${glass} h-full p-6 transition-all duration-300 hover:-translate-y-1 hover:border-cyan-300/40 hover:bg-white/[0.07]`}
                    >
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500/30 to-cyan-300/20 text-cyan-300">
                        <Icon size={22} aria-hidden="true" />
                      </span>
                      <h3 className="font-display mt-5 text-lg font-semibold text-white">
                        {title}
                      </h3>
                      <p className="mt-2 leading-relaxed text-[#A9B8D9]">{text}</p>
                    </div>
                  </Reveal>
                ))}
              </div>
            </div>
          </section>

          {/* How it works */}
          <section id="how" className="scroll-mt-24 px-5 py-20">
            <div className="mx-auto max-w-6xl">
              <Reveal>
                <h2 className="font-display text-3xl font-semibold text-white md:text-4xl">
                  How it works
                </h2>
              </Reveal>
              <ol className="mt-12 grid gap-5 md:grid-cols-3">
                {steps.map((step, i) => (
                  <li key={step.title}>
                    <Reveal delay={i * 120} className="h-full">
                      <div className={`${glass} h-full p-7`}>
                        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-cyan-300 text-sm font-bold text-[#04122B]">
                          {i + 1}
                        </span>
                        <h3 className="font-display mt-5 text-xl font-semibold text-white">
                          {step.title}
                        </h3>
                        <p className="mt-2 leading-relaxed text-[#A9B8D9]">
                          {step.text}
                        </p>
                      </div>
                    </Reveal>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          {/* Product preview */}
          <section id="preview" className="scroll-mt-24 px-5 py-20">
            <div className="mx-auto max-w-4xl">
              <Reveal>
                <h2 className="font-display text-center text-3xl font-semibold text-white md:text-4xl">
                  See who is in the room
                </h2>
                <p className="mx-auto mt-3 max-w-xl text-center text-[#A9B8D9]">
                  A sample attendance list. The numbers shown here are
                  placeholders.
                </p>
              </Reveal>

              <Reveal delay={120} className="mt-10">
                <div
                  className={`${glass} overflow-hidden shadow-[0_30px_80px_-30px_rgba(59,130,246,0.5)]`}
                >
                  <div className="flex items-center gap-2 border-b border-white/10 px-5 py-3">
                    <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
                    <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
                    <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
                    <span className="ml-3 text-xs text-[#9FB0D3]">
                      Attendance list
                    </span>
                  </div>

                  <div className="p-5 sm:p-7">
                    <div className="flex flex-wrap items-end justify-between gap-4">
                      <div>
                        <p className="font-display text-xl font-semibold text-white">
                          Data Structures
                        </p>
                        <p className="text-sm text-[#9FB0D3]">
                          Location check: 100 m
                        </p>
                      </div>
                      <div className="min-w-[160px] flex-1 sm:max-w-xs">
                        <div className="mb-1 flex justify-between text-xs text-[#9FB0D3]">
                          <span>Present</span>
                          <span>4 of 5</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-white/10">
                          <div className="lp-bar h-full w-4/5 rounded-full bg-gradient-to-r from-blue-500 to-cyan-300" />
                        </div>
                      </div>
                    </div>

                    <div className="mt-6 overflow-x-auto">
                      <table className="w-full min-w-[420px] text-left text-sm">
                        <thead>
                          <tr className="text-[#9FB0D3]">
                            <th className="pb-3 font-medium">Matric no.</th>
                            <th className="pb-3 font-medium">Time</th>
                            <th className="pb-3 font-medium">Distance</th>
                            <th className="pb-3 font-medium">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {sampleRows.map(([id, time, dist, ok]) => (
                            <tr key={id} className="border-t border-white/10">
                              <td className="py-3 text-white">{id}</td>
                              <td className="py-3 text-[#B4C3E3]">{time}</td>
                              <td className="py-3 text-[#B4C3E3]">{dist}</td>
                              <td className="py-3">
                                <span
                                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                    ok
                                      ? "bg-emerald-400/15 text-emerald-300"
                                      : "bg-rose-400/15 text-rose-300"
                                  }`}
                                >
                                  {ok ? "Present" : "Out of range"}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </Reveal>
            </div>
          </section>

          {/* Final call to action */}
          <section className="px-5 py-20">
            <Reveal>
              <div
                className={`${glass} mx-auto max-w-4xl px-6 py-14 text-center shadow-[0_30px_80px_-30px_rgba(139,92,246,0.45)]`}
              >
                <h2 className="font-display text-3xl font-semibold text-white md:text-4xl">
                  Ready to make attendance effortless?
                </h2>
                <p className="mx-auto mt-3 max-w-lg text-[#A9B8D9]">
                  Create your lecturer account, schedule a class, and show the
                  QR code.
                </p>
                <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
                  <Magnetic>
                    <Link to="/registerLecturer" className={btnPrimary}>
                      Get Started →
                    </Link>
                  </Magnetic>
                  <Link to="/loginLecturer" className={btnGhost}>
                    Login
                  </Link>
                </div>
              </div>
            </Reveal>
          </section>
        </main>

        {/* Footer */}
        <footer className="border-t border-white/10 bg-[#060A18]/50 px-5 py-12 backdrop-blur">
          <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-3 md:items-center">
            <div>
              <div className="flex items-center gap-2.5">
                <img src={logo} alt="" className="h-9 w-9 object-contain" />
                <span className="font-display text-lg font-semibold text-white">
                  smartickk
                </span>
              </div>
              <p className="mt-3 max-w-xs text-sm leading-relaxed text-[#A9B8D9]">
                Create class schedules and take student attendance with a QR
                code and a location check.
              </p>
            </div>

            <ul className="flex flex-wrap gap-x-6 gap-y-3 text-sm md:justify-center">
              {[...navLinks, ["Login", "/loginLecturer"], ["Register", "/registerLecturer"]].map(
                ([label, href]) => (
                  <li key={label}>
                    {href.startsWith("#") ? (
                      <a
                        href={href}
                        className="text-[#B4C3E3] transition-colors hover:text-white"
                      >
                        {label}
                      </a>
                    ) : (
                      <Link
                        to={href}
                        className="text-[#B4C3E3] transition-colors hover:text-white"
                      >
                        {label}
                      </Link>
                    )}
                  </li>
                )
              )}
            </ul>

            <div className="md:justify-self-end">
            <CollegeBadge width="w-64" />            </div>
          </div>
          <p className="mx-auto mt-10 max-w-6xl text-xs text-[#8EA0C6]">
            © {new Date().getFullYear()} smartickk
          </p>
        </footer>
      </div>
    </div>
  );
};

export default LandingPage;