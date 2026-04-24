import React, { useState, useEffect, useRef, useCallback } from "react";
import CameraCapture from "./components/CameraCapture";
import {
  LineChart, Line, XAxis, YAxis, Tooltip, Legend,
  ResponsiveContainer, CartesianGrid, defs, linearGradient, stop
} from "recharts";

// ─────────────────────────────────────────────
// THEME & STYLE UTILITIES
// ─────────────────────────────────────────────
const theme = {
  bg: "#0f172a",
  bgSecondary: "#1e293b",
  bgTertiary: "#0d1b2a",
  primary: "#3b82f6",
  primaryDark: "#2563eb",
  success: "#10b981",
  purple: "#8b5cf6",
  warning: "#f59e0b",
  danger: "#ef4444",
  text: "#f1f5f9",
  textMuted: "#94a3b8",
  textDim: "#64748b",
  border: "rgba(148,163,184,0.12)",
  borderGlow: "rgba(59,130,246,0.3)",
  glass: "rgba(15,23,42,0.7)",
};

const glassCard = (accent = theme.primary, hover = false) => ({
  background: "rgba(30,41,59,0.65)",
  backdropFilter: "blur(20px)",
  WebkitBackdropFilter: "blur(20px)",
  border: `1px solid ${hover ? accent + "55" : "rgba(148,163,184,0.1)"}`,
  borderRadius: 20,
  boxShadow: hover
    ? `0 8px 32px rgba(0,0,0,0.4), 0 0 0 1px ${accent}33, inset 0 1px 0 rgba(255,255,255,0.06)`
    : "0 4px 24px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.04)",
  transition: "all 0.3s ease",
});

const fadeIn = {
  animation: "fadeInUp 0.5s ease forwards",
};

// ─────────────────────────────────────────────
// DUMMY DATA
// In real app, this would come from API: /api/mandi-prices
// ─────────────────────────────────────────────

const stateData = {
  Telangana: {
    Warangal: ["Hanamkonda", "Kazipet", "Jangaon"],
    Nalgonda: ["Miryalaguda", "Suryapet", "Bhongir"],
    Karimnagar: ["Peddapalli", "Jagtial", "Sircilla"],
  },
  "Andhra Pradesh": {
    Guntur: ["Tenali", "Narasaraopet", "Mangalagiri"],
    Krishna: ["Machilipatnam", "Vijayawada", "Nuzvid"],
    Kurnool: ["Adoni", "Nandyal", "Yemmiganur"],
  },
  Maharashtra: {
    Nashik: ["Lasalgaon", "Yeola", "Chandwad"],
    Pune: ["Junnar", "Baramati", "Indapur"],
    Solapur: ["Pandharpur", "Barshi", "Akkalkot"],
  },
};

const crops = ["Cotton", "Rice", "Chilli", "Tomato", "Onion"];

function genDate(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

function randBetween(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// In real app, this would come from API: /api/mandi-prices
const allMandiPrices = (() => {
  const rows = [];
  const stateNames = Object.keys(stateData);
  stateNames.forEach((state) => {
    const districts = Object.keys(stateData[state]);
    districts.forEach((district) => {
      const mandis = stateData[state][district];
      mandis.forEach((mandi) => {
        crops.forEach((crop) => {
          const basePrice = {
            Cotton: 6200, Rice: 2100, Chilli: 8800, Tomato: 2600, Onion: 2200,
          }[crop];
          for (let i = 0; i < 6; i++) {
            rows.push({
              id: `${state}-${district}-${mandi}-${crop}-${i}`,
              state, district, mandi, crop,
              price: randBetween(basePrice - 800, basePrice + 800),
              date: genDate(i * 5),
              trend: Math.random() > 0.5 ? "up" : "down",
            });
          }
        });
      });
    });
  });
  return rows;
})();

const aiInsights = [
  {
    icon: "📈", title: "Market Surge", color: theme.success,
    text: "Cotton prices rising 12% this week across Telangana mandis. High export demand from Gujarat mills.",
    updated: "2 hrs ago",
  },
  {
    icon: "📊", title: "Demand Forecast", color: theme.primary,
    text: "Chilli demand expected to peak next 10 days. Andhra & Telangana mandis showing strong buyer interest.",
    updated: "4 hrs ago",
  },
  {
    icon: "🌧", title: "Weather Impact", color: theme.purple,
    text: "Heavy rains forecast in Maharashtra next 3 days. Onion harvest may delay — consider early selling.",
    updated: "1 hr ago",
  },
  {
    icon: "⚠️", title: "Supply Shortage", color: theme.warning,
    text: "Tomato supply down 18% in Pune region. Prices projected to increase ₹400–700 per quintal.",
    updated: "30 min ago",
  },
];

const diseaseResults = [
  { name: "Leaf Blight", severity: "High", color: theme.danger, treatment: "Apply Mancozeb 75WP @ 2g/L water. Remove infected leaves and avoid overhead irrigation." },
  { name: "Powdery Mildew", severity: "Medium", color: theme.warning, treatment: "Spray Hexaconazole 5% EC @ 1ml/L water. Improve air circulation around plants." },
  { name: "Healthy Crop", severity: "None", color: theme.success, treatment: "No disease detected. Continue regular monitoring and scheduled fertilization." },
];

// ─────────────────────────────────────────────
// REUSABLE COMPONENTS
// ─────────────────────────────────────────────

function Card({ children, accent = theme.primary, style = {}, onClick }) {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        ...glassCard(accent, hovered),
        padding: "1.5rem",
        transform: hovered ? "translateY(-2px) scale(1.01)" : "translateY(0) scale(1)",
        cursor: onClick ? "pointer" : "default",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

function Button({ children, variant = "primary", onClick, style = {}, ariaLabel }) {
  const [hovered, setHovered] = useState(false);
  const base = {
    border: "none",
    borderRadius: 12,
    padding: "0.6rem 1.2rem",
    fontWeight: 600,
    fontSize: "0.85rem",
    cursor: "pointer",
    transition: "all 0.25s ease",
    transform: hovered ? "scale(1.04)" : "scale(1)",
    letterSpacing: "0.02em",
  };
  const variants = {
    primary: {
      background: hovered
        ? `linear-gradient(135deg, ${theme.primaryDark}, ${theme.primary})`
        : `linear-gradient(135deg, ${theme.primary}, #60a5fa)`,
      color: "#fff",
      boxShadow: hovered ? `0 6px 20px ${theme.primary}55` : "0 2px 8px rgba(0,0,0,0.3)",
    },
    outline: {
      background: "transparent",
      color: theme.primary,
      border: `1.5px solid ${theme.primary}`,
      boxShadow: hovered ? `0 0 12px ${theme.primary}33` : "none",
    },
    ghost: {
      background: hovered ? "rgba(148,163,184,0.1)" : "transparent",
      color: theme.textMuted,
      border: `1px solid ${theme.border}`,
    },
    danger: {
      background: hovered ? "#dc2626" : theme.danger,
      color: "#fff",
      boxShadow: hovered ? `0 6px 20px ${theme.danger}55` : "none",
    },
  };
  return (
    <button
      aria-label={ariaLabel}
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{ ...base, ...variants[variant], ...style }}
    >
      {children}
    </button>
  );
}

function StyledSelect({ value, onChange, options, placeholder, style = {} }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      style={{
        background: "rgba(30,41,59,0.8)",
        border: `1px solid ${theme.border}`,
        borderRadius: 12,
        color: value ? theme.text : theme.textMuted,
        padding: "0.55rem 1rem",
        fontSize: "0.85rem",
        cursor: "pointer",
        outline: "none",
        appearance: "none",
        WebkitAppearance: "none",
        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%2394a3b8' d='M6 8L1 3h10z'/%3E%3C/svg%3E")`,
        backgroundRepeat: "no-repeat",
        backgroundPosition: "right 12px center",
        paddingRight: "2.2rem",
        ...style,
      }}
    >
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o} value={o}>{o}</option>
      ))}
    </select>
  );
}

