'use client';

import { Fragment, useRef, useState, useEffect } from 'react';
import { Dialog, Transition } from '@headlessui/react';
import { useCommonContext } from "~/context/common-context";
import {
  SparklesIcon,
  CpuChipIcon,
  PhotoIcon,
  CheckIcon,
  XMarkIcon,
  LockClosedIcon,
  BoltIcon,
  ArrowTopRightOnSquareIcon,
} from '@heroicons/react/24/solid';

interface GeneratingTip {
  iconType: 'lock' | 'bolt' | 'gem' | 'sparkles';
  tag?: string;
  tagColor?: string;
  title: string;
  desc: string;
  ctaText?: string;
  ctaHref?: string;
}

const TIPS: GeneratingTip[] = [
  {
    iconType: 'lock',
    tag: 'Identity Protected',
    tagColor: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
    title: 'Facial & Structural Preservation',
    desc: 'Designed to preserve natural facial expressions and biometric landmarks during prompt edits.',
  },
  {
    iconType: 'bolt',
    tag: 'Fast-Track',
    tagColor: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30',
    title: 'Tired of waiting in queue?',
    desc: 'Pro members get dedicated fast GPU priority queue with reduced wait times during peak traffic.',
    ctaText: 'Get Fast-Track',
    ctaHref: '/pricing',
  },
  {
    iconType: 'gem',
    tag: 'Studio Mode',
    tagColor: 'text-purple-400 bg-purple-500/10 border-purple-500/30',
    title: 'Commercial 2K High-Res Export',
    desc: 'Unlocks 2048×2048 lossless PNG downloads with watermark-free commercial rights.',
    ctaText: 'Unlock 2K',
    ctaHref: '/pricing',
  },
  {
    iconType: 'sparkles',
    tag: 'E-commerce Mode',
    tagColor: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
    title: 'Batch Outfit Swaps on Same Model',
    desc: 'Swap 20+ outfits on identical model pose with seamless consistency. Built for sellers.',
    ctaText: 'Explore Pro',
    ctaHref: '/pricing',
  },
];

