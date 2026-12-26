import { useEffect } from "react";
import { Link } from "react-router-dom";
import useLogout from "../hooks/useLogout";
import useUserDetails from "../hooks/useUserDetails";
import AnimatedBackground from "../component/AnimatedBackground";
import logo from "../assets/smartickk.png";

const flow = ["Create a class", "Show the QR code", "Export the list"];

const ClassDetails = () => {
  const { userDetails } = useUserDetails();
  const logout = useLogout();

  useEffect(() => {
    const previous = document.body.style.backgroundColor;
    document.body.style.backgroundColor = "#060A18";
    return () => {
      document.body.style.backgroundColor = previous;
    };
  }, []);

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#060A18] text-[#E6EDFF]">
      <AnimatedBackground />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-4xl flex-col px-5 pb-12">
        <header className="flex justify-end py-5">
          <button
            type="button"
            onClick={() => logout()}
            className="rounded-full border border-rose-400/50 bg-rose-400/10 px-5 py-2 text-sm font-medium text-rose-300 transition-all duration-200 hover:bg-rose-400 hover:text-[#2A0A12] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300"
          >
            Log Out
          </button>
        </header>

        <main className="flex flex-1 flex-col items-center justify-center pb-8 text-center">
          {/* Orbiting logo */}
          <div
            className="relative mb-6 grid h-[210px] w-[210px] place-items-center"
            aria-hidden="true"
          >
            <div
              className="absolute -inset-3.5 rounded-full border border-[rgba(125,170,255,0.15)] motion-reduce:animate-none animate-spin"
              style={{ animationDuration: "34s", animationDirection: "reverse" }}
            >
              <span className="absolute -bottom-[5px] left-[calc(50%-5px)] h-[11px] w-[11px] rounded-full bg-violet-400 shadow-[0_0_14px_3px_rgba(167,139,250,0.7)]" />
            </div>
            <div
              className="absolute inset-3.5 rounded-full border border-dashed border-[rgba(125,170,255,0.35)] motion-reduce:animate-none animate-spin"
              style={{ animationDuration: "22s" }}
            >
              <span className="absolute -top-[5px] left-[calc(50%-5px)] h-[11px] w-[11px] rounded-full bg-cyan-300 shadow-[0_0_14px_3px_rgba(34,211,238,0.7)]" />
            </div>
            <div className="cd-float grid h-[92px] w-[92px] place-items-center rounded-[28px] border border-white/20 bg-gradient-to-br from-[#16224F] to-[#0C1331] shadow-[0_0_60px_-6px_rgba(34,211,238,0.5)]">
              <img src={logo} alt="" className="h-14 w-14 object-contain" />
            </div>
          </div>

          <h1 className="font-display max-w-3xl break-words text-4xl font-bold leading-[1.05] tracking-tight text-white sm:text-5xl lg:text-6xl">
            Welcome, {userDetails?.fullName || "Lecturer"}
          </h1>
          <p className="mt-3 max-w-md text-lg text-[#A9B8D9]">
            Ready for your next class? Start a new one or look back at an earlier
            one.
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3.5">
            <Link
              to="/previousClass"
              className="rounded-full border border-white/20 bg-white/[0.06] px-8 py-3.5 font-semibold text-white backdrop-blur transition-all duration-200 hover:-translate-y-0.5 hover:border-white/40 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300"
            >
              Previous Class
            </Link>
            <Link
              to="/classSchedule"
              className="rounded-full bg-gradient-to-r from-blue-500 to-cyan-300 px-8 py-3.5 font-semibold text-[#04122B] shadow-[0_10px_40px_-10px_rgba(34,211,238,0.65)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_14px_50px_-8px_rgba(34,211,238,0.85)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300"
            >
              Create Class
            </Link>
          </div>

          <ol
            className="mt-11 flex flex-wrap items-center justify-center gap-2.5 text-sm text-[#B4C3E3]"
            aria-label="How a class runs"
          >
            {flow.map((step, i) => (
              <li key={step} className="flex items-center gap-2.5">
                <span className="flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-cyan-300/20 text-[0.72rem] font-bold text-cyan-300">
                    {i + 1}
                  </span>
                  {step}
                </span>
                {i < flow.length - 1 && (
                  <span aria-hidden="true" className="text-[#5F7299]">
                    /
                  </span>
                )}
              </li>
            ))}
          </ol>
        </main>
      </div>
    </div>
  );
};

export default ClassDetails;