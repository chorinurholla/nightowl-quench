'use client';
import { useState, useEffect, useCallback } from "react";

// ============================================================
// SUPABASE CLIENT
// ============================================================
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://ivanohjtlnhwltkeisbm.supabase.co";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml2YW5vaGp0bG5od2x0a2Vpc2JtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk0NzgwMjEsImV4cCI6MjA5NTA1NDAyMX0.ijXCSRloIxnxrYAdwDHpOUn0pFZK24MJoNW1MsQQYzQ";

const supabase = {
  from: (table) => {
    let url = `${SUPABASE_URL}/rest/v1/${table}`;
    let method = "GET"; let body = null; let queryParams = [];
    let headers = { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}`, "Content-Type": "application/json", Prefer: "return=representation" };
    const builder = {
      select: (cols = "*") => { queryParams.push(`select=${encodeURIComponent(cols)}`); return builder; },
      insert: (data) => { method = "POST"; body = JSON.stringify(Array.isArray(data) ? data : [data]); return builder; },
      update: (data) => { method = "PATCH"; body = JSON.stringify(data); return builder; },
      eq: (col, val) => { queryParams.push(`${col}=eq.${encodeURIComponent(val)}`); return builder; },
      neq: (col, val) => { queryParams.push(`${col}=neq.${encodeURIComponent(val)}`); return builder; },
      gte: (col, val) => { queryParams.push(`${col}=gte.${encodeURIComponent(val)}`); return builder; },
      lte: (col, val) => { queryParams.push(`${col}=lte.${encodeURIComponent(val)}`); return builder; },
      in: (col, vals) => { queryParams.push(`${col}=in.(${vals.map(v => encodeURIComponent(v)).join(",")})`); return builder; },
      order: (col, opts = {}) => { queryParams.push(`order=${col}.${opts.ascending ? "asc" : "desc"}`); return builder; },
      limit: (n) => { queryParams.push(`limit=${n}`); return builder; },
      single: () => { headers.Accept = "application/vnd.pgrst.object+json"; return builder; },
      execute: async () => {
        const qs = queryParams.length ? "?" + queryParams.join("&") : "";
        try {
          const res = await fetch(url + qs, { method, headers, body });
          if (!res.ok) { const err = await res.json().catch(() => ({})); return { data: null, error: err }; }
          const data = await res.json().catch(() => null);
          return { data, error: null };
        } catch (e) { return { data: null, error: { message: e.message } }; }
      },
    };
    builder.then = (resolve, reject) => builder.execute().then(resolve, reject);
    return builder;
  },
};

const VENUE_SLUG = "quench";
const BOOKING_BASE_URL = "https://quench.nightowl.ng/book";

const colors = {
  bg: "#0a0a0f", card: "rgba(255,255,255,0.025)", gold: "#d4af55", goldDark: "#b8943a",
  goldSubtle: "rgba(212,175,85,0.06)", text: "#e8e4dc", muted: "#8a8579", dim: "#5a5650",
  border: "rgba(255,255,255,0.06)", borderGold: "rgba(212,175,85,0.25)",
  green: "#4ade80", greenBg: "rgba(74,222,128,0.08)",
  red: "#f87171", redBg: "rgba(248,113,113,0.08)",
  purple: "#a78bfa", purpleBg: "rgba(167,139,250,0.08)",
  blue: "#60a5fa", blueBg: "rgba(96,165,250,0.08)",
};
const fonts = { display: "'Cormorant Garamond', serif", body: "'Outfit', sans-serif" };
const formatNaira = (n) => "₦" + Number(n || 0).toLocaleString("en-NG");

const DECAY_PREVIEW = [
  { visit: 1, rate: 10, label: "Full" },
  { visit: 2, rate: 7, label: "V2" },
  { visit: 3, rate: 5, label: "V3" },
  { visit: 4, rate: 3, label: "V4" },
  { visit: 5, rate: 2, label: "V5" },
  { visit: 6, rate: 0, label: "V6" },
];

function Badge({ type, small = false }) {
  const config = {
    pro_new: { label: "New", bg: colors.greenBg, color: colors.green },
    pro_returning: { label: "Returning", bg: colors.purpleBg, color: colors.purple },
    verified: { label: "Verified", bg: colors.blueBg, color: colors.blue },
    paid: { label: "Paid", bg: colors.greenBg, color: colors.green },
    pending: { label: "Pending", bg: "rgba(212,175,85,0.1)", color: colors.gold },
  };
  const c = config[type] || config.pending;
  return <span style={{ fontFamily: fonts.body, fontSize: small ? "9px" : "10px", fontWeight: 500, color: c.color, background: c.bg, padding: small ? "2px 5px" : "3px 8px", borderRadius: "6px" }}>{c.label}</span>;
}

function StatCard({ label, value, sub, color = colors.gold }) {
  return (
    <div style={{ background: colors.card, border: `1px solid ${colors.border}`, borderRadius: "12px", padding: "16px", flex: 1, minWidth: "140px" }}>
      <div style={{ fontFamily: fonts.body, fontSize: "10px", color: colors.dim, letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: "8px" }}>{label}</div>
      <div style={{ fontFamily: fonts.display, fontSize: "26px", fontWeight: 600, color, letterSpacing: "0.5px" }}>{value}</div>
      {sub && <div style={{ fontFamily: fonts.body, fontSize: "11px", color: colors.muted, marginTop: "4px" }}>{sub}</div>}
    </div>
  );
}

export default function ProDashboard() {
  const [tab, setTab] = useState("overview");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [copiedLink, setCopiedLink] = useState(null);
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [newLinkDate, setNewLinkDate] = useState("");
  const [creatingLink, setCreatingLink] = useState(false);

  // Data from Supabase
  const [venue, setVenue] = useState(null);
  const [pro, setPro] = useState(null);
  const [links, setLinks] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [settlements, setSettlements] = useState([]);
  const [allPros, setAllPros] = useState([]);

  // Stats computed from data
  const [stats, setStats] = useState({ commissionMTD: 0, newMTD: 0, returningMTD: 0, tablesMTD: 0, totalSpendMTD: 0, conversionRate: 0 });

  // ── Load all data ──
  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        // 1. Get venue
        const { data: v } = await supabase.from("venues").select("*").eq("slug", VENUE_SLUG).single();
        if (!v) { setError("Venue not found"); setLoading(false); return; }
        setVenue(v);

        // 2. Get all PROs for this venue
        const { data: pros } = await supabase.from("pro_profiles").select("*").eq("venue_id", v.id).eq("is_active", true);
        setAllPros(pros || []);

        // Use first PRO as current (in production: use auth)
        const currentPro = pros && pros.length > 0 ? pros[0] : null;
        setPro(currentPro);

        if (!currentPro) {
          setLoading(false);
          return;
        }

        // 3. Get referral links
        const { data: linksData } = await supabase.from("referral_links").select("*").eq("pro_id", currentPro.id).order("created_at", { ascending: false });
        setLinks(linksData || []);

        // 4. Get reservations attributed to this PRO
        const monthStart = new Date();
        monthStart.setDate(1);
        const { data: resData } = await supabase.from("reservations")
          .select("*, customers(name, phone, tier, total_visits)")
          .eq("pro_id", currentPro.id)
          .gte("reservation_date", monthStart.toISOString().split("T")[0])
          .order("created_at", { ascending: false });
        setBookings(resData || []);

        // 5. Get settlements
        const { data: settData } = await supabase.from("commission_settlements")
          .select("*")
          .eq("pro_id", currentPro.id)
          .order("settlement_date", { ascending: false })
          .limit(10);
        setSettlements(settData || []);

        // 6. Compute stats
        const completed = (resData || []).filter(r => r.status === "completed" || r.commission_status === "verified" || r.commission_status === "paid");
        const newCust = (resData || []).filter(r => r.source === "pro_new").length;
        const retCust = (resData || []).filter(r => r.source === "pro_returning").length;
        const totalSpend = completed.reduce((s, r) => s + Number(r.actual_spend || 0), 0);
        const totalComm = completed.reduce((s, r) => s + Number(r.commission_amount || 0), 0);
        const totalClicks = (linksData || []).reduce((s, l) => s + (l.total_clicks || 0), 0);
        const totalConversions = (linksData || []).reduce((s, l) => s + (l.conversions || 0), 0);

        setStats({
          commissionMTD: totalComm || Number(currentPro.commission_earned_mtd || 0),
          newMTD: newCust,
          returningMTD: retCust,
          tablesMTD: (resData || []).length,
          totalSpendMTD: totalSpend,
          conversionRate: totalClicks > 0 ? Math.round((totalConversions / totalClicks) * 100) : 0,
        });
      } catch (e) {
        setError("Failed to load dashboard data");
      }
      setLoading(false);
    }
    loadData();
  }, []);

  // ── Create referral link ──
  const handleCreateLink = async () => {
    if (!pro || !venue) return;
    setCreatingLink(true);
    const dateSuffix = newLinkDate
      ? new Date(newLinkDate).toLocaleDateString("en-NG", { weekday: "short", month: "short", day: "numeric" }).replace(/[\s,]+/g, "").toUpperCase()
      : "OPEN";
    const code = `${pro.referral_code}-${dateSuffix}-${Math.random().toString(36).substr(2, 4).toUpperCase()}`;
    const url = `${BOOKING_BASE_URL}?ref=${code}`;

    const { data, error: linkErr } = await supabase.from("referral_links").insert({
      pro_id: pro.id,
      venue_id: venue.id,
      code,
      target_date: newLinkDate || null,
      url,
      is_active: true,
    }).select("*");

    if (!linkErr && data) {
      setLinks(prev => [data[0], ...prev]);
    }
    setShowLinkModal(false);
    setNewLinkDate("");
    setCreatingLink(false);
  };

  const handleCopyLink = (code) => {
    const url = `${BOOKING_BASE_URL}?ref=${code}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedLink(code);
    setTimeout(() => setCopiedLink(null), 2000);
  };

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", background: colors.bg, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <div style={{ fontFamily: fonts.body, fontSize: "12px", color: colors.muted, letterSpacing: "2px", textTransform: "uppercase" }}>Loading dashboard…</div>
        <style>{`@keyframes pulse { 0%, 100% { opacity: 0.3; } 50% { opacity: 1; } }`}</style>
      </div>
    );
  }

  if (!pro) {
    return (
      <div style={{ minHeight: "100vh", background: colors.bg, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "24px" }}>
        <h2 style={{ fontFamily: fonts.display, color: colors.text, fontSize: "24px", fontWeight: 300 }}>No PRO profile found</h2>
        <p style={{ fontFamily: fonts.body, color: colors.muted, fontSize: "13px", textAlign: "center", marginTop: "8px" }}>
          Run the database schema first and create a PRO profile to see the dashboard.
        </p>
      </div>
    );
  }

  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "bookings", label: "Bookings" },
    { id: "links", label: "Links" },
    { id: "earnings", label: "Earnings" },
  ];

  return (
    <div style={{ minHeight: "100vh", background: colors.bg, color: colors.text, fontFamily: fonts.display }}>

      {/* Header */}
      <header style={{ padding: "24px 20px 0" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
          <div>
            <div style={{ fontFamily: fonts.body, fontSize: "10px", color: colors.dim, letterSpacing: "2px", textTransform: "uppercase" }}>PRO Dashboard</div>
            <h1 style={{ fontSize: "26px", fontWeight: 400, margin: "4px 0 0", letterSpacing: "1px" }}>
              Welcome, <span style={{ color: colors.gold }}>{pro.name.split(" ")[0]}</span>
            </h1>
          </div>
          <div style={{ width: "40px", height: "40px", borderRadius: "50%", background: `linear-gradient(135deg, ${colors.gold}, ${colors.goldDark})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "16px", color: colors.bg, fontWeight: 600 }}>
            {pro.name.charAt(0)}
          </div>
        </div>

        {/* Referral code banner */}
        <div style={{ background: colors.goldSubtle, border: `1px solid ${colors.borderGold}`, borderRadius: "10px", padding: "12px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
          <div>
            <div style={{ fontFamily: fonts.body, fontSize: "10px", color: colors.muted, letterSpacing: "1px", textTransform: "uppercase" }}>Your code</div>
            <div style={{ fontSize: "18px", color: colors.gold, fontWeight: 600, letterSpacing: "2px", marginTop: "2px" }}>{pro.referral_code}</div>
          </div>
          <button onClick={() => handleCopyLink(pro.referral_code)} style={{
            background: `linear-gradient(135deg, ${colors.gold}, ${colors.goldDark})`,
            border: "none", borderRadius: "8px", padding: "8px 14px",
            color: colors.bg, fontFamily: fonts.body, fontSize: "12px", fontWeight: 500, cursor: "pointer",
          }}>{copiedLink === pro.referral_code ? "Copied!" : "Copy link"}</button>
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", gap: "4px", background: "rgba(255,255,255,0.02)", borderRadius: "10px", padding: "3px" }}>
          {tabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{
              flex: 1, padding: "10px 8px", borderRadius: "8px", border: "none",
              background: tab === t.id ? colors.card : "transparent",
              color: tab === t.id ? colors.gold : colors.dim,
              fontFamily: fonts.body, fontSize: "12px", fontWeight: tab === t.id ? 500 : 400,
              cursor: "pointer", transition: "all 0.2s",
              borderBottom: tab === t.id ? `2px solid ${colors.gold}` : "2px solid transparent",
            }}>{t.label}</button>
          ))}
        </div>
      </header>

      <div style={{ padding: "20px 20px 100px" }}>

        {/* ========== OVERVIEW ========== */}
        {tab === "overview" && (
          <div style={{ animation: "fadeIn 0.3s ease" }}>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "20px" }}>
              <StatCard label="Commission (MTD)" value={formatNaira(stats.commissionMTD)} />
              <StatCard label="New customers" value={stats.newMTD} sub="This month" color={colors.green} />
            </div>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "24px" }}>
              <StatCard label="Tables booked" value={stats.tablesMTD} sub={`${stats.returningMTD} returning`} color={colors.purple} />
              <StatCard label="Conversion rate" value={`${stats.conversionRate}%`} sub="Clicks → bookings" color={colors.blue} />
            </div>

            <button onClick={() => setShowLinkModal(!showLinkModal)} style={{
              width: "100%", padding: "14px", background: `linear-gradient(135deg, ${colors.gold}, ${colors.goldDark})`,
              border: "none", borderRadius: "12px", color: colors.bg,
              fontFamily: fonts.display, fontSize: "17px", fontWeight: 600, letterSpacing: "1px", cursor: "pointer", marginBottom: "24px",
            }}>Generate referral link</button>

            {showLinkModal && (
              <div style={{ background: colors.card, border: `1px solid ${colors.borderGold}`, borderRadius: "12px", padding: "20px", marginBottom: "24px", animation: "fadeIn 0.3s ease" }}>
                <div style={{ fontFamily: fonts.body, fontSize: "11px", color: colors.muted, letterSpacing: "1px", textTransform: "uppercase", marginBottom: "10px" }}>Create link for a specific night</div>
                <div style={{ display: "flex", gap: "8px" }}>
                  <input type="date" value={newLinkDate} onChange={e => setNewLinkDate(e.target.value)} style={{
                    flex: 1, padding: "12px", background: "rgba(255,255,255,0.03)", border: `1px solid ${colors.border}`,
                    borderRadius: "8px", color: colors.text, fontFamily: fonts.body, fontSize: "14px", outline: "none",
                  }} />
                  <button onClick={handleCreateLink} disabled={creatingLink} style={{
                    padding: "12px 16px", background: `linear-gradient(135deg, ${colors.gold}, ${colors.goldDark})`,
                    border: "none", borderRadius: "8px", color: colors.bg, fontFamily: fonts.body, fontSize: "13px", fontWeight: 500, cursor: "pointer",
                    opacity: creatingLink ? 0.6 : 1,
                  }}>{creatingLink ? "Creating…" : "Create"}</button>
                </div>
                <p style={{ fontFamily: fonts.body, fontSize: "11px", color: colors.dim, marginTop: "10px", marginBottom: 0 }}>
                  Share this link with customers. When they book through it, you get automatic credit.
                </p>
              </div>
            )}

            {/* Decay schedule */}
            <div style={{ marginBottom: "24px" }}>
              <div style={{ fontFamily: fonts.body, fontSize: "11px", color: colors.muted, letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: "12px" }}>Commission decay schedule</div>
              <div style={{ display: "flex", gap: "4px" }}>
                {DECAY_PREVIEW.map((d, i) => (
                  <div key={i} style={{ flex: 1, textAlign: "center" }}>
                    <div style={{
                      height: `${Math.max(8, d.rate * 4)}px`,
                      background: d.rate > 0 ? `linear-gradient(to top, ${colors.goldDark}, ${colors.gold})` : "rgba(255,255,255,0.04)",
                      borderRadius: "4px 4px 0 0", minHeight: "8px", marginBottom: "6px",
                    }} />
                    <div style={{ fontFamily: fonts.body, fontSize: "12px", color: d.rate > 0 ? colors.gold : colors.dim, fontWeight: 500 }}>{d.rate}%</div>
                    <div style={{ fontFamily: fonts.body, fontSize: "9px", color: colors.dim, marginTop: "2px" }}>{d.label}</div>
                  </div>
                ))}
              </div>
              <p style={{ fontFamily: fonts.body, fontSize: "11px", color: colors.dim, marginTop: "10px" }}>
                New customers earn full rate. Returning customers decay over visits. Bring new faces to earn more.
              </p>
            </div>

            {/* Leaderboard */}
            <div>
              <div style={{ fontFamily: fonts.body, fontSize: "11px", color: colors.muted, letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: "12px" }}>PRO leaderboard</div>
              {allPros.sort((a, b) => Number(b.total_customers_acquired || 0) - Number(a.total_customers_acquired || 0)).map((p, i) => (
                <div key={p.id} style={{
                  display: "flex", alignItems: "center", gap: "12px",
                  background: p.id === pro.id ? colors.goldSubtle : colors.card,
                  border: `1px solid ${p.id === pro.id ? colors.borderGold : colors.border}`,
                  borderRadius: "10px", padding: "14px", marginBottom: "6px",
                }}>
                  <div style={{ width: "28px", height: "28px", borderRadius: "50%", background: i === 0 ? `linear-gradient(135deg, ${colors.gold}, ${colors.goldDark})` : "rgba(255,255,255,0.05)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "13px", fontWeight: 600, color: i === 0 ? colors.bg : colors.dim, fontFamily: fonts.body }}>{i + 1}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: "15px", fontWeight: 500 }}>{p.name} {p.id === pro.id && <span style={{ fontFamily: fonts.body, fontSize: "10px", color: colors.gold }}>(you)</span>}</div>
                    <div style={{ fontFamily: fonts.body, fontSize: "11px", color: colors.muted }}>{p.total_customers_acquired || 0} customers acquired</div>
                  </div>
                  <div style={{ fontFamily: fonts.display, fontSize: "14px", color: colors.gold, fontWeight: 600 }}>{formatNaira(p.commission_earned_mtd || 0)}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ========== BOOKINGS ========== */}
        {tab === "bookings" && (
          <div style={{ animation: "fadeIn 0.3s ease" }}>
            <div style={{ fontFamily: fonts.body, fontSize: "11px", color: colors.muted, letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: "12px" }}>
              Attributed bookings this month ({bookings.length})
            </div>
            {bookings.length === 0 ? (
              <div style={{ background: colors.card, border: `1px solid ${colors.border}`, borderRadius: "12px", padding: "32px", textAlign: "center" }}>
                <div style={{ fontFamily: fonts.body, fontSize: "13px", color: colors.dim }}>No bookings yet this month. Share your referral links to start earning!</div>
              </div>
            ) : bookings.map(b => (
              <div key={b.id} style={{ background: colors.card, border: `1px solid ${colors.border}`, borderRadius: "12px", padding: "16px", marginBottom: "8px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "10px" }}>
                  <div>
                    <div style={{ fontSize: "16px", fontWeight: 500 }}>{b.customers?.name || "Guest"}</div>
                    <div style={{ fontFamily: fonts.body, fontSize: "11px", color: colors.muted, marginTop: "2px" }}>
                      {new Date(b.reservation_date).toLocaleDateString("en-NG", { weekday: "short", month: "short", day: "numeric" })} · {(b.section_preference || "").toUpperCase()}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "4px" }}>
                    <Badge type={b.source} />
                    <Badge type={b.commission_status || "pending"} />
                  </div>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    {b.actual_spend && (
                      <>
                        <span style={{ fontFamily: fonts.body, fontSize: "11px", color: colors.dim }}>Spend: </span>
                        <span style={{ fontFamily: fonts.body, fontSize: "13px", color: colors.text, fontWeight: 500 }}>{formatNaira(b.actual_spend)}</span>
                      </>
                    )}
                    {b.customers?.total_visits > 1 && (
                      <span style={{ fontFamily: fonts.body, fontSize: "10px", color: colors.purple, marginLeft: "8px" }}>Visit #{b.customers.total_visits}</span>
                    )}
                  </div>
                  {b.commission_amount && (
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontFamily: fonts.body, fontSize: "10px", color: colors.dim }}>Commission</div>
                      <div style={{ fontFamily: fonts.display, fontSize: "16px", color: colors.gold, fontWeight: 600 }}>{formatNaira(b.commission_amount)}</div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ========== LINKS ========== */}
        {tab === "links" && (
          <div style={{ animation: "fadeIn 0.3s ease" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <div style={{ fontFamily: fonts.body, fontSize: "11px", color: colors.muted, letterSpacing: "1.5px", textTransform: "uppercase" }}>Your referral links ({links.length})</div>
              <button onClick={() => setShowLinkModal(!showLinkModal)} style={{
                background: `linear-gradient(135deg, ${colors.gold}, ${colors.goldDark})`,
                border: "none", borderRadius: "8px", padding: "8px 14px",
                color: colors.bg, fontFamily: fonts.body, fontSize: "11px", fontWeight: 500, cursor: "pointer",
              }}>+ New link</button>
            </div>

            {showLinkModal && (
              <div style={{ background: colors.card, border: `1px solid ${colors.borderGold}`, borderRadius: "12px", padding: "20px", marginBottom: "16px", animation: "fadeIn 0.3s ease" }}>
                <div style={{ fontFamily: fonts.body, fontSize: "12px", color: colors.muted, marginBottom: "10px" }}>Select night (optional)</div>
                <div style={{ display: "flex", gap: "8px" }}>
                  <input type="date" value={newLinkDate} onChange={e => setNewLinkDate(e.target.value)} style={{ flex: 1, padding: "12px", background: "rgba(255,255,255,0.03)", border: `1px solid ${colors.border}`, borderRadius: "8px", color: colors.text, fontFamily: fonts.body, fontSize: "14px", outline: "none" }} />
                  <button onClick={handleCreateLink} disabled={creatingLink} style={{ padding: "12px 16px", background: `linear-gradient(135deg, ${colors.gold}, ${colors.goldDark})`, border: "none", borderRadius: "8px", color: colors.bg, fontFamily: fonts.body, fontSize: "13px", fontWeight: 500, cursor: "pointer" }}>{creatingLink ? "…" : "Create"}</button>
                </div>
              </div>
            )}

            {links.length === 0 ? (
              <div style={{ background: colors.card, border: `1px solid ${colors.border}`, borderRadius: "12px", padding: "32px", textAlign: "center" }}>
                <div style={{ fontFamily: fonts.body, fontSize: "13px", color: colors.dim }}>No links yet. Create one to start tracking referrals.</div>
              </div>
            ) : links.map(l => (
              <div key={l.id} style={{ background: colors.card, border: `1px solid ${l.is_active ? colors.borderGold : colors.border}`, borderRadius: "12px", padding: "16px", marginBottom: "8px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                  <div>
                    <div style={{ fontFamily: fonts.body, fontSize: "13px", fontWeight: 500, color: colors.text, letterSpacing: "0.5px" }}>{l.code}</div>
                    <div style={{ fontFamily: fonts.body, fontSize: "11px", color: colors.muted, marginTop: "2px" }}>
                      {l.target_date ? new Date(l.target_date).toLocaleDateString("en-NG", { weekday: "short", month: "short", day: "numeric" }) : "Evergreen"}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "6px" }}>
                    {l.is_active && (
                      <button onClick={() => handleCopyLink(l.code)} style={{ background: colors.goldSubtle, border: `1px solid ${colors.borderGold}`, borderRadius: "6px", padding: "6px 10px", color: colors.gold, fontFamily: fonts.body, fontSize: "10px", fontWeight: 500, cursor: "pointer" }}>
                        {copiedLink === l.code ? "Copied!" : "Copy"}
                      </button>
                    )}
                    <span style={{ fontFamily: fonts.body, fontSize: "10px", color: l.is_active ? colors.green : colors.dim, background: l.is_active ? colors.greenBg : "rgba(255,255,255,0.03)", padding: "6px 8px", borderRadius: "6px" }}>
                      {l.is_active ? "Active" : "Expired"}
                    </span>
                  </div>
                </div>
                <div style={{ display: "flex", gap: "16px" }}>
                  <div><span style={{ fontFamily: fonts.body, fontSize: "11px", color: colors.dim }}>Clicks: </span><span style={{ fontFamily: fonts.body, fontSize: "13px", fontWeight: 500 }}>{l.total_clicks || 0}</span></div>
                  <div><span style={{ fontFamily: fonts.body, fontSize: "11px", color: colors.dim }}>Booked: </span><span style={{ fontFamily: fonts.body, fontSize: "13px", fontWeight: 500, color: colors.green }}>{l.conversions || 0}</span></div>
                  <div><span style={{ fontFamily: fonts.body, fontSize: "11px", color: colors.dim }}>Rate: </span><span style={{ fontFamily: fonts.body, fontSize: "13px", fontWeight: 500, color: colors.gold }}>{(l.total_clicks || 0) > 0 ? Math.round(((l.conversions || 0) / l.total_clicks) * 100) : 0}%</span></div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ========== EARNINGS ========== */}
        {tab === "earnings" && (
          <div style={{ animation: "fadeIn 0.3s ease" }}>
            <div style={{ background: colors.goldSubtle, border: `1px solid ${colors.borderGold}`, borderRadius: "14px", padding: "22px", marginBottom: "20px", textAlign: "center" }}>
              <div style={{ fontFamily: fonts.body, fontSize: "10px", color: colors.muted, letterSpacing: "2px", textTransform: "uppercase", marginBottom: "6px" }}>Total earnings this month</div>
              <div style={{ fontFamily: fonts.display, fontSize: "38px", color: colors.gold, fontWeight: 600, letterSpacing: "1px" }}>{formatNaira(stats.commissionMTD)}</div>
              <div style={{ fontFamily: fonts.body, fontSize: "12px", color: colors.muted, marginTop: "4px" }}>
                From {stats.tablesMTD} tables · {formatNaira(stats.totalSpendMTD)} total spend
              </div>
            </div>

            {/* Breakdown */}
            <div style={{ fontFamily: fonts.body, fontSize: "11px", color: colors.muted, letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: "12px" }}>Earnings breakdown</div>
            {(() => {
              const newComm = bookings.filter(b => b.source === "pro_new").reduce((s, b) => s + Number(b.commission_amount || 0), 0);
              const retComm = bookings.filter(b => b.source === "pro_returning").reduce((s, b) => s + Number(b.commission_amount || 0), 0);
              const total = newComm + retComm || 1;
              return (
                <>
                  <div style={{ background: colors.card, border: `1px solid ${colors.border}`, borderRadius: "12px", padding: "16px", marginBottom: "8px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "12px" }}>
                      <span style={{ fontFamily: fonts.body, fontSize: "13px" }}>New customer commissions</span>
                      <span style={{ fontFamily: fonts.display, fontSize: "16px", color: colors.green, fontWeight: 600 }}>{formatNaira(newComm)}</span>
                    </div>
                    <div style={{ fontFamily: fonts.body, fontSize: "11px", color: colors.muted }}>{stats.newMTD} new · Full rate (7-10%)</div>
                    <div style={{ width: "100%", height: "4px", background: "rgba(255,255,255,0.04)", borderRadius: "2px", marginTop: "10px", overflow: "hidden" }}>
                      <div style={{ width: `${(newComm / total) * 100}%`, height: "100%", background: colors.green, borderRadius: "2px" }} />
                    </div>
                  </div>
                  <div style={{ background: colors.card, border: `1px solid ${colors.border}`, borderRadius: "12px", padding: "16px", marginBottom: "20px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "12px" }}>
                      <span style={{ fontFamily: fonts.body, fontSize: "13px" }}>Returning customer commissions</span>
                      <span style={{ fontFamily: fonts.display, fontSize: "16px", color: colors.purple, fontWeight: 600 }}>{formatNaira(retComm)}</span>
                    </div>
                    <div style={{ fontFamily: fonts.body, fontSize: "11px", color: colors.muted }}>{stats.returningMTD} returning · Decayed rates (2-7%)</div>
                    <div style={{ width: "100%", height: "4px", background: "rgba(255,255,255,0.04)", borderRadius: "2px", marginTop: "10px", overflow: "hidden" }}>
                      <div style={{ width: `${(retComm / total) * 100}%`, height: "100%", background: colors.purple, borderRadius: "2px" }} />
                    </div>
                  </div>
                </>
              );
            })()}

            {/* Settlements */}
            <div style={{ fontFamily: fonts.body, fontSize: "11px", color: colors.muted, letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: "12px" }}>Settlement history</div>
            {settlements.length === 0 ? (
              <div style={{ fontFamily: fonts.body, fontSize: "12px", color: colors.dim, textAlign: "center", padding: "20px" }}>No settlements yet</div>
            ) : settlements.map((s, i) => (
              <div key={s.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 0", borderBottom: i < settlements.length - 1 ? `1px solid ${colors.border}` : "none" }}>
                <div>
                  <div style={{ fontFamily: fonts.body, fontSize: "13px", fontWeight: 500 }}>{new Date(s.settlement_date).toLocaleDateString("en-NG", { weekday: "short", month: "short", day: "numeric" })}</div>
                  <div style={{ fontFamily: fonts.body, fontSize: "11px", color: colors.dim }}>{s.total_tables} tables · {formatNaira(s.total_verified_spend)} spend</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontFamily: fonts.display, fontSize: "16px", color: colors.gold, fontWeight: 600 }}>{formatNaira(s.total_commission)}</div>
                  <Badge type={s.is_paid ? "paid" : "pending"} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <style>{`
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        input::placeholder { color: ${colors.dim}; }
        button:active { transform: scale(0.98); }
        input[type="date"]::-webkit-calendar-picker-indicator { filter: invert(0.7); }
      `}</style>
    </div>
  );
}
