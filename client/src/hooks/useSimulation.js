import { useEffect, useState } from "react";
import { io } from "socket.io-client";

const API = import.meta.env.VITE_API_URL || "";

export function useSimulation() {
  const [state, setState] = useState(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const socket = io(API || window.location.origin, {
      path: "/socket.io",
      transports: ["websocket", "polling"]
    });

    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));
    socket.on("simulation:state", setState);

    fetch(`${API}/api/simulation/state`)
      .then(response => response.ok ? response.json() : Promise.reject())
      .then(setState)
      .catch(() => setConnected(false));

    return () => socket.disconnect();
  }, []);

  async function command(path, body) {
    const response = await fetch(`${API}/api/simulation/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body || {})
    });
    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.error || "Simulation command failed");
    }
    const next = await response.json();
    setState(next);
    return next;
  }

  return { state, connected, command };
}
