"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";

type PadSide = "left" | "right";
type AttemptState = "idle" | "correct" | "incorrect";

const PAD_NUMBERS: number[][] = [
  [1, 2, 3, 4],
  [5, 6, 7, 8],
  [9, 10, 11, 12],
];

const ALL_FACTORS = PAD_NUMBERS.flat();
const TOTAL_QUESTIONS = 20;

function getRandomItem<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function getPossibleProducts(left: number, right: number): number[] {
  const products = new Set<number>();

  for (const candidate of ALL_FACTORS) {
    products.add(candidate * right);
    products.add(left * candidate);
  }

  return [...products];
}

function generateTargetProduct(
  left: number,
  right: number,
  previousProduct: number | null
): number {
  const possible = getPossibleProducts(left, right);
  const filtered = possible.filter((product) => product !== previousProduct);
  return getRandomItem(filtered.length > 0 ? filtered : possible);
}

function formatTime(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`;
}

function BeeTower({ height }: { height: number }) {
  const levels = Array.from(
    { length: TOTAL_QUESTIONS },
    (_, index) => index < height
  );

  return (
    <div className="flex h-[28rem] w-full items-end justify-center">
      <div className="relative flex w-32 flex-col-reverse items-center gap-1 rounded-[2rem] bg-amber-50 p-3 shadow-inner">
        {levels.map((filled, index) => (
          <motion.div
            key={index}
            initial={{ scaleY: 0.2, opacity: 0.4 }}
            animate={{ scaleY: 1, opacity: 1 }}
            transition={{ duration: 0.18 }}
            className={[
              "relative w-full overflow-hidden rounded-xl border transition",
              filled
                ? "border-amber-300 bg-amber-200"
                : "border-zinc-200 bg-white/90",
            ].join(" ")}
            style={{ height: 12 + (index % 3) * 4 }}
          >
            {filled && (
              <>
                <div className="absolute left-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-amber-400/80" />
                <div className="absolute left-1/3 top-1/2 h-1.5 w-1.5 rounded-full bg-amber-400/80" />
                <div className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-amber-400/80" />
                <div className="absolute bottom-1.5 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full bg-amber-400/80" />
              </>
            )}
          </motion.div>
        ))}

        <motion.div
          animate={{ y: [0, -2, 0] }}
          transition={{ repeat: Infinity, duration: 1.8 }}
          className="absolute -top-5 right-2 text-2xl"
        >
          🐝
        </motion.div>
      </div>
    </div>
  );
}

function TargetHoneycomb({ product }: { product: number }) {
  return (
    <div className="flex justify-center">
      <div className="relative flex h-44 w-44 items-center justify-center">
        <div className="absolute inset-0 rounded-[2rem] bg-amber-200/60 blur-xl" />
        <div
          className="relative flex h-40 w-40 items-center justify-center border border-amber-300 bg-amber-100 shadow-sm"
          style={{
            clipPath:
              "polygon(25% 6.7%, 75% 6.7%, 100% 50%, 75% 93.3%, 25% 93.3%, 0% 50%)",
          }}
        >
          <div className="text-center">
            <p className="text-[10px] uppercase tracking-[0.2em] text-zinc-500">
              Target
            </p>
            <p className="mt-2 text-6xl font-bold leading-none text-zinc-800">
              {product}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function NumberPadButton({
  value,
  selected,
  disabled,
  onClick,
}: {
  value: number;
  selected: boolean;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <motion.button
      whileTap={{ scale: disabled ? 1 : 0.96 }}
      whileHover={{ scale: disabled ? 1 : 1.02 }}
      disabled={disabled}
      onClick={onClick}
      className={[
        "flex h-16 w-16 items-center justify-center rounded-[1.35rem] border text-lg font-semibold transition shadow-sm",
        selected
          ? "border-zinc-500 bg-amber-200 text-zinc-800"
          : "border-zinc-200 bg-white text-zinc-700",
        disabled ? "cursor-not-allowed opacity-60" : "",
      ].join(" ")}
    >
      {value}
    </motion.button>
  );
}

function StatCard({
  label,
  value,
  subtext,
}: {
  label: string;
  value: React.ReactNode;
  subtext?: string;
}) {
  return (
    <div className="rounded-3xl bg-white p-5 shadow-sm">
      <p className="text-sm text-zinc-500">{label}</p>
      <div className="mt-2 text-4xl font-bold text-zinc-800">{value}</div>
      {subtext ? <p className="mt-2 text-xs text-zinc-500">{subtext}</p> : null}
    </div>
  );
}

export default function BuzzTowerPage() {
  const [leftFactor, setLeftFactor] = useState<number>(1);
  const [rightFactor, setRightFactor] = useState<number>(1);
  const [targetProduct, setTargetProduct] = useState<number>(2);
  const [previousProduct, setPreviousProduct] = useState<number | null>(null);

  const [gameStarted, setGameStarted] = useState(false);
  const [gameFinished, setGameFinished] = useState(false);
  const [feedback, setFeedback] = useState<AttemptState>("idle");
  const [disablePads, setDisablePads] = useState(false);

  const [correctCount, setCorrectCount] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [startTimeMs, setStartTimeMs] = useState<number | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [bestTimeMs, setBestTimeMs] = useState<number | null>(null);

  useEffect(() => {
    const saved =
      typeof window !== "undefined"
        ? window.localStorage.getItem("buzz-tower-best-time-ms")
        : null;

    if (saved) {
      setBestTimeMs(Number(saved));
    }
  }, []);

  useEffect(() => {
    if (!gameStarted || gameFinished || startTimeMs === null) return;

    const timer = window.setInterval(() => {
      setElapsedMs(Date.now() - startTimeMs);
    }, 100);

    return () => window.clearInterval(timer);
  }, [gameStarted, gameFinished, startTimeMs]);

  const accuracy =
    attempts > 0 ? Math.max(0, Math.round((correctCount / attempts) * 100)) : 100;

  const beginGame = () => {
    const startingLeft = 1;
    const startingRight = 1;
    const firstTarget = generateTargetProduct(startingLeft, startingRight, null);

    setLeftFactor(startingLeft);
    setRightFactor(startingRight);
    setTargetProduct(firstTarget);
    setPreviousProduct(firstTarget);
    setGameStarted(true);
    setGameFinished(false);
    setFeedback("idle");
    setDisablePads(false);
    setCorrectCount(0);
    setAttempts(0);
    setElapsedMs(0);
    setStartTimeMs(Date.now());
  };

  const resetToHome = () => {
    setGameStarted(false);
    setGameFinished(false);
    setFeedback("idle");
    setDisablePads(false);
    setCorrectCount(0);
    setAttempts(0);
    setElapsedMs(0);
    setStartTimeMs(null);
    setLeftFactor(1);
    setRightFactor(1);
    setTargetProduct(2);
    setPreviousProduct(null);
  };

  const advanceRound = (newLeft: number, newRight: number) => {
    const next = generateTargetProduct(newLeft, newRight, previousProduct);
    setTargetProduct(next);
    setPreviousProduct(next);
    setFeedback("idle");
    setDisablePads(false);
  };

  const finishGame = (finalElapsed: number) => {
    setGameFinished(true);
    setDisablePads(true);
    setElapsedMs(finalElapsed);

    if (bestTimeMs === null || finalElapsed < bestTimeMs) {
      setBestTimeMs(finalElapsed);
      if (typeof window !== "undefined") {
        window.localStorage.setItem("buzz-tower-best-time-ms", String(finalElapsed));
      }
    }
  };

  const handlePadChoice = (side: PadSide, value: number) => {
    if (!gameStarted || gameFinished || disablePads) return;

    const isSameSelection =
      (side === "left" && value === leftFactor) ||
      (side === "right" && value === rightFactor);

    if (isSameSelection) return;

    const nextLeft = side === "left" ? value : leftFactor;
    const nextRight = side === "right" ? value : rightFactor;

    setLeftFactor(nextLeft);
    setRightFactor(nextRight);
    setAttempts((prev) => prev + 1);

    const isCorrect = nextLeft * nextRight === targetProduct;

    if (isCorrect) {
      const newCorrectCount = correctCount + 1;
      setCorrectCount(newCorrectCount);
      setFeedback("correct");
      setDisablePads(true);

      const nowElapsed = startTimeMs ? Date.now() - startTimeMs : elapsedMs;

      if (newCorrectCount >= TOTAL_QUESTIONS) {
        window.setTimeout(() => finishGame(nowElapsed), 250);
      } else {
        window.setTimeout(() => advanceRound(nextLeft, nextRight), 250);
      }
    } else {
      setCorrectCount((prev) => Math.max(0, prev - 1));
      setFeedback("incorrect");
      setDisablePads(true);

      window.setTimeout(() => {
        setFeedback("idle");
        setDisablePads(false);
      }, 350);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-100 p-4 md:p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="space-y-2 text-center">
          <h1 className="text-3xl font-bold tracking-tight text-zinc-800">Buzz Tower</h1>
          <p className="text-sm text-zinc-600">
            Change one factor to make the target product. Build the bee tower to 20 as fast as you can.
          </p>
        </div>

        {!gameStarted ? (
          <div className="mx-auto max-w-xl rounded-[2rem] bg-white p-8 text-center shadow-sm">
            <TargetHoneycomb product={targetProduct} />
            <div className="mt-5 rounded-3xl bg-amber-50 p-4 text-sm text-zinc-700">
              Best time: {bestTimeMs !== null ? formatTime(bestTimeMs) : "No time recorded yet"}
            </div>
            <button
              onClick={beginGame}
              className="mt-6 rounded-2xl bg-zinc-800 px-8 py-3 text-sm font-semibold text-white transition hover:opacity-90"
            >
              Start
            </button>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <StatCard
                  label="Progress"
                  value={`${correctCount}/${TOTAL_QUESTIONS}`}
                  subtext="The tower grows with each correct answer."
                />
                <StatCard
                  label="Time"
                  value={formatTime(elapsedMs)}
                  subtext={`Accuracy: ${accuracy}%`}
                />
              </div>

              <div className="rounded-[2rem] bg-white p-6 shadow-sm md:p-8">
                <div className="space-y-6">
                  <TargetHoneycomb product={targetProduct} />

                  <div className="grid gap-6 md:grid-cols-[1fr_auto_1fr] md:items-start">
                    <div className="space-y-2">
                      <p className="text-center text-sm font-medium text-zinc-700">Left factor pad</p>
                      <div className="space-y-2 rounded-[2rem] bg-zinc-100 p-4 shadow-inner">
                        {PAD_NUMBERS.map((row, rowIndex) => (
                          <div key={rowIndex} className="flex justify-center gap-2">
                            {row.map((value) => (
                              <NumberPadButton
                                key={`left-${value}`}
                                value={value}
                                selected={leftFactor === value}
                                disabled={disablePads || gameFinished}
                                onClick={() => handlePadChoice("left", value)}
                              />
                            ))}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="hidden h-full items-center justify-center md:flex">
                      <div className="text-4xl font-bold text-zinc-400">×</div>
                    </div>

                    <div className="space-y-2">
                      <p className="text-center text-sm font-medium text-zinc-700">Right factor pad</p>
                      <div className="space-y-2 rounded-[2rem] bg-zinc-100 p-4 shadow-inner">
                        {PAD_NUMBERS.map((row, rowIndex) => (
                          <div key={rowIndex} className="flex justify-center gap-2">
                            {row.map((value) => (
                              <NumberPadButton
                                key={`right-${value}`}
                                value={value}
                                selected={rightFactor === value}
                                disabled={disablePads || gameFinished}
                                onClick={() => handlePadChoice("right", value)}
                              />
                            ))}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex min-h-10 items-center justify-center">
                    {feedback === "correct" && (
                      <motion.div
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="rounded-full bg-amber-100 px-4 py-2 text-sm font-semibold text-zinc-800"
                      >
                        ✓ Nice — tower grows
                      </motion.div>
                    )}

                    {feedback === "incorrect" && (
                      <motion.div
                        initial={{ scale: 0.9, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="rounded-full bg-orange-100 px-4 py-2 text-sm font-semibold text-zinc-800"
                      >
                        ✗ Wrong — tower drops 1
                      </motion.div>
                    )}
                  </div>

                  <div className="flex justify-center">
                    <button
                      onClick={resetToHome}
                      className="rounded-2xl border border-zinc-300 bg-white px-5 py-2.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
                    >
                      Exit run
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="rounded-[2rem] bg-white p-6 shadow-sm">
                <div className="mb-3 text-center">
                  <p className="text-sm text-zinc-500">Bee tower</p>
                  <p className="text-xl font-semibold text-zinc-800">Build to 20</p>
                </div>
                <BeeTower height={correctCount} />
              </div>
            </div>
          </div>
        )}

        {gameFinished && (
          <div className="mx-auto max-w-2xl rounded-[2rem] bg-white p-8 text-center shadow-sm">
            <h2 className="text-2xl font-bold text-zinc-800">Tower complete</h2>
            <p className="mt-2 text-sm text-zinc-600">
              You answered {TOTAL_QUESTIONS} correctly in <span className="font-semibold">{formatTime(elapsedMs)}</span>.
            </p>
            <p className="mt-2 text-sm text-zinc-600">
              Best time: <span className="font-semibold">{bestTimeMs !== null ? formatTime(bestTimeMs) : formatTime(elapsedMs)}</span>
            </p>

            <div className="mt-5 flex justify-center gap-3">
              <button
                onClick={beginGame}
                className="rounded-2xl bg-zinc-800 px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
              >
                Play again
              </button>
              <button
                onClick={resetToHome}
                className="rounded-2xl border border-zinc-300 bg-white px-5 py-2.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
              >
                Back
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
