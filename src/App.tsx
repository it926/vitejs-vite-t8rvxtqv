import { useState, useEffect } from "react";
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import {
  getFirestore, collection, addDoc, onSnapshot,
  doc, updateDoc, deleteDoc, query, orderBy
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDrVZa0l70_gPsjnWgR5CjSkXtIyQ27QCU",
  authDomain: "brgr-d4cdb.firebaseapp.com",
  projectId: "brgr-d4cdb",
  storageBucket: "brgr-d4cdb.firebasestorage.app",
  messagingSenderId: "539582768618",
  appId: "1:539582768618:web:913d56a0ab0cac08b97e93",
};

const firebaseApp = initializeApp(firebaseConfig);
const db = getFirestore(firebaseApp);

const ADMIN_PASS = "admin123";

const TIMES = [
  "12:00 ظهراً","12:30 ظهراً","01:00 م","01:30 م","02:00 م","02:30 م",
  "07:00 م","07:30 م","08:00 م","08:30 م","09:00 م","09:30 م","10:00 م","10:30 م"
];

const SECTIONS = ["داخلي 🏠","خارجي (تراس) 🌿","غرفة VIP 👑","قسم العائلات 👨‍👩‍👧"];

const STATUS_MAP = {
  pending:   { label:"قيد الانتظار", bg:"#FEF3C7", color:"#92400E", border:"#FCD34D" },
  confirmed: { label:"مؤكد ✓",       bg:"#D1FAE5", color:"#065F46", border:"#6EE7B7" },
  cancelled: { label:"ملغي",          bg:"#FEE2E2", color:"#991B1B", border:"#FCA5A5" },
  completed: { label:"مكتمل",         bg:"#EDE9FE", color:"#4C1D95", border:"#C4B5FD" },
};

function today() { return new Date().toISOString().split("T")[0]; }

function formatDate(d) {
  if (!d) return "";
  const dt = new Date(d + "T00:00:00");
  return dt.toLocaleDateString("ar-SA-u-ca-gregory", { weekday:"long", year:"numeric", month:"long", day:"numeric" });
}

function genSessionKey() {
  const k = "res_session_key";
  try {
    let v = localStorage.getItem(k);
    if (!v) { v = Date.now().toString(36) + Math.random().toString(36).slice(2,6); localStorage.setItem(k,v); }
    return v;
  } catch { return Date.now().toString(36); }
}

function Badge({ status }) {
  const s = STATUS_MAP[status] || STATUS_MAP.pending;
  return (
    <span style={{ fontSize:11, padding:"3px 10px", borderRadius:20,
      background:s.bg, color:s.color, border:`0.5px solid ${s.border}`, whiteSpace:"nowrap", fontWeight:500 }}>
      {s.label}
    </span>
  );
}

function FieldLabel({ label, required }) {
  return (
    <label style={{ fontSize:13, color:"#6B7280", fontFamily:"Tajawal,sans-serif" }}>
      {label}{required && <span style={{ color:"#EF4444" }}> *</span>}
    </label>
  );
}

const inputStyle = {
  padding:"10px 12px", borderRadius:8, border:"1px solid #E5E7EB",
  fontFamily:"Tajawal,sans-serif", fontSize:14, outline:"none",
  background:"#fff", color:"#111", direction:"rtl",
};

const btnStyle = {
  padding:"6px 14px", borderRadius:8, cursor:"pointer",
  fontFamily:"Tajawal,sans-serif", fontSize:13, fontWeight:500, border:"none"
};

function StatCard({ value, label, bg, color }) {
  return (
    <div style={{ background:bg, borderRadius:10, padding:"10px 16px", textAlign:"center", minWidth:70 }}>
      <div style={{ fontSize:22, fontWeight:700, color, fontFamily:"Tajawal,sans-serif" }}>{value}</div>
      <div style={{ fontSize:11, color, opacity:0.75, fontFamily:"Tajawal,sans-serif" }}>{label}</div>
    </div>
  );
}

