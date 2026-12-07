"use client";

import { motion, useAnimation } from "motion/react";
import type React from "react";
import { useEffect, useRef, useState } from "react";

import "./content-scan.css";

interface ContentScannerProps {
  content: string;
  highlightWords: string[];
  scanDuration?: number;
  reverseDuration?: number;
}

function startProbabilityTicker(
  mode: "up" | "down",
  scanDuration: number,
  reverseDuration: number,
  contentLength: number,
  highlightCount: number,
  setAiProbability: React.Dispatch<React.SetStateAction<number>>,
) {
  const max = Math.floor(contentLength / Math.max(highlightCount, 1));
  const tickMs = mode === "up" ? (scanDuration * 1000) / 55 : (reverseDuration * 1000) / 40;
  const id = setInterval(() => {
    setAiProbability((prev) => (mode === "up" ? Math.min(prev + 1, max) : Math.max(prev - 1, 0)));
  }, tickMs);
  return () => clearInterval(id);
}

const ContentScanner: React.FC<ContentScannerProps> = ({
  content,
  highlightWords,
  scanDuration = 3,
  reverseDuration = 1,
}) => {
  const [scanning, setScanning] = useState(false);
  const [aiProbability, setAiProbability] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const scannerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const scannerAnimation = useAnimation();
  const [highlightedWords, setHighlightedWords] = useState<string[]>([]);

  const startScanning = async () => {
    if (scanning || !containerRef.current) return;

    setScanning(true);
    setAiProbability(0);
    setHighlightedWords([]);

    const containerWidth = containerRef.current.offsetWidth - 110;
    const stopForward = startProbabilityTicker(
      "up",
      scanDuration,
      reverseDuration,
      content.length,
      highlightWords.length,
      setAiProbability,
    );

    await scannerAnimation.start({
      x: containerWidth,
      transition: { duration: scanDuration, ease: "linear" },
    });
    stopForward();

    await new Promise((resolve) => setTimeout(resolve, 200));

    const stopReverse = startProbabilityTicker(
      "down",
      scanDuration,
      reverseDuration,
      content.length,
      highlightWords.length,
      setAiProbability,
    );

    await scannerAnimation.start({
      x: "-87%",
      transition: { duration: reverseDuration, ease: "linear" },
    });
    stopReverse();

    setScanning(false);
    setHighlightedWords([]);
  };

  useEffect(() => {
    if (scanning && scannerRef.current && contentRef.current) {
      const updateHighlightedWords = () => {
        const scannerRect = scannerRef.current!.getBoundingClientRect();
        const contentRect = contentRef.current!.getBoundingClientRect();
        const scannerRightEdge = scannerRect.right - contentRect.left;

        const newHighlightedWords = highlightWords.filter((phrase) => {
          const phraseElements = contentRef.current!.querySelectorAll(`[data-phrase="${phrase}"]`);
          return Array.from(phraseElements).some((element) => {
            const elementRect = element.getBoundingClientRect();
            const elementRightEdge = elementRect.right - contentRect.left;
            return elementRightEdge <= scannerRightEdge;
          });
        });

        setHighlightedWords(newHighlightedWords);
      };

      const animationFrame = requestAnimationFrame(function animate() {
        updateHighlightedWords();
        if (scanning) {
          requestAnimationFrame(animate);
        }
      });

      return () => cancelAnimationFrame(animationFrame);
    }
  }, [scanning, highlightWords]);

  const highlightText = (text: string) => {
    let result = text;
    highlightWords.forEach((phrase) => {
      const regex = new RegExp(`(${phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi");
      result = result.replace(
        regex,
        (match) =>
          `<span class="highlight ${highlightedWords.includes(phrase) ? "active" : ""}" data-phrase="${phrase}">${match}</span>`,
      );
    });
    return result;
  };

  const renderAiProbability = (probability: number) => {
    const digits = probability.toString().padStart(2, "0").split("").map(Number);

    const digitVariants = {
      initial: { y: 0 },
      animate: {
        y: [0, -30, 0],
        transition: {
          repeat: Infinity,
          repeatType: "loop" as const,
          duration: 1.5,
          ease: "easeInOut" as const,
        },
      },
    };

    return (
      <div className="inline-flex items-center">
        <div className="inline-flex h-8 overflow-hidden">
          {digits.map((digit, index) => (
            <motion.div
              key={`${index}-${digit}`}
              variants={digitVariants}
              initial="initial"
              animate="animate"
              className="inline-flex h-8 w-6 flex-col items-center justify-center"
            >
              {[digit, (digit + 1) % 10, (digit + 2) % 10].map((n, i) => (
                <span
                  key={i}
                  className="font-semibold tabular-nums leading-8 text-purple-900 dark:text-purple-300"
                >
                  {n}
                </span>
              ))}
            </motion.div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="relative mx-auto w-full max-w-2xl rounded-xl border bg-card p-6 text-card-foreground shadow-sm">
      <div className="flex flex-col gap-2 pb-6 text-center">
        <p className="text-[22px] font-semibold tracking-tight">Free AI Content Detector</p>
        <p className="text-[15px] text-muted-foreground">
          Brand new content in seconds. Remove any form of plagiarism
        </p>
      </div>

      <motion.div
        ref={containerRef}
        className="relative overflow-hidden rounded-lg border bg-card p-4 shadow-sm"
        style={{ minHeight: "120px" }}
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
      >
        <div
          ref={contentRef}
          className="relative text-[15px] text-muted-foreground"
          dangerouslySetInnerHTML={{ __html: highlightText(content) }}
        />
        <motion.div
          ref={scannerRef}
          className="pointer-events-none absolute -top-5 left-0 h-[calc(100%+40px)]"
          initial={{ x: "-87%" }}
          animate={scannerAnimation}
        >
          <div className="flex h-full flex-row-reverse">
            <div className="h-full w-1.5 bg-[#887FF2]" />
            <div className="h-full w-24 bg-custom-gradient" />
          </div>
        </motion.div>
      </motion.div>

      <div>
        <div className="flex justify-center">
          <button
            type="button"
            onClick={startScanning}
            className="mt-6 h-12 rounded-full bg-[#887FF2] px-6 text-sm font-semibold text-white"
            disabled={scanning}
          >
            {scanning ? "Scanning..." : "Start Scan"}
          </button>
        </div>
        <div className="relative mt-3 overflow-hidden text-center text-[15px] text-foreground">
          <div className="flex items-center justify-center">
            {aiProbability > 0 && renderAiProbability(Math.floor(aiProbability))}
            <span className="ml-1 font-semibold text-purple-900 dark:text-purple-300">%</span>
            <span className="ml-1 text-muted-foreground">AI Content Probability</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContentScanner;
