const { useState, useEffect, useCallback } = React;

const API_BASE = "/api";

// ---------- API helper ----------
async function apiFetch(path, { method = "GET", body, token } = {}) {
  const res = await fetch(API_BASE + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Request failed");
  return data;
}

function fmtDate(d) {
  return new Date(d).toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" });
}

// ---------- Auth Screen ----------
function AuthScreen({ onLogin }) {
  const [mode, setMode] = useState("login"); // login | register
  const [form, setForm] = useState({ name: "", email: "", password: "", department: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      if (mode === "login") {
        const data = await apiFetch("/auth/login", {
          method: "POST",
          body: { email: form.email, password: form.password },
        });
        onLogin(data.token, data.user);
      } else {
        await apiFetch("/auth/register", { method: "POST", body: form });
        const data = await apiFetch("/auth/login", {
          method: "POST",
          body: { email: form.email, password: form.password },
        });
        onLogin(data.token, data.user);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <h1>Chrono Leave</h1>
        <p className="sub">Employee Leave Management System</p>
        <form onSubmit={submit}>
          {mode === "register" && (
            <>
              <label>Full Name</label>
              <input name="name" value={form.name} onChange={handleChange} required />
              <label>Department</label>
              <input name="department" value={form.department} onChange={handleChange} placeholder="e.g. Engineering" />
            </>
          )}
          <label>Email</label>
          <input type="email" name="email" value={form.email} onChange={handleChange} required />
          <label>Password</label>
          <input type="password" name="password" value={form.password} onChange={handleChange} required />
          {error && <div className="error-box">{error}</div>}
          <button className="btn btn-primary" disabled={loading}>
            {loading ? "Please wait..." : mode === "login" ? "Login" : "Create Account"}
          </button>
        </form>
        <div className="switch-link">
          {mode === "login" ? (
            <>Don't have an account? <span onClick={() => setMode("register")}>Register</span></>
          ) : (
            <>Already have an account? <span onClick={() => setMode("login")}>Login</span></>
          )}
        </div>
        {mode === "login" && (
          <div className="hint-box">
            Demo logins — Admin: admin@chrono.com / admin123 · Employee: employee@chrono.com / employee123
          </div>
        )}
      </div>
    </div>
  );
}

// ---------- Apply Leave Form ----------
function ApplyLeaveForm({ token, onCreated }) {
  const [form, setForm] = useState({ leave_type: "Casual", start_date: "", end_date: "", reason: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await apiFetch("/leaves", { method: "POST", token, body: form });
      setForm({ leave_type: "Casual", start_date: "", end_date: "", reason: "" });
      onCreated();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card">
      <h3>Apply for Leave</h3>
      <form onSubmit={submit}>
        <div className="form-row">
          <div className="form-group">
            <label>Leave Type</label>
            <select value={form.leave_type} onChange={(e) => setForm({ ...form, leave_type: e.target.value })}>
              <option>Casual</option>
              <option>Sick</option>
              <option>Annual</option>
              <option>Unpaid</option>
            </select>
          </div>
          <div className="form-group">
            <label>Reason</label>
            <input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Optional" />
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>Start Date</label>
            <input type="date" required value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
          </div>
          <div className="form-group">
            <label>End Date</label>
            <input type="date" required value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
          </div>
        </div>
        {error && <div className="error-box">{error}</div>}
        <button className="btn btn-primary" style={{ width: "auto" }} disabled={submitting}>
          {submitting ? "Submitting..." : "Submit Request"}
        </button>
      </form>
    </div>
  );
}

function StatusPill({ status }) {
  return <span className={`status-pill status-${status}`}>{status}</span>;
}

// ---------- Employee Dashboard ----------
function EmployeeDashboard({ token, user, refreshUser }) {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const data = await apiFetch("/leaves", { token });
    setLeaves(data);
    setLoading(false);
  }, [token]);

  useEffect(() => { load(); }, [load]);

  const cancel = async (id) => {
    if (!confirm("Cancel this leave request?")) return;
    await apiFetch(`/leaves/${id}`, { method: "DELETE", token });
    load();
  };

  const pending = leaves.filter((l) => l.status === "pending").length;
  const approved = leaves.filter((l) => l.status === "approved").length;

  return (
    <>
      <div className="grid-cards">
        <div className="stat-card"><div className="num">{user.leave_balance}</div><div className="label">Leave Balance</div></div>
        <div className="stat-card"><div className="num">{pending}</div><div className="label">Pending Requests</div></div>
        <div className="stat-card"><div className="num">{approved}</div><div className="label">Approved</div></div>
        <div className="stat-card"><div className="num">{leaves.length}</div><div className="label">Total Requests</div></div>
      </div>

      <ApplyLeaveForm token={token} onCreated={() => { load(); refreshUser(); }} />

      <div className="card">
        <h3>My Leave Requests</h3>
        {loading ? (
          <div className="loading">Loading...</div>
        ) : leaves.length === 0 ? (
          <div className="empty-state">No leave requests yet.</div>
        ) : (
          <table>
            <thead>
              <tr><th>Type</th><th>From</th><th>To</th><th>Reason</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              {leaves.map((l) => (
                <tr key={l.id}>
                  <td>{l.leave_type}</td>
                  <td>{fmtDate(l.start_date)}</td>
                  <td>{fmtDate(l.end_date)}</td>
                  <td>{l.reason || "—"}</td>
                  <td><StatusPill status={l.status} /></td>
                  <td>
                    {l.status === "pending" && (
                      <button className="btn btn-outline" onClick={() => cancel(l.id)}>Cancel</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}

// ---------- Admin Dashboard ----------
function AdminDashboard({ token }) {
  const [tab, setTab] = useState("requests");
  const [leaves, setLeaves] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(true);

  const loadLeaves = useCallback(async () => {
    setLoading(true);
    const data = await apiFetch(`/leaves${filter ? `?status=${filter}` : ""}`, { token });
    setLeaves(data);
    setLoading(false);
  }, [token, filter]);

  const loadEmployees = useCallback(async () => {
    const data = await apiFetch("/employees", { token });
    setEmployees(data);
  }, [token]);

  useEffect(() => {
    if (tab === "requests") loadLeaves();
    else loadEmployees();
  }, [tab, loadLeaves, loadEmployees]);

  const decide = async (id, status) => {
    await apiFetch(`/leaves/${id}/status`, { method: "PUT", token, body: { status } });
    loadLeaves();
  };

  const pendingCount = leaves.filter((l) => l.status === "pending").length;

  return (
    <>
      <div className="grid-cards">
        <div className="stat-card"><div className="num">{employees.length || "—"}</div><div className="label">Total Employees</div></div>
        <div className="stat-card"><div className="num">{leaves.length}</div><div className="label">Total Requests</div></div>
        <div className="stat-card"><div className="num">{pendingCount}</div><div className="label">Pending Approval</div></div>
      </div>

      <div className="tabs">
        <div className={`tab ${tab === "requests" ? "active" : ""}`} onClick={() => setTab("requests")}>Leave Requests</div>
        <div className={`tab ${tab === "employees" ? "active" : ""}`} onClick={() => setTab("employees")}>Employees</div>
      </div>

      {tab === "requests" ? (
        <div className="card">
          <h3>All Leave Requests</h3>
          <div className="form-group" style={{ maxWidth: 220 }}>
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="">All statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          {loading ? (
            <div className="loading">Loading...</div>
          ) : leaves.length === 0 ? (
            <div className="empty-state">No leave requests found.</div>
          ) : (
            <table>
              <thead>
                <tr><th>Employee</th><th>Dept</th><th>Type</th><th>From</th><th>To</th><th>Status</th><th></th></tr>
              </thead>
              <tbody>
                {leaves.map((l) => (
                  <tr key={l.id}>
                    <td>{l.employee_name}</td>
                    <td>{l.department}</td>
                    <td>{l.leave_type}</td>
                    <td>{fmtDate(l.start_date)}</td>
                    <td>{fmtDate(l.end_date)}</td>
                    <td><StatusPill status={l.status} /></td>
                    <td>
                      {l.status === "pending" && (
                        <div className="action-btns">
                          <button className="btn btn-success" onClick={() => decide(l.id, "approved")}>Approve</button>
                          <button className="btn btn-danger" onClick={() => decide(l.id, "rejected")}>Reject</button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ) : (
        <div className="card">
          <h3>Employees</h3>
          <table>
            <thead>
              <tr><th>Name</th><th>Email</th><th>Department</th><th>Balance</th><th>Role</th></tr>
            </thead>
            <tbody>
              {employees.map((e) => (
                <tr key={e.id}>
                  <td>{e.name}</td>
                  <td>{e.email}</td>
                  <td>{e.department}</td>
                  <td>{e.leave_balance}</td>
                  <td>{e.role}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

// ---------- App Root ----------
function App() {
  const [token, setToken] = useState(localStorage.getItem("leave_token") || null);
  const [user, setUser] = useState(JSON.parse(localStorage.getItem("leave_user") || "null"));

  const handleLogin = (tok, usr) => {
    localStorage.setItem("leave_token", tok);
    localStorage.setItem("leave_user", JSON.stringify(usr));
    setToken(tok);
    setUser(usr);
  };

  const logout = () => {
    localStorage.removeItem("leave_token");
    localStorage.removeItem("leave_user");
    setToken(null);
    setUser(null);
  };

  const refreshUser = async () => {
    try {
      const fresh = await apiFetch("/auth/me", { token });
      setUser(fresh);
      localStorage.setItem("leave_user", JSON.stringify(fresh));
    } catch (e) {}
  };

  if (!token || !user) return <AuthScreen onLogin={handleLogin} />;

  return (
    <div className="app-shell">
      <div className="topbar">
        <div className="brand">Chrono Leave</div>
        <div className="user-chip">
          <span>{user.name}</span>
          <span className="badge">{user.role}</span>
          <button className="btn btn-outline" onClick={logout}>Logout</button>
        </div>
      </div>
      <div className="main">
        {user.role === "admin" ? (
          <AdminDashboard token={token} />
        ) : (
          <EmployeeDashboard token={token} user={user} refreshUser={refreshUser} />
        )}
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
