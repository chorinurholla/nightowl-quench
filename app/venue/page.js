'use client';
import { useState, useEffect, useMemo, useCallback } from "react";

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
      delete: () => { method = "DELETE"; return builder; },
      eq: (col, val) => { queryParams.push(`${col}=eq.${encodeURIComponent(val)}`); return builder; },
      neq: (col, val) => { queryParams.push(`${col}=neq.${encodeURIComponent(val)}`); return builder; },
      gte: (col, val) => { queryParams.push(`${col}=gte.${encodeURIComponent(val)}`); return builder; },
      lte: (col, val) => { queryParams.push(`${col}=lte.${encodeURIComponent(val)}`); return builder; },
      in: (col, vals) => { queryParams.push(`${col}=in.(${vals.map(v => encodeURIComponent(v)).join(",")})`); return builder; },
      is: (col, val) => { queryParams.push(`${col}=is.${val}`); return builder; },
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
  rpc: async (fn, params = {}) => {
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
        method: "POST",
        headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify(params),
      });
      if (!res.ok) { const err = await res.json().catch(() => ({})); return { data: null, error: err }; }
      const data = await res.json().catch(() => null);
      return { data, error: null };
    } catch (e) { return { data: null, error: { message: e.message } }; }
  },
};

const VENUE_SLUG = "quench";
const formatNaira = (n) => "₦" + Number(n || 0).toLocaleString("en-NG");
const today = () => new Date().toISOString().split("T")[0];

const colors = {
  bg: "#0a0a0f", card: "rgba(255,255,255,0.025)",
  gold: "#d4af55", goldDark: "#b8943a", goldSubtle: "rgba(212,175,85,0.06)",
  text: "#e8e4dc", muted: "#8a8579", dim: "#5a5650",
  border: "rgba(255,255,255,0.06)", borderGold: "rgba(212,175,85,0.25)",
  green: "#4ade80", greenBg: "rgba(74,222,128,0.08)",
  red: "#f87171", redBg: "rgba(248,113,113,0.08)",
  purple: "#a78bfa", purpleBg: "rgba(167,139,250,0.08)",
  blue: "#60a5fa", blueBg: "rgba(96,165,250,0.08)",
  orange: "#fb923c", orangeBg: "rgba(251,146,60,0.08)",
};
const fonts = { display: "'Cormorant Garamond', serif", body: "'Outfit', sans-serif" };

// ============================================================
// SUB-COMPONENTS
// ============================================================

function Badge({ type, small = false }) {
  const config = {
    pro_new: { label: "PRO · New", bg: colors.greenBg, color: colors.green },
    pro_returning: { label: "PRO · Return", bg: colors.purpleBg, color: colors.purple },
    direct: { label: "Direct", bg: colors.blueBg, color: colors.blue },
    walkin: { label: "Walk-in", bg: colors.orangeBg, color: colors.orange },
    walkin_claimed: { label: "Claimed", bg: colors.orangeBg, color: colors.orange },
    seated: { label: "Seated", bg: colors.greenBg, color: colors.green },
    confirmed: { label: "Confirmed", bg: colors.blueBg, color: colors.blue },
    pending: { label: "Pending", bg: "rgba(212,175,85,0.1)", color: colors.gold },
    completed: { label: "Completed", bg: "rgba(255,255,255,0.04)", color: colors.muted },
    cancelled: { label: "Cancelled", bg: colors.redBg, color: colors.red },
    no_show: { label: "No-show", bg: colors.redBg, color: colors.red },
    gold: { label: "Gold", bg: colors.goldSubtle, color: colors.gold },
    silver: { label: "Silver", bg: "rgba(192,192,192,0.1)", color: "#c0c0c0" },
    bronze: { label: "Bronze", bg: "rgba(205,127,50,0.1)", color: "#cd7f32" },
    platinum: { label: "Platinum", bg: "rgba(229,228,226,0.1)", color: "#e5e4e2" },
  };
  const c = config[type] || { label: type || "—", bg: "rgba(255,255,255,0.04)", color: colors.muted };
  return <span style={{ fontFamily: fonts.body, fontSize: small ? "9px" : "10px", fontWeight: 500, color: c.color, background: c.bg, padding: small ? "2px 5px" : "3px 8px", borderRadius: "6px", whiteSpace: "nowrap" }}>{c.label}</span>;
}

function MiniStat({ label, value, color = colors.gold }) {
  return (
    <div style={{ textAlign: "center", flex: 1 }}>
      <div style={{ fontFamily: fonts.display, fontSize: "22px", fontWeight: 600, color }}>{value}</div>
      <div style={{ fontFamily: fonts.body, fontSize: "9px", color: colors.dim, letterSpacing: "1px", textTransform: "uppercase", marginTop: "2px" }}>{label}</div>
    </div>
  );
}

