import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { PORSCHE_MODELS, PorscheGenerationId, PorscheSpec } from './data/porscheModels';
import { PorscheStage3D, PorscheStageHandle } from './components/PorscheStage3D';

function PorscheCrestWatermark() {
  return (
    <svg
      viewBox="0 0 120 146"
      aria-hidden="true"
      className="w-[clamp(38px,4.6vh,48px)] h-[clamp(44px,5.4vh,56px)] text-[#1d1a15]/[0.09] pointer-events-none select-none"
      fill="none"
    >
      <path
        d="M14 14 H106 V78 C106 111 60 134 60 134 C60 134 14 111 14 78 Z"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        d="M24 24 H96 V76 C96 102 60 122 60 122 C60 122 24 102 24 76 Z"
        stroke="currentColor"
        strokeWidth="2"
      />
      <line x1="24" y1="54" x2="96" y2="54" stroke="currentColor" strokeWidth="2" />
      <line x1="24" y1="82" x2="96" y2="82" stroke="currentColor" strokeWidth="2" />
      <line x1="60" y1="24" x2="60" y2="122" stroke="currentColor" strokeWidth="2" />
      <circle cx="60" cy="68" r="10" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

export default function App() {
  const [activeId, setActiveId] = useState<PorscheGenerationId>('f-series');
  const [displayedSpec, setDisplayedSpec] = useState<PorscheSpec>(PORSCHE_MODELS[0]);
  const [isOrbited, setIsOrbited] = useState(false);

  const stageRef = useRef<PorscheStageHandle | null>(null);
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const titleBlockRef = useRef<HTMLDivElement | null>(null);
  const specsBlockRef = useRef<HTMLDivElement | null>(null);

  const activeSpec = PORSCHE_MODELS.find((m) => m.id === activeId) ?? PORSCHE_MODELS[0];
  const latestSpecRef = useRef<PorscheSpec>(activeSpec);
  latestSpecRef.current = activeSpec;

  const handleSelectGeneration = useCallback(
    (id: PorscheGenerationId) => {
      if (id === activeId) return;
      setActiveId(id);
    },
    [activeId]
  );

  const handleTransitionPhase = useCallback((phase: 'idle' | 'exiting' | 'entering') => {
    const backdrop = backdropRef.current;
    const titleBlock = titleBlockRef.current;
    const specsBlock = specsBlockRef.current;

    if (phase === 'exiting') {
      gsap.killTweensOf([backdrop, titleBlock, specsBlock]);
      if (backdrop) {
        gsap.to(backdrop, {
          opacity: 0,
          duration: 0.36,
          ease: 'power2.out',
        });
      }
      if (titleBlock) {
        gsap.to(titleBlock, {
          opacity: 0,
          y: -8,
          duration: 0.3,
          ease: 'power2.out',
        });
      }
      if (specsBlock) {
        gsap.to(specsBlock, {
          opacity: 0,
          y: 8,
          duration: 0.28,
          ease: 'power2.out',
        });
      }
    } else if (phase === 'entering') {
      setDisplayedSpec(latestSpecRef.current);

      requestAnimationFrame(() => {
        if (backdrop) {
          gsap.fromTo(
            backdrop,
            { opacity: 0, scale: 1.035 },
            { opacity: 1, scale: 1, duration: 0.85, ease: 'power2.out' }
          );
        }
        if (titleBlock) {
          gsap.fromTo(
            titleBlock,
            { opacity: 0, y: 10 },
            { opacity: 1, y: 0, duration: 0.62, delay: 0.1, ease: 'power3.out' }
          );
        }
        if (specsBlock) {
          gsap.fromTo(
            specsBlock,
            { opacity: 0, y: 10 },
            { opacity: 1, y: 0, duration: 0.58, delay: 0.2, ease: 'power3.out' }
          );
        }
      });
    }
  }, []);

  // Initial subtle entrance reveal on first mount
  useEffect(() => {
    const backdrop = backdropRef.current;
    const titleBlock = titleBlockRef.current;
    const specsBlock = specsBlockRef.current;

    if (backdrop) {
      gsap.fromTo(backdrop, { opacity: 0 }, { opacity: 1, duration: 0.85, ease: 'power2.out' });
    }
    if (titleBlock) {
      gsap.fromTo(
        titleBlock,
        { opacity: 0, y: 8 },
        { opacity: 1, y: 0, duration: 0.65, delay: 0.12, ease: 'power3.out' }
      );
    }
    if (specsBlock) {
      gsap.fromTo(
        specsBlock,
        { opacity: 0, y: 8 },
        { opacity: 1, y: 0, duration: 0.65, delay: 0.24, ease: 'power3.out' }
      );
    }
  }, []);

  // Keyboard Up/Down navigation across generations
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      const idx = PORSCHE_MODELS.findIndex((m) => m.id === activeId);
      if (idx === -1) return;
      e.preventDefault();
      const nextIdx =
        e.key === 'ArrowDown'
          ? (idx + 1) % PORSCHE_MODELS.length
          : (idx - 1 + PORSCHE_MODELS.length) % PORSCHE_MODELS.length;
      setActiveId(PORSCHE_MODELS[nextIdx].id);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeId]);

  return (
    <main
      aria-label="Porsche 911 Heritage Interactive Showcase"
      className="relative w-full h-[100dvh] min-h-[360px] overflow-hidden bg-[#eae3cf] select-none flex flex-col justify-between"
    >
      {/* Layer 0: Scenic Road Backdrop with Seamless Warm Alabaster Melt */}
      <div
        ref={backdropRef}
        className="absolute inset-0 z-0 pointer-events-none will-change-transform"
      >
        <img
          src={displayedSpec.backdropImage}
          alt={`${displayedSpec.title} scenic mountain road backdrop`}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-[0.84] saturate-[0.78] contrast-[0.94]"
          style={{ objectPosition: displayedSpec.backdropPosition }}
        />
        {/* Left-side alabaster fade on tablet/desktop so left selector column reads cleanly */}
        <div
          className="hidden md:block absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, #eae3cf 0%, rgba(234,227,207,0.92) 15%, rgba(234,227,207,0.44) 38%, rgba(234,227,207,0.08) 66%, rgba(234,227,207,0.04) 100%)',
          }}
        />
        {/* Bottom-up & top-edge alabaster fade so header, car & specs sit cleanly */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(234,227,207,0.45) 0%, rgba(234,227,207,0.12) 26%, rgba(234,227,207,0.52) 58%, #eae3cf 74%, #eae3cf 100%)',
          }}
        />
      </div>

      {/* Layer 3: Interactive Three.js 3D Porsche Stage */}
      <PorscheStage3D
        ref={stageRef}
        activeSpec={activeSpec}
        onTransitionPhase={handleTransitionPhase}
        onOrbitChange={setIsOrbited}
      />

      {/* Layer 1 & 2: Top Header Group (Crest + Model Title, Fluid Auto-Adaptive) */}
      <header className="relative z-20 shrink-0 flex flex-col items-center text-center pointer-events-none pt-[clamp(12px,2.8vh,28px)] px-4">
        <div className="relative flex items-center justify-center">
          <PorscheCrestWatermark />
          <span className="absolute font-display text-[clamp(10.5px,1.1vw,13px)] font-semibold tracking-[0.30em] text-[#221f1a] whitespace-nowrap">
            PORSCHE
          </span>
        </div>

        <div
          ref={titleBlockRef}
          className="mt-[clamp(4px,1.2vh,12px)] w-full max-w-[min(440px,92vw)] md:max-w-[min(580px,calc(100vw-350px))] text-center"
        >
          <h1
            className="font-display text-[clamp(1.35rem,min(3.5vw,4.8vh),2.625rem)] font-bold tracking-[-0.02em] text-[#171512] leading-[1.12]"
            style={{ textWrap: 'balance' }}
          >
            {displayedSpec.title}
          </h1>
          <p className="text-[clamp(0.75rem,min(1.4vw,2vh),0.875rem)] font-medium text-[#221f1a]/85 mt-[clamp(2px,0.6vh,6px)] tabular-nums">
            {displayedSpec.years}
          </p>
          <p className="text-[clamp(0.6875rem,min(1.25vw,1.8vh),0.8125rem)] text-[#221f1a]/75 mt-[clamp(2px,0.6vh,6px)] leading-snug">
            {displayedSpec.tagline}
          </p>
        </div>
      </header>

      {/* Layer 4A: Tablet/Desktop Left-Side Vertical Generation Selector */}
      <nav
        aria-label="Select Porsche 911 generation"
        className="hidden md:flex absolute left-[clamp(20px,3.2vw,48px)] top-[clamp(44px,8.5vh,80px)] max-h-[calc(100dvh-110px)] overflow-y-auto no-scrollbar z-20 flex-col gap-[clamp(5px,1.1vh,10px)] py-1"
      >
        {PORSCHE_MODELS.map((model) => {
          const isActive = model.id === activeId;
          return (
            <button
              key={model.id}
              type="button"
              onClick={() => handleSelectGeneration(model.id)}
              aria-pressed={isActive}
              className={`w-[clamp(124px,11vw,144px)] px-3.5 py-[clamp(5px,0.9vh,8px)] rounded-full text-[clamp(11px,1vw,12px)] tracking-[0.01em] whitespace-nowrap shrink-0 transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1c1a16] ${
                isActive
                  ? 'bg-[#fcfaf5] text-[#171512] font-semibold ring-1 ring-[#1c1a16]/35 shadow-[0_6px_16px_rgba(32,26,15,0.14)] translate-x-0.5'
                  : 'bg-[#f8f5ec]/90 text-[#2c2822] font-medium border border-white/80 shadow-[0_2px_8px_rgba(32,26,15,0.08)] hover:bg-[#fcfaf5] hover:shadow-[0_4px_12px_rgba(32,26,15,0.12)]'
              }`}
            >
              {model.buttonLabel}
            </button>
          );
        })}
      </nav>

      {/* Middle Transparent Flex Spacer so 3D Stage Remains Unobstructed & Draggable */}
      <div className="flex-1 min-h-[80px] pointer-events-none" />

      {/* Layer 5 & 4B & 6: Bottom Data Section, Mobile Selector & Orbit Hint */}
      <footer className="relative z-20 shrink-0 flex flex-col items-center gap-[clamp(8px,1.6vh,16px)] px-4 pb-[clamp(10px,2vh,16px)] md:pb-[clamp(22px,5.2vh,48px)] pointer-events-none">
        {/* Data Section: Fluidly centered below the car on both mobile and PC */}
        <div
          ref={specsBlockRef}
          className="w-full max-w-[460px] md:w-[90%] md:max-w-[720px] pointer-events-none"
        >
          <div className="grid grid-cols-3 gap-2 sm:gap-6 md:gap-14 text-center items-start">
            <div className="min-w-0">
              <div className="text-[clamp(0.8125rem,min(1.6vw,2.2vh),1rem)] font-semibold text-[#171512] tabular-nums truncate md:overflow-visible md:whitespace-nowrap">
                {displayedSpec.power}
              </div>
              <div className="text-[clamp(0.59375rem,min(1.1vw,1.5vh),0.6875rem)] text-[#2a2721]/65 mt-0.5 sm:mt-1">
                Power
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-[clamp(0.8125rem,min(1.6vw,2.2vh),1rem)] font-semibold text-[#171512] tabular-nums truncate md:overflow-visible md:whitespace-nowrap">
                {displayedSpec.acceleration}
              </div>
              <div className="text-[clamp(0.59375rem,min(1.1vw,1.5vh),0.6875rem)] text-[#2a2721]/65 mt-0.5 sm:mt-1 whitespace-pre-line leading-tight">
                {displayedSpec.accelerationSub}
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-[clamp(0.8125rem,min(1.6vw,2.2vh),1rem)] font-semibold text-[#171512] tabular-nums truncate md:overflow-visible md:whitespace-nowrap">
                {displayedSpec.topSpeed}
              </div>
              <div className="text-[clamp(0.59375rem,min(1.1vw,1.5vh),0.6875rem)] text-[#2a2721]/65 mt-0.5 sm:mt-1">
                Top Speed
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Horizontal Scrollable Generation Selector */}
        <nav
          aria-label="Select Porsche 911 generation"
          className="md:hidden pointer-events-auto w-full flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5 sm:justify-center"
        >
          {PORSCHE_MODELS.map((model) => {
            const isActive = model.id === activeId;
            return (
              <button
                key={model.id}
                type="button"
                onClick={() => handleSelectGeneration(model.id)}
                aria-pressed={isActive}
                className={`min-h-[40px] px-3.5 py-2 rounded-full text-[11px] tracking-[0.01em] whitespace-nowrap shrink-0 transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1c1a16] ${
                  isActive
                    ? 'bg-[#fcfaf5] text-[#171512] font-semibold ring-1 ring-[#1c1a16]/35 shadow-[0_4px_12px_rgba(32,26,15,0.14)]'
                    : 'bg-[#f8f5ec]/90 text-[#2c2822] font-medium border border-white/80 shadow-[0_2px_6px_rgba(32,26,15,0.08)]'
                }`}
              >
                {model.buttonLabel}
              </button>
            );
          })}
        </nav>

        {/* Quiet 3D Orbit Hint & Reset Affordance */}
        <div className="pointer-events-auto flex items-center gap-2.5 text-[10px] md:text-[10.5px] text-[#2a2721]/55 whitespace-nowrap md:fixed md:left-[clamp(20px,3.2vw,48px)] md:bottom-[clamp(12px,2.4vh,24px)] md:z-20">
          <span>Drag car to orbit 3D</span>
          {isOrbited && (
            <>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => stageRef.current?.resetCamera()}
                className="text-[#171512] underline underline-offset-2 hover:opacity-80 cursor-pointer whitespace-nowrap shrink-0"
              >
                Reset view
              </button>
            </>
          )}
        </div>
      </footer>
    </main>
  );
}