export default function GeneratingModal({
  generatingText = 'Processing image...',
}: {
  generatingText?: string;
}) {
  const cancelButtonRef = useRef(null);
  const { showGeneratingModal, setShowGeneratingModal, generatingQueueInfo, setShowPricingModal } = useCommonContext();

  const [elapsed, setElapsed] = useState(0);
  const [tipIndex, setTipIndex] = useState(0);

  const isEcoQueue = Boolean(generatingQueueInfo?.is_eco_queue);
  const targetSeconds = isEcoQueue ? (generatingQueueInfo?.target_seconds || 25) : 10;
  const queuePosition = generatingQueueInfo?.queue_position || 1;
  const remainingSeconds = isEcoQueue
    ? Math.max(1, Math.round(targetSeconds - elapsed))
    : Math.max(1, Math.round(10 - elapsed));

  // Timer & progress calculation while modal is visible
  useEffect(() => {
    if (!showGeneratingModal) {
      setElapsed(0);
      return;
    }

    const startTime = Date.now();
    const interval = setInterval(() => {
      const now = Date.now();
      setElapsed(Number(((now - startTime) / 1000).toFixed(1)));
    }, 100);

    const tipInterval = setInterval(() => {
      setTipIndex((prev) => (prev + 1) % TIPS.length);
    }, 3800);

    return () => {
      clearInterval(interval);
      clearInterval(tipInterval);
    };
  }, [showGeneratingModal]);

  // Smooth simulated progress aligned with Eco Queue target duration
  const progressPercent = Math.min(
    95,
    Math.round(
      isEcoQueue
        ? Math.min(95, (elapsed / targetSeconds) * 92)
        : elapsed <= 2
        ? elapsed * 18 // 0-36% in 2s
        : elapsed <= 6
        ? 36 + (elapsed - 2) * 10 // 36-76% in 4s
        : 76 + (elapsed - 6) * 4 // 76-92% up to 10s
    )
  );

  // Current stage determination
  const currentStage = isEcoQueue
    ? elapsed < targetSeconds * 0.32
      ? 1
      : elapsed < targetSeconds * 0.75
      ? 2
      : 3
    : elapsed < 2.5
    ? 1
    : elapsed < 6.5
    ? 2
    : 3;

  return (
    <Transition.Root show={showGeneratingModal} as={Fragment}>
      <Dialog
        as="div"
        className="relative z-50"
        initialFocus={cancelButtonRef}
        onClose={() => {}}
      >
        {/* Sleek dark backdrop */}
        <Transition.Child
          as={Fragment}
          enter="ease-out duration-300"
          enterFrom="opacity-0"
          enterTo="opacity-100"
          leave="ease-in duration-200"
          leaveFrom="opacity-100"
          leaveTo="opacity-0"
        >
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md transition-opacity" />
        </Transition.Child>

        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex min-h-full items-center justify-center p-4 text-center">
            <Transition.Child
              as={Fragment}
              enter="ease-out duration-300"
              enterFrom="opacity-0 scale-95 translate-y-4"
              enterTo="opacity-100 scale-100 translate-y-0"
              leave="ease-in duration-200"
              leaveFrom="opacity-100 scale-100 translate-y-0"
              leaveTo="opacity-0 scale-95 translate-y-4"
            >
              <Dialog.Panel className="relative transform overflow-hidden rounded-2xl bg-slate-900/95 border border-indigo-500/30 p-6 sm:p-7 text-left shadow-2xl shadow-indigo-950/80 backdrop-blur-2xl max-w-md w-full transition-all">
                {/* Header with Title & Minimize button */}
                <div className="flex items-center justify-between pb-4 border-b border-slate-800/80">
                  <div className="flex items-center gap-2.5">
                    <div className="relative flex items-center justify-center w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/30">
                      <SparklesIcon className="w-4 h-4 text-indigo-400 animate-pulse" />
                      <span className="absolute -top-0.5 -right-0.5 flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
                      </span>
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-white tracking-wide flex items-center gap-2">
                        <span>{isEcoQueue ? 'Community Eco Queue' : generatingText}</span>
                        {isEcoQueue && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                            Relax Tier
                          </span>
                        )}
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        {isEcoQueue
                          ? `Shared neural cluster · Position #${queuePosition} in line`
                          : 'Alibaba Qwen & Wanx 2.1 Cloud Neural Inference'}
                      </p>
                    </div>
                  </div>

                  {/* Minimize / Background button */}
                  <button
                    type="button"
                    ref={cancelButtonRef}
                    onClick={() => setShowGeneratingModal(false)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
                    title="Run in background (Minimize)"
                  >
                    <XMarkIcon className="w-5 h-5" />
                  </button>
                </div>

                {/* Central AI Glowing Orb Animation */}
                <div className="py-6 flex flex-col items-center justify-center relative">
                  <div className="relative flex items-center justify-center w-24 h-24 mb-3">
                    {/* Concentric pulsing rings */}
                    <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-cyan-500/20 via-indigo-500/20 to-purple-500/20 animate-ping opacity-30" />
                    <div className="absolute -inset-1 rounded-full border border-indigo-500/30 animate-spin [animation-duration:6s]" />
                    <div className="absolute -inset-2.5 rounded-full border border-dashed border-cyan-500/20 animate-spin [animation-duration:12s] [animation-direction:reverse]" />
                    
                    {/* Glowing Core */}
                    <div className="relative w-16 h-16 rounded-full bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/30 border border-indigo-400/30">
                      <CpuChipIcon className="w-8 h-8 text-white animate-pulse" />
                    </div>
                  </div>

                  {/* Progress Stats */}
                  <div className="flex items-center gap-3 text-xs font-medium text-slate-300">
                    <span className="flex items-center gap-1.5 text-cyan-400 font-semibold">
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
                      Elapsed: {elapsed.toFixed(1)}s
                    </span>
                    <span className="text-slate-600">•</span>
                    <span className="text-slate-400">
                      {isEcoQueue ? `Est. remaining: ~${remainingSeconds}s` : elapsed > 12 ? 'Refining 2K Details...' : 'Est. ~6-10s'}
                    </span>
                    <span className="text-slate-600">•</span>
                    <span className="text-indigo-300 font-bold">{progressPercent}%</span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="w-full bg-slate-950/80 rounded-full h-2 overflow-hidden border border-slate-800 mb-4 relative">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-indigo-500 to-purple-500 transition-all duration-300 shadow-[0_0_12px_rgba(99,102,241,0.6)]"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>

                {/* Fast-Lane Turbo Upsell Card for Eco Queue users */}
                {isEcoQueue && (
                  <div className="rounded-xl bg-gradient-to-r from-amber-500/15 via-cyan-500/10 to-indigo-500/15 border border-amber-500/40 p-3 mb-4 text-left shadow-lg">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="p-1.5 rounded-lg bg-amber-500/20 text-amber-300 text-sm shrink-0">⚡</span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-bold text-white">Need it immediately?</span>
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">Turbo</span>
                          </div>
                          <p className="text-[10px] text-slate-300 truncate">
                            Skip the queue for instant 3s dedicated GPU generation.
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          try {
                            fetch('/api/telemetry/funnel', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                step: 'turbo_upsell_click',
                                source: 'generating_modal_eco_queue',
                                meta: { remainingSeconds, targetSeconds, progressPercent }
                              })
                            }).catch(() => {});
                          } catch (e) {}
                          setShowGeneratingModal(false);
                          setShowPricingModal(true);
                        }}
                        className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold bg-gradient-to-r from-amber-400 to-cyan-400 hover:from-amber-300 hover:to-cyan-300 text-slate-950 shadow-md transition-all cursor-pointer active:scale-95"
                      >
                        Fast Lane ($4.99) →
                      </button>
                    </div>
                  </div>
                )}

                {/* Step-by-Step Stage Flow */}
                <div className="space-y-2 mb-5">
                  {/* Step 1 */}
                  <div
                    className={`flex items-center gap-3 px-3 py-2 rounded-xl transition-all ${
                      currentStage === 1
                        ? 'bg-indigo-950/50 border border-indigo-500/30 text-white'
                        : currentStage > 1
                        ? 'bg-slate-950/40 text-slate-400'
                        : 'opacity-40 text-slate-500'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                        currentStage > 1
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : currentStage === 1
                          ? 'bg-indigo-500 text-white'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {currentStage > 1 ? <CheckIcon className="w-3.5 h-3.5" /> : '1'}
                    </div>
                    <div className="text-xs font-medium flex-1">
                      {isEcoQueue ? 'GPU Queue Dispatch & Compute Allocation' : 'Semantic Prompt & Feature Analysis'}
                    </div>
                    {currentStage === 1 && (
                      <span className="text-[10px] text-cyan-400 font-mono animate-pulse">Running</span>
                    )}
                  </div>

                  {/* Step 2 */}
                  <div
                    className={`flex items-center gap-3 px-3 py-2 rounded-xl transition-all ${
                      currentStage === 2
                        ? 'bg-indigo-950/50 border border-indigo-500/30 text-white'
                        : currentStage > 2
                        ? 'bg-slate-950/40 text-slate-400'
                        : 'opacity-40 text-slate-500'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                        currentStage > 2
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : currentStage === 2
                          ? 'bg-indigo-500 text-white'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {currentStage > 2 ? <CheckIcon className="w-3.5 h-3.5" /> : '2'}
                    </div>
                    <div className="text-xs font-medium flex-1">
                      {isEcoQueue ? 'Neural Latent Sampling & Step Diffusion' : 'Neural Diffusion Latent Sampling'}
                    </div>
                    {currentStage === 2 && (
                      <span className="text-[10px] text-cyan-400 font-mono animate-pulse">Running</span>
                    )}
                  </div>

                  {/* Step 3 */}
                  <div
                    className={`flex items-center gap-3 px-3 py-2 rounded-xl transition-all ${
                      currentStage === 3
                        ? 'bg-indigo-950/50 border border-indigo-500/30 text-white'
                        : 'opacity-40 text-slate-500'
                    }`}
                  >
                    <div
                      className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                        currentStage === 3 ? 'bg-indigo-500 text-white' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      3
                    </div>
                    <div className="text-xs font-medium flex-1">
                      {isEcoQueue ? 'Texture Refinement & Lossless Synthesis' : 'Texture Refinement & HD Synthesis'}
                    </div>
                    {currentStage === 3 && (
                      <span className="text-[10px] text-cyan-400 font-mono animate-pulse">Finalizing</span>
                    )}
                  </div>
                </div>

                {/* Cycling High-Converting Tips & Pro Perks Footer */}
                {(() => {
                  const currentTip = TIPS[tipIndex] || TIPS[0];
                  return (
                    <div className="rounded-xl bg-slate-950/80 border border-slate-800/90 p-3.5 transition-all">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-2.5 flex-1 min-w-0">
                          <div className="mt-0.5 flex-shrink-0">
                            {currentTip.iconType === 'lock' && (
                              <LockClosedIcon className="w-4 h-4 text-emerald-400" />
                            )}
                            {currentTip.iconType === 'bolt' && (
                              <BoltIcon className="w-4 h-4 text-cyan-400" />
                            )}
                            {currentTip.iconType === 'gem' && (
                              <SparklesIcon className="w-4 h-4 text-purple-400" />
                            )}
                            {currentTip.iconType === 'sparkles' && (
                              <PhotoIcon className="w-4 h-4 text-amber-400" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                              <span className="text-xs font-bold text-white tracking-tight">
                                {currentTip.title}
                              </span>
                              {currentTip.tag && (
                                <span className={`px-1.5 py-0.5 rounded text-[9px] font-semibold border ${currentTip.tagColor}`}>
                                  {currentTip.tag}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-300 leading-relaxed">
                              {currentTip.desc}
                            </p>
                          </div>
                        </div>

                        {/* Unobtrusive Pro CTA Button */}
                        {currentTip.ctaText && (
                          <a
                            href={currentTip.ctaHref || '/pricing'}
                            target="_blank"
                            rel="noreferrer"
                            className="flex-shrink-0 px-2.5 py-1.5 text-[10px] font-bold text-cyan-300 bg-cyan-950/60 hover:bg-cyan-900/80 border border-cyan-500/40 hover:border-cyan-400 rounded-lg transition-all flex items-center gap-1 shadow-sm hover:shadow-cyan-500/20 group"
                          >
                            <span>{currentTip.ctaText}</span>
                            <ArrowTopRightOnSquareIcon className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* Background execution notice */}
                <div className="mt-3 text-center">
                  <button
                    type="button"
                    onClick={() => setShowGeneratingModal(false)}
                    className="text-[11px] text-slate-400 hover:text-slate-200 underline decoration-slate-600 transition-colors"
                  >
                    Hide modal & run in background (Canvas updates automatically)
                  </button>
                </div>
              </Dialog.Panel>
            </Transition.Child>
          </div>
        </div>
      </Dialog>
    </Transition.Root>
  );
}
