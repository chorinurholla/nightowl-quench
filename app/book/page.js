'use client';
import { useState, useEffect, useCallback, useMemo } from "react";

// ============================================================
// SUPABASE CLIENT — WIRED TO LIVE PROJECT
// ============================================================
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://ivanohjtlnhwltkeisbm.supabase.co";
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml2YW5vaGp0bG5od2x0a2Vpc2JtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk0NzgwMjEsImV4cCI6MjA5NTA1NDAyMX0.ijXCSRloIxnxrYAdwDHpOUn0pFZK24MJoNW1MsQQYzQ";

const supabase = {
  from: (table) => {
    let url = `${SUPABASE_URL}/rest/v1/${table}`;
    let method = "GET";
    let body = null;
    let queryParams = [];
    let headers = {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      "Content-Type": "application/json",
      Prefer: "return=representation",
    };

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
      order: (col, opts = {}) => { queryParams.push(`order=${col}.${opts.ascending ? "asc" : "desc"}`); return builder; },
      limit: (n) => { queryParams.push(`limit=${n}`); return builder; },
      single: () => { headers.Accept = "application/vnd.pgrst.object+json"; return builder; },
      maybeSingle: () => { headers.Accept = "application/vnd.pgrst.object+json"; return builder; },
      execute: async () => {
        try {
          const qs = queryParams.length ? "?" + queryParams.join("&") : "";
          const res = await fetch(url + qs, { method, headers, body });
          if (!res.ok) {
            const err = await res.json().catch(() => ({ message: res.statusText }));
            return { data: null, error: err };
          }
          const data = await res.json().catch(() => null);
          return { data, error: null };
        } catch (e) {
          return { data: null, error: { message: e.message } };
        }
      },
    };
    // Auto-execute on await
    builder.then = (resolve, reject) => builder.execute().then(resolve, reject);
    return builder;
  },
  rpc: async (fn, params = {}) => {
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
        method: "POST",
        headers: {
          apikey: SUPABASE_ANON_KEY,
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(params),
      });
      if (!res.ok) { const err = await res.json().catch(() => ({})); return { data: null, error: err }; }
      const data = await res.json().catch(() => null);
      return { data, error: null };
    } catch (e) { return { data: null, error: { message: e.message } }; }
  },
};

// ============================================================
// CONFIG
// ============================================================
const VENUE_SLUG = "quench";

const getAvailableDates = (operatingDays = [5, 0]) => {
  const dates = [];
  const now = new Date();
  for (let i = 0; i < 28; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() + i);
    if (operatingDays.includes(d.getDay())) {
      dates.push({
        date: d,
        iso: d.toISOString().split("T")[0],
        label: d.toLocaleDateString("en-NG", { weekday: "short", month: "short", day: "numeric" }),
        dayName: d.toLocaleDateString("en-NG", { weekday: "long" }),
        dayNum: d.getDate(),
        monthShort: d.toLocaleDateString("en-NG", { month: "short" }),
        isFriday: d.getDay() === 5,
        isToday: i === 0,
      });
    }
  }
  return dates;
};

const formatNaira = (n) => "₦" + Number(n).toLocaleString("en-NG");

// ============================================================
// STYLES
// ============================================================
const colors = {
  bg: "#0a0a0f", bgCard: "rgba(255,255,255,0.02)", bgCardHover: "rgba(255,255,255,0.04)",
  bgCardSelected: "rgba(212,175,85,0.08)",
  gold: "#d4af55", goldDark: "#b8943a", goldLight: "rgba(212,175,85,0.15)", goldSubtle: "rgba(212,175,85,0.06)",
  text: "#e8e4dc", textMuted: "#8a8579", textDim: "#5a5650",
  border: "rgba(255,255,255,0.06)", borderGold: "rgba(212,175,85,0.3)",
  success: "#4ade80", purple: "#9a8ec2",
  red: "#f87171",
};
const fonts = { display: "'Cormorant Garamond', serif", body: "'Outfit', sans-serif" };

// ============================================================
// COMPONENTS
// ============================================================
function GoldDivider({ width = 60 }) {
  return <div style={{ width: `${width}px`, height: "1px", background: `linear-gradient(90deg, transparent, ${colors.gold}, transparent)`, margin: "12px auto" }} />;
}

function BackButton({ onClick }) {
  return (
    <button onClick={onClick} style={{ background: "none", border: "none", color: colors.textMuted, fontFamily: fonts.body, fontSize: "13px", cursor: "pointer", marginTop: "20px", padding: "8px 0", display: "flex", alignItems: "center", gap: "6px" }}>
      <span style={{ fontSize: "16px" }}>‹</span> Back
    </button>
  );
}

function StepTitle({ title, subtitle }) {
  return (
    <div style={{ marginBottom: "24px" }}>
      <h2 style={{ fontFamily: fonts.display, fontSize: "28px", fontWeight: 300, margin: 0, letterSpacing: "1px", color: colors.text }}>{title}</h2>
      {subtitle && <p style={{ fontFamily: fonts.body, fontSize: "13px", color: colors.textMuted, margin: "6px 0 0", fontWeight: 300 }}>{subtitle}</p>}
    </div>
  );
}

