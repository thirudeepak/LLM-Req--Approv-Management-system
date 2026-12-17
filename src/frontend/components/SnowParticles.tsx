import React from "react";

const PARTICLES = [
  { top: "4%", left: "12%", size: "w-1.5 h-1.5", dur: "4.6s", delay: "-1.2s", opacity: 0.38 },
  { top: "9%", left: "78%", size: "w-1 h-1", dur: "4.2s", delay: "-3.1s", opacity: 0.48 },
  { top: "14%", left: "44%", size: "w-2 h-2", dur: "6.1s", delay: "-0.7s", opacity: 0.25 },
  { top: "20%", left: "88%", size: "w-1.5 h-1.5", dur: "5.2s", delay: "-4.0s", opacity: 0.38 },
  { top: "26%", left: "22%", size: "w-1 h-1", dur: "4.4s", delay: "-2.3s", opacity: 0.42 },
  { top: "33%", left: "64%", size: "w-1.5 h-1.5", dur: "5.6s", delay: "-4.8s", opacity: 0.32 },
  { top: "39%", left: "8%", size: "w-2 h-2", dur: "6.4s", delay: "-3.5s", opacity: 0.25 },
  { top: "46%", left: "82%", size: "w-1 h-1", dur: "4.3s", delay: "-1.9s", opacity: 0.48 },
  { top: "53%", left: "36%", size: "w-1.5 h-1.5", dur: "5.0s", delay: "-4.2s", opacity: 0.35 },
  { top: "60%", left: "56%", size: "w-1 h-1", dur: "4.7s", delay: "-0.9s", opacity: 0.42 },
  { top: "67%", left: "18%", size: "w-1.5 h-1.5", dur: "5.8s", delay: "-5.1s", opacity: 0.32 },
  { top: "74%", left: "74%", size: "w-2 h-2", dur: "6.2s", delay: "-2.6s", opacity: 0.25 },
  { top: "81%", left: "42%", size: "w-1 h-1", dur: "4.5s", delay: "-3.8s", opacity: 0.42 },
  { top: "87%", left: "91%", size: "w-1.5 h-1.5", dur: "5.1s", delay: "-1.4s", opacity: 0.35 },
  { top: "92%", left: "28%", size: "w-1 h-1", dur: "4.8s", delay: "-2.9s", opacity: 0.4 },
];

export function SnowParticles() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {PARTICLES.map((p, idx) => (
        <span
          key={idx}
          className={`side-particle absolute rounded-full bg-white ${p.size}`}
          style={
            {
              top: p.top,
              left: p.left,
              "--p-dur": p.dur,
              "--p-delay": p.delay,
              "--p-opacity": p.opacity,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
