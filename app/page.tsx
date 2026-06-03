"use client";

import { useEffect, useRef, useState } from "react";

const SECTIONS = [
  {
    id: "hero",
    start: 0,
    end: 0.18,
    label: "PROPIEDAD EXCLUSIVA",
    titleLines: ["Penthouse", "En las Alturas"],
    subtitle: "Palermo Alto · Buenos Aires",
    detail: "USD 850.000",
  },
  {
    id: "living",
    start: 0.18,
    end: 0.38,
    label: "SALA DE ESTAR",
    titleLines: ["Amplitud", "Sin Límites"],
    subtitle: "80 m² de espacio living",
    detail: "Ventanas del piso al techo · Vista panorámica 360°",
  },
  {
    id: "kitchen",
    start: 0.38,
    end: 0.58,
    label: "COCINA & COMEDOR",
    titleLines: ["Diseño", "de Autor"],
    subtitle: "Cocina a estreno con isla central",
    detail: "Mesadas de cuarzo · Electrodomésticos premium",
  },
  {
    id: "bedroom",
    start: 0.58,
    end: 0.78,
    label: "SUITE PRINCIPAL",
    titleLines: ["Tu Refugio", "Privado"],
    subtitle: "Suite master de 40 m²",
    detail: "Walking closet · En suite · Balcón privado",
  },
  {
    id: "amenities",
    start: 0.78,
    end: 1.0,
    label: "AMENITIES EXCLUSIVOS",
    titleLines: ["Vida de", "Lujo"],
    subtitle: "Todo lo que imaginás y más",
    detail: "Piscina · Gimnasio · SUM · Seguridad 24/7",
  },
];

const FEATURES = [
  "Penthouse en piso 22",
  "Terraza privada de 80 m²",
  "Vista panorámica 360°",
  "Cocina a estreno con isla",
  "Suite principal con walking closet",
  "Piscina en rooftop",
  "Gimnasio equipado",
  "Seguridad 24/7",
  "Cochera cubierta doble",
  "Amenities premium",
];

function getSectionOpacity(section: (typeof SECTIONS)[0], progress: number, index: number): number {
  const isActive = progress >= section.start && progress < section.end;
  if (!isActive) return 0;
  const range = section.end - section.start;
  const local = (progress - section.start) / range;
  // First section has no previous section to slide in from, so skip fade-in
  if (index > 0 && local < 0.12) return local / 0.12;
  if (local > 0.85) return (1 - local) / 0.15;
  return 1;
}

function getSectionY(section: (typeof SECTIONS)[0], progress: number, index: number): number {
  const isActive = progress >= section.start && progress < section.end;
  if (!isActive) return 30;
  if (index === 0) return 0;
  const range = section.end - section.start;
  const local = (progress - section.start) / range;
  if (local < 0.12) return (1 - local / 0.12) * 30;
  return 0;
}