function GoldButton({ children, onClick, disabled, variant = "primary", loading = false }) {
  const isPrimary = variant === "primary";
  return (
    <button onClick={onClick} disabled={disabled || loading} style={{
      width: "100%", padding: "16px",
      background: (disabled || loading) ? "rgba(255,255,255,0.04)" : isPrimary ? `linear-gradient(135deg, ${colors.gold}, ${colors.goldDark})` : colors.bgCard,
      border: (disabled || loading) ? `1px solid ${colors.border}` : isPrimary ? "none" : `1px solid ${colors.borderGold}`,
      borderRadius: "12px",
      color: (disabled || loading) ? colors.textDim : isPrimary ? colors.bg : colors.gold,
      fontFamily: fonts.display, fontSize: "18px", fontWeight: 600, letterSpacing: "1px",
      cursor: (disabled || loading) ? "default" : "pointer", transition: "all 0.3s ease", opacity: (disabled || loading) ? 0.6 : 1,
    }}>
      {loading ? "Loading…" : children}
    </button>
  );
}

function InputField({ label, value, onChange, placeholder, prefix, type = "text" }) {
  return (
    <div style={{ marginBottom: "20px" }}>
      <label style={{ fontFamily: fonts.body, fontSize: "11px", color: colors.textMuted, display: "block", marginBottom: "8px", letterSpacing: "2px", textTransform: "uppercase", fontWeight: 400 }}>{label}</label>
      <div style={{ display: "flex", gap: "8px" }}>
        {prefix && <div style={{ padding: "14px 12px", background: colors.bgCard, border: `1px solid ${colors.border}`, borderRadius: "10px", color: colors.textDim, fontFamily: fonts.body, fontSize: "14px", flexShrink: 0 }}>{prefix}</div>}
        <input type={type} value={value} onChange={onChange} placeholder={placeholder} style={{
          flex: 1, padding: "14px 16px", background: colors.bgCard, border: `1px solid ${colors.border}`,
          borderRadius: "10px", color: colors.text, fontFamily: fonts.body, fontSize: "15px", outline: "none", fontWeight: 300, boxSizing: "border-box", width: prefix ? undefined : "100%",
        }} />
      </div>
    </div>
  );
}