function ReservationCard({ r, isAdmin, onConfirm, onCancel, onComplete, onDelete }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div style={{ background:"#fff", border:"1px solid #F3F4F6", borderRadius:12,
      overflow:"hidden", boxShadow:"0 1px 3px rgba(0,0,0,0.05)" }}>
      <div style={{ padding:"14px 16px", cursor:"pointer", display:"flex", alignItems:"flex-start", gap:10 }}
        onClick={()=>setExpanded(p=>!p)}>
        <div style={{ flex:1 }}>
          <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:6, flexWrap:"wrap" }}>
            <span style={{ fontWeight:600, fontSize:15, fontFamily:"Tajawal,sans-serif", color:"#111" }}>{r.name}</span>
            <Badge status={r.status} />
          </div>
          <div style={{ display:"flex", gap:12, flexWrap:"wrap" }}>
            {[["📅", formatDate(r.date)], ["🕐", r.time], ["👥", `${r.people} أشخاص`], ["🪑", r.section]]
              .map(([icon, txt], i) => (
                <span key={i} style={{ fontSize:13, color:"#6B7280", fontFamily:"Tajawal,sans-serif" }}>{icon} {txt}</span>
              ))}
          </div>
        </div>
        <span style={{ fontSize:14, color:"#9CA3AF", marginTop:2, display:"inline-block",
          transform: expanded ? "rotate(180deg)" : "rotate(0deg)", transition:"transform .2s" }}>▾</span>
      </div>

      {expanded && (
        <div style={{ borderTop:"1px solid #F9FAFB", padding:"12px 16px", background:"#FAFAFA" }}>
          {isAdmin && (
            <div style={{ display:"flex", gap:12, marginBottom:10, flexWrap:"wrap" }}>
              <span style={{ fontSize:13, color:"#6B7280", fontFamily:"Tajawal,sans-serif" }}>📞 {r.phone}</span>
              <span style={{ fontSize:13, color:"#6B7280", fontFamily:"Tajawal,sans-serif" }}>🆔 #{r.id.slice(-4).toUpperCase()}</span>
            </div>
          )}
          {r.notes ? (
            <div style={{ background:"#F3F4F6", borderRadius:8, padding:"8px 12px",
              fontSize:13, color:"#374151", fontFamily:"Tajawal,sans-serif", marginBottom:10 }}>
              📝 {r.notes}
            </div>
          ) : null}
          {isAdmin && (
            <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
              {r.status === "pending" && (
                <button onClick={()=>onConfirm(r.id)} style={{ ...btnStyle, background:"#D1FAE5", color:"#065F46" }}>✓ قبول</button>
              )}
              {r.status === "confirmed" && (
                <button onClick={()=>onComplete(r.id)} style={{ ...btnStyle, background:"#EDE9FE", color:"#4C1D95" }}>✅ تم الحضور</button>
              )}
              {(r.status === "pending" || r.status === "confirmed") && (
                <button onClick={()=>onCancel(r.id)} style={{ ...btnStyle, background:"#FEE2E2", color:"#991B1B" }}>✕ إلغاء</button>
              )}
              <button onClick={()=>onDelete(r.id)} style={{ ...btnStyle, background:"#F3F4F6", color:"#6B7280" }}>🗑 حذف</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function ClientView({ reservations, onAdd, sessionKey }) {
  const [form, setForm] = useState({ name:"", phone:"", date:today(), time:"", people:"2", section:SECTIONS[0], notes:"" });
  const [msg, setMsg] = useState(null);
  const [loading, setLoading] = useState(false);
  const myRes = reservations.filter(r => r.sessionKey === sessionKey);

  function setF(k, v) { setForm(p => ({ ...p, [k]: v })); }

  async function submit() {
    if (!form.name || !form.phone || !form.date || !form.time) {
      setMsg({ type:"error", text:"يرجى تعبئة جميع الحقول المطلوبة ⚠️" });
      setTimeout(()=>setMsg(null), 3500); return;
    }
    if (!/^05\d{8}$/.test(form.phone)) {
      setMsg({ type:"error", text:"رقم الجوال غير صحيح، يجب أن يبدأ بـ 05 ومكوّن من 10 أرقام" });
      setTimeout(()=>setMsg(null), 3500); return;
    }
    setLoading(true);
    try {
      await onAdd({ ...form, status:"pending", ts: Date.now(), sessionKey });
      setForm(p => ({ ...p, name:"", phone:"", time:"", notes:"" }));
      setMsg({ type:"success", text:"تم استلام حجزك بنجاح! سنتواصل معك للتأكيد 🎉" });
      setTimeout(()=>setMsg(null), 4000);
    } catch {
      setMsg({ type:"error", text:"حدث خطأ أثناء الحفظ، حاول مرة ثانية" });
      setTimeout(()=>setMsg(null), 3500);
    }
    setLoading(false);
  }

  return (
    <div dir="rtl" style={{ fontFamily:"Tajawal,sans-serif" }}>
      <div style={{ background:"linear-gradient(135deg,#064E3B,#065F46)", borderRadius:16,
        padding:"24px 20px", marginBottom:20, position:"relative", overflow:"hidden" }}>
        <div style={{ position:"absolute", top:-20, left:-20, width:120, height:120,
          borderRadius:"50%", background:"rgba(255,255,255,0.05)" }} />
        <div style={{ fontSize:28, marginBottom:4 }}>🍽️</div>
        <h1 style={{ fontSize:20, fontWeight:700, margin:0, color:"#fff" }}>مطعم الأصالة</h1>
        <p style={{ fontSize:13, opacity:0.8, margin:"4px 0 0", color:"#D1FAE5" }}>احجز طاولتك وتمتع بتجربة لا تُنسى</p>
      </div>

      <div style={{ background:"#fff", border:"1px solid #F3F4F6", borderRadius:16, padding:20, marginBottom:20 }}>
        <h2 style={{ fontSize:16, fontWeight:600, color:"#111", marginBottom:16 }}>حجز جديد</h2>

        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:12 }}>
          <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
            <FieldLabel label="التاريخ" required />
            <input type="date" value={form.date} min={today()} onChange={e=>setF("date",e.target.value)} style={inputStyle} />
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
            <FieldLabel label="الوقت" required />
            <select value={form.time} onChange={e=>setF("time",e.target.value)} style={inputStyle}>
              <option value="">اختر الوقت</option>
              {TIMES.map(t=><option key={t}>{t}</option>)}
            </select>
          </div>
        </div>

        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:12 }}>
          <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
            <FieldLabel label="عدد الأشخاص" required />
            <select value={form.people} onChange={e=>setF("people",e.target.value)} style={inputStyle}>
              {[1,2,3,4,5,6,7,8,9,10].map(n=><option key={n} value={n}>{n} {n===1?"شخص":"أشخاص"}</option>)}
              <option value="+10">أكثر من 10</option>
            </select>
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
            <FieldLabel label="نوع الجلسة" />
            <select value={form.section} onChange={e=>setF("section",e.target.value)} style={inputStyle}>
              {SECTIONS.map(s=><option key={s}>{s}</option>)}
            </select>
          </div>
        </div>

        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12, marginBottom:12 }}>
          <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
            <FieldLabel label="الاسم" required />
            <input type="text" value={form.name} placeholder="اسمك الكريم" onChange={e=>setF("name",e.target.value)} style={inputStyle} />
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
            <FieldLabel label="رقم الجوال" required />
            <input type="tel" value={form.phone} placeholder="05xxxxxxxx" onChange={e=>setF("phone",e.target.value)} style={inputStyle} />
          </div>
        </div>

        <div style={{ display:"flex", flexDirection:"column", gap:5, marginBottom:14 }}>
          <FieldLabel label="ملاحظات (اختياري)" />
          <textarea value={form.notes} placeholder="مثال: مناسبة خاصة، حساسية غذائية..." rows={2}
            onChange={e=>setF("notes",e.target.value)} style={{ ...inputStyle, resize:"none" }} />
        </div>

        {msg && (
          <div style={{ marginBottom:12, padding:"10px 14px", borderRadius:8, fontSize:13,
            background: msg.type==="success" ? "#D1FAE5" : "#FEE2E2",
            color: msg.type==="success" ? "#065F46" : "#991B1B",
            border: `1px solid ${msg.type==="success" ? "#6EE7B7" : "#FCA5A5"}`,
            fontFamily:"Tajawal,sans-serif" }}>
            {msg.text}
          </div>
        )}

        <button onClick={submit} disabled={loading} style={{ width:"100%", padding:13,
          background: loading ? "#9CA3AF" : "#065F46", color:"#fff", border:"none", borderRadius:10,
          fontFamily:"Tajawal,sans-serif", fontSize:16, fontWeight:700, cursor: loading ? "not-allowed" : "pointer" }}>
          {loading ? "⏳ جاري الحفظ..." : "📅 تأكيد الحجز"}
        </button>
      </div>

      <div>
        <h2 style={{ fontSize:15, fontWeight:600, color:"#374151", marginBottom:12 }}>
          حجوزاتي ({myRes.length})
        </h2>
        {myRes.length === 0
          ? <p style={{ textAlign:"center", color:"#9CA3AF", fontSize:13, padding:24 }}>لا توجد حجوزات بعد</p>
          : myRes.sort((a,b)=>b.ts-a.ts).map(r =>
              <div key={r.id} style={{ marginBottom:10 }}>
                <ReservationCard r={r} isAdmin={false} />
              </div>
            )
        }
      </div>
    </div>
  );
}