export default function Home() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const targetProgressRef = useRef(0);
  const animFrameRef = useRef<number | null>(null);
  const [progress, setProgress] = useState(0);
  const [videoReady, setVideoReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingPct, setLoadingPct] = useState(0);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const onMetadata = () => {
      setVideoReady(true);
      setTimeout(() => setLoading(false), 600);
    };

    const onProgress = () => {
      if (video.duration > 0 && video.buffered.length > 0) {
        const buffered = video.buffered.end(video.buffered.length - 1);
        setLoadingPct(Math.round((buffered / video.duration) * 100));
      }
    };

    // If the video fails (not deployed, wrong path, etc.) show the site anyway
    const onError = () => {
      setVideoReady(false);
      setLoading(false);
    };

    video.addEventListener("loadedmetadata", onMetadata);
    video.addEventListener("progress", onProgress);
    video.addEventListener("error", onError);

    if (video.readyState >= 1) onMetadata();

    // Hard timeout: never stay on loading screen more than 8s
    const timeout = setTimeout(() => setLoading(false), 8000);

    return () => {
      video.removeEventListener("loadedmetadata", onMetadata);
      video.removeEventListener("progress", onProgress);
      video.removeEventListener("error", onError);
      clearTimeout(timeout);
    };
  }, []);

  // Continuous lerp animation loop — runs at 60fps and smoothly advances
  // video.currentTime toward the scroll target in small increments.
  // This avoids the keyframe-jump artifacts that direct seeking produces.
  useEffect(() => {
    if (!videoReady) return;
    const video = videoRef.current;
    if (!video) return;

    video.pause();

    const loop = () => {
      if (
        video.readyState >= 2 &&
        isFinite(video.duration) &&
        video.duration > 0
      ) {
        const target = targetProgressRef.current * video.duration;
        const current = video.currentTime;
        const diff = target - current;
        // Seek directly for large gaps, lerp for small ones to avoid micro-jitter
        if (Math.abs(diff) > 0.5) {
          video.currentTime = target; // big jump: go directly
        } else if (Math.abs(diff) > 0.033) {
          video.currentTime = current + diff * 0.5; // small gap: lerp 50% per frame
        }
      }
      animFrameRef.current = requestAnimationFrame(loop);
    };

    animFrameRef.current = requestAnimationFrame(loop);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [videoReady]);

  // Scroll handler only updates the target — the loop above chases it smoothly
  useEffect(() => {
    if (!videoReady) return;

    const handleScroll = () => {
      const scrollY = window.scrollY;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const prog = maxScroll > 0 ? Math.min(1, scrollY / maxScroll) : 0;
      targetProgressRef.current = prog;
      setProgress(prog);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [videoReady]);

  const activeSection =
    SECTIONS.find((s) => progress >= s.start && progress < s.end) ??
    SECTIONS[SECTIONS.length - 1];

  const scrollToSection = (section: (typeof SECTIONS)[0]) => {
    const mid = (section.start + section.end) / 2;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    window.scrollTo({ top: mid * maxScroll, behavior: "smooth" });
  };

  return (
    <>
      {/* Loading overlay */}
      <div
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 100,
          background: "#000",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "24px",
          transition: "opacity 0.6s ease, visibility 0.6s ease",
          opacity: loading ? 1 : 0,
          visibility: loading ? "visible" : "hidden",
          pointerEvents: loading ? "auto" : "none",
        }}
      >
        <div
          style={{
            width: "48px",
            height: "48px",
            border: "1.5px solid rgba(255,255,255,0.15)",
            borderTopColor: "rgba(255,255,255,0.9)",
            borderRadius: "50%",
            animation: "spin 0.9s linear infinite",
          }}
        />
        <div style={{ textAlign: "center" }}>
          <p style={{ color: "rgba(255,255,255,0.4)", fontSize: "11px", letterSpacing: "0.2em", textTransform: "uppercase", marginBottom: "12px" }}>
            Cargando propiedad
          </p>
          <div style={{ width: "160px", height: "1px", background: "rgba(255,255,255,0.1)", borderRadius: "1px", overflow: "hidden" }}>
            <div
              style={{
                height: "100%",
                background: "rgba(255,255,255,0.7)",
                width: `${loadingPct}%`,
                transition: "width 0.3s ease",
                borderRadius: "1px",
              }}
            />
          </div>
        </div>
      </div>

      {/* Scrollable spacer — drives the video */}
      <div style={{ height: "600vh" }}>
        {/* Fixed video + UI layer */}
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 0,
          }}
        >
          {/* Video */}
          <video
            ref={videoRef}
            src="/inmobiliaria-scrub.mp4"
            playsInline
            muted
            preload="auto"
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
            }}
          />

          {/* Cinematic gradient overlays */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(to top, rgba(0,0,0,0.75) 0%, rgba(0,0,0,0.15) 40%, rgba(0,0,0,0.35) 100%)",
            }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(to right, rgba(0,0,0,0.45) 0%, transparent 60%)",
            }}
          />

          {/* Progress bar */}
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: "2px",
              background: "rgba(255,255,255,0.08)",
            }}
          >
            <div
              style={{
                height: "100%",
                background: "rgba(255,255,255,0.8)",
                width: `${progress * 100}%`,
                transition: "width 0.05s linear",
              }}
            />
          </div>

          {/* Navbar */}
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "28px 40px",
            }}
          >
            <div>
              <p style={{ color: "rgba(255,255,255,0.5)", fontSize: "10px", letterSpacing: "0.25em", textTransform: "uppercase", marginBottom: "2px" }}>
                Inmobiliaria
              </p>
              <p style={{ color: "#fff", fontSize: "20px", fontWeight: 700, letterSpacing: "0.05em" }}>
                360°
              </p>
            </div>
            <a
              href="#contacto"
              onClick={(e) => {
                e.preventDefault();
                document.getElementById("contacto")?.scrollIntoView({ behavior: "smooth" });
              }}
              style={{
                color: "rgba(255,255,255,0.75)",
                fontSize: "12px",
                letterSpacing: "0.15em",
                textTransform: "uppercase",
                textDecoration: "none",
                border: "1px solid rgba(255,255,255,0.25)",
                padding: "10px 20px",
                transition: "all 0.2s ease",
                cursor: "pointer",
              }}
            >
              Contacto
            </a>
          </div>

          {/* Section nav dots */}
          <div
            style={{
              position: "absolute",
              right: "40px",
              top: "50%",
              transform: "translateY(-50%)",
              display: "flex",
              flexDirection: "column",
              gap: "12px",
              alignItems: "center",
            }}
          >
            {SECTIONS.map((s) => (
              <button
                key={s.id}
                onClick={() => scrollToSection(s)}
                title={s.label}
                style={{
                  all: "unset",
                  cursor: "pointer",
                  width: "4px",
                  borderRadius: "2px",
                  background: s.id === activeSection.id ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.3)",
                  height: s.id === activeSection.id ? "28px" : "4px",
                  transition: "all 0.4s cubic-bezier(0.4, 0, 0.2, 1)",
                }}
              />
            ))}
          </div>

          {/* Animated section content */}
          {SECTIONS.map((section, index) => {
            const opacity = getSectionOpacity(section, progress, index);
            const translateY = getSectionY(section, progress, index);
            return (
              <div
                key={section.id}
                style={{
                  position: "absolute",
                  bottom: "88px",
                  left: "40px",
                  maxWidth: "560px",
                  opacity,
                  transform: `translateY(${translateY}px)`,
                  transition: "opacity 0.15s ease, transform 0.15s ease",
                  pointerEvents: opacity > 0.5 ? "auto" : "none",
                }}
              >
                <p
                  style={{
                    color: "rgba(255,255,255,0.45)",
                    fontSize: "10px",
                    letterSpacing: "0.3em",
                    textTransform: "uppercase",
                    marginBottom: "16px",
                  }}
                >
                  {section.label}
                </p>
                <h1
                  style={{
                    color: "#fff",
                    fontSize: "clamp(48px, 7vw, 84px)",
                    fontWeight: 700,
                    lineHeight: 1.0,
                    marginBottom: "20px",
                    letterSpacing: "-0.02em",
                  }}
                >
                  {section.titleLines[0]}
                  <br />
                  <span style={{ color: "rgba(255,255,255,0.65)" }}>
                    {section.titleLines[1]}
                  </span>
                </h1>
                <p style={{ color: "rgba(255,255,255,0.75)", fontSize: "16px", marginBottom: "10px", fontWeight: 400 }}>
                  {section.subtitle}
                </p>
                <p style={{ color: "rgba(255,255,255,0.45)", fontSize: "13px", letterSpacing: "0.05em" }}>
                  {section.detail}
                </p>
              </div>
            );
          })}

          {/* Scroll hint */}
          <div
            style={{
              position: "absolute",
              bottom: "36px",
              left: "50%",
              transform: "translateX(-50%)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "10px",
              opacity: progress < 0.04 ? 1 : 0,
              transition: "opacity 0.5s ease",
            }}
          >
            <p style={{ color: "rgba(255,255,255,0.4)", fontSize: "10px", letterSpacing: "0.25em", textTransform: "uppercase" }}>
              Scroll para explorar
            </p>
            <div
              style={{
                width: "1px",
                height: "36px",
                background: "linear-gradient(to bottom, rgba(255,255,255,0.5), transparent)",
                animation: "pulse 1.8s ease-in-out infinite",
              }}
            />
          </div>

          {/* Section label badge */}
          <div
            style={{
              position: "absolute",
              top: "50%",
              left: "40px",
              transform: "translateY(-50%) rotate(-90deg)",
              transformOrigin: "left center",
              color: "rgba(255,255,255,0.25)",
              fontSize: "10px",
              letterSpacing: "0.3em",
              textTransform: "uppercase",
              whiteSpace: "nowrap",
            }}
          >
            {activeSection.label}
          </div>
        </div>
      </div>

      {/* Property detail section */}
      <div id="contacto" style={{ position: "relative", zIndex: 10, background: "#0a0a0a" }}>
        {/* Divider */}
        <div style={{ height: "1px", background: "linear-gradient(to right, transparent, rgba(255,255,255,0.15), transparent)" }} />

        <div style={{ maxWidth: "1100px", margin: "0 auto", padding: "96px 40px" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "80px" }}>
            {/* Left: Main info */}
            <div>
              <p style={{ color: "rgba(255,255,255,0.35)", fontSize: "10px", letterSpacing: "0.3em", textTransform: "uppercase", marginBottom: "24px" }}>
                Detalle de Propiedad
              </p>
              <h2 style={{ color: "#fff", fontSize: "clamp(36px, 4vw, 52px)", fontWeight: 700, lineHeight: 1.1, marginBottom: "12px", letterSpacing: "-0.02em" }}>
                Penthouse
                <br />
                <span style={{ color: "rgba(255,255,255,0.45)" }}>En las Alturas</span>
              </h2>
              <p style={{ color: "rgba(255,255,255,0.4)", fontSize: "14px", marginBottom: "32px", letterSpacing: "0.05em" }}>
                Palermo Alto · Buenos Aires · Argentina
              </p>

              <p style={{ color: "#fff", fontSize: "36px", fontWeight: 700, marginBottom: "40px", letterSpacing: "-0.01em" }}>
                USD 850.000
              </p>

              {/* Stats */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "1px", background: "rgba(255,255,255,0.08)", marginBottom: "40px" }}>
                {[
                  { value: "3", label: "Ambientes" },
                  { value: "2", label: "Baños" },
                  { value: "180", label: "m² tot." },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    style={{
                      background: "#0a0a0a",
                      padding: "20px 16px",
                      textAlign: "center",
                    }}
                  >
                    <div style={{ color: "#fff", fontSize: "28px", fontWeight: 700, marginBottom: "4px" }}>
                      {stat.value}
                    </div>
                    <div style={{ color: "rgba(255,255,255,0.4)", fontSize: "11px", letterSpacing: "0.1em", textTransform: "uppercase" }}>
                      {stat.label}
                    </div>
                  </div>
                ))}
              </div>

              {/* CTA */}
              <div style={{ display: "flex", gap: "12px" }}>
                <button
                  style={{
                    background: "#fff",
                    color: "#000",
                    border: "none",
                    padding: "16px 32px",
                    fontSize: "13px",
                    fontWeight: 600,
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                    cursor: "pointer",
                    flex: 1,
                    transition: "background 0.2s ease",
                  }}
                >
                  Solicitar visita
                </button>
                <button
                  style={{
                    background: "transparent",
                    color: "rgba(255,255,255,0.7)",
                    border: "1px solid rgba(255,255,255,0.2)",
                    padding: "16px 32px",
                    fontSize: "13px",
                    fontWeight: 500,
                    letterSpacing: "0.08em",
                    textTransform: "uppercase",
                    cursor: "pointer",
                    flex: 1,
                    transition: "all 0.2s ease",
                  }}
                >
                  Más info
                </button>
              </div>
            </div>

            {/* Right: Features */}
            <div>
              <p style={{ color: "rgba(255,255,255,0.35)", fontSize: "10px", letterSpacing: "0.3em", textTransform: "uppercase", marginBottom: "24px" }}>
                Características
              </p>
              <div>
                {FEATURES.map((feature, i) => (
                  <div
                    key={feature}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "16px",
                      padding: "16px 0",
                      borderBottom: i < FEATURES.length - 1 ? "1px solid rgba(255,255,255,0.07)" : "none",
                    }}
                  >
                    <div
                      style={{
                        width: "4px",
                        height: "4px",
                        borderRadius: "50%",
                        background: "rgba(255,255,255,0.4)",
                        flexShrink: 0,
                      }}
                    />
                    <span style={{ color: "rgba(255,255,255,0.7)", fontSize: "14px" }}>
                      {feature}
                    </span>
                  </div>
                ))}
              </div>

              {/* Contact info */}
              <div
                style={{
                  marginTop: "40px",
                  padding: "24px",
                  border: "1px solid rgba(255,255,255,0.1)",
                }}
              >
                <p style={{ color: "rgba(255,255,255,0.35)", fontSize: "10px", letterSpacing: "0.25em", textTransform: "uppercase", marginBottom: "16px" }}>
                  Contacto Directo
                </p>
                <p style={{ color: "#fff", fontSize: "15px", marginBottom: "8px" }}>
                  info@inmobiliaria360.com.ar
                </p>
                <p style={{ color: "rgba(255,255,255,0.5)", fontSize: "14px" }}>
                  +54 11 4000-0000
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div style={{ borderTop: "1px solid rgba(255,255,255,0.07)" }}>
          <div
            style={{
              maxWidth: "1100px",
              margin: "0 auto",
              padding: "24px 40px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <span style={{ color: "rgba(255,255,255,0.8)", fontWeight: 600, letterSpacing: "0.05em" }}>
              Inmobiliaria 360°
            </span>
            <span style={{ color: "rgba(255,255,255,0.2)", fontSize: "12px" }}>
              © 2025 · Todos los derechos reservados
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