function ErrorBanner({ message, onDismiss }) {
  if (!message) return null;
  return (
    <div style={{ background: "rgba(248,113,113,0.08)", border: `1px solid rgba(248,113,113,0.3)`, borderRadius: "10px", padding: "12px 16px", marginBottom: "16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <span style={{ fontFamily: fonts.body, fontSize: "12px", color: colors.red }}>{message}</span>
      {onDismiss && <button onClick={onDismiss} style={{ background: "none", border: "none", color: colors.red, cursor: "pointer", fontSize: "16px" }}>×</button>}
    </div>
  );
}

function LoadingDots() {
  return (
    <div style={{ display: "flex", justifyContent: "center", padding: "40px", gap: "8px" }}>
      {[0, 1, 2].map(i => (
        <div key={i} style={{
          width: "8px", height: "8px", borderRadius: "50%", background: colors.gold,
          animation: `pulse 1.2s ease-in-out ${i * 0.2}s infinite`,
        }} />
      ))}
    </div>
  );
}

// ============================================================
// MAIN APP
// ============================================================
export default function QuenchBooking() {
  // Data state (from Supabase)
  const [venue, setVenue] = useState(null);
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Flow state
  const [step, setStep] = useState(0);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedSection, setSelectedSection] = useState(null);
  const [partySize, setPartySize] = useState(4);
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [specialRequests, setSpecialRequests] = useState("");
  const [otp, setOtp] = useState(["", "", "", ""]);
  const [otpSent, setOtpSent] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [bookingRef, setBookingRef] = useState("");
  const [referralCode, setReferralCode] = useState(null);
  const [referralLinkId, setReferralLinkId] = useState(null);
  const [proName, setProName] = useState(null);
  const [loyaltyPoints, setLoyaltyPoints] = useState(0);
  const [customerTier, setCustomerTier] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);

  // ── Detect referral code from URL ──
  useEffect(() => {
    const params = new URLSearchParams(window.location?.search || "");
    const ref = params.get("ref");
    if (ref) setReferralCode(ref);
  }, []);

  // ── Load venue data + resolve referral ──
  useEffect(() => {
    async function init() {
      setLoading(true);
      setError(null);
      try {
        // 1. Fetch venue
        const { data: venueData, error: venueErr } = await supabase
          .from("venues")
          .select("*")
          .eq("slug", VENUE_SLUG)
          .single();

        if (venueErr || !venueData) {
          setError("Could not load venue. Please try again.");
          setLoading(false);
          return;
        }
        setVenue(venueData);

        // 2. Fetch tables grouped by section
        const { data: tablesData, error: tablesErr } = await supabase
          .from("tables")
          .select("*")
          .eq("venue_id", venueData.id)
          .eq("is_active", true);

        if (tablesErr) {
          setError("Could not load table data.");
          setLoading(false);
          return;
        }

        // Group tables by section and compute availability
        const sectionMap = {};
        const sectionMeta = {
          vip: { name: "VIP Lounge", icon: "✦", desc: "Premium positioning, bottle presentation, dedicated server" },
          premium: { name: "Premium", icon: "◆", desc: "Great sightlines, close to the action" },
          regular: { name: "Regular", icon: "●", desc: "Full experience, open floor access" },
        };

        (tablesData || []).forEach(t => {
          if (!sectionMap[t.section]) {
            sectionMap[t.section] = {
              id: t.section,
              ...sectionMeta[t.section],
              tables: 0,
              available: 0, // will be updated per-date when selected
              minSpend: Infinity,
              tableIds: [],
            };
          }
          sectionMap[t.section].tables += 1;
          sectionMap[t.section].available += 1; // default: all available
          sectionMap[t.section].minSpend = Math.min(sectionMap[t.section].minSpend, Number(t.min_spend));
          sectionMap[t.section].tableIds.push(t.id);
        });

        const sectionOrder = ["vip", "premium", "regular"];
        const sortedSections = sectionOrder
          .filter(s => sectionMap[s])
          .map(s => ({
            ...sectionMap[s],
            minSpendLabel: formatNaira(sectionMap[s].minSpend),
          }));

        setSections(sortedSections);

        // 3. Resolve referral code if present
        if (referralCode) {
          // Try matching as a referral_links code
          const { data: linkData } = await supabase
            .from("referral_links")
            .select("id, pro_id, code")
            .eq("code", referralCode)
            .eq("is_active", true)
            .limit(1);

          if (linkData && linkData.length > 0) {
            setReferralLinkId(linkData[0].id);
            // Get PRO name
            const { data: proData } = await supabase
              .from("pro_profiles")
              .select("name")
              .eq("id", linkData[0].pro_id)
              .single();
            if (proData) setProName(proData.name);
          } else {
            // Try matching as pro referral_code
            const { data: proData } = await supabase
              .from("pro_profiles")
              .select("id, name, referral_code")
              .eq("referral_code", referralCode)
              .eq("is_active", true)
              .limit(1);
            if (proData && proData.length > 0) {
              setProName(proData[0].name);
            }
          }
        }
      } catch (e) {
        setError("Network error. Please check your connection.");
      }
      setLoading(false);
    }
    init();
  }, [referralCode]);

  // ── Update availability when date is selected ──
  useEffect(() => {
    if (!selectedDate || !venue) return;
    async function fetchAvailability() {
      const { data: reservations } = await supabase
        .from("reservations")
        .select("table_id, section_preference, status")
        .eq("venue_id", venue.id)
        .eq("reservation_date", selectedDate.iso)
        .in("status", ["pending", "confirmed", "seated"]);

      const bookedTableIds = new Set((reservations || []).filter(r => r.table_id).map(r => r.table_id));
      const sectionBookedCounts = {};
      (reservations || []).forEach(r => {
        if (r.section_preference) {
          sectionBookedCounts[r.section_preference] = (sectionBookedCounts[r.section_preference] || 0) + 1;
        }
      });

      setSections(prev => prev.map(s => {
        const booked = s.tableIds.filter(id => bookedTableIds.has(id)).length;
        const sectionBooked = sectionBookedCounts[s.id] || 0;
        const effectiveBooked = Math.max(booked, sectionBooked);
        return { ...s, available: Math.max(0, s.tables - effectiveBooked) };
      }));
    }
    fetchAvailability();
  }, [selectedDate, venue]);

  const availableDates = useMemo(() => {
    if (!venue) return [];
    return getAvailableDates(venue.operating_days || [5, 0]);
  }, [venue]);

  const goNext = () => setStep(s => s + 1);
  const goBack = () => setStep(s => s - 1);

  // ── Send OTP ──
  const handleSendOtp = async () => {
    if (phone.length < 10) return;
    setSendingOtp(true);
    setError(null);
    try {
      // Generate a 4-digit code
      const code = String(Math.floor(1000 + Math.random() * 9000));
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

      const { error: otpErr } = await supabase
        .from("otp_codes")
        .insert({ phone: `+234${phone}`, code, expires_at: expiresAt });

      if (otpErr) {
        setError("Could not send verification code. Please try again.");
        setSendingOtp(false);
        return;
      }

      // In production: send via WhatsApp Business API or Termii SMS
      // For now, we'll show the code in the console for testing
      console.log(`[DEV] OTP for +234${phone}: ${code}`);

      setOtpSent(true);
    } catch (e) {
      setError("Network error sending OTP.");
    }
    setSendingOtp(false);
  };

  const handleOtpChange = (index, value) => {
    if (value.length > 1) return;
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
  };

  // ── Confirm reservation ──
  const handleConfirm = async () => {
    const code = otp.join("");
    if (code.length < 4 || !venue) return;
    setSubmitting(true);
    setError(null);

    try {
      // 1. Verify OTP
      const { data: otpData, error: otpErr } = await supabase
        .from("otp_codes")
        .select("*")
        .eq("phone", `+234${phone}`)
        .eq("code", code)
        .eq("is_used", false)
        .order("created_at", { ascending: false })
        .limit(1);

      if (otpErr || !otpData || otpData.length === 0) {
        setError("Invalid or expired verification code.");
        setSubmitting(false);
        return;
      }

      const otpRecord = otpData[0];
      if (new Date(otpRecord.expires_at) < new Date()) {
        setError("Verification code has expired. Please request a new one.");
        setSubmitting(false);
        return;
      }

      // Mark OTP as used
      await supabase.from("otp_codes").update({ is_used: true }).eq("id", otpRecord.id);

      // 2. Find or create customer
      let customerId;
      const { data: existingCustomer } = await supabase
        .from("customers")
        .select("id, total_visits, loyalty_points, tier")
        .eq("phone", `+234${phone}`)
        .limit(1);

      if (existingCustomer && existingCustomer.length > 0) {
        customerId = existingCustomer[0].id;
        setLoyaltyPoints(existingCustomer[0].loyalty_points || 0);
        setCustomerTier(existingCustomer[0].tier);
      } else {
        // Create new customer
        const { data: newCustomer, error: custErr } = await supabase
          .from("customers")
          .insert({
            phone: `+234${phone}`,
            name: name,
            phone_verified: true,
            acquisition_source: referralLinkId ? "pro_new" : "direct",
            acquisition_date: new Date().toISOString(),
          })
          .select("id");

        if (custErr || !newCustomer || newCustomer.length === 0) {
          setError("Could not create your profile. Please try again.");
          setSubmitting(false);
          return;
        }
        customerId = newCustomer[0].id;
        setCustomerTier("bronze");
      }

      // 3. Determine attribution source
      let source = "direct";
      let proId = null;

      if (referralLinkId) {
        // Has referral link - query determine_attribution if RPC available
        // Fallback: basic attribution
        const { data: linkData } = await supabase
          .from("referral_links")
          .select("pro_id")
          .eq("id", referralLinkId)
          .single();
        if (linkData) {
          proId = linkData.pro_id;
          const existing = existingCustomer && existingCustomer.length > 0;
          source = existing ? "pro_returning" : "pro_new";
        }
      }

      // 4. Generate booking ref
      const ref = "QNC-" + Math.random().toString(36).substr(2, 6).toUpperCase();

      // 5. Create reservation
      const { data: reservation, error: resErr } = await supabase
        .from("reservations")
        .insert({
          venue_id: venue.id,
          customer_id: customerId,
          reservation_date: selectedDate.iso,
          party_size: partySize,
          section_preference: selectedSection.id,
          status: "pending",
          source: source,
          pro_id: proId,
          referral_link_id: referralLinkId,
          booking_ref: ref,
          qr_code_data: JSON.stringify({ ref, date: selectedDate.iso, section: selectedSection.id, party: partySize }),
          special_requests: specialRequests || null,
        })
        .select("booking_ref");

      if (resErr) {
        // If booking_ref collision, try again with different ref
        if (resErr.message?.includes("booking_ref") || resErr.code === "23505") {
          const ref2 = "QNC-" + Math.random().toString(36).substr(2, 6).toUpperCase();
          const { data: res2, error: resErr2 } = await supabase
            .from("reservations")
            .insert({
              venue_id: venue.id,
              customer_id: customerId,
              reservation_date: selectedDate.iso,
              party_size: partySize,
              section_preference: selectedSection.id,
              status: "pending",
              source: source,
              pro_id: proId,
              referral_link_id: referralLinkId,
              booking_ref: ref2,
              qr_code_data: JSON.stringify({ ref: ref2, date: selectedDate.iso, section: selectedSection.id, party: partySize }),
              special_requests: specialRequests || null,
            })
            .select("booking_ref");
          if (resErr2) {
            setError("Could not complete reservation. Please try again.");
            setSubmitting(false);
            return;
          }
          setBookingRef(ref2);
        } else {
          setError(resErr.message || "Could not complete reservation.");
          setSubmitting(false);
          return;
        }
      } else {
        setBookingRef(ref);
      }

      // 6. If referral link, update click conversion + increment conversions
      if (referralLinkId) {
        await supabase.from("referral_links")
          .update({ conversions: (sections.find(s => s.id === selectedSection.id)?.tables || 0) + 1 })
          .eq("id", referralLinkId);
      }

      // Estimate loyalty points for display (direct = 2x)
      const estimatedSpend = selectedSection.minSpend;
      const pointsMultiplier = source === "direct" ? 2 : 1;
      setLoyaltyPoints(prev => prev + Math.floor(estimatedSpend / 1000) * pointsMultiplier);

      setConfirmed(true);
    } catch (e) {
      setError("Something went wrong. Please try again.");
    }
    setSubmitting(false);
  };

  const isDetailsValid = name.trim().length > 0 && phone.length >= 10;

  // ── Loading state ──
  if (loading) {
    return (
      <div style={{ minHeight: "100vh", background: colors.bg, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <h1 style={{ fontFamily: fonts.display, fontSize: "36px", fontWeight: 300, color: colors.text, letterSpacing: "4px", marginBottom: "8px" }}>
          <span style={{ color: colors.gold }}>Q</span>UENCH
        </h1>
        <LoadingDots />
        <style>{`@keyframes pulse { 0%, 100% { opacity: 0.3; transform: scale(0.8); } 50% { opacity: 1; transform: scale(1); } }`}</style>
      </div>
    );
  }

  if (!venue) {
    return (
      <div style={{ minHeight: "100vh", background: colors.bg, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "24px" }}>
        <h2 style={{ fontFamily: fonts.display, color: colors.text, fontSize: "24px", fontWeight: 300, marginBottom: "12px" }}>Unable to load venue</h2>
        <p style={{ fontFamily: fonts.body, color: colors.textMuted, fontSize: "14px", textAlign: "center" }}>{error || "Please check your connection and try again."}</p>
        <button onClick={() => window.location.reload()} style={{
          marginTop: "20px", padding: "12px 28px", background: `linear-gradient(135deg, ${colors.gold}, ${colors.goldDark})`,
          border: "none", borderRadius: "10px", color: colors.bg, fontFamily: fonts.display, fontSize: "16px", fontWeight: 600, cursor: "pointer",
        }}>Retry</button>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: colors.bg, color: colors.text, fontFamily: fonts.display, position: "relative", overflow: "hidden" }}>

      {/* Ambient lighting */}
      <div style={{ position: "fixed", top: "-20%", right: "-10%", width: "500px", height: "500px", background: "radial-gradient(circle, rgba(212,175,85,0.035) 0%, transparent 70%)", pointerEvents: "none" }} />
      <div style={{ position: "fixed", bottom: "-10%", left: "-15%", width: "400px", height: "400px", background: "radial-gradient(circle, rgba(212,175,85,0.025) 0%, transparent 70%)", pointerEvents: "none" }} />

      {/* Referral banner */}
      {referralCode && (
        <div style={{ background: colors.goldSubtle, borderBottom: `1px solid ${colors.borderGold}`, padding: "10px 24px", textAlign: "center" }}>
          <span style={{ fontFamily: fonts.body, fontSize: "12px", color: colors.gold, fontWeight: 400 }}>
            ✦ {proName ? `Invited by ${proName}` : "You were invited — your host will be notified"}
          </span>
        </div>
      )}

      {/* Header */}
      <header style={{ padding: "28px 24px 0", textAlign: "center" }}>
        <div style={{ fontSize: "10px", letterSpacing: "5px", textTransform: "uppercase", color: colors.gold, fontFamily: fonts.body, fontWeight: 400, marginBottom: "6px" }}>Reserve your night</div>
        <h1 style={{ fontSize: "40px", fontWeight: 300, margin: 0, letterSpacing: "4px", lineHeight: 1.1 }}>
          <span style={{ color: colors.gold }}>Q</span>UENCH
        </h1>
        <GoldDivider />
        <p style={{ fontFamily: fonts.body, fontSize: "12px", color: colors.textDim, fontWeight: 300, margin: 0 }}>{venue.description || "Abeokuta's premier nightlife destination"}</p>
      </header>

      {/* Progress */}
      {!confirmed && (
        <div style={{ padding: "24px 24px 16px", maxWidth: "480px", margin: "0 auto" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}>
            {["Date", "Section", "Details", "Confirm"].map((label, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "4px" }}>
                  <div style={{
                    width: "26px", height: "26px", borderRadius: "50%",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: "11px", fontFamily: fonts.body, fontWeight: 500,
                    background: i <= step ? `linear-gradient(135deg, ${colors.gold}, ${colors.goldDark})` : "transparent",
                    color: i <= step ? colors.bg : colors.textDim,
                    border: i <= step ? "none" : `1px solid rgba(255,255,255,0.1)`, transition: "all 0.4s ease",
                  }}>{i < step ? "✓" : i + 1}</div>
                  <span style={{ fontFamily: fonts.body, fontSize: "9px", color: i <= step ? colors.textMuted : colors.textDim, letterSpacing: "1px", textTransform: "uppercase" }}>{label}</span>
                </div>
                {i < 3 && <div style={{ width: "28px", height: "1px", background: i < step ? colors.gold : "rgba(255,255,255,0.08)", transition: "background 0.4s ease", marginBottom: "16px" }} />}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Content */}
      <div style={{ padding: "0 24px 120px", maxWidth: "480px", margin: "0 auto" }}>
        <ErrorBanner message={error} onDismiss={() => setError(null)} />

        {/* ========== STEP 0: DATE ========== */}
        {step === 0 && (
          <div style={{ animation: "fadeUp 0.5s ease" }}>
            <StepTitle title="Choose your night" subtitle={`We host on ${(venue.operating_days || [5, 0]).map(d => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d]).join(" & ")}`} />
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {availableDates.map((d, i) => (
                <button key={i} onClick={() => { setSelectedDate(d); setTimeout(goNext, 180); }} style={{
                  background: selectedDate === d ? colors.bgCardSelected : colors.bgCard,
                  border: `1px solid ${selectedDate === d ? colors.borderGold : colors.border}`,
                  borderRadius: "12px", padding: "16px 18px", cursor: "pointer",
                  display: "flex", justifyContent: "space-between", alignItems: "center",
                  color: colors.text, fontFamily: fonts.display, transition: "all 0.3s ease", textAlign: "left",
                }}>
                  <div>
                    <div style={{ fontSize: "17px", fontWeight: 500, letterSpacing: "0.5px" }}>{d.label}</div>
                    <div style={{ fontFamily: fonts.body, fontSize: "11px", color: colors.textDim, marginTop: "2px", fontWeight: 300 }}>{d.dayName}</div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    {d.isToday && <span style={{ fontFamily: fonts.body, fontSize: "10px", color: colors.success, fontWeight: 500, background: "rgba(74,222,128,0.1)", padding: "3px 8px", borderRadius: "10px" }}>Tonight</span>}
                    <span style={{ fontSize: "10px", fontFamily: fonts.body, letterSpacing: "1.5px", color: d.isFriday ? colors.gold : colors.purple, textTransform: "uppercase", fontWeight: 400 }}>{d.isFriday ? "Friday" : "Sunday"}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ========== STEP 1: SECTION ========== */}
        {step === 1 && (
          <div style={{ animation: "fadeUp 0.5s ease" }}>
            <StepTitle title="Pick your section" subtitle={`${selectedDate?.label} — ${selectedDate?.dayName}`} />
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {sections.map(s => (
                <button key={s.id} onClick={() => { if (s.available > 0) { setSelectedSection(s); setTimeout(goNext, 180); } }} disabled={s.available === 0} style={{
                  background: selectedSection?.id === s.id ? colors.bgCardSelected : colors.bgCard,
                  border: `1px solid ${selectedSection?.id === s.id ? colors.borderGold : colors.border}`,
                  borderRadius: "14px", padding: "20px", cursor: s.available > 0 ? "pointer" : "default",
                  color: colors.text, fontFamily: fonts.display, textAlign: "left", transition: "all 0.3s ease",
                  opacity: s.available === 0 ? 0.4 : 1,
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
                        <span style={{ color: colors.gold, fontSize: "12px" }}>{s.icon}</span>
                        <span style={{ fontSize: "19px", fontWeight: 500, letterSpacing: "0.5px" }}>{s.name}</span>
                      </div>
                      <div style={{ fontFamily: fonts.body, fontSize: "12px", color: colors.textMuted, fontWeight: 300, lineHeight: 1.4 }}>{s.desc}</div>
                    </div>
                    <div style={{ textAlign: "right", flexShrink: 0, marginLeft: "16px" }}>
                      <div style={{ fontFamily: fonts.body, fontSize: "10px", color: colors.textDim, letterSpacing: "1px", textTransform: "uppercase" }}>From</div>
                      <div style={{ fontSize: "16px", color: colors.gold, fontWeight: 600, marginTop: "2px" }}>{s.minSpendLabel}</div>
                    </div>
                  </div>
                  <div style={{ marginTop: "14px", display: "flex", gap: "3px", alignItems: "center" }}>
                    {Array.from({ length: s.tables }).map((_, i) => (
                      <div key={i} style={{
                        width: "6px", height: "6px", borderRadius: "1.5px",
                        background: i < s.available ? `rgba(212,175,85,${0.3 + (i / s.tables) * 0.4})` : "rgba(255,255,255,0.04)",
                      }} />
                    ))}
                    <span style={{ fontFamily: fonts.body, fontSize: "10px", color: s.available === 0 ? colors.red : colors.textDim, marginLeft: "8px", fontWeight: 300 }}>
                      {s.available === 0 ? "Sold out" : `${s.available} of ${s.tables} available`}
                    </span>
                  </div>
                </button>
              ))}
            </div>
            <BackButton onClick={goBack} />
          </div>
        )}

        {/* ========== STEP 2: DETAILS ========== */}
        {step === 2 && (
          <div style={{ animation: "fadeUp 0.5s ease" }}>
            <StepTitle title="Your details" subtitle={`${selectedSection?.icon} ${selectedSection?.name} · ${selectedDate?.label}`} />

            <div style={{ marginBottom: "28px" }}>
              <label style={{ fontFamily: fonts.body, fontSize: "11px", color: colors.textMuted, display: "block", marginBottom: "10px", letterSpacing: "2px", textTransform: "uppercase", fontWeight: 400 }}>Party size</label>
              <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
                <button onClick={() => setPartySize(Math.max(1, partySize - 1))} style={{ width: "44px", height: "44px", borderRadius: "50%", background: colors.bgCard, border: `1px solid ${colors.border}`, color: colors.gold, fontSize: "18px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>−</button>
                <span style={{ fontSize: "36px", fontWeight: 300, minWidth: "44px", textAlign: "center", letterSpacing: "2px" }}>{partySize}</span>
                <button onClick={() => setPartySize(Math.min(20, partySize + 1))} style={{ width: "44px", height: "44px", borderRadius: "50%", background: colors.bgCard, border: `1px solid ${colors.border}`, color: colors.gold, fontSize: "18px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>+</button>
              </div>
            </div>

            <InputField label="Your name" value={name} onChange={e => setName(e.target.value)} placeholder="Enter your name" />
            <InputField label="Phone number" value={phone} onChange={e => setPhone(e.target.value.replace(/\D/g, "").slice(0, 11))} placeholder="801 234 5678" prefix="+234" />
            <InputField label="Special requests (optional)" value={specialRequests} onChange={e => setSpecialRequests(e.target.value)} placeholder="Corner table, birthday setup, etc." />

            {referralCode && (
              <div style={{ background: colors.goldSubtle, border: `1px solid ${colors.borderGold}`, borderRadius: "10px", padding: "12px 16px", marginBottom: "20px", display: "flex", alignItems: "center", gap: "10px" }}>
                <span style={{ color: colors.gold, fontSize: "14px" }}>✦</span>
                <div>
                  <div style={{ fontFamily: fonts.body, fontSize: "12px", color: colors.gold, fontWeight: 400 }}>{proName ? `Invited by ${proName}` : "Promoter referral"}</div>
                  <div style={{ fontFamily: fonts.body, fontSize: "11px", color: colors.textDim, fontWeight: 300 }}>Code: {referralCode}</div>
                </div>
              </div>
            )}

            <GoldButton onClick={goNext} disabled={!isDetailsValid}>Continue</GoldButton>
            <BackButton onClick={goBack} />
          </div>
        )}

        {/* ========== STEP 3: CONFIRM ========== */}
        {step === 3 && !confirmed && (
          <div style={{ animation: "fadeUp 0.5s ease" }}>
            <StepTitle title="Confirm reservation" />

            <div style={{ background: colors.bgCardSelected, border: `1px solid ${colors.borderGold}`, borderRadius: "14px", padding: "22px", marginBottom: "24px" }}>
              {[
                ["Date", `${selectedDate?.label} — ${selectedDate?.dayName}`],
                ["Section", `${selectedSection?.icon} ${selectedSection?.name}`],
                ["Party size", `${partySize} guest${partySize > 1 ? "s" : ""}`],
                ["Min. spend", selectedSection?.minSpendLabel],
                ["Guest", name],
                ["Phone", `+234 ${phone}`],
                ...(specialRequests ? [["Requests", specialRequests]] : []),
                ...(proName ? [["Referred by", proName]] : []),
              ].map(([label, value], i, arr) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", padding: "8px 0", borderBottom: i < arr.length - 1 ? `1px solid ${colors.goldSubtle}` : "none" }}>
                  <span style={{ fontFamily: fonts.body, fontSize: "12px", color: colors.textMuted, fontWeight: 300, flexShrink: 0 }}>{label}</span>
                  <span style={{ fontSize: "14px", fontWeight: 400, textAlign: "right", maxWidth: "60%", wordBreak: "break-word" }}>{value}</span>
                </div>
              ))}
            </div>

            {!otpSent ? (
              <GoldButton onClick={handleSendOtp} loading={sendingOtp}>Send verification code</GoldButton>
            ) : (
              <div>
                <p style={{ fontFamily: fonts.body, fontSize: "13px", color: colors.textMuted, marginBottom: "16px", fontWeight: 300 }}>
                  Enter the 4-digit code sent to +234 {phone}
                </p>
                <div style={{ display: "flex", gap: "10px", justifyContent: "center", marginBottom: "24px" }}>
                  {[0, 1, 2, 3].map(i => (
                    <input key={i} maxLength={1} inputMode="numeric" value={otp[i]} autoFocus={i === 0} style={{
                      width: "54px", height: "58px", textAlign: "center", fontSize: "24px",
                      background: colors.bgCard, border: `1px solid ${otp[i] ? colors.borderGold : colors.border}`,
                      borderRadius: "10px", color: colors.gold, fontFamily: fonts.display,
                      outline: "none", fontWeight: 600, transition: "border-color 0.3s",
                    }} onChange={e => {
                      handleOtpChange(i, e.target.value);
                      if (e.target.value && i < 3) {
                        const next = e.target.parentElement.children[i + 1];
                        if (next) next.focus();
                      }
                    }} onKeyDown={e => {
                      if (e.key === "Backspace" && !otp[i] && i > 0) {
                        const prev = e.target.parentElement.children[i - 1];
                        if (prev) prev.focus();
                      }
                    }} />
                  ))}
                </div>
                <GoldButton onClick={handleConfirm} disabled={otp.join("").length < 4} loading={submitting}>Confirm reservation</GoldButton>
                <button onClick={() => { setOtpSent(false); setOtp(["","","",""]); handleSendOtp(); }} style={{ background: "none", border: "none", color: colors.textDim, fontFamily: fonts.body, fontSize: "12px", cursor: "pointer", display: "block", margin: "12px auto 0" }}>
                  Resend code
                </button>
              </div>
            )}
            <BackButton onClick={() => { setOtpSent(false); setOtp(["","","",""]); goBack(); }} />
          </div>
        )}

        {/* ========== CONFIRMED ========== */}
        {confirmed && (
          <div style={{ animation: "fadeUp 0.6s ease", textAlign: "center", paddingTop: "20px" }}>
            <div style={{
              width: "72px", height: "72px", borderRadius: "50%",
              background: `linear-gradient(135deg, ${colors.gold}, ${colors.goldDark})`,
              display: "flex", alignItems: "center", justifyContent: "center",
              margin: "0 auto 20px", fontSize: "30px", color: colors.bg,
              boxShadow: "0 0 40px rgba(212,175,85,0.2)",
            }}>✓</div>

            <h2 style={{ fontSize: "28px", fontWeight: 300, marginBottom: "6px", letterSpacing: "1px" }}>You're on the list</h2>
            <p style={{ fontFamily: fonts.body, fontSize: "13px", color: colors.textMuted, marginBottom: "28px", fontWeight: 300 }}>WhatsApp confirmation coming shortly</p>

            <div style={{ background: colors.bgCardSelected, border: `1px solid ${colors.borderGold}`, borderRadius: "16px", padding: "24px", textAlign: "left", marginBottom: "20px" }}>
              <div style={{ fontFamily: fonts.body, fontSize: "10px", color: colors.textDim, letterSpacing: "2px", textTransform: "uppercase", marginBottom: "14px" }}>Reservation details</div>
              {[
                ["Booking ref", bookingRef],
                ["Date", selectedDate?.label],
                ["Section", `${selectedSection?.icon} ${selectedSection?.name}`],
                ["Party", `${partySize} guest${partySize > 1 ? "s" : ""}`],
                ["Min. spend", selectedSection?.minSpendLabel],
              ].map(([l, v], i) => (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "7px 0", borderBottom: i < 4 ? `1px solid ${colors.goldSubtle}` : "none" }}>
                  <span style={{ fontFamily: fonts.body, fontSize: "12px", color: colors.textMuted, fontWeight: 300 }}>{l}</span>
                  <span style={{ fontSize: "14px", fontWeight: 500, letterSpacing: "0.5px" }}>{v}</span>
                </div>
              ))}
            </div>

            {/* QR Code placeholder */}
            <div style={{ width: "150px", height: "150px", margin: "0 auto 12px", background: "#fff", borderRadius: "12px", padding: "14px", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 0 30px rgba(212,175,85,0.1)" }}>
              <svg viewBox="0 0 100 100" width="122" height="122">
                {Array.from({ length: 10 }).map((_, row) =>
                  Array.from({ length: 10 }).map((_, col) => {
                    const isFinder = (row < 3 && col < 3) || (row < 3 && col > 6) || (row > 6 && col < 3);
                    const hash = (bookingRef.charCodeAt((row * 10 + col) % bookingRef.length) * 31 + row * 7 + col * 13) % 100;
                    if (isFinder || hash > 45) return <rect key={`${row}-${col}`} x={col * 10} y={row * 10} width="9" height="9" rx="1" fill={colors.bg} />;
                    return null;
                  })
                )}
              </svg>
            </div>
            <p style={{ fontFamily: fonts.body, fontSize: "11px", color: colors.textDim, fontWeight: 300, marginBottom: "28px" }}>Show this QR code at the door</p>

            {/* Loyalty */}
            <div style={{ background: colors.goldSubtle, border: `1px solid ${colors.borderGold}`, borderRadius: "12px", padding: "16px", marginBottom: "16px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                <span style={{ fontFamily: fonts.body, fontSize: "11px", color: colors.gold, letterSpacing: "2px", textTransform: "uppercase", fontWeight: 400 }}>Loyalty points</span>
                <span style={{ fontFamily: fonts.display, fontSize: "20px", color: colors.gold, fontWeight: 600 }}>+{loyaltyPoints}</span>
              </div>
              <p style={{ fontFamily: fonts.body, fontSize: "11px", color: colors.textMuted, margin: 0, fontWeight: 300, lineHeight: 1.4 }}>
                {!referralCode ? "Book direct and earn 2x points — build your VIP status" : "Points earned for this visit"}
                {customerTier && ` · ${customerTier.charAt(0).toUpperCase() + customerTier.slice(1)} tier`}
              </p>
            </div>

            <div style={{ display: "flex", gap: "8px" }}>
              <button style={{ flex: 1, padding: "12px", background: colors.bgCard, border: `1px solid ${colors.border}`, borderRadius: "10px", color: colors.textMuted, fontFamily: fonts.body, fontSize: "12px", cursor: "pointer", fontWeight: 400 }}>Share with friends</button>
              <button style={{ flex: 1, padding: "12px", background: colors.bgCard, border: `1px solid ${colors.border}`, borderRadius: "10px", color: colors.textMuted, fontFamily: fonts.body, fontSize: "12px", cursor: "pointer", fontWeight: 400 }}>Add to calendar</button>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div style={{ position: "fixed", bottom: 0, left: 0, right: 0, padding: "12px 24px", background: `linear-gradient(transparent, ${colors.bg})`, pointerEvents: "none" }}>
        <p style={{ fontFamily: fonts.body, fontSize: "10px", color: colors.textDim, textAlign: "center", margin: 0, fontWeight: 300, letterSpacing: "1px" }}>Powered by NightOwl</p>
      </div>

      <style>{`
        @keyframes fadeUp { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes pulse { 0%, 100% { opacity: 0.3; transform: scale(0.8); } 50% { opacity: 1; transform: scale(1); } }
        input::placeholder { color: ${colors.textDim}; }
        button:active { transform: scale(0.98); }
        * { -webkit-tap-highlight-color: transparent; }
      `}</style>
    </div>
  );
}
