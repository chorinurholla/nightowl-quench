'use client';
import Link from 'next/link';

const C = { bg:"#0a0a0f", gold:"#d4af55", gd:"#b8943a", gs:"rgba(212,175,85,0.06)", text:"#e8e4dc", m:"#8a8579", dim:"#5a5650", bdr:"rgba(255,255,255,0.06)", bg2:"rgba(212,175,85,0.3)" };
const F = { d:"'Cormorant Garamond', serif", b:"'Outfit', sans-serif" };

export default function Home() {
  return (
    <div style={{ minHeight:"100vh", background:C.bg, color:C.text, fontFamily:F.d, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:24 }}>
      <div style={{ position:"fixed",top:"-20%",right:"-10%",width:500,height:500,background:"radial-gradient(circle,rgba(212,175,85,.04) 0%,transparent 70%)",pointerEvents:"none" }}/>

      <div style={{ fontSize:10, letterSpacing:5, textTransform:"uppercase", color:C.gold, fontFamily:F.b, marginBottom:8 }}>NightOwl Platform</div>
      <h1 style={{ fontSize:48, fontWeight:300, letterSpacing:4, marginBottom:8 }}>
        <span style={{ color:C.gold }}>Q</span>UENCH
      </h1>
      <div style={{ width:60, height:1, background:`linear-gradient(90deg,transparent,${C.gold},transparent)`, margin:"12px auto" }}/>
      <p style={{ fontFamily:F.b, fontSize:14, color:C.dim, marginBottom:48, fontWeight:300 }}>Abeokuta's premier nightlife destination</p>

      <div style={{ display:"flex", flexDirection:"column", gap:12, width:"100%", maxWidth:400 }}>
        {[
          { href:"/book", icon:"✦", title:"Reserve a Table", desc:"Customer booking experience", color:C.gold },
          { href:"/pro", icon:"◆", title:"PRO Dashboard", desc:"Promoter referral & commission tracking", color:"#a78bfa" },
          { href:"/venue", icon:"●", title:"Floor Manager", desc:"Venue operations command center", color:"#4ade80" },
        ].map(item => (
          <Link key={item.href} href={item.href} style={{ textDecoration:"none" }}>
            <div style={{
              background:"rgba(255,255,255,0.02)", border:`1px solid ${C.bdr}`, borderRadius:14,
              padding:"20px 22px", cursor:"pointer", display:"flex", alignItems:"center", gap:16,
              transition:"all 0.3s ease",
            }}
            onMouseEnter={e => { e.currentTarget.style.background = C.gs; e.currentTarget.style.borderColor = C.bg2; }}
            onMouseLeave={e => { e.currentTarget.style.background = "rgba(255,255,255,0.02)"; e.currentTarget.style.borderColor = C.bdr; }}
            >
              <div style={{ width:44, height:44, borderRadius:12, background:`${item.color}15`, border:`1px solid ${item.color}30`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:18, color:item.color, flexShrink:0 }}>{item.icon}</div>
              <div style={{ flex:1 }}>
                <div style={{ fontSize:18, fontWeight:500, color:C.text, letterSpacing:.5 }}>{item.title}</div>
                <div style={{ fontFamily:F.b, fontSize:12, color:C.m, marginTop:2, fontWeight:300 }}>{item.desc}</div>
              </div>
              <span style={{ fontSize:18, color:C.dim }}>›</span>
            </div>
          </Link>
        ))}
      </div>

      <p style={{ fontFamily:F.b, fontSize:10, color:C.dim, marginTop:48, letterSpacing:1 }}>Powered by NightOwl</p>
    </div>
  );
}
