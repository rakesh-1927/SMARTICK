import { useEffect, useRef } from "react";

const rand = (a, b) => a + Math.random() * (b - a);

const roundRect = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

// Floating education shapes: checkmark, calendar, student card, bar chart
const drawShape = (ctx, s, x, y) => {
  const z = s.size;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(s.rot);
  ctx.lineWidth = 1.2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = `rgba(147,197,253,${s.alpha})`;
  ctx.fillStyle = `rgba(59,130,246,${s.alpha * 0.25})`;

  if (s.kind === "check") {
    ctx.beginPath();
    ctx.arc(0, 0, z / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-z * 0.2, 0);
    ctx.lineTo(-z * 0.05, z * 0.15);
    ctx.lineTo(z * 0.22, -z * 0.14);
    ctx.stroke();
  } else if (s.kind === "calendar") {
    roundRect(ctx, -z / 2, -z / 2, z, z * 0.9, 6);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-z / 2, -z / 2 + z * 0.24);
    ctx.lineTo(z / 2, -z / 2 + z * 0.24);
    ctx.stroke();
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 2; j++) {
        ctx.beginPath();
        ctx.arc(-z * 0.25 + i * z * 0.25, z * 0.02 + j * z * 0.22, 1.6, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  } else if (s.kind === "card") {
    roundRect(ctx, -z * 0.7, -z * 0.4, z * 1.4, z * 0.8, 8);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-z * 0.4, 0, z * 0.15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-z * 0.15, -z * 0.08);
    ctx.lineTo(z * 0.5, -z * 0.08);
    ctx.moveTo(-z * 0.15, z * 0.12);
    ctx.lineTo(z * 0.3, z * 0.12);
    ctx.stroke();
  } else {
    [0.3, 0.55, 0.4].forEach((hh, i) => {
      roundRect(ctx, -z * 0.4 + i * z * 0.3, z * 0.4 - z * hh * 1.2, z * 0.2, z * hh * 1.2, 3);
      ctx.fill();
      ctx.stroke();
    });
  }
  ctx.restore();
};

const AnimatedBackground = () => {
  const canvasRef = useRef(null);
  const gridRef = useRef(null);
  const orbsRef = useRef(null);
  const glowRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarse = window.matchMedia("(pointer: coarse)").matches;

    let w = 0;
    let h = 0;
    let lastW = 0;
    let raf = 0;
    let particles = [];
    let shapes = [];
    const target = { x: 0, y: 0, nx: 0, ny: 0 };
    const eased = { x: 0, y: 0, nx: 0, ny: 0 };

    const build = () => {
      const count = Math.min(coarse ? 45 : 85, Math.floor((w * h) / 16000));
      particles = Array.from({ length: count }, () => ({
        x: rand(0, w),
        y: rand(0, h),
        vx: rand(-0.18, 0.18),
        vy: rand(-0.18, 0.18),
        r: rand(0.8, 1.9),
      }));
      const kinds = ["check", "calendar", "card", "bars"];
      const total = w < 640 ? 6 : 11;
      shapes = Array.from({ length: total }, (_, i) => ({
        kind: kinds[i % 4],
        x: rand(0, w),
        y: rand(0, h),
        size: rand(34, 64),
        vx: rand(-0.05, 0.05),
        vy: rand(-0.3, -0.12),
        rot: rand(-0.3, 0.3),
        spin: rand(-0.0006, 0.0006),
        depth: rand(0.3, 1),
        alpha: rand(0.1, 0.18),
      }));
    };

    const render = (move) => {
      ctx.clearRect(0, 0, w, h);

      const ox = -eased.nx * 60;
      const oy = -eased.ny * 60;
      shapes.forEach((s) => {
        if (move) {
          s.x += s.vx;
          s.y += s.vy;
          s.rot += s.spin;
          if (s.y < -80) s.y = h + 80;
          if (s.x < -80) s.x = w + 80;
          if (s.x > w + 80) s.x = -80;
        }
        drawShape(ctx, s, s.x + ox * s.depth, s.y + oy * s.depth);
      });

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (move) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < 0 || p.x > w) p.vx *= -1;
          if (p.y < 0 || p.y > h) p.vy *= -1;
          const dx = p.x - eased.x;
          const dy = p.y - eased.y;
          const d = Math.hypot(dx, dy);
          if (d < 140 && d > 0) {
            const f = (1 - d / 140) * 0.8;
            p.x += (dx / d) * f;
            p.y += (dy / d) * f;
          }
        }

        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          if (dx * dx + dy * dy < 14400) {
            const a = (1 - Math.hypot(dx, dy) / 120) * 0.22;
            ctx.strokeStyle = `rgba(96,165,250,${a})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }

        const md = Math.hypot(p.x - eased.x, p.y - eased.y);
        if (!reduce && md < 150) {
          ctx.strokeStyle = `rgba(34,211,238,${(1 - md / 150) * 0.35})`;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(eased.x, eased.y);
          ctx.stroke();
        }

        ctx.fillStyle = "rgba(125,211,252,0.18)";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(186,230,253,0.85)";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const frame = () => {
      eased.x += (target.x - eased.x) * 0.1;
      eased.y += (target.y - eased.y) * 0.1;
      eased.nx += (target.nx - eased.nx) * 0.05;
      eased.ny += (target.ny - eased.ny) * 0.05;

      gridRef.current.style.transform = `translate3d(${-eased.nx * 36}px,${-eased.ny * 36}px,0)`;
      orbsRef.current.style.transform = `translate3d(${eased.nx * 60}px,${eased.ny * 60}px,0)`;
      glowRef.current.style.transform = `translate3d(${eased.x - 300}px,${eased.y - 300}px,0)`;

      render(true);
      raf = requestAnimationFrame(frame);
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (w !== lastW) {
        if (lastW === 0) {
          target.x = eased.x = w * 0.5;
          target.y = eased.y = h * 0.35;
        }
        build();
        lastW = w;
      }
      if (reduce) render(false);
    };

    const onMove = (e) => {
      target.x = e.clientX;
      target.y = e.clientY;
      target.nx = e.clientX / w - 0.5;
      target.ny = e.clientY / h - 0.5;
    };
    const onLeave = () => {
      target.nx = 0;
      target.ny = 0;
    };
    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else if (!raf && !reduce) {
        raf = requestAnimationFrame(frame);
      }
    };

    resize();
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibility);

    if (reduce) {
      glowRef.current.style.display = "none";
    } else {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("mouseleave", onLeave);
      raf = requestAnimationFrame(frame);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#060A18]"
    >
      <div ref={orbsRef} className="absolute inset-0 will-change-transform">
        <div className="bg-orb bg-orb-1" />
        <div className="bg-orb bg-orb-2" />
        <div className="bg-orb bg-orb-3" />
      </div>
      <div ref={gridRef} className="bg-grid absolute -inset-10 will-change-transform" />
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      <div
        ref={glowRef}
        className="bg-glow absolute left-0 top-0 h-[600px] w-[600px] rounded-full"
      />
      <div className="bg-vignette absolute inset-0" />
    </div>
  );
};

export default AnimatedBackground;