function AdminView({ reservations, onConfirm, onCancel, onComplete, onDelete, onLogout }) {
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("");

  const counts = {
    all: reservations.length,
    pending:   reservations.filter(r=>r.status==="pending").length,
    confirmed: reservations.filter(r=>r.status==="confirmed").length,
    completed: reservations.filter(r=>r.status==="completed").length,
    cancelled: reservations.filter(r=>r.status==="cancelled").length,
  };

  const filtered = reservations
    .filter(r => filter==="all" || r.status===filter)
    .filter(r => !dateFilter || r.date===dateFilter)
    .filter(r => !search || r.name.includes(search) || r.phone.includes(search) || (r.notes||"").includes(search))
    .sort((a,b) => b.ts - a.ts);

  const todayRes = reservations.filter(r=>r.date===today());
  const todayPeople = todayRes.reduce((s,r)=>s+(isNaN(parseInt(r.people))?10:parseInt(r.people)),0);

  return (
    <div dir="rtl" style={{ fontFamily:"Tajawal,sans-serif" }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:16 }}>
        <div>
          <h1 style={{ fontSize:20, fontWeight:700, color:"#111", margin:0 }}>لوحة الأدمن 🛡️</h1>
          <p style={{ fontSize:13, color:"#6B7280", margin:"4px 0 0" }}>إدارة حجوزات مطعم الأصالة</p>
        </div>
        <button onClick={onLogout} style={{ ...btnStyle, background:"#FEE2E2", color:"#991B1B", fontSize:12 }}>خروج</button>
      </div>

      <div style={{ display:"flex", gap:10, marginBottom:16, flexWrap:"wrap" }}>
        <StatCard value={counts.all}       label="الكل"      bg="#F3F4F6" color="#374151" />
        <StatCard value={counts.pending}   label="انتظار"    bg="#FEF3C7" color="#92400E" />
        <StatCard value={counts.confirmed} label="مؤكدة"     bg="#D1FAE5" color="#065F46" />
        <StatCard value={counts.completed} label="مكتملة"    bg="#EDE9FE" color="#4C1D95" />
        <StatCard value={todayRes.length}  label="اليوم"     bg="#DBEAFE" color="#1E40AF" />
        <StatCard value={todayPeople}      label="ضيف اليوم" bg="#FCE7F3" color="#9D174D" />
      </div>

      <div style={{ background:"#fff", border:"1px solid #F3F4F6", borderRadius:12, padding:14, marginBottom:14 }}>
        <div style={{ display:"flex", gap:8, flexWrap:"wrap", marginBottom:10 }}>
          {[["all","الكل"],["pending","انتظار"],["confirmed","مؤكدة"],["completed","مكتملة"],["cancelled","ملغاة"]].map(([k,v])=>(
            <button key={k} onClick={()=>setFilter(k)} style={{ ...btnStyle,
              background: filter===k ? "#065F46" : "transparent",
              color: filter===k ? "#fff" : "#6B7280",
              border: `1px solid ${filter===k ? "#065F46" : "#E5E7EB"}` }}>
              {v} ({counts[k]??0})
            </button>
          ))}
        </div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr auto", gap:10 }}>
          <input value={search} onChange={e=>setSearch(e.target.value)}
            placeholder="🔍 بحث بالاسم أو الجوال..." style={{ ...inputStyle, padding:"9px 12px" }} />
          <input type="date" value={dateFilter} onChange={e=>setDateFilter(e.target.value)}
            style={{ ...inputStyle, padding:"9px 12px" }} />
        </div>
      </div>

      <p style={{ fontSize:13, color:"#6B7280", marginBottom:10 }}>{filtered.length} حجز</p>

      {filtered.length === 0
        ? <p style={{ textAlign:"center", color:"#9CA3AF", padding:"2rem" }}>لا توجد حجوزات تطابق الفلتر</p>
        : filtered.map(r => (
            <div key={r.id} style={{ marginBottom:10 }}>
              <ReservationCard r={r} isAdmin
                onConfirm={onConfirm} onCancel={onCancel} onComplete={onComplete} onDelete={onDelete} />
            </div>
          ))
      }
    </div>
  );
}

