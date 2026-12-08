import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { destinations } from "../../data/destinations";

/* ─── tiny helper ─── */
const wrap = (idx, len) => ((idx % len) + len) % len;

// `paused` is set while the auth modal covers the page: the hero is then fully
// hidden behind it, so every one of these loops — the rotation timer, the Ken
// Burns zoom and the scroll cue — is work nobody can see, competing with the
// modal's own typing/animation for frames.
export default function HeroSection({ onOpenAuth, paused = false }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [prevIdx, setPrevIdx] = useState(null);
  const [cardIdx, setCardIdx] = useState(0);
  const [direction, setDirection] = useState(1);
  const activeIdxRef = useRef(0);

  const dest = destinations[activeIdx];

  useEffect(() => {
    activeIdxRef.current = activeIdx;
  }, [activeIdx]);

  /* ─── auto-rotate destination every 6.5s ─── */
  useEffect(() => {
    if (paused) return undefined;
    const timer = setInterval(() => {
      const current = activeIdxRef.current;
      setDirection(1);
      setPrevIdx(current);
      setActiveIdx(wrap(current + 1, destinations.length));
      setCardIdx(0);
    }, 6500);
    return () => clearInterval(timer);
  }, [paused]);

  /* ─── keep the outgoing slide mounted until its fade finishes ─── */
  useEffect(() => {
    if (prevIdx === null) return undefined;
    const timer = setTimeout(() => setPrevIdx(null), 1500);
    return () => clearTimeout(timer);
  }, [prevIdx]);

  /* ─── warm the next slide only, once the browser is idle ─── */
  useEffect(() => {
    const next = destinations[wrap(activeIdx + 1, destinations.length)];
    const preload = () => {
      const img = new Image();
      img.sizes = "100vw";
      img.srcset = next.bgSrcSet;
      img.src = next.bgImage;
    };
    const hasIdle = typeof window.requestIdleCallback === "function";
    const handle = hasIdle
      ? window.requestIdleCallback(preload, { timeout: 3000 })
      : window.setTimeout(preload, 1500);
    return () => {
      if (hasIdle) window.cancelIdleCallback(handle);
      else window.clearTimeout(handle);
    };
  }, [activeIdx]);

  const goTo = useCallback(
    (idx) => {
      const next = wrap(idx, destinations.length);
      if (next === activeIdx) return;
      setDirection(next > activeIdx ? 1 : -1);
      setPrevIdx(activeIdx);
      setActiveIdx(next);
      setCardIdx(0);
    },
    [activeIdx]
  );

  const nextCard = () => setCardIdx((i) => wrap(i + 1, dest.places.length));
  const prevCard = () => setCardIdx((i) => wrap(i - 1, dest.places.length));

  /* ─── animation variants ─── */
  const textVariants = {
    initial: (dir) => ({ opacity: 0, y: dir > 0 ? 30 : -30 }),
    animate: { opacity: 1, y: 0 },
    exit: (dir) => ({ opacity: 0, y: dir > 0 ? -30 : 30 }),
  };

  return (
    <section className="relative w-full h-screen min-h-[720px] overflow-hidden bg-slate-950" id="hero">
      {/* ── Dynamic Cinematic Backgrounds with Slow Ken Burns Motion ── */}
      {destinations.map((d, i) => {
        const isActive = i === activeIdx;
        if (!isActive && i !== prevIdx) return null;
        return (
          <div
            key={`bg-${i}`}
            className="absolute inset-0 w-full h-full overflow-hidden"
            style={{
              opacity: isActive ? 1 : 0,
              transition: "opacity 1.4s ease-in-out",
              zIndex: isActive ? 1 : 0,
            }}
          >
            <motion.img
              src={d.bgImage}
              srcSet={d.bgSrcSet}
              sizes="100vw"
              alt={d.name}
              initial={{ scale: 1 }}
              animate={{ scale: isActive && !paused ? 1.08 : 1 }}
              transition={
                isActive && !paused
                  ? { duration: 7, ease: "linear", repeat: Infinity, repeatType: "reverse" }
                  : { duration: 0 }
              }
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: "center",
                display: "block",
                filter: "saturate(1.2) contrast(1.06) brightness(0.92)",
              }}
              fetchPriority={i === 0 ? "high" : "auto"}
              decoding="async"
            />
          </div>
        );
      })}

      {/* ── Atmospheric Ambient Lighting Glow ── */}
      <div
        className="absolute top-1/3 left-10 w-96 h-96 rounded-full pointer-events-none opacity-25 transition-all duration-1000"
        style={{
          background: dest.accent || "#59A5D8",
          filter: "blur(130px)",
          zIndex: 2,
        }}
      />

      {/* ── White Overlay — heavier on left (text area), fades right ── */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          zIndex: 2,
          background: `
            linear-gradient(105deg,
              rgba(255,255,255,0.82) 0%,
              rgba(255,255,255,0.65) 28%,
              rgba(255,255,255,0.30) 52%,
              rgba(255,255,255,0.08) 72%,
              rgba(255,255,255,0.0) 100%
            )
          `,
        }}
      />


      {/* ── Main Content ── */}
      <div className="relative z-10 h-full max-w-7xl mx-auto px-6 flex items-center">
        <div className="w-full flex flex-col lg:flex-row items-center lg:items-end justify-between gap-12 pb-16 pt-28">

          {/* ══ LEFT — Text directly on overlay (no separate card) ══ */}
          <div className="flex-1 max-w-xl">
            {/* Destination dot indicators */}
            <div className="flex items-center gap-2 mb-6">
              {destinations.map((d, i) => (
                <button
                  key={d.id}
                  onClick={() => goTo(i)}
                  className={`transition-all duration-500 rounded-full ${i === activeIdx
                    ? "w-9 h-2 bg-[#133C55] shadow-[0_0_10px_rgba(19,60,85,0.5)]"
                    : "w-2.5 h-2.5 bg-[#133C55]/30 hover:bg-[#133C55]/70"
                    }`}
                  aria-label={d.name}
                />
              ))}
            </div>

            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={`text-${activeIdx}`}
                custom={direction}
                variants={textVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              >

                {/* Main Destination Title */}
                <h1
                  className="font-display font-black text-[#050D1A] leading-none mb-3"
                  style={{ fontSize: "clamp(3rem, 7vw, 6rem)", letterSpacing: "-0.02em" }}
                >
                  {dest.name}
                </h1>

                {/* Tagline */}
                <p className="font-display italic text-[#0D324D] text-xl lg:text-2xl mb-4 font-bold">
                  "{dest.tagline}"
                </p>

                {/* Description */}
                <p className="text-[#1a2e3b] text-base lg:text-lg leading-relaxed mb-8 font-sans-dm font-semibold max-w-md">
                  {dest.description}
                </p>

                {/* CTA Buttons */}
                <div className="flex flex-wrap items-center gap-4">
                  <motion.button
                    id="plan-trip-hero-cta"
                    onClick={() => onOpenAuth?.("signup")}
                    whileHover={{
                      scale: 1.05,
                      boxShadow: "0 10px 35px rgba(56, 111, 164, 0.6)",
                    }}
                    whileTap={{ scale: 0.97 }}
                    className="flex items-center gap-2.5 px-7 py-3.5 rounded-full text-sm font-bold text-white tracking-wide transition-all"
                    style={{
                      background: "linear-gradient(135deg, #386FA4 0%, #133C55 100%)",
                      boxShadow: "0 6px 24px rgba(56,111,164,0.45)",
                    }}
                  >
                    Plan a Trip Now
                  </motion.button>

                  <motion.button
                    whileHover={{ y: 3 }}
                    className="flex items-center gap-1.5 text-[#050D1A] hover:text-[#0D324D] text-sm font-extrabold transition-colors"
                    onClick={() => {
                      document
                        .getElementById("explore-section")
                        ?.scrollIntoView({ behavior: "smooth" });
                    }}
                  >
                    Explore India
                    <ChevronDown size={16} />
                  </motion.button>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* ══ RIGHT — Horizontal Destination Cards Carousel ══ */}
          <div className="flex-shrink-0 w-full lg:w-auto">

            {/* Cards row */}
            <div className="flex items-end gap-3 overflow-x-visible">
              {/* Prev button */}
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={prevCard}
                className="flex-shrink-0 glass w-10 h-10 rounded-full flex items-center justify-center text-white hover:text-[#91E5F6] self-center shadow-lg bg-black/30 backdrop-blur-md border border-white/20"
              >
                <ChevronLeft size={18} strokeWidth={2.5} />
              </motion.button>

              {/* 3 visible cards */}
              <div className="flex items-end gap-3">
                {[-1, 0, 1].map((offset) => {
                  const placeIdx = wrap(cardIdx + offset, dest.places.length);
                  const place = dest.places[placeIdx];
                  const isActive = offset === 0;
                  return (
                    <AnimatePresence key={`${activeIdx}-${placeIdx}`} mode="wait">
                      <motion.div
                        layout
                        initial={{ opacity: 0, x: 60, scale: 0.85 }}
                        animate={{
                          opacity: isActive ? 1 : offset === 1 ? 0.85 : 0.65,
                          x: 0,
                          scale: isActive ? 1 : 0.88,
                        }}
                        exit={{ opacity: 0, x: -60 }}
                        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                        onClick={() => !isActive && setCardIdx(placeIdx)}
                        className={`relative rounded-3xl overflow-hidden cursor-pointer flex-shrink-0 shadow-2xl transition-all border-4 border-white ${isActive ? "ring-4 ring-white/40 shadow-white/20" : "opacity-85"
                          }`}
                        style={{
                          width: isActive ? "185px" : "145px",
                          height: isActive ? "245px" : "195px",
                        }}
                        whileHover={{ scale: isActive ? 1.03 : 0.93 }}
                      >
                        {/* Clear Card Image */}
                        <img
                          src={place.image}
                          alt={place.name}
                          className="absolute inset-0 w-full h-full object-cover"
                          loading="lazy"
                          decoding="async"
                        />

                        {/* Gradient overlay at bottom of card only */}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />

                        {/* Active accent top bar */}
                        {isActive && (
                          <motion.div
                            layoutId="card-accent"
                            className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#59A5D8] to-[#91E5F6]"
                          />
                        )}

                        {/* Card content */}
                        <div className="absolute bottom-0 left-0 right-0 p-3.5">
                          <p className="text-white font-bold text-sm leading-tight drop-shadow">
                            {place.name}
                          </p>
                          {isActive && (
                            <motion.p
                              initial={{ opacity: 0, y: 5 }}
                              animate={{ opacity: 1, y: 0 }}
                              className="text-[#91E5F6] text-xs font-semibold mt-0.5 leading-tight"
                            >
                              {place.tag}
                            </motion.p>
                          )}
                        </div>
                      </motion.div>
                    </AnimatePresence>
                  );
                })}
              </div>

              {/* Next button */}
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={nextCard}
                className="flex-shrink-0 glass w-10 h-10 rounded-full flex items-center justify-center text-white hover:text-[#91E5F6] self-center shadow-lg bg-black/30 backdrop-blur-md border border-white/20"
              >
                <ChevronRight size={18} strokeWidth={2.5} />
              </motion.button>
            </div>

            {/* Card dots */}
            <div className="flex justify-center gap-1.5 mt-4">
              {dest.places.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCardIdx(i)}
                  className={`rounded-full transition-all duration-300 ${i === cardIdx ? "w-4 h-1.5 bg-[#91E5F6]" : "w-1.5 h-1.5 bg-white/40"
                    }`}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Bottom Scroll Indicator ── */}
      <motion.div
        className="absolute bottom-6 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 z-20"
        animate={paused ? { y: 0 } : { y: [0, 6, 0] }}
        transition={paused ? { duration: 0 } : { duration: 2, repeat: Infinity, ease: "easeInOut" }}
      >
        <div className="w-px h-8 bg-gradient-to-b from-transparent via-[#91E5F6] to-transparent" />
        <span className="text-[#91E5F6]/80 text-[10px] font-bold tracking-widest uppercase font-sans-dm">
          scroll
        </span>
      </motion.div>
    </section>
  );
}