// ============================================================
// MAIN
// ============================================================
export default function VenueDashboard() {
  const [tab, setTab] = useState("tonight");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Core data
  const [venue, setVenue] = useState(null);
  const [reservations, setReservations] = useState([]);
  const [tables, setTables] = useState([]);
  const [liveStatus, setLiveStatus] = useState(null);

  // UI state
  const [selectedRes, setSelectedRes] = useState(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [floorFilter, setFloorFilter] = useState("all");
  const [walkinPhone, setWalkinPhone] = useState("");
  const [walkinName, setWalkinName] = useState("");
  const [walkinResult, setWalkinResult] = useState(null);
  const [walkinLoading, setWalkinLoading] = useState(false);
  const [crowdLevel, setCrowdLevel] = useState("empty");
  const [isOpen, setIsOpen] = useState(false);
  const [vibeText, setVibeText] = useState("");
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [settlingNight, setSettlingNight] = useState(false);
  const [actionLoading, setActionLoading] = useState(null);

  // ── Load all data ──
  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // 1. Venue
      const { data: v, error: vErr } = await supabase.from("venues").select("*").eq("slug", VENUE_SLUG).single();
      if (vErr || !v) { setError("Could not load venue"); setLoading(false); return; }
      setVenue(v);

      // 2. Tables
      const { data: t } = await supabase.from("tables").select("*").eq("venue_id", v.id).eq("is_active", true).order("section").order("position_rank", { ascending: false });
      setTables(t || []);

      // 3. Tonight's reservations with customer + PRO joins
      const { data: res } = await supabase.from("reservations")
        .select("*, customers(id, name, phone, tier, total_visits, lifetime_spend, is_vip_flagged, loyalty_points), pro_profiles(name, referral_code)")
        .eq("venue_id", v.id)
        .eq("reservation_date", today())
        .order("created_at", { ascending: true });
      setReservations(res || []);

      // 4. Live status
      const { data: ls } = await supabase.from("venue_live_status").select("*").eq("venue_id", v.id).single();
      if (ls) {
        setLiveStatus(ls);
        setIsOpen(ls.is_open || false);
        setCrowdLevel(ls.crowd_level || "empty");
        setVibeText(ls.vibe_description || "");
      }
    } catch (e) {
      setError("Network error loading data");
    }
    setLoading(false);
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  // ── Filtered reservations ──
  const filteredRes = useMemo(() => {
    return reservations.filter(r => statusFilter === "all" || r.status === statusFilter);
  }, [reservations, statusFilter]);

  // ── Tonight stats ──
  const stats = useMemo(() => {
    const total = reservations.length;
    const seated = reservations.filter(r => r.status === "seated").length;
    const confirmed = reservations.filter(r => r.status === "confirmed").length;
    const pending = reservations.filter(r => r.status === "pending").length;
    const guests = reservations.reduce((s, r) => s + (r.party_size || 0), 0);
    const spend = reservations.reduce((s, r) => s + Number(r.actual_spend || 0), 0);
    const direct = reservations.filter(r => r.source === "direct").length;
    const proNew = reservations.filter(r => r.source === "pro_new").length;
    const proRet = reservations.filter(r => r.source === "pro_returning").length;
    const walkin = reservations.filter(r => r.source === "walkin" || r.source === "walkin_claimed").length;
    return { total, seated, confirmed, pending, guests, spend, direct, proNew, proRet, walkin };
  }, [reservations]);

  // ── Table status map ──
  const tableStatusMap = useMemo(() => {
    const map = {};
    tables.forEach(t => { map[t.id] = { ...t, status: "available", reservation: null }; });
    reservations.forEach(r => {
      if (r.table_id && map[r.table_id] && !["cancelled", "no_show", "completed"].includes(r.status)) {
        map[r.table_id].status = r.status === "seated" ? "occupied" : "reserved";
        map[r.table_id].reservation = r;
      }
    });
    return map;
  }, [tables, reservations]);

  // ── Update reservation status ──
  const updateResStatus = async (resId, newStatus) => {
    setActionLoading(resId);
    const updates = { status: newStatus };
    if (newStatus === "seated") updates.arrival_time = new Date().toISOString();
    const { error: err } = await supabase.from("reservations").update(updates).eq("id", resId);
    if (!err) {
      setReservations(prev => prev.map(r => r.id === resId ? { ...r, ...updates } : r));
    }
    setActionLoading(null);
  };

  // ── Walk-in phone lookup ──
  const handleWalkinLookup = async () => {
    if (walkinPhone.length < 10) return;
    setWalkinLoading(true);
    setWalkinResult(null);
    const fullPhone = `+234${walkinPhone}`;

    // 1. Check if customer exists
    const { data: cust } = await supabase.from("customers").select("*").eq("phone", fullPhone).limit(1);

    // 2. Check for recent referral clicks (last 24h)
    const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { data: clicks } = await supabase.from("referral_clicks")
      .select("*, pro_profiles(name, referral_code)")
      .eq("customer_phone", fullPhone)
      .gte("clicked_at", dayAgo)
      .order("clicked_at", { ascending: false })
      .limit(1);

    if (clicks && clicks.length > 0) {
      setWalkinResult({
        found: true,
        customer: cust && cust.length > 0 ? cust[0] : null,
        pro: clicks[0].pro_profiles,
        proId: clicks[0].pro_id,
        source: cust && cust.length > 0 ? "pro_returning" : "pro_new",
        visits: cust && cust.length > 0 ? cust[0].total_visits : 0,
      });
    } else if (cust && cust.length > 0 && cust[0].acquisition_pro_id) {
      // Customer exists with PRO acquisition but no recent click
      const { data: pro } = await supabase.from("pro_profiles").select("name, referral_code").eq("id", cust[0].acquisition_pro_id).single();
      const withinWindow = cust[0].total_visits <= (venue?.attribution_window_visits || 6);
      setWalkinResult({
        found: true,
        customer: cust[0],
        pro: withinWindow ? pro : null,
        proId: withinWindow ? cust[0].acquisition_pro_id : null,
        source: withinWindow ? "pro_returning" : "walkin",
        visits: cust[0].total_visits,
      });
    } else {
      setWalkinResult({
        found: false,
        customer: cust && cust.length > 0 ? cust[0] : null,
        pro: null, proId: null,
        source: "walkin", visits: cust && cust.length > 0 ? cust[0].total_visits : 0,
      });
    }
    setWalkinLoading(false);
  };

  // ── Seat walk-in ──
  const handleSeatWalkin = async () => {
    if (!venue) return;
    setActionLoading("walkin");
    const fullPhone = `+234${walkinPhone}`;

    let customerId;
    if (walkinResult?.customer) {
      customerId = walkinResult.customer.id;
    } else {
      const { data: newCust, error: cErr } = await supabase.from("customers").insert({
        phone: fullPhone,
        name: walkinName || null,
        phone_verified: false,
        acquisition_source: walkinResult?.source || "walkin",
        acquisition_pro_id: walkinResult?.proId || null,
        acquisition_date: walkinResult?.proId ? new Date().toISOString() : null,
      }).select("id");
      if (cErr || !newCust?.length) { setActionLoading(null); return; }
      customerId = newCust[0].id;
    }

    const ref = "QNC-W" + Math.random().toString(36).substr(2, 5).toUpperCase();
    const { error: rErr } = await supabase.from("reservations").insert({
      venue_id: venue.id,
      customer_id: customerId,
      reservation_date: today(),
      party_size: 2,
      status: "seated",
      source: walkinResult?.source || "walkin",
      pro_id: walkinResult?.proId || null,
      booking_ref: ref,
      arrival_time: new Date().toISOString(),
    });

    if (!rErr) {
      setWalkinPhone("");
      setWalkinName("");
      setWalkinResult(null);
      loadData(); // refresh
    }
    setActionLoading(null);
  };

  // ── Update live status ──
  const handleUpdateLiveStatus = async () => {
    if (!venue || !liveStatus) return;
    setUpdatingStatus(true);
    // Count available tables by section
    const avail = { vip: 0, premium: 0, regular: 0 };
    Object.values(tableStatusMap).forEach(t => { if (t.status === "available") avail[t.section]++; });

    await supabase.from("venue_live_status").update({
      is_open: isOpen,
      crowd_level: crowdLevel,
      vibe_description: vibeText,
      tables_available_vip: avail.vip,
      tables_available_premium: avail.premium,
      tables_available_regular: avail.regular,
      updated_at: new Date().toISOString(),
    }).eq("id", liveStatus.id);
    setUpdatingStatus(false);
  };

  // ── Run nightly settlement ──
  const handleSettleNight = async () => {
    if (!venue) return;
    setSettlingNight(true);
    const { data, error: err } = await supabase.rpc("generate_nightly_settlement", {
      p_venue_id: venue.id,
      p_date: today(),
    });
    if (!err) {
      alert(`Settlement complete! ${data?.length || 0} PRO settlements generated.`);
    } else {
      alert("Settlement failed: " + (err.message || "Unknown error"));
    }
    setSettlingNight(false);
  };

  const tabs = [
    { id: "tonight", label: "Tonight", count: stats.total },
    { id: "floor", label: "Floor" },
    { id: "walkin", label: "Walk-in" },
    { id: "analytics", label: "Stats" },
    { id: "controls", label: "Controls" },
  ];

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", background: colors.bg, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <div style={{ fontFamily: fonts.body, fontSize: "12px", color: colors.muted, letterSpacing: "2px", textTransform: "uppercase" }}>Loading venue…</div>
      </div>
    );
  }

  if (!venue) {
    return (
      <div style={{ minHeight: "100vh", background: colors.bg, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "24px" }}>
        <h2 style={{ fontFamily: fonts.display, color: colors.text, fontSize: "24px", fontWeight: 300 }}>Venue not found</h2>
        <p style={{ fontFamily: fonts.body, color: colors.muted, fontSize: "13px" }}>Deploy the schema and seed data first.</p>
        <button onClick={loadData} style={{ marginTop: "16px", padding: "10px 24px", background: `linear-gradient(135deg, ${colors.gold}, ${colors.goldDark})`, border: "none", borderRadius: "8px", color: colors.bg, fontFamily: fonts.body, fontSize: "13px", fontWeight: 600, cursor: "pointer" }}>Retry</button>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: colors.bg, color: colors.text, fontFamily: fonts.display }}>

      {/* Header */}
      <header style={{ padding: "20px 16px 0" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
          <div>
            <div style={{ fontFamily: fonts.body, fontSize: "10px", color: colors.dim, letterSpacing: "2px", textTransform: "uppercase" }}>Floor Manager</div>
            <h1 style={{ fontSize: "24px", fontWeight: 400, margin: "4px 0 0", letterSpacing: "1px" }}>
              <span style={{ color: colors.gold }}>Q</span>UENCH <span style={{ fontFamily: fonts.body, fontSize: "12px", color: colors.muted, fontWeight: 300 }}>Tonight</span>
            </h1>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: isOpen ? colors.green : colors.red, boxShadow: isOpen ? `0 0 8px ${colors.green}` : `0 0 8px ${colors.red}` }} />
            <span style={{ fontFamily: fonts.body, fontSize: "11px", color: isOpen ? colors.green : colors.red, fontWeight: 500 }}>{isOpen ? "OPEN" : "CLOSED"}</span>
          </div>
        </div>

        {/* Quick stats */}
        <div style={{ display: "flex", gap: "4px", background: colors.card, borderRadius: "12px", padding: "14px 8px", marginBottom: "12px", border: `1px solid ${colors.border}` }}>
          <MiniStat label="Booked" value={stats.total} />
          <MiniStat label="Seated" value={stats.seated} color={colors.green} />
          <MiniStat label="Pending" value={stats.confirmed + stats.pending} color={colors.blue} />
          <MiniStat label="Guests" value={stats.guests} color={colors.purple} />
          <MiniStat label="Spend" value={stats.spend > 0 ? `₦${Math.round(stats.spend / 1000)}k` : "—"} />
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", gap: "2px", background: "rgba(255,255,255,0.02)", borderRadius: "10px", padding: "3px", marginBottom: "16px" }}>
          {tabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{
              flex: 1, padding: "10px 4px", borderRadius: "8px", border: "none",
              background: tab === t.id ? colors.card : "transparent",
              color: tab === t.id ? colors.gold : colors.dim,
              fontFamily: fonts.body, fontSize: "11px", fontWeight: tab === t.id ? 500 : 400,
              cursor: "pointer", borderBottom: tab === t.id ? `2px solid ${colors.gold}` : "2px solid transparent",
            }}>{t.label}{t.count != null && <span style={{ marginLeft: "3px", opacity: 0.6 }}>({t.count})</span>}</button>
          ))}
        </div>
      </header>

      <div style={{ padding: "0 16px 100px" }}>

        {/* ========== TONIGHT ========== */}
        {tab === "tonight" && (
          <div style={{ animation: "fadeIn 0.3s ease" }}>
            <div style={{ display: "flex", gap: "6px", marginBottom: "14px", flexWrap: "wrap" }}>
              {["all", "pending", "confirmed", "seated", "completed"].map(s => (
                <button key={s} onClick={() => setStatusFilter(s)} style={{
                  padding: "6px 12px", borderRadius: "8px",
                  background: statusFilter === s ? colors.goldSubtle : "transparent",
                  color: statusFilter === s ? colors.gold : colors.dim,
                  fontFamily: fonts.body, fontSize: "11px", cursor: "pointer", fontWeight: statusFilter === s ? 500 : 400,
                  border: `1px solid ${statusFilter === s ? colors.borderGold : colors.border}`,
                }}>{s.charAt(0).toUpperCase() + s.slice(1)}</button>
              ))}
            </div>

            {filteredRes.length === 0 ? (
              <div style={{ background: colors.card, border: `1px solid ${colors.border}`, borderRadius: "12px", padding: "40px", textAlign: "center" }}>
                <div style={{ fontFamily: fonts.body, fontSize: "14px", color: colors.dim }}>
                  {reservations.length === 0 ? "No reservations for tonight yet" : `No ${statusFilter} reservations`}
                </div>
              </div>
            ) : filteredRes.map(r => {
              const cust = r.customers || {};
              const pro = r.pro_profiles;
              const isExpanded = selectedRes === r.id;
              return (
                <div key={r.id} onClick={() => setSelectedRes(isExpanded ? null : r.id)} style={{
                  background: isExpanded ? colors.goldSubtle : colors.card,
                  border: `1px solid ${isExpanded ? colors.borderGold : colors.border}`,
                  borderRadius: "12px", padding: "14px", marginBottom: "6px", cursor: "pointer", transition: "all 0.2s",
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                        <span style={{ fontSize: "15px", fontWeight: 500 }}>{cust.name || "Guest"}</span>
                        {cust.is_vip_flagged && <span style={{ fontFamily: fonts.body, fontSize: "9px", color: colors.gold, background: colors.goldSubtle, padding: "2px 5px", borderRadius: "4px" }}>VIP</span>}
                        <Badge type={cust.tier} small />
                      </div>
                      <div style={{ fontFamily: fonts.body, fontSize: "11px", color: colors.muted, marginTop: "3px" }}>
                        {r.party_size} guests · {r.section_preference?.toUpperCase()} · {r.table_id ? tables.find(t => t.id === r.table_id)?.label || "Assigned" : "Unassigned"}
                      </div>
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "4px", flexShrink: 0, marginLeft: "8px" }}>
                      <Badge type={r.status} />
                      <Badge type={r.source} small />
                    </div>
                  </div>

                  {isExpanded && (
                    <div style={{ marginTop: "14px", paddingTop: "12px", borderTop: `1px solid ${colors.border}`, animation: "fadeIn 0.2s" }} onClick={e => e.stopPropagation()}>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "12px" }}>
                        {[
                          ["Ref", r.booking_ref],
                          ["Phone", cust.phone || "—"],
                          ["Visits", `${cust.total_visits || 0} total`],
                          ["Lifetime", formatNaira(cust.lifetime_spend || 0)],
                          ...(pro ? [["PRO", pro.name]] : []),
                          ...(r.actual_spend ? [["Tonight", formatNaira(r.actual_spend)]] : []),
                          ...(r.special_requests ? [["Requests", r.special_requests]] : []),
                        ].map(([l, v], i) => (
                          <div key={i}>
                            <div style={{ fontFamily: fonts.body, fontSize: "9px", color: colors.dim, letterSpacing: "1px", textTransform: "uppercase" }}>{l}</div>
                            <div style={{ fontFamily: fonts.body, fontSize: "12px", color: colors.text, marginTop: "2px" }}>{v}</div>
                          </div>
                        ))}
                      </div>
                      <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                        {r.status === "pending" && (
                          <button disabled={actionLoading === r.id} onClick={() => updateResStatus(r.id, "confirmed")} style={{ flex: 1, padding: "10px", background: `linear-gradient(135deg, ${colors.blue}, #3b82f6)`, border: "none", borderRadius: "8px", color: "#fff", fontFamily: fonts.body, fontSize: "11px", fontWeight: 600, cursor: "pointer", opacity: actionLoading === r.id ? 0.6 : 1 }}>
                            {actionLoading === r.id ? "…" : "Confirm"}
                          </button>
                        )}
                        {r.status === "confirmed" && (
                          <button disabled={actionLoading === r.id} onClick={() => updateResStatus(r.id, "seated")} style={{ flex: 1, padding: "10px", background: `linear-gradient(135deg, ${colors.green}, #22c55e)`, border: "none", borderRadius: "8px", color: "#000", fontFamily: fonts.body, fontSize: "11px", fontWeight: 600, cursor: "pointer", opacity: actionLoading === r.id ? 0.6 : 1 }}>
                            {actionLoading === r.id ? "…" : "Seat guest"}
                          </button>
                        )}
                        {r.status === "seated" && (
                          <button disabled={actionLoading === r.id} onClick={() => updateResStatus(r.id, "completed")} style={{ flex: 1, padding: "10px", background: `linear-gradient(135deg, ${colors.gold}, ${colors.goldDark})`, border: "none", borderRadius: "8px", color: colors.bg, fontFamily: fonts.body, fontSize: "11px", fontWeight: 600, cursor: "pointer", opacity: actionLoading === r.id ? 0.6 : 1 }}>
                            {actionLoading === r.id ? "…" : "Close out"}
                          </button>
                        )}
                        {["pending", "confirmed"].includes(r.status) && (
                          <button disabled={actionLoading === r.id} onClick={() => updateResStatus(r.id, "no_show")} style={{ padding: "10px 14px", background: colors.redBg, border: `1px solid rgba(248,113,113,0.3)`, borderRadius: "8px", color: colors.red, fontFamily: fonts.body, fontSize: "11px", cursor: "pointer" }}>No-show</button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {/* Refresh */}
            <button onClick={loadData} style={{ width: "100%", marginTop: "12px", padding: "12px", background: colors.card, border: `1px solid ${colors.border}`, borderRadius: "10px", color: colors.muted, fontFamily: fonts.body, fontSize: "12px", cursor: "pointer" }}>
              Refresh reservations
            </button>
          </div>
        )}

        {/* ========== FLOOR MAP ========== */}
        {tab === "floor" && (
          <div style={{ animation: "fadeIn 0.3s ease" }}>
            <div style={{ display: "flex", gap: "6px", marginBottom: "14px" }}>
              {["all", "vip", "premium", "regular"].map(s => (
                <button key={s} onClick={() => setFloorFilter(s)} style={{
                  padding: "6px 12px", borderRadius: "8px",
                  background: floorFilter === s ? colors.goldSubtle : "transparent",
                  color: floorFilter === s ? colors.gold : colors.dim,
                  fontFamily: fonts.body, fontSize: "11px", cursor: "pointer", fontWeight: floorFilter === s ? 500 : 400,
                  border: `1px solid ${floorFilter === s ? colors.borderGold : colors.border}`,
                }}>{s === "all" ? "All" : s.toUpperCase()}</button>
              ))}
            </div>

            {/* Legend */}
            <div style={{ display: "flex", gap: "16px", marginBottom: "12px" }}>
              {[{ c: colors.green, l: "Available" }, { c: colors.blue, l: "Reserved" }, { c: colors.gold, l: "Occupied" }].map(x => (
                <div key={x.l} style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                  <div style={{ width: "8px", height: "8px", borderRadius: "2px", background: x.c }} />
                  <span style={{ fontFamily: fonts.body, fontSize: "10px", color: colors.muted }}>{x.l}</span>
                </div>
              ))}
            </div>

            {/* Floor */}
            <div style={{ background: colors.card, border: `1px solid ${colors.border}`, borderRadius: "14px", padding: "20px" }}>
              <div style={{ width: "50%", margin: "0 auto 16px", padding: "8px", background: colors.goldSubtle, border: `1px solid ${colors.borderGold}`, borderRadius: "8px", textAlign: "center" }}>
                <span style={{ fontFamily: fonts.body, fontSize: "9px", color: colors.gold, letterSpacing: "2px", textTransform: "uppercase" }}>DJ / Stage</span>
              </div>

              {/* Grid layout by section */}
              {["vip", "premium", "regular"].filter(s => floorFilter === "all" || floorFilter === s).map(section => {
                const sectionTables = tables.filter(t => t.section === section);
                return (
                  <div key={section} style={{ marginBottom: "16px" }}>
                    <div style={{ fontFamily: fonts.body, fontSize: "9px", color: colors.gold, letterSpacing: "2px", textTransform: "uppercase", marginBottom: "8px" }}>{section}</div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                      {sectionTables.map(t => {
                        const info = tableStatusMap[t.id] || { status: "available" };
                        const sc = info.status === "occupied" ? colors.gold : info.status === "reserved" ? colors.blue : colors.green;
                        const bg = info.status === "occupied" ? colors.goldSubtle : info.status === "reserved" ? colors.blueBg : colors.greenBg;
                        const size = section === "vip" ? "52px" : section === "premium" ? "46px" : "38px";
                        return (
                          <div key={t.id} title={info.reservation ? `${info.reservation.customers?.name || "Guest"} — ${info.reservation.booking_ref}` : t.label} style={{
                            width: size, height: size,
                            borderRadius: section === "vip" ? "12px" : section === "premium" ? "10px" : "8px",
                            background: bg, border: `1.5px solid ${sc}`,
                            display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                            cursor: "pointer", boxShadow: info.status === "occupied" ? `0 0 10px rgba(212,175,85,0.12)` : "none",
                          }}>
                            <span style={{ fontFamily: fonts.body, fontSize: section === "regular" ? "8px" : "9px", fontWeight: 600, color: sc }}>{t.label}</span>
                            <div style={{ width: "4px", height: "4px", borderRadius: "50%", background: sc, marginTop: "2px", opacity: 0.6 }} />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Section counts */}
            <div style={{ display: "flex", gap: "6px", marginTop: "12px" }}>
              {["vip", "premium", "regular"].map(s => {
                const sectionTables = tables.filter(t => t.section === s);
                const available = sectionTables.filter(t => (tableStatusMap[t.id]?.status || "available") === "available").length;
                return (
                  <div key={s} style={{ flex: 1, background: colors.card, border: `1px solid ${colors.border}`, borderRadius: "10px", padding: "12px", textAlign: "center" }}>
                    <div style={{ fontFamily: fonts.body, fontSize: "10px", color: colors.gold, letterSpacing: "1px", fontWeight: 500, marginBottom: "6px" }}>{s.toUpperCase()}</div>
                    <div style={{ fontFamily: fonts.display, fontSize: "20px", fontWeight: 600, color: colors.green }}>{available}</div>
                    <div style={{ fontFamily: fonts.body, fontSize: "9px", color: colors.dim }}>of {sectionTables.length} free</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ========== WALK-IN ========== */}
        {tab === "walkin" && (
          <div style={{ animation: "fadeIn 0.3s ease" }}>
            <div style={{ fontFamily: fonts.body, fontSize: "11px", color: colors.muted, letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: "8px" }}>Log a walk-in</div>
            <p style={{ fontFamily: fonts.body, fontSize: "12px", color: colors.dim, marginTop: 0, marginBottom: "16px", lineHeight: 1.5 }}>
              Enter the guest's phone. System checks for recent PRO referral clicks and auto-attributes.
            </p>

            <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
              <div style={{ padding: "12px", background: colors.card, border: `1px solid ${colors.border}`, borderRadius: "8px", color: colors.dim, fontFamily: fonts.body, fontSize: "14px" }}>+234</div>
              <input value={walkinPhone} onChange={e => setWalkinPhone(e.target.value.replace(/\D/g, "").slice(0, 11))} placeholder="Phone number" style={{
                flex: 1, padding: "12px 14px", background: colors.card, border: `1px solid ${colors.border}`,
                borderRadius: "8px", color: colors.text, fontFamily: fonts.body, fontSize: "15px", outline: "none",
              }} />
              <button onClick={handleWalkinLookup} disabled={walkinLoading || walkinPhone.length < 10} style={{
                padding: "12px 18px", background: `linear-gradient(135deg, ${colors.gold}, ${colors.goldDark})`,
                border: "none", borderRadius: "8px", color: colors.bg, fontFamily: fonts.body, fontSize: "13px", fontWeight: 600, cursor: "pointer",
                opacity: walkinLoading ? 0.6 : 1,
              }}>{walkinLoading ? "…" : "Look up"}</button>
            </div>

            {walkinResult && (
              <div style={{
                background: walkinResult.found ? colors.goldSubtle : colors.card,
                border: `1px solid ${walkinResult.found ? colors.borderGold : colors.border}`,
                borderRadius: "12px", padding: "18px", animation: "fadeIn 0.3s", marginBottom: "20px",
              }}>
                {walkinResult.found ? (
                  <>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px" }}>
                      <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: colors.green, boxShadow: `0 0 8px ${colors.green}` }} />
                      <span style={{ fontFamily: fonts.body, fontSize: "13px", fontWeight: 500, color: colors.green }}>
                        {walkinResult.pro ? "PRO-attributed customer found" : "Customer found in system"}
                      </span>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "14px" }}>
                      <div><div style={{ fontFamily: fonts.body, fontSize: "9px", color: colors.dim, letterSpacing: "1px", textTransform: "uppercase" }}>Name</div><div style={{ fontFamily: fonts.body, fontSize: "13px", marginTop: "2px" }}>{walkinResult.customer?.name || "Unknown"}</div></div>
                      {walkinResult.pro && <div><div style={{ fontFamily: fonts.body, fontSize: "9px", color: colors.dim, letterSpacing: "1px", textTransform: "uppercase" }}>PRO</div><div style={{ fontFamily: fonts.body, fontSize: "13px", marginTop: "2px", color: colors.gold }}>{walkinResult.pro.name}</div></div>}
                      <div><div style={{ fontFamily: fonts.body, fontSize: "9px", color: colors.dim, letterSpacing: "1px", textTransform: "uppercase" }}>Attribution</div><Badge type={walkinResult.source} /></div>
                      <div><div style={{ fontFamily: fonts.body, fontSize: "9px", color: colors.dim, letterSpacing: "1px", textTransform: "uppercase" }}>Total visits</div><div style={{ fontFamily: fonts.body, fontSize: "13px", marginTop: "2px" }}>{walkinResult.visits}</div></div>
                    </div>
                    <button disabled={actionLoading === "walkin"} onClick={handleSeatWalkin} style={{ width: "100%", padding: "12px", background: `linear-gradient(135deg, ${colors.green}, #22c55e)`, border: "none", borderRadius: "8px", color: "#000", fontFamily: fonts.body, fontSize: "13px", fontWeight: 600, cursor: "pointer", opacity: actionLoading === "walkin" ? 0.6 : 1 }}>
                      {actionLoading === "walkin" ? "Seating…" : `Seat as ${walkinResult.source.replace("_", " ")}`}
                    </button>
                  </>
                ) : (
                  <>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px" }}>
                      <div style={{ width: "10px", height: "10px", borderRadius: "50%", background: colors.orange }} />
                      <span style={{ fontFamily: fonts.body, fontSize: "13px", fontWeight: 500, color: colors.orange }}>No PRO referral found</span>
                    </div>
                    <p style={{ fontFamily: fonts.body, fontSize: "12px", color: colors.muted, marginBottom: "12px" }}>
                      This phone hasn't clicked any PRO links recently. Will be logged as a direct walk-in.
                    </p>
                    <input value={walkinName} onChange={e => setWalkinName(e.target.value)} placeholder="Guest name (optional)" style={{
                      width: "100%", padding: "12px", background: "rgba(255,255,255,0.03)", border: `1px solid ${colors.border}`,
                      borderRadius: "8px", color: colors.text, fontFamily: fonts.body, fontSize: "14px", outline: "none", marginBottom: "10px", boxSizing: "border-box",
                    }} />
                    <button disabled={actionLoading === "walkin"} onClick={handleSeatWalkin} style={{ width: "100%", padding: "12px", background: `linear-gradient(135deg, ${colors.gold}, ${colors.goldDark})`, border: "none", borderRadius: "8px", color: colors.bg, fontFamily: fonts.body, fontSize: "13px", fontWeight: 600, cursor: "pointer", opacity: actionLoading === "walkin" ? 0.6 : 1 }}>
                      {actionLoading === "walkin" ? "Seating…" : "Seat as walk-in"}
                    </button>
                  </>
                )}
              </div>
            )}

            {/* Tonight's walk-ins */}
            <div style={{ fontFamily: fonts.body, fontSize: "11px", color: colors.muted, letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: "10px" }}>Tonight's walk-ins</div>
            {reservations.filter(r => r.source === "walkin" || r.source === "walkin_claimed").length === 0 ? (
              <div style={{ fontFamily: fonts.body, fontSize: "12px", color: colors.dim, textAlign: "center", padding: "20px" }}>No walk-ins tonight yet</div>
            ) : reservations.filter(r => r.source === "walkin" || r.source === "walkin_claimed").map(r => (
              <div key={r.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: colors.card, border: `1px solid ${colors.border}`, borderRadius: "10px", padding: "14px", marginBottom: "6px" }}>
                <div>
                  <div style={{ fontSize: "14px", fontWeight: 500 }}>{r.customers?.name || "Guest"}</div>
                  <div style={{ fontFamily: fonts.body, fontSize: "11px", color: colors.muted }}>{r.arrival_time ? new Date(r.arrival_time).toLocaleTimeString("en-NG", { hour: "numeric", minute: "2-digit" }) : "—"}</div>
                </div>
                <div style={{ textAlign: "right" }}>
                  <Badge type={r.source} />
                  {r.actual_spend && <div style={{ fontFamily: fonts.body, fontSize: "12px", color: colors.gold, marginTop: "4px" }}>{formatNaira(r.actual_spend)}</div>}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ========== ANALYTICS ========== */}
        {tab === "analytics" && (
          <div style={{ animation: "fadeIn 0.3s ease" }}>
            <div style={{ fontFamily: fonts.body, fontSize: "11px", color: colors.muted, letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: "12px" }}>Tonight's attribution</div>

            <div style={{ background: colors.card, border: `1px solid ${colors.border}`, borderRadius: "14px", padding: "20px", marginBottom: "20px" }}>
              {[
                { label: "Direct", count: stats.direct, color: colors.blue },
                { label: "PRO · New", count: stats.proNew, color: colors.green },
                { label: "PRO · Returning", count: stats.proRet, color: colors.purple },
                { label: "Walk-in", count: stats.walkin, color: colors.orange },
              ].map((a, i) => (
                <div key={i} style={{ marginBottom: i < 3 ? "14px" : 0 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                    <span style={{ fontFamily: fonts.body, fontSize: "12px", color: colors.text }}>{a.label}</span>
                    <span style={{ fontFamily: fonts.body, fontSize: "12px", color: a.color, fontWeight: 500 }}>
                      {a.count} ({stats.total > 0 ? Math.round((a.count / stats.total) * 100) : 0}%)
                    </span>
                  </div>
                  <div style={{ width: "100%", height: "6px", background: "rgba(255,255,255,0.04)", borderRadius: "3px", overflow: "hidden" }}>
                    <div style={{ width: stats.total > 0 ? `${(a.count / stats.total) * 100}%` : "0%", height: "100%", background: a.color, borderRadius: "3px", transition: "width 0.6s ease" }} />
                  </div>
                </div>
              ))}
            </div>

            {/* Commission-free revenue insight */}
            {(() => {
              const directSpend = reservations.filter(r => r.source === "direct" || r.source === "walkin").reduce((s, r) => s + Number(r.actual_spend || 0), 0);
              const totalSpend = stats.spend;
              const totalCommission = reservations.reduce((s, r) => s + Number(r.commission_amount || 0), 0);
              return (
                <div style={{ background: colors.goldSubtle, border: `1px solid ${colors.borderGold}`, borderRadius: "12px", padding: "18px", marginBottom: "16px" }}>
                  <div style={{ fontFamily: fonts.body, fontSize: "11px", color: colors.gold, letterSpacing: "1px", textTransform: "uppercase", marginBottom: "8px" }}>Savings insight</div>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px" }}>
                    <div>
                      <div style={{ fontFamily: fonts.body, fontSize: "10px", color: colors.dim }}>Commission-free</div>
                      <div style={{ fontFamily: fonts.display, fontSize: "22px", color: colors.green, fontWeight: 600 }}>{formatNaira(directSpend)}</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontFamily: fonts.body, fontSize: "10px", color: colors.dim }}>Commission due</div>
                      <div style={{ fontFamily: fonts.display, fontSize: "22px", color: colors.red, fontWeight: 600 }}>{formatNaira(totalCommission)}</div>
                    </div>
                  </div>
                  <p style={{ fontFamily: fonts.body, fontSize: "11px", color: colors.muted, margin: 0, lineHeight: 1.5 }}>
                    {stats.direct + stats.walkin} of {stats.total} reservations tonight are commission-free ({stats.total > 0 ? Math.round(((stats.direct + stats.walkin) / stats.total) * 100) : 0}%).
                  </p>
                </div>
              );
            })()}

            <button onClick={loadData} style={{ width: "100%", padding: "12px", background: colors.card, border: `1px solid ${colors.border}`, borderRadius: "10px", color: colors.muted, fontFamily: fonts.body, fontSize: "12px", cursor: "pointer" }}>Refresh data</button>
          </div>
        )}

        {/* ========== CONTROLS ========== */}
        {tab === "controls" && (
          <div style={{ animation: "fadeIn 0.3s ease" }}>
            {/* Open/Close */}
            <div style={{ background: colors.card, border: `1px solid ${colors.border}`, borderRadius: "14px", padding: "20px", marginBottom: "12px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ fontFamily: fonts.body, fontSize: "11px", color: colors.muted, letterSpacing: "1.5px", textTransform: "uppercase" }}>Venue status</div>
                  <div style={{ fontSize: "18px", fontWeight: 500, marginTop: "4px", color: isOpen ? colors.green : colors.red }}>{isOpen ? "Open tonight" : "Closed"}</div>
                </div>
                <button onClick={() => setIsOpen(!isOpen)} style={{
                  padding: "10px 20px", background: isOpen ? colors.redBg : colors.greenBg,
                  border: `1px solid ${isOpen ? "rgba(248,113,113,0.3)" : "rgba(74,222,128,0.3)"}`,
                  borderRadius: "8px", color: isOpen ? colors.red : colors.green,
                  fontFamily: fonts.body, fontSize: "12px", fontWeight: 600, cursor: "pointer",
                }}>{isOpen ? "Close venue" : "Open venue"}</button>
              </div>
            </div>

            {/* Crowd */}
            <div style={{ background: colors.card, border: `1px solid ${colors.border}`, borderRadius: "14px", padding: "20px", marginBottom: "12px" }}>
              <div style={{ fontFamily: fonts.body, fontSize: "11px", color: colors.muted, letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: "14px" }}>Crowd level</div>
              <div style={{ display: "flex", gap: "4px" }}>
                {["empty", "light", "moderate", "busy", "packed"].map(level => (
                  <button key={level} onClick={() => setCrowdLevel(level)} style={{
                    flex: 1, padding: "10px 4px", borderRadius: "8px",
                    background: crowdLevel === level ? colors.goldSubtle : "transparent",
                    border: `1px solid ${crowdLevel === level ? colors.borderGold : colors.border}`,
                    color: crowdLevel === level ? colors.gold : colors.dim,
                    fontFamily: fonts.body, fontSize: "10px", cursor: "pointer",
                    fontWeight: crowdLevel === level ? 600 : 400, textTransform: "capitalize",
                  }}>{level}</button>
                ))}
              </div>
            </div>

            {/* Vibe */}
            <div style={{ background: colors.card, border: `1px solid ${colors.border}`, borderRadius: "14px", padding: "20px", marginBottom: "12px" }}>
              <div style={{ fontFamily: fonts.body, fontSize: "11px", color: colors.muted, letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: "10px" }}>Tonight's vibe</div>
              <textarea value={vibeText} onChange={e => setVibeText(e.target.value)} placeholder="e.g. Afrobeats night — DJ Spinall on the decks" style={{
                width: "100%", padding: "12px", background: "rgba(255,255,255,0.02)", border: `1px solid ${colors.border}`,
                borderRadius: "8px", color: colors.text, fontFamily: fonts.body, fontSize: "14px",
                outline: "none", resize: "vertical", minHeight: "60px", boxSizing: "border-box",
              }} />
              <button onClick={handleUpdateLiveStatus} disabled={updatingStatus} style={{
                marginTop: "10px", width: "100%", padding: "12px",
                background: `linear-gradient(135deg, ${colors.gold}, ${colors.goldDark})`,
                border: "none", borderRadius: "8px", color: colors.bg,
                fontFamily: fonts.body, fontSize: "13px", fontWeight: 600, cursor: "pointer",
                opacity: updatingStatus ? 0.6 : 1,
              }}>{updatingStatus ? "Updating…" : "Update live status"}</button>
            </div>

            {/* Settlement */}
            <div style={{ background: colors.card, border: `1px solid ${colors.border}`, borderRadius: "14px", padding: "20px" }}>
              <div style={{ fontFamily: fonts.body, fontSize: "11px", color: colors.muted, letterSpacing: "1.5px", textTransform: "uppercase", marginBottom: "8px" }}>Nightly settlement</div>
              <p style={{ fontFamily: fonts.body, fontSize: "12px", color: colors.dim, marginTop: 0, marginBottom: "14px", lineHeight: 1.5 }}>
                Calculate commission for all PRO-attributed reservations and generate settlement records.
              </p>
              <button onClick={handleSettleNight} disabled={settlingNight} style={{
                width: "100%", padding: "14px",
                background: `linear-gradient(135deg, ${colors.gold}, ${colors.goldDark})`,
                border: "none", borderRadius: "12px", color: colors.bg,
                fontFamily: fonts.display, fontSize: "16px", fontWeight: 600, letterSpacing: "1px", cursor: "pointer",
                opacity: settlingNight ? 0.6 : 1,
              }}>{settlingNight ? "Running settlement…" : "Run tonight's settlement"}</button>
            </div>
          </div>
        )}
      </div>

      <style>{`
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        input::placeholder { color: ${colors.dim}; }
        button:active { transform: scale(0.98); }
      `}</style>
    </div>
  );
}