function AdminLogin({ onLogin }) {
  const [pass, setPass] = useState("");
  const [err, setErr] = useState(false);
  function attempt() {
    if (pass === ADMIN_PASS) { onLogin(); }
    else { setErr(true); setTimeout(()=>setErr(false), 2500); }
  }
  return (
    <div dir="rtl" style={{ fontFamily:"Tajawal,sans-serif", display:"flex",
      alignItems:"center", justifyContent:"center", minHeight:300, padding:24 }}>
      <div style={{ background:"#fff", border:"1px solid #F3F4F6", borderRadius:16,
        padding:32, width:"100%", maxWidth:340, textAlign:"center" }}>
        <div style={{ fontSize:40, marginBottom:8 }}>🛡️</div>
        <h2 style={{ fontSize:18, fontWeight:700, color:"#111", marginBottom:4 }}>لوحة الأدمن</h2>
        <p style={{ fontSize:13, color:"#6B7280", marginBottom:20 }}>أدخل كلمة المرور للدخول</p>
        <input type="password" value={pass} placeholder="كلمة المرور"
          onChange={e=>setPass(e.target.value)} onKeyDown={e=>e.key==="Enter"&&attempt()}
          style={{ ...inputStyle, width:"100%", marginBottom:10, textAlign:"center" }} />
        {err && <p style={{ fontSize:13, color:"#DC2626", marginBottom:10 }}>كلمة المرور غير صحيحة ❌</p>}
        <button onClick={attempt} style={{ width:"100%", padding:12, background:"#065F46",
          color:"#fff", border:"none", borderRadius:8, fontFamily:"Tajawal,sans-serif", fontSize:15, fontWeight:700, cursor:"pointer" }}>
          دخول
        </button>
      </div>
    </div>
  );
}

