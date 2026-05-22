import React, { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  decay: number;
  rotation: number;
  rotSpeed: number;
  type: "star" | "circle" | "text";
  textValue?: string;
}

interface CelebrationCanvasProps {
  onComplete?: () => void;
  type?: "accepted" | "welcome";
}

export const CelebrationCanvas: React.FC<CelebrationCanvasProps> = ({
  onComplete,
  type = "accepted",
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let particles: Particle[] = [];

    // Fit canvas to window
    const resizeCanvas = () => {
      if (canvas) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }
    };
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    const colors = [
      "#e11d48", // pink-600
      "#a855f7", // purple-500
      "#4f46e5", // indigo-600
      "#f59e0b", // amber-500
      "#10b981", // emerald-500
      "#06b6d4", // cyan-500
      "#ffffff", // pure white
      "#fbbf24", // gold-400
    ];

    const codingTokens = ["{ }", "=>", "==", "++", "101", "Accept", "OK", "X", "<>", "[]", "&&", "||"];

    // Spawn rich particles
    const spawnParticles = (cx: number, cy: number, count: number) => {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 12 + (type === "accepted" ? 6 : 3);
        const color = colors[Math.floor(Math.random() * colors.length)];
        const pType = Math.random() > 0.6 ? "star" : Math.random() > 0.5 ? "text" : "circle";
        const textValue = pType === "text" ? codingTokens[Math.floor(Math.random() * codingTokens.length)] : undefined;

        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (type === "accepted" ? Math.random() * 5 + 3 : Math.random() * 2),
          size: Math.random() * (pType === "star" ? 14 : pType === "text" ? 13 : 7) + 4,
          color,
          alpha: 1.0,
          decay: Math.random() * 0.015 + 0.008,
          rotation: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 0.15,
          type: pType as any,
          textValue,
        });
      }
    };

    if (type === "accepted") {
      // Explode from multiple points across middle of screen
      spawnParticles(window.innerWidth / 2, window.innerHeight / 2, 120);
      spawnParticles(window.innerWidth / 4, window.innerHeight * 0.6, 60);
      spawnParticles((window.innerWidth * 3) / 4, window.innerHeight * 0.6, 60);
    } else {
      // Welcome burst: explode from bottom-left & bottom-right
      spawnParticles(window.innerWidth * 0.1, window.innerHeight * 0.9, 100);
      spawnParticles(window.innerWidth * 0.9, window.innerHeight * 0.9, 100);
    }

    const drawStar = (c: CanvasRenderingContext2D, cx: number, cy: number, spikes: number, outerRadius: number, innerRadius: number) => {
      let rot = (Math.PI / 2) * 3;
      let x = cx;
      let y = cy;
      const step = Math.PI / spikes;

      c.beginPath();
      c.moveTo(cx, cy - outerRadius);
      for (let i = 0; i < spikes; i++) {
        x = cx + Math.cos(rot) * outerRadius;
        y = cy + Math.sin(rot) * outerRadius;
        c.lineTo(x, y);
        rot += step;

        x = cx + Math.cos(rot) * innerRadius;
        y = cy + Math.sin(rot) * innerRadius;
        c.lineTo(x, y);
        rot += step;
      }
      c.lineTo(cx, cy - outerRadius);
      c.closePath();
    };

    const update = () => {
      if (!ctx || !canvas) return;

      // Clean canvas with subtransparent black to allow faint trailing streaks
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;

        // Apply slight gravity/friction
        p.vy += type === "accepted" ? 0.18 : 0.08;
        p.vx *= 0.985;
        p.vy *= 0.985;

        // Alpha decay
        p.alpha -= p.decay;
        p.rotation += p.rotSpeed;

        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.shadowBlur = 12;
        ctx.shadowColor = p.color;
        ctx.fillStyle = p.color;

        if (p.type === "star") {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          drawStar(ctx, 0, 0, 5, p.size, p.size / 2);
          ctx.fill();
        } else if (p.type === "text") {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.font = `bold ${p.size}px "JetBrains Mono", Courier, monospace`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(p.textValue || "", 0, 0);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      if (particles.length > 0) {
        animationFrameId = requestAnimationFrame(update);
      } else {
        if (onComplete) onComplete();
      }
    };

    animationFrameId = requestAnimationFrame(update);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", resizeCanvas);
    };
  }, [onComplete, type]);

  return (
    <canvas
      ref={canvasRef}
      id="celebration-and-particles-canvas"
      className="fixed inset-0 z-50 pointer-events-none w-screen h-screen"
      style={{ mixBlendMode: "screen" }}
    />
  );
};
