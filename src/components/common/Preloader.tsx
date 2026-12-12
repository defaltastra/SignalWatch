import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Radio } from 'lucide-react'

const BOOT_STEPS = [
  'Initializing Midnight Burgundy NOC core...',
  'Syncing 4 topology profiles (Multi-Site, HA, Tree, Star)...',
  'Arming failover & fault injection engine...',
  'Telemetry streams locked. Ready.',
]

export function Preloader({
  isDataLoading,
}: {
  isDataLoading: boolean
}) {
  const [minElapsed, setMinElapsed] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const [progress, setProgress] = useState(8)
  const [stepIdx, setStepIdx] = useState(0)

  useEffect(() => {
    const start = performance.now()
    const totalMs = 2650

    const raf = () => {
      const elapsed = performance.now() - start
      const pct = Math.min(100, Math.round((elapsed / totalMs) * 100))
      setProgress(pct)

      if (pct < 28) setStepIdx(0)
      else if (pct < 60) setStepIdx(1)
      else if (pct < 88) setStepIdx(2)
      else setStepIdx(3)

      if (elapsed < totalMs) {
        id = requestAnimationFrame(raf)
      } else {
        setMinElapsed(true)
      }
    }

    let id = requestAnimationFrame(raf)
    return () => cancelAnimationFrame(id)
  }, [])

  const visible = !dismissed && (!minElapsed || isDataLoading)

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="signalwatch-preloader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.02 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="bg-noc-grid fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden px-6"
        >
          {/* Ambient Burgundy Radial Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute h-[460px] w-[460px] rounded-full bg-[#713047]/25 blur-[110px]"
          />

          <div className="relative flex flex-col items-center text-center">
            {/* Radar / Pulse Emblem */}
            <div className="relative flex h-36 w-36 items-center justify-center">
              {/* Expanding radar wave 1 */}
              <motion.span
                className="absolute inset-0 rounded-full border border-[#A64D65]/45"
                animate={{ scale: [0.75, 1.45], opacity: [0.75, 0] }}
                transition={{
                  duration: 1.8,
                  repeat: Infinity,
                  ease: 'easeOut',
                }}
              />
              {/* Expanding radar wave 2 */}
              <motion.span
                className="absolute inset-0 rounded-full border border-[#D4A0A7]/30"
                animate={{ scale: [0.75, 1.65], opacity: [0.55, 0] }}
                transition={{
                  duration: 1.8,
                  delay: 0.65,
                  repeat: Infinity,
                  ease: 'easeOut',
                }}
              />

              {/* Outer rotating dashed telemetry ring */}
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
                className="absolute h-32 w-32 rounded-full border border-dashed border-[#D4A0A7]/30"
              />

              {/* Inner counter-rotating ring */}
              <motion.div
                animate={{ rotate: -360 }}
                transition={{ duration: 7, repeat: Infinity, ease: 'linear' }}
                className="absolute h-24 w-24 rounded-full border border-[#A64D65]/40 border-t-[#D4A0A7]"
              />

              {/* Core SignalWatch Emblem */}
              <motion.div
                initial={{ scale: 0.85, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.4, ease: 'easeOut' }}
                className="relative flex h-18 w-18 items-center justify-center rounded-2xl border border-[#D4A0A7]/40 bg-gradient-to-br from-[#713047] via-[#4D2235] to-[#292033] shadow-[0_0_40px_-4px_rgba(166,77,101,0.8)]"
              >
                <svg
                  viewBox="0 0 32 32"
                  className="h-9 w-9 text-[#F5EFF2]"
                  fill="none"
                  aria-hidden="true"
                >
                  <motion.path
                    d="M4 18.5H9.2L12.4 9.5L16.8 23.5L20.8 13.2L23.4 18.5H28"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ pathLength: 0, opacity: 0.3 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{
                      duration: 0.9,
                      repeat: Infinity,
                      repeatType: 'reverse',
                      ease: 'easeInOut',
                    }}
                  />
                  <circle cx="16.8" cy="5.5" r="2.2" fill="#D4A0A7" />
                </svg>
              </motion.div>
            </div>

            {/* Brand Title */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.1 }}
              className="mt-6 space-y-1.5"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-[#D4A0A7]/20 bg-[#1B1C2B]/85 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#D4A0A7]">
                <Radio className="h-3 w-3 animate-pulse" />
                Telecom NOC Platform
              </div>
              <h1 className="text-3xl font-bold tracking-tight text-[#F5EFF2] sm:text-4xl">
                Signal<span className="text-[#D4A0A7]">Watch</span>
              </h1>
            </motion.div>

            {/* Progress Bar & Status */}
            <div className="mt-7 w-72 space-y-2.5 sm:w-80">
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span className="text-[#9D93A8]">NOC BOOT</span>
                <span className="font-semibold text-[#D4A0A7]">{progress}%</span>
              </div>

              <div className="h-1.5 w-full overflow-hidden rounded-full border border-[#D4A0A7]/15 bg-[#1B1C2B]">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-[#713047] via-[#A64D65] to-[#D4A0A7] shadow-[0_0_12px_rgba(212,160,167,0.75)]"
                  initial={{ width: '0%' }}
                  animate={{ width: `${progress}%` }}
                  transition={{ ease: 'easeOut', duration: 0.12 }}
                />
              </div>

              <p className="min-h-[18px] font-mono text-[11px] text-[#9D93A8]">
                {BOOT_STEPS[stepIdx]}
              </p>
            </div>

            {/* Subtle Skip */}
            <button
              type="button"
              onClick={() => setDismissed(true)}
              className="mt-6 rounded-lg px-3 py-1 text-[11px] font-medium text-[#9D93A8]/70 transition hover:bg-[#292033]/60 hover:text-[#D4A0A7] cursor-pointer"
            >
              Enter NOC →
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