export default function App() {
  const [view, setView] = useState("client");
  const [adminAuth, setAdminAuth] = useState(false);
  const [reservations, setReservations] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [sessionKey] = useState(() => genSessionKey());

  useEffect(() => {
    const q = query(collection(db, "reservations"), orderBy("ts", "desc"));
    const unsub = onSnapshot(q, (snap) => {
      setReservations(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoaded(true);
    }, () => setLoaded(true));
    return () => unsub();
  }, []);

  async function addReservation(r) { await addDoc(collection(db, "reservations"), r); }
  async function setStatus(id, status) { await updateDoc(doc(db, "reservations", id), { status }); }
  async function deleteRes(id) { await deleteDoc(doc(db, "reservations", id)); }

  if (!loaded) return (
    <div dir="rtl" style={{ textAlign:"center", padding:60, fontFamily:"Tajawal,sans-serif", color:"#6B7280", fontSize:16 }}>
      ⏳ جاري الاتصال بقاعدة البيانات...
    </div>
  );

  return (
    <div dir="rtl" style={{ fontFamily:"Tajawal,sans-serif", maxWidth:680, margin:"0 auto",
      background:"#F9FAFB", minHeight:"100vh", paddingBottom:40 }}>
      <div style={{ display:"flex", background:"#fff", borderBottom:"1px solid #F3F4F6", position:"sticky", top:0, zIndex:10 }}>
        {[["client","👤 العميل"],["admin","🛡️ الأدمن"]].map(([k,label])=>(
          <button key={k} onClick={()=>setView(k)} style={{
            flex:1, padding:"14px 0", border:"none",
            borderBottom: view===k ? "2px solid #065F46" : "2px solid transparent",
            background: view===k ? "#fff" : "#FAFAFA",
            color: view===k ? "#065F46" : "#9CA3AF",
            fontFamily:"Tajawal,sans-serif", fontSize:15,
            fontWeight: view===k ? 600 : 400, cursor:"pointer",
          }}>
            {label}
          </button>
        ))}
      </div>

      <div style={{ padding:"20px 16px" }}>
        {view==="client" && <ClientView reservations={reservations} onAdd={addReservation} sessionKey={sessionKey} />}
        {view==="admin" && !adminAuth && <AdminLogin onLogin={()=>setAdminAuth(true)} />}
        {view==="admin" && adminAuth && (
          <AdminView
            reservations={reservations}
            onConfirm={id=>setStatus(id,"confirmed")}
            onCancel={id=>setStatus(id,"cancelled")}
            onComplete={id=>setStatus(id,"completed")}
            onDelete={deleteRes}
            onLogout={()=>setAdminAuth(false)}
          />
        )}
      </div>
    </div>
  );
}
