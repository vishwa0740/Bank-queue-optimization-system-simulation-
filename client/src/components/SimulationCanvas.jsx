import { useEffect, useRef } from "react";
import gsap from "gsap";

const WIDTH = 880;
const HEIGHT = 300;
const TELLER_LAYOUT = {
  "teller-1": { x: 625, y: 60, cardY: 31 },
  "teller-2": { x: 625, y: 147, cardY: 118 },
  "teller-3": { x: 625, y: 234, cardY: 205 }
};

export default function SimulationCanvas({ state }) {
  const canvasRef = useRef(null);
  const renderCustomers = useRef(new Map());
  const latestState = useRef(state);

  useEffect(() => {
    latestState.current = state;
    if (!state) return;

    const currentIds = new Set(state.customers.map(customer => customer.id));
    const queue = state.customers.filter(customer => customer.state === "QUEUED");
    const queueOrder = new Map(queue.map((customer, index) => [customer.id, index]));

    state.customers.forEach(customer => {
      let visual = renderCustomers.current.get(customer.id);
      if (!visual) {
        visual = {
          id: customer.id, type: customer.type,
          x: 50, y: 150, radius: 14, scale: 0.1, alpha: 0
        };
        visual.entered = false;
        renderCustomers.current.set(customer.id, visual);
        gsap.to(visual, {
          scale: 1, alpha: 1, duration: 0.35, ease: "back.out(1.7)",
          onComplete: () => {
            visual.entered = true;
            const latest = latestState.current;
            const currentQueue = latest?.customers.filter(item => item.state === "QUEUED") || [];
            const index = currentQueue.findIndex(item => item.id === customer.id);
            if (index >= 0) {
              visual.queueIndex = index;
              gsap.to(visual, { x: Math.max(160, 470 - index * 36), y: 147, duration: 0.45, ease: "power2.out" });
            }
          }
        });
      }

      visual.type = customer.type;
      if (customer.state === "QUEUED" && visual.entered) {
        const index = queueOrder.get(customer.id) ?? 0;
        if (visual.queueIndex !== index) {
          visual.queueIndex = index;
          const targetX = Math.max(160, 470 - index * 36);
          gsap.to(visual, { x: targetX, y: 147, duration: 0.45, ease: "power2.out" });
        }
      } else if (customer.state === "FLYING_TO_TELLER" || customer.state === "AT_TELLER") {
        const teller = TELLER_LAYOUT[customer.tellerId];
        if (teller && visual.targetTeller !== customer.tellerId) {
          visual.targetTeller = customer.tellerId;
          visual.queueIndex = null;
          gsap.timeline()
            .to(visual, { x: 505, y: 147, duration: 0.28, ease: "power1.in" })
            .to(visual, { x: 595, y: teller.y, duration: 0.42, ease: "power2.out" });
        }
      }
    });

    for (const [id, visual] of renderCustomers.current.entries()) {
      if (!currentIds.has(id) && !visual.exiting) {
        visual.exiting = true;
        gsap.to(visual, {
          scale: 0.1, alpha: 0, x: visual.x + 35,
          duration: 0.35, ease: "power2.in",
          onComplete: () => renderCustomers.current.delete(id)
        });
      }
    }
  }, [state]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    let frameId;

    function draw() {
      const current = latestState.current;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);

      // Bank entrance
      ctx.fillStyle = "#11141c";
      ctx.beginPath();
      ctx.arc(50, 147, 23, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#1a2233";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = "#a5b1c2";
      ctx.beginPath();
      ctx.moveTo(50, 129); ctx.lineTo(68, 140); ctx.lineTo(32, 140);
      ctx.closePath(); ctx.fill();
      ctx.fillRect(32, 140, 36, 2.5);
      [35, 44, 53, 62].forEach(x => ctx.fillRect(x, 142.5, 3, 14));
      ctx.fillRect(33, 156.5, 34, 2.5);
      ctx.fillRect(31, 159, 38, 3.5);

      ctx.font = "bold 11px sans-serif";
      ctx.fillStyle = "#566573";
      ctx.textAlign = "center";
      ctx.fillText("Entrance", 50, 186);
      ctx.strokeStyle = "#1a2233";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(73, 147); ctx.lineTo(135, 147); ctx.stroke();

      // Queue corridor
      ctx.fillStyle = "#0d1117";
      ctx.fillRect(135, 100, 370, 95);
      ctx.strokeStyle = "#1f2736";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(135, 100, 370, 95);
      ctx.font = "600 12px sans-serif";
      ctx.fillStyle = "#4c566a";
      ctx.textAlign = "left";
      ctx.fillText(
        current?.mode === "FIFO" ? "Wait Corridor (Standard FIFO)" : "Wait Corridor (Optimized Priority Min-Heap)",
        145, 88
      );

      for (let i = 0; i < 9; i++) {
        ctx.beginPath();
        ctx.arc(Math.max(160, 470 - i * 36), 147, 4, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(44, 52, 71, 0.4)";
        ctx.fill();
      }

      // Teller route branches
      Object.entries(TELLER_LAYOUT).forEach(([id, teller]) => {
        const busy = current?.tellers.find(item => item.id === id)?.status === "BUSY";
        ctx.strokeStyle = busy ? "rgba(52,152,219,0.45)" : "#1f2736";
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(505, 147); ctx.lineTo(teller.x, teller.y); ctx.stroke();
      });

      // Teller cards
      (current?.tellers || []).forEach(teller => {
        const layout = TELLER_LAYOUT[teller.id];
        if (!layout) return;
        ctx.fillStyle = "#121620";
        ctx.fillRect(layout.x, layout.cardY, 240, 58);
        ctx.strokeStyle = teller.status === "BUSY" ? "rgba(52,152,219,0.4)" : "#1f2736";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(layout.x, layout.cardY, 240, 58);

        ctx.font = "bold 12px sans-serif";
        ctx.fillStyle = "#ffffff";
        ctx.textAlign = "left";
        ctx.fillText(teller.label, layout.x + 12, layout.cardY + 23);
        ctx.font = "11px sans-serif";
        ctx.fillStyle = "#4b7bec";
        ctx.fillText(`Processed: ${teller.processed}  •  ${teller.speed}x speed`, layout.x + 12, layout.cardY + 43);

        const rx = layout.x + 212;
        const ry = layout.cardY + 29;
        ctx.strokeStyle = "#2c3447";
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(rx, ry, 15, 0, Math.PI * 2); ctx.stroke();

        if (teller.status === "IDLE") {
          ctx.strokeStyle = "#2ecc71";
          ctx.beginPath(); ctx.arc(rx, ry, 15, 0, Math.PI * 2); ctx.stroke();
          ctx.font = "bold 9px sans-serif";
          ctx.fillStyle = "#2ecc71";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("IDLE", rx, ry);
        } else {
          const progress = teller.totalTime > 0 ? teller.timeLeft / teller.totalTime : 0;
          ctx.strokeStyle = teller.currentCustomerType === "VIP" ? "#e74c3c" : "#3498db";
          ctx.beginPath();
          ctx.arc(rx, ry, 15, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress);
          ctx.stroke();
          ctx.font = "bold 10px sans-serif";
          ctx.fillStyle = "#fff";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(`${teller.timeLeft}s`, rx, ry);
        }
      });

      // Customer portraits
      for (const customer of renderCustomers.current.values()) {
        if (customer.alpha <= 0) continue;
        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(1, customer.alpha));
        const radius = customer.radius * customer.scale;
        if (radius > 3) {
          const vip = customer.type === "VIP";
          const color = vip ? "#e74c3c" : "#3498db";
          ctx.beginPath();
          ctx.arc(customer.x, customer.y, radius, 0, Math.PI * 2);
          ctx.fillStyle = vip ? "rgba(231,76,60,0.2)" : "rgba(52,152,219,0.2)";
          ctx.fill();

          ctx.save();
          ctx.beginPath(); ctx.arc(customer.x, customer.y, radius, 0, Math.PI * 2); ctx.clip();
          ctx.fillStyle = color;
          ctx.beginPath(); ctx.arc(customer.x, customer.y - radius * 0.25, radius * 0.35, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(customer.x, customer.y + radius * 0.75, radius * 0.78, radius * 0.52, 0, 0, Math.PI * 2); ctx.fill();
          ctx.restore();

          ctx.strokeStyle = vip ? "#fff" : "#2980b9";
          ctx.lineWidth = vip ? 2 : 1.5;
          ctx.beginPath(); ctx.arc(customer.x, customer.y, radius, 0, Math.PI * 2); ctx.stroke();
          if (radius > 8) {
            ctx.font = 'bold 9px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
            ctx.textAlign = "center"; ctx.textBaseline = "middle";
            ctx.shadowColor = "rgba(0,0,0,0.95)"; ctx.shadowBlur = 4;
            ctx.fillStyle = "#fff"; ctx.fillText(customer.id, customer.x, customer.y);
            ctx.shadowBlur = 0;
          }
        }
        ctx.restore();
      }

      frameId = requestAnimationFrame(draw);
    }

    frameId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frameId);
  }, []);

  return <canvas ref={canvasRef} width={WIDTH} height={HEIGHT} aria-label="Animated bank queue simulation" />;
}