function Skeleton({ width = "100%", height = 18, radius = 8 }) {
  return (
    <div style={{
      width, height, borderRadius: radius,
      background: "linear-gradient(90deg, rgba(30,41,59,0.8) 25%, rgba(51,65,85,0.6) 50%, rgba(30,41,59,0.8) 75%)",
      backgroundSize: "200% 100%",
      animation: "shimmer 1.5s infinite",
    }} />
  );
}

// ─────────────────────────────────────────────
// CUSTOM TOOLTIP FOR RECHARTS
// ─────────────────────────────────────────────
function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      ...glassCard(theme.primary, true),
      padding: "0.75rem 1rem",
      fontSize: "0.8rem",
      minWidth: 180,
    }}>
      <div style={{ color: theme.textMuted, marginBottom: 6, fontWeight: 600 }}>{label}</div>
      {payload.map((p) => (
        <div key={p.name} style={{ color: p.color, display: "flex", justifyContent: "space-between", gap: 16 }}>
          <span>{p.name}</span>
          <span style={{ fontWeight: 700 }}>₹{p.value?.toLocaleString("en-IN")}</span>
        </div>
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────
// MAIN APP
// ─────────────────────────────────────────────
export default function App() {
  // Filter state
  const [selectedState, setSelectedState] = useState("");
  const [selectedDistrict, setSelectedDistrict] = useState("");
  const [selectedMandi, setSelectedMandi] = useState("");
  const [cropSearch, setCropSearch] = useState("");
  const [debouncedCrop, setDebouncedCrop] = useState("");
  const [priceMin, setPriceMin] = useState("");
  const [priceMax, setPriceMax] = useState("");

  // UI state
  const [loading, setLoading] = useState(true);
  const [uploadedImage, setUploadedImage] = useState(null);
  const [diseaseResult, setDiseaseResult] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceHistory, setVoiceHistory] = useState([
    "Which crop should I sell today?",
    "How to store tomatoes for longer?",
    "Best mandi for cotton in Warangal?",
  ]);
  const [mounted, setMounted] = useState(false);
  const [voiceText, setVoiceText] = useState("");
  // FIX: Voice recognition ref
  const recognitionRef = useRef(null);
  const fileRef = useRef();
  const debounceRef = useRef();

  useEffect(() => {
    setTimeout(() => { setLoading(false); setMounted(true); }, 1200);
  }, []);

  // FIX: Initialize voice recognition
  const SpeechRecognition = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
  const recognition = recognitionRef.current;

  useEffect(() => {
    if (!SpeechRecognition) return;

    recognitionRef.current = new SpeechRecognition();
    const rec = recognitionRef.current;
    rec.continuous = false;
    rec.interimResults = true;
    rec.lang = 'en-IN';

    rec.onresult = (event) => {
      const transcript = event.results[event.results.length - 1][0].transcript;
      setVoiceText(transcript);
      processVoiceCommand(transcript);
      handleCropSearch(transcript);
      setVoiceHistory(prev => [transcript, ...prev.slice(0, 2)]); // Keep top 3
    };

    rec.onerror = (event) => {
      console.error('Speech recognition error:', event.error);
      if (event.error === 'not-allowed') {
        alert('Microphone permission denied. Please allow access.');
      } else if (event.error === 'network') {
        console.error('Network error in speech recognition');
      } else if (event.error === 'no-speech') {
        console.log('No speech detected');
      }
    };

    rec.onend = () => {
      // No auto-restart to prevent infinite loop - manual toggle only
    };
  }, [SpeechRecognition]);

  const processVoiceCommand = (text) => {
    const lower = text.toLowerCase();
    const cropList = ["cotton", "rice", "chilli", "tomato", "onion"];
    const foundCrop = cropList.find((crop) => lower.includes(crop));
    if (foundCrop) {
      setCropSearch(foundCrop);
      setDebouncedCrop(foundCrop);
    }
    if (lower.includes("telangana")) {
      setSelectedState("Telangana");
    }
    if (lower.includes("andhra")) {
      setSelectedState("Andhra Pradesh");
    }
    if (lower.includes("maharashtra")) {
      setSelectedState("Maharashtra");
    }
  };

  const toggleListening = useCallback(() => {
    if (!SpeechRecognition) {
      alert('Speech recognition not supported in this browser. Try Chrome.');
      return;
    }

    const rec = recognitionRef.current;
    if (!rec) return;

    if (isListening) {
      rec.stop();
      setVoiceText("");
    } else {
      rec.start();
    }
    setIsListening(!isListening);
  }, [isListening, SpeechRecognition, recognitionRef]);

  // Debounce crop search ~300ms
  const handleCropSearch = (val) => {
    setCropSearch(val);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => setDebouncedCrop(val), 300);
  };

  const resetFilters = () => {
    setSelectedState(""); setSelectedDistrict(""); setSelectedMandi("");
    setCropSearch(""); setDebouncedCrop(""); setPriceMin(""); setPriceMax("");
  };

  // In real app, districts/mandis would be API-fetched based on state
  const districts = selectedState ? Object.keys(stateData[selectedState] || {}) : [];
  const mandis = selectedState && selectedDistrict ? (stateData[selectedState]?.[selectedDistrict] || []) : [];

  // Filtered data
  const filteredData = allMandiPrices.filter((row) => {
    if (selectedState && row.state !== selectedState) return false;
    if (selectedDistrict && row.district !== selectedDistrict) return false;
    if (selectedMandi && row.mandi !== selectedMandi) return false;
    if (debouncedCrop && !row.crop.toLowerCase().includes(debouncedCrop.toLowerCase())) return false;
    if (priceMin && row.price < parseInt(priceMin)) return false;
    if (priceMax && row.price > parseInt(priceMax)) return false;
    return true;
  }).slice(0, 40);

  // Best price row
  const bestPriceId = filteredData.length
    ? filteredData.reduce((a, b) => (a.price > b.price ? a : b)).id
    : null;

  // Chart data — last 6 entries grouped by date for first matching crop
  const chartCrop = debouncedCrop || "Cotton";
  const chartData = allMandiPrices
    .filter((r) => r.crop.toLowerCase().includes(chartCrop.toLowerCase()))
    .slice(0, 30)
    .reduce((acc, row) => {
      const existing = acc.find((a) => a.date === row.date);
      if (existing) { existing[row.mandi] = row.price; }
      else { acc.push({ date: row.date, [row.mandi]: row.price }); }
      return acc;
    }, [])
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-8);

  const chartLines = [...new Set(
    allMandiPrices
      .filter((r) => r.crop.toLowerCase().includes(chartCrop.toLowerCase()))
      .slice(0, 30)
      .map((r) => r.mandi)
  )].slice(0, 3);

  const lineColors = [theme.primary, theme.success, theme.purple];

  // File upload handler
  const handleFile = async (file) => {
  if (!file) return;

  // preview
  const reader = new FileReader();
  reader.onload = (e) => {
    setUploadedImage(e.target.result);
  };
  reader.readAsDataURL(file);

  // send to backend
  const formData = new FormData();
  formData.append("file", file);

  try {
    const res = await fetch("http://127.0.0.1:8000/predict-disease/", {
      method: "POST",
      body: formData,
    });

    const data = await res.json();

    if (!data.disease) {
      console.warn("No disease detected in API response");
      setDiseaseResult(null);
      return;
    }

    setDiseaseResult({
      name: data.disease,
      severity: data.severity,
      color:
        data.severity === "High"
          ? "#ef4444"
          : data.severity === "Medium"
          ? "#f59e0b"
          : "#10b981",
      treatment: data.treatment,
    });
  } catch (err) {
    console.error(err);
    alert("Backend connection error");
  }
};

  const handleDrop = (e) => {
    e.preventDefault(); setIsDragging(false);
    handleFile(e.dataTransfer.files[0]);
  };

  // Stats
  const stats = [
    { label: "Active Crops", value: "2,847", icon: "🏪", color: theme.primary, change: "+124 this month" },
    { label: "Avg Price / Qtl", value: "₹4,812", icon: "💰", color: theme.success, change: "+₹312 vs last week" },
    { label: "AI Accuracy", value: "94.7%", icon: "🧠", color: theme.purple, change: "+2.1% improvement" },
    { label: "Farmers Connected", value: "1.2M+", icon: "👨‍🌾", color: theme.warning, change: "+48K this month" },
  ];

  // ─────────────────────────────────────────────
  // STYLE KEYFRAMES (injected once)
  // ─────────────────────────────────────────────
  useEffect(() => {
    const style = document.createElement("style");
    style.textContent = `
      @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=IBM+Plex+Mono:wght@400;600&display=swap');
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body { background: #0f172a; font-family: 'Syne', sans-serif; }
      ::-webkit-scrollbar { width: 6px; height: 6px; }
      ::-webkit-scrollbar-track { background: rgba(15,23,42,0.5); }
      ::-webkit-scrollbar-thumb { background: rgba(59,130,246,0.4); border-radius: 4px; }
      @keyframes fadeInUp {
        from { opacity: 0; transform: translateY(20px); }
        to { opacity: 1; transform: translateY(0); }
      }
      @keyframes shimmer {
        0% { background-position: 200% 0; }
        100% { background-position: -200% 0; }
      }
      @keyframes pulse {
        0%, 100% { opacity: 1; transform: scale(1); }
        50% { opacity: 0.6; transform: scale(1.15); }
      }
      @keyframes spin {
        to { transform: rotate(360deg); }
      }
      @keyframes ripple {
        0% { transform: scale(0.8); opacity: 1; }
        100% { transform: scale(2.4); opacity: 0; }
      }
      @keyframes gradientShift {
        0% { background-position: 0% 50%; }
        50% { background-position: 100% 50%; }
        100% { background-position: 0% 50%; }
      }
      .tr-hover:hover { background: rgba(59,130,246,0.08) !important; transform: scale(1.005); }
      select option { background: #1e293b; color: #f1f5f9; }
      input::placeholder { color: #64748b; }
    `;
    document.head.appendChild(style);
    return () => document.head.removeChild(style);
  }, []);

  const isMobile = window.innerWidth < 768;

  // ─────────────────────────────────────────────
  return (
    <div style={{
      minHeight: "100vh",
      background: `radial-gradient(ellipse at 20% 20%, rgba(59,130,246,0.07) 0%, transparent 50%),
                   radial-gradient(ellipse at 80% 80%, rgba(139,92,246,0.07) 0%, transparent 50%),
                   ${theme.bg}`,
      color: theme.text,
      fontFamily: "'Syne', sans-serif",
      padding: isMobile ? "1rem" : "1.5rem 2rem",
    }}>

      {/* ── HERO HEADER ── */}
      <header style={{ ...fadeIn, textAlign: "center", marginBottom: "2rem", paddingTop: "1rem" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 12, marginBottom: "0.5rem" }}>
          <div style={{
            width: 42, height: 42, borderRadius: 12,
            background: `linear-gradient(135deg, ${theme.primary}, ${theme.purple})`,
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "1.3rem", boxShadow: `0 4px 16px ${theme.primary}55`,
          }}>🌾</div>
          <h1 style={{
            fontSize: isMobile ? "1.6rem" : "2.4rem",
            fontWeight: 800, letterSpacing: "-0.02em",
            background: `linear-gradient(135deg, ${theme.text}, ${theme.primary}, ${theme.purple})`,
            WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
            backgroundClip: "text", backgroundSize: "200% auto",
            animation: "gradientShift 4s ease infinite",
          }}>
             Smart Agriculture Dashboard
          </h1>
        </div>
        <p style={{ color: theme.textMuted, fontSize: "0.95rem", marginBottom: "1.5rem", letterSpacing: "0.05em" }}>
          AI-Powered Agricultural Intelligence System
        </p>

        {/* Global Search Bar */}
        <div style={{ position: "relative", maxWidth: 560, margin: "0 auto" }}>
          <span style={{
            position: "absolute", left: 16, top: "50%", transform: "translateY(-50%)",
            fontSize: "1.1rem", zIndex: 1,
          }}>🔍</span>
          <input
            aria-label="Search crops"
            type="text"
            placeholder="Search crop, mandi, state..."
            value={cropSearch}
            onChange={(e) => handleCropSearch(e.target.value)}
            style={{
              width: "100%", padding: "0.85rem 1rem 0.85rem 2.8rem",
              background: "rgba(30,41,59,0.8)",
              border: `1.5px solid ${cropSearch ? theme.primary + "88" : theme.border}`,
              borderRadius: 16, color: theme.text, fontSize: "0.95rem",
              outline: "none", boxShadow: cropSearch ? `0 0 0 3px ${theme.primary}22` : "none",
              transition: "all 0.25s ease",
            }}
          />
        </div>
      </header>

      {/* ── STATS CARDS ── */}
      <section style={{
        display: "grid",
        gridTemplateColumns: isMobile ? "1fr 1fr" : "repeat(4, 1fr)",
        gap: "1rem", marginBottom: "1.5rem",
        animation: "fadeInUp 0.6s ease 0.1s both",
      }}>
        {stats.map((s, i) => (
          <Card key={s.label} accent={s.color} style={{ padding: "1.25rem 1.5rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div>
                <div style={{ color: theme.textMuted, fontSize: "0.75rem", fontWeight: 600, letterSpacing: "0.06em", textTransform: "uppercase", marginBottom: 8 }}>{s.label}</div>
                <div style={{ fontSize: isMobile ? "1.5rem" : "1.9rem", fontWeight: 800, color: s.color, fontFamily: "'IBM Plex Mono', monospace" }}>{s.value}</div>
                <div style={{ fontSize: "0.72rem", color: theme.textDim, marginTop: 4 }}>{s.change}</div>
              </div>
              <div style={{
                width: 44, height: 44, borderRadius: 12,
                background: s.color + "22",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: "1.3rem", border: `1px solid ${s.color}33`,
              }}>{s.icon}</div>
            </div>
          </Card>
        ))}
      </section>

      {/* ── FILTER SYSTEM ── */}
      {/* In real app, districts/mandis would be API-fetched based on state */}
      <Card accent={theme.purple} style={{ marginBottom: "1.5rem", animation: "fadeInUp 0.6s ease 0.2s both" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1rem" }}>
          <h2 style={{ fontSize: "0.9rem", fontWeight: 700, color: theme.textMuted, letterSpacing: "0.07em", textTransform: "uppercase" }}>
            🔧 Filter & Search
          </h2>
          <Button variant="ghost" onClick={resetFilters}>✕ Reset Filters</Button>
        </div>
        <div style={{
          display: "grid",
          gridTemplateColumns: isMobile ? "1fr 1fr" : "repeat(5, 1fr) auto",
          gap: "0.75rem", alignItems: "center",
        }}>
          <StyledSelect value={selectedState} onChange={(v) => { setSelectedState(v); setSelectedDistrict(""); setSelectedMandi(""); }}
            options={Object.keys(stateData)} placeholder="All States" />
          <StyledSelect value={selectedDistrict} onChange={(v) => { setSelectedDistrict(v); setSelectedMandi(""); }}
            options={districts} placeholder="All Districts" />
          <StyledSelect value={selectedMandi} onChange={setSelectedMandi}
            options={mandis} placeholder="All Mandis" />
          <div style={{ position: "relative" }}>
            <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", fontSize: "0.85rem" }}>🌾</span>
            <input placeholder="Filter by crop" value={cropSearch} onChange={(e) => handleCropSearch(e.target.value)}
              style={{ width: "100%", padding: "0.55rem 0.75rem 0.55rem 2.1rem", background: "rgba(30,41,59,0.8)", border: `1px solid ${theme.border}`, borderRadius: 12, color: theme.text, fontSize: "0.85rem", outline: "none" }} />
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            <input type="number" placeholder="₹ Min" value={priceMin} onChange={(e) => setPriceMin(e.target.value)}
              style={{ width: "100%", padding: "0.55rem 0.75rem", background: "rgba(30,41,59,0.8)", border: `1px solid ${theme.border}`, borderRadius: 12, color: theme.text, fontSize: "0.85rem", outline: "none" }} />
            <input type="number" placeholder="₹ Max" value={priceMax} onChange={(e) => setPriceMax(e.target.value)}
              style={{ width: "100%", padding: "0.55rem 0.75rem", background: "rgba(30,41,59,0.8)", border: `1px solid ${theme.border}`, borderRadius: 12, color: theme.text, fontSize: "0.85rem", outline: "none" }} />
          </div>
          <Button variant="primary" onClick={() => {}} style={{ whiteSpace: "nowrap" }}>Apply</Button>
        </div>
      </Card>

      {/* ── MAIN CONTENT – Price Table + Chart ── */}
      <div style={{
        display: "flex",
        flexDirection: isMobile ? "column" : "row",
        gap: "1.25rem", marginBottom: "1.5rem",
        animation: "fadeInUp 0.6s ease 0.3s both",
      }}>

        {/* ── MAIN CONTENT – Price Table ── */}
        <div style={{ flex: isMobile ? "unset" : "0 0 68%", width: isMobile ? "100%" : undefined }}>
          <Card accent={theme.primary} style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ padding: "1.25rem 1.5rem", borderBottom: `1px solid ${theme.border}`, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ fontWeight: 700, fontSize: "1rem" }}>📊 Mandi Price Intelligence</h2>
              <span style={{
                background: theme.primary + "22", color: theme.primary,
                padding: "0.25rem 0.75rem", borderRadius: 20, fontSize: "0.75rem", fontWeight: 600,
              }}>{filteredData.length} records</span>
            </div>
            <div style={{ overflowX: "auto", maxHeight: 420, overflowY: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
                <thead>
                  <tr style={{ background: "rgba(15,23,42,0.6)", position: "sticky", top: 0, zIndex: 2 }}>
                    {["Crop", "Mandi", "State", "Price (₹)", "Date", "Trend"].map((h) => (
                      <th key={h} style={{ padding: "0.85rem 1rem", textAlign: "left", color: theme.textMuted, fontWeight: 600, fontSize: "0.75rem", letterSpacing: "0.06em", textTransform: "uppercase", borderBottom: `1px solid ${theme.border}` }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    Array.from({ length: 8 }).map((_, i) => (
                      <tr key={i}>
                        {Array.from({ length: 6 }).map((_, j) => (
                          <td key={j} style={{ padding: "0.85rem 1rem" }}>
                            <Skeleton width={j === 3 ? 80 : "80%"} />
                          </td>
                        ))}
                      </tr>
                    ))
                  ) : filteredData.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ padding: "3rem", textAlign: "center" }}>
                        <div style={{ fontSize: "2.5rem", marginBottom: 12 }}>🌾</div>
                        <div style={{ color: theme.textMuted, fontWeight: 600 }}>No records match your filters</div>
                        <div style={{ color: theme.textDim, fontSize: "0.8rem", marginTop: 6 }}>Try adjusting or resetting your filters</div>
                      </td>
                    </tr>
                  ) : (
                    filteredData.map((row, idx) => {
                      const isBest = row.id === bestPriceId;
                      return (
                        <tr key={row.id} className="tr-hover" style={{
                          borderBottom: `1px solid ${theme.border}`,
                          background: isBest ? `linear-gradient(90deg, ${theme.success}18, transparent)` : "transparent",
                          transition: "all 0.2s ease",
                        }}>
                          <td style={{ padding: "0.8rem 1rem", fontWeight: 600 }}>
                            <span style={{ background: theme.primary + "22", color: theme.primary, padding: "0.2rem 0.6rem", borderRadius: 6, fontSize: "0.8rem" }}>{row.crop}</span>
                          </td>
                          <td style={{ padding: "0.8rem 1rem", color: theme.textMuted }}>{row.mandi}</td>
                          <td style={{ padding: "0.8rem 1rem", color: theme.textDim, fontSize: "0.8rem" }}>{row.state}</td>
                          <td style={{ padding: "0.8rem 1rem", fontWeight: 700, color: isBest ? theme.success : theme.text, fontFamily: "'IBM Plex Mono', monospace" }}>
                            ₹{row.price.toLocaleString("en-IN")}
                            {isBest && <span style={{ marginLeft: 6, fontSize: "0.7rem", background: theme.success + "33", color: theme.success, padding: "0.15rem 0.4rem", borderRadius: 4 }}>BEST</span>}
                          </td>
                          <td style={{ padding: "0.8rem 1rem", color: theme.textDim, fontSize: "0.8rem", fontFamily: "'IBM Plex Mono', monospace" }}>{row.date}</td>
                          <td style={{ padding: "0.8rem 1rem" }}>
                            <span style={{ color: row.trend === "up" ? theme.success : theme.danger, fontSize: "1.1rem" }}>
                              {row.trend === "up" ? "⬆" : "⬇"}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        {/* ── MAIN CONTENT – Price Chart ── */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "1rem" }}>
          <Card accent={theme.purple} style={{ padding: "1.25rem", height: "100%" }}>
            <h2 style={{ fontWeight: 700, fontSize: "0.95rem", marginBottom: "0.5rem" }}>
              📈 Price Trend — <span style={{ color: theme.purple }}>{chartCrop}</span>
            </h2>
            <p style={{ fontSize: "0.75rem", color: theme.textDim, marginBottom: "1rem" }}>Last 8 data points across top mandis</p>
            {loading ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <Skeleton height={200} radius={12} />
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <defs>
                    {chartLines.map((_, i) => (
                      <linearGradient key={i} id={`grad${i}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={lineColors[i]} stopOpacity={0.3} />
                        <stop offset="95%" stopColor={lineColors[i]} stopOpacity={0} />
                      </linearGradient>
                    ))}
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.07)" />
                  <XAxis dataKey="date" tick={{ fill: theme.textDim, fontSize: 10 }} axisLine={false} tickLine={false}
                    tickFormatter={(v) => v.slice(5)} />
                  <YAxis tick={{ fill: theme.textDim, fontSize: 10 }} axisLine={false} tickLine={false}
                    tickFormatter={(v) => `₹${(v / 1000).toFixed(1)}k`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend wrapperStyle={{ fontSize: "0.75rem", color: theme.textMuted }} />
                  {chartLines.map((mandi, i) => (
                    <Line key={mandi} type="monotone" dataKey={mandi} stroke={lineColors[i]}
                      strokeWidth={2.5} dot={{ r: 3, fill: lineColors[i], strokeWidth: 0 }}
                      activeDot={{ r: 5, strokeWidth: 2, stroke: lineColors[i] + "88" }}
                      style={{ filter: `drop-shadow(0 0 6px ${lineColors[i]}66)` }} />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            )}
          </Card>
        </div>
      </div>

      {/* ── EXTRA FEATURE CARDS GRID ── */}
      <div style={{
        display: "grid",
        gridTemplateColumns: isMobile ? "1fr" : "repeat(3, 1fr)",
        gap: "1.25rem", marginBottom: "1.5rem",
        animation: "fadeInUp 0.6s ease 0.4s both",
      }}>

        {/* ── EXTRA FEATURE CARDS – Crop Disease ── */}
  <Card accent={theme.success}>
  <h2 style={{ fontWeight: 700, fontSize: "0.95rem", marginBottom: "1rem" }}>
    🌱 Crop Disease Detection
  </h2>
  {!uploadedImage ? (
  <>
    {/* 🟢 Upload UI */}
    <div
      onClick={() => fileRef.current.click()}
      style={{
        border: `2px dashed ${theme.border}`,
        borderRadius: 14,
        padding: "2rem",
        textAlign: "center",
        cursor: "pointer",
      }}
    >
      📷 Upload Image
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        style={{ display: "none" }}
        onChange={(e) => handleFile(e.target.files[0])}
      />
    </div>

    {/* 🔥 CAMERA */}
    <CameraCapture
      setUploadedImage={setUploadedImage}
      setDiseaseResult={setDiseaseResult}
    />
  </>
) : !diseaseResult ? (
  <div style={{ textAlign: "center", padding: "2rem" }}>
    🤖 Analyzing image...
  </div>
) : (
    // 🟢 RESULT (SAFE)
<div>
      <div style={{ marginBottom: 10 }}>
        <strong>{diseaseResult?.name || 'Unknown Disease'}</strong>
      </div>

      <span
        style={{
          background: (diseaseResult?.color || theme.warning) + "33",
          color: diseaseResult?.color || theme.warning,
          padding: "0.2rem 0.6rem",
          borderRadius: 6,
          fontSize: "0.75rem",
          fontWeight: 700,
        }}
      >
        Severity: {diseaseResult?.severity || 'Unknown'}
      </span>

      <div
        style={{
          fontSize: "0.8rem",
          marginTop: 10,
        }}
      >
        {diseaseResult?.treatment || 'No treatment information available.'}
      </div>

      <button
        onClick={() => {
          setUploadedImage(null);
          setDiseaseResult(null);
        }}
        style={{ marginTop: 10 }}
      >
        Clear
      </button>
    </div>
  )}
</Card>
        {/* ── EXTRA FEATURE CARDS – Smart Recommendation ── */}
        <Card accent={theme.primary} style={{
          background: "linear-gradient(135deg, rgba(59,130,246,0.12), rgba(139,92,246,0.08))",
          border: `1.5px solid ${theme.primary}44`,
          boxShadow: `0 0 30px ${theme.primary}22`,
        }}>
          <h2 style={{ fontWeight: 700, fontSize: "0.95rem", marginBottom: "1rem" }}>💰 Smart Recommendation</h2>
          <div style={{ textAlign: "center", padding: "0.5rem 0" }}>
            <div style={{
              display: "inline-block",
              fontSize: "1.8rem", fontWeight: 800,
              background: `linear-gradient(135deg, ${theme.success}, #34d399)`,
              WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
              letterSpacing: "0.05em", marginBottom: 8,
            }}>SELL NOW</div>
            <p style={{ color: theme.textMuted, fontSize: "0.82rem", lineHeight: 1.6, marginBottom: 12 }}>
              Cotton prices at 3-week high. Hanamkonda mandi shows strong buyer activity. Ideal window before post-harvest price correction.
            </p>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
              <span style={{ color: theme.textDim, fontSize: "0.8rem" }}>Confidence:</span>
              <div style={{ flex: 1, maxWidth: 100, height: 6, background: "rgba(148,163,184,0.15)", borderRadius: 4, overflow: "hidden" }}>
                <div style={{ height: "100%", width: "87%", background: `linear-gradient(90deg, ${theme.success}, #34d399)`, borderRadius: 4 }} />
              </div>
              <span style={{ color: theme.success, fontWeight: 700, fontFamily: "'IBM Plex Mono', monospace", fontSize: "0.85rem" }}>87%</span>
            </div>
          </div>
        </Card>

        {/* ── EXTRA FEATURE CARDS – Weather ── */}
        <Card accent={theme.purple}>
          <h2 style={{ fontWeight: 700, fontSize: "0.95rem", marginBottom: "1rem" }}>🌦 Weather Widget</h2>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1rem" }}>
            <div>
              <div style={{ fontSize: "3rem", fontWeight: 800, color: theme.text, fontFamily: "'IBM Plex Mono', monospace", lineHeight: 1 }}>32°C</div>
              <div style={{ color: theme.textMuted, fontSize: "0.8rem", marginTop: 4 }}>Warangal, Telangana</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: "2.5rem" }}>⛅</div>
              <div style={{ color: theme.primary, fontSize: "0.8rem", fontWeight: 600 }}>Rain 18%</div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            {[{ label: "Humidity", val: "64%" }, { label: "Wind", val: "12 km/h" }, { label: "UV", val: "High" }].map((w) => (
              <div key={w.label} style={{ flex: 1, background: "rgba(139,92,246,0.1)", borderRadius: 10, padding: "0.5rem", textAlign: "center" }}>
                <div style={{ color: theme.textDim, fontSize: "0.7rem" }}>{w.label}</div>
                <div style={{ color: theme.text, fontWeight: 700, fontSize: "0.85rem", fontFamily: "'IBM Plex Mono', monospace" }}>{w.val}</div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: "1rem", background: theme.success + "22", border: `1px solid ${theme.success}44`, borderRadius: 10, padding: "0.6rem 0.9rem", display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: "1.1rem" }}>✅</span>
            <span style={{ color: theme.success, fontSize: "0.82rem", fontWeight: 600 }}>Harvest today — clear skies for 48 hrs</span>
          </div>
        </Card>
      </div>

      {/* ── EXTRA FEATURE CARDS – AI Insights ── */}
      <section style={{ marginBottom: "1.5rem", animation: "fadeInUp 0.6s ease 0.5s both" }}>
        <h2 style={{ fontWeight: 700, fontSize: "0.95rem", color: theme.textMuted, letterSpacing: "0.07em", textTransform: "uppercase", marginBottom: "1rem" }}>
          🧠 AI Insights
        </h2>
        <div style={{
          display: "grid",
          gridTemplateColumns: isMobile ? "1fr" : "repeat(4, 1fr)",
          gap: "1rem",
        }}>
          {aiInsights.map((insight) => (
            <Card key={insight.title} accent={insight.color}>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: "0.75rem" }}>
                <div style={{
                  width: 36, height: 36, borderRadius: 10,
                  background: insight.color + "22",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: "1.1rem", border: `1px solid ${insight.color}33`,
                }}>{insight.icon}</div>
                <span style={{ fontWeight: 700, fontSize: "0.9rem" }}>{insight.title}</span>
              </div>
              <p style={{ color: theme.textMuted, fontSize: "0.8rem", lineHeight: 1.65, marginBottom: "0.75rem" }}>{insight.text}</p>
              <div style={{ color: theme.textDim, fontSize: "0.72rem" }}>🕐 Updated {insight.updated}</div>
            </Card>
          ))}
        </div>
      </section>

      {/* ── EXTRA FEATURE CARDS – Logistics + Voice ── */}
      <div style={{
        display: "grid",
        gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr",
        gap: "1.25rem", marginBottom: "2rem",
        animation: "fadeInUp 0.6s ease 0.6s both",
      }}>

        {/* ── EXTRA FEATURE CARDS – Logistics ── */}
        <Card accent={theme.warning}>
          <h2 style={{ fontWeight: 700, fontSize: "0.95rem", marginBottom: "1rem" }}>🚛 Logistics Info</h2>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
            {[
              { label: "Transport Cost", value: "₹1,200/ton", icon: "🚚", color: theme.warning },
              { label: "Delivery Time", value: "2–3 days", icon: "📅", color: theme.primary },
              { label: "Cold Storage", value: "Available", icon: "❄️", color: "#06b6d4" },
              { label: "Capacity", value: "500 MT", icon: "📦", color: theme.purple },
            ].map((item) => (
              <div key={item.label} style={{
                background: item.color + "12",
                border: `1px solid ${item.color}22`,
                borderRadius: 12, padding: "0.85rem",
              }}>
                <div style={{ fontSize: "1.3rem", marginBottom: 4 }}>{item.icon}</div>
                <div style={{ color: theme.textDim, fontSize: "0.72rem", marginBottom: 2 }}>{item.label}</div>
                <div style={{ color: item.color, fontWeight: 700, fontSize: "0.9rem", fontFamily: "'IBM Plex Mono', monospace" }}>{item.value}</div>
              </div>
            ))}
          </div>
        </Card>

        {/* ── EXTRA FEATURE CARDS – Voice Assistant ── */}
        <Card accent={theme.purple}>
          <h2 style={{ fontWeight: 700, fontSize: "0.95rem", marginBottom: "0.5rem" }}>🎤 Voice Assistant</h2>
          <p style={{ color: theme.textDim, fontSize: "0.78rem", marginBottom: "1.25rem" }}>Ask in Hindi, Telugu, Marathi or English</p>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", marginBottom: "1.25rem" }}>
            <div style={{ position: "relative", marginBottom: 8 }}>
              {isListening && (
                <div style={{
                  position: "absolute", inset: -8, borderRadius: "50%",
                  border: `2px solid ${theme.purple}`,
                  animation: "ripple 1.2s ease-out infinite",
                }} />
              )}
              <button
                aria-label="Toggle voice assistant"
                onClick={toggleListening}
                style={{
                  width: 68, height: 68, borderRadius: "50%",
                  background: isListening
                    ? `linear-gradient(135deg, ${theme.purple}, #a78bfa)`
                    : `linear-gradient(135deg, rgba(139,92,246,0.3), rgba(139,92,246,0.15))`,
                  border: `2px solid ${theme.purple}`,
                  cursor: "pointer",
                  fontSize: "1.8rem",
                  boxShadow: isListening ? `0 0 24px ${theme.purple}66` : "none",
                  transition: "all 0.3s ease",
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                🎤
              </button>
            </div>
            <span style={{
              fontSize: "0.8rem",
              color: isListening ? theme.purple : theme.textDim,
              fontWeight: isListening ? 700 : 400,
              animation: isListening ? "pulse 1.5s ease infinite" : "none",
            }}>
              {isListening ? "● Listening..." : "Tap to speak"}
            </span>
            <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
              <Button 
                variant="primary" 
                onClick={() => !isListening && toggleListening()}
                disabled={isListening}
                style={{ padding: "0.4rem 0.8rem", fontSize: "0.75rem" }}
              >
                ▶ Start
              </Button>
              <Button 
                variant={isListening ? "danger" : "ghost"} 
                onClick={() => isListening && toggleListening()}
                disabled={!isListening}
                style={{ padding: "0.4rem 0.8rem", fontSize: "0.75rem" }}
              >
                ⏹ Stop
              </Button>
            </div>
            <div style={{ marginTop: 10, fontSize: "0.8rem", color: voiceText ? theme.primary : theme.textDim }}>
              <strong>You said:</strong> {voiceText || "Say something..."}
            </div>
          </div>
          <div style={{ borderTop: `1px solid ${theme.border}`, paddingTop: "0.75rem" }}>
            <div style={{ color: theme.textDim, fontSize: "0.72rem", marginBottom: 6, letterSpacing: "0.05em" }}>RECENT QUERIES</div>
            {voiceHistory.map((q, i) => (
              <div key={i} style={{
                padding: "0.45rem 0.75rem", marginBottom: 4,
                background: "rgba(139,92,246,0.08)", borderRadius: 8,
                fontSize: "0.8rem", color: theme.textMuted,
                display: "flex", alignItems: "center", gap: 6,
              }}>
                <span style={{ color: theme.purple }}>›</span> {q}
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Footer */}
      <footer style={{
        textAlign: "center", paddingBottom: "1.5rem",
        color: theme.textDim, fontSize: "0.75rem", borderTop: `1px solid ${theme.border}`, paddingTop: "1.25rem",
      }}>
        <span> Smart AgriCluture Dashboard · AI-Powered Agricultural Intelligence</span>
        <span style={{ margin: "0 8px", color: theme.border }}>|</span>
        <span>© {new Date().getFullYear()} Smart Mandi Technologies Pvt. Ltd.</span>
      </footer>
    </div>
  );
}