
import { useEffect, useState } from "react";
import {
  Activity,
  Pause,
  Play,
  RotateCcw,
  LogOut,
  Building2,
  LockKeyhole
} from "lucide-react";

import SimulationCanvas from "./components/SimulationCanvas.jsx";
import { useSimulation } from "./hooks/useSimulation.js";

const API = import.meta.env.VITE_API_URL || "";

export default function App() {
  const { state, connected, command } = useSimulation();

  const [regular, setRegular] = useState(30);
  const [vip, setVip] = useState(15);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Login state
  const [staff, setStaff] = useState(null);
  const [staffName, setStaffName] = useState("");
  const [username, setUsername] = useState("");
  const [role, setRole] = useState("Teller");
  const [passcode, setPasscode] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState("");

  useEffect(() => {
    if (state) {
      setRegular(state.regularRate);
      setVip(state.vipRate);
    }
  }, [state?.regularRate, state?.vipRate]);

  async function handleLogin(event) {
    event.preventDefault();
    setLoginBusy(true);
    setLoginError("");

    try {
      const response = await fetch(`${API}/api/staff/demo-login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          staffName,
          username,
          role
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Login failed.");
      }

      setStaff(data.staff);
      setPasscode("");
    } catch (err) {
      setLoginError(err.message);
    } finally {
      setLoginBusy(false);
    }
  }

  function handleLogout() {
    setStaff(null);
    setStaffName("");
    setUsername("");
    setRole("Teller");
    setPasscode("");
    setLoginError("");
    setError("");
  }

  async function runCommand(path, body) {
    setBusy(true);
    setError("");

    try {
      await command(path, body);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function changeRate(which, value) {
    const number = Number(value);

    if (which === "regular") setRegular(number);
    else setVip(number);

    const nextRegular = which === "regular" ? number : regular;
    const nextVip = which === "vip" ? number : vip;

    runCommand("rates", {
      regular: nextRegular,
      vip: nextVip
    });
  }

  // LOGIN SCREEN
  if (!staff) {
    return (
      <main className="page-shell login-shell">
        <section className="login-card">
          <div className="login-brand">
            <div className="bank-icon">
              <Building2 size={28} />
            </div>

            <div>
              <h1>BankSphere</h1>
              <p>QUEUE MANAGEMENT SYSTEM</p>
            </div>
          </div>

          <div className="login-heading">
            <span className="login-eyebrow">STAFF PORTAL</span>
            <h2>Welcome back</h2>
            <p>Enter your staff details to access the simulation dashboard.</p>
          </div>

          <form onSubmit={handleLogin} className="login-form">
            <div className="form-group">
              <label htmlFor="staff-name">Staff Name</label>
              <input
                id="staff-name"
                type="text"
                placeholder="Enter your full name"
                value={staffName}
                onChange={event => setStaffName(event.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="username">Username</label>
              <input
                id="username"
                type="text"
                placeholder="Enter your username"
                value={username}
                onChange={event => setUsername(event.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="staff-role">Staff Role</label>
              <select
                id="staff-role"
                value={role}
                onChange={event => setRole(event.target.value)}
              >
                <option value="Teller">Bank Teller</option>
                <option value="Manager">Branch Manager</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="passcode">Demo Passcode</label>
              <div className="password-wrapper">
                <LockKeyhole size={16} />
                <input
                  id="passcode"
                  type="password"
                  placeholder="Enter any passcode"
                  value={passcode}
                  onChange={event => setPasscode(event.target.value)}
                  required
                />
              </div>
              <span className="field-hint">
                Demo only. This passcode is not verified or stored.
              </span>
            </div>

            {loginError && (
              <p className="error-message">{loginError}</p>
            )}

            <button
              className="login-btn"
              type="submit"
              disabled={loginBusy}
            >
              {loginBusy ? "Entering portal..." : "Access Dashboard"}
            </button>
          </form>

          <div className="login-notice">
            DEMONSTRATION STAFF ACCESS · NO REAL AUTHENTICATION
          </div>
        </section>

        <p className="page-caption">
          BANK QUEUE OPTIMIZATION SYSTEM
          <span>·</span>
          STAFF PORTAL
        </p>
      </main>
    );
  }

  // DASHBOARD LOADING SCREEN
  if (!state) {
    return (
      <main className="page-shell">
        <section className="dashboard loading">
          <Activity size={18} />
          Connecting to simulation backend…
        </section>
      </main>
    );
  }

  // EXISTING SIMULATION DASHBOARD
  return (
    <main className="page-shell">
      <section className="dashboard">

        <header className="top-controls">
          <div className={`status-badge ${connected ? "online" : "offline"}`}>
            <span className="status-dot" />
            <span>
              {connected
                ? `Live Backend Synced · Tick ${state.tick}`
                : "Reconnecting to backend"}
            </span>
          </div>

          <div className="header-actions">
            <div className="staff-indicator">
              <span className="staff-indicator-name">
                {staff.name}
              </span>
              <span className="staff-indicator-role">
                {staff.role}
              </span>
            </div>

            <button
              className="logout-btn"
              onClick={handleLogout}
              title="Logout"
            >
              <LogOut size={15} />
              <span>Logout</span>
            </button>

            <button
              className="icon-btn reset-btn"
              onClick={() => runCommand("reset")}
              title="Reset simulation"
              disabled={busy}
            >
              <RotateCcw size={16} />
            </button>

            <button
              className="pause-btn"
              onClick={() =>
                runCommand(state.paused ? "resume" : "pause")
              }
              title="Pause / Resume Simulation"
              disabled={busy}
            >
              {state.paused
                ? <Play size={16} fill="currentColor" />
                : <Pause size={16} />}
            </button>
          </div>
        </header>

        <div className="canvas-wrapper">
          <SimulationCanvas state={state} />
          {state.paused && (
            <div className="paused-overlay">
              SIMULATION PAUSED
            </div>
          )}
        </div>

        <div className="metrics-grid">
          <div className="kpi-card">
            <div className="value">
              {state.averageWaitEstimate.toFixed(1)}s
            </div>
            <div className="label">
              Avg Wait Time <span className="estimate-tag">EST.</span>
            </div>
          </div>

          <div className="kpi-card">
            <div className="value">{state.queueLength} clients</div>
            <div className="label">Queue Length</div>
          </div>

          <div className="kpi-card">
            <div className="value">{state.servedCount} total</div>
            <div className="label">Served Count</div>
          </div>
        </div>

        <div className="section-title">Routing Logic Protocol</div>

        <div className="protocol-toggle-bar">
          <button
            className={`toggle-btn ${state.mode === "FIFO" ? "active" : ""}`}
            onClick={() => runCommand("mode", { mode: "FIFO" })}
            disabled={busy}
          >
            Standard FIFO
          </button>

          <button
            className={`toggle-btn ${state.mode === "PRIORITY" ? "active" : ""}`}
            onClick={() => runCommand("mode", { mode: "PRIORITY" })}
            disabled={busy}
          >
            Optimized Priority
          </button>
        </div>

        <div className="sliders-layout">
          <div className="slider-group">
            <div className="slider-header">
              <label htmlFor="regular-rate">
                Regular Arrival Flow Rate
              </label>
              <span className="val">{regular}/min</span>
            </div>

            <input
              id="regular-rate"
              type="range"
              className="custom-range"
              min="10"
              max="60"
              value={regular}
              onChange={event =>
                changeRate("regular", event.target.value)
              }
            />
          </div>

          <div className="slider-group">
            <div className="slider-header">
              <label htmlFor="vip-rate">
                VIP Arrival Flow Rate
              </label>
              <span className="val">{vip}/min</span>
            </div>

            <input
              id="vip-rate"
              type="range"
              className="custom-range"
              min="5"
              max="40"
              value={vip}
              onChange={event =>
                changeRate("vip", event.target.value)
              }
            />
          </div>
        </div>

        <footer className="dashboard-footer">
          <span>
            <span className="legend-dot regular-dot" />
            Regular
          </span>

          <span>
            <span className="legend-dot vip-dot" />
            VIP priority
          </span>

          <span className="footer-separator" />

          <span>
            {state.tellers.filter(
              teller => teller.status === "BUSY"
            ).length}/3 tellers occupied
          </span>
        </footer>

        {error && <p className="error-message">{error}</p>}
      </section>

      <p className="page-caption">
        BANK QUEUE OPTIMIZATION SYSTEM
        <span>·</span>
        REAL-TIME SIMULATION
      </p>
    </main>
  );
}
