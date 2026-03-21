"use client";

import { useState } from "react";

/**
 * FAQ Template Schema for AI Generation
 * 
 * @example
 * {
 *   title: "Frequently Asked Questions",
 *   subtitle: "Everything you need to know",
 *   items: [
 *     { question: "How does it work?", answer: "Simple! Just sign up and..." },
 *     { question: "Can I cancel anytime?", answer: "Yes, you can cancel..." }
 *   ],
 *   columns: 1
 * }
 */
export interface FAQItem {
  question: string;
  answer: string;
}

export interface FAQSchema {
  title?: string;
  subtitle?: string;
  items: FAQItem[];
  columns?: 1 | 2;
  accentColor?: string;
}

interface FAQProps extends FAQSchema {}

export function FAQ({
  title = "Frequently Asked Questions",
  subtitle,
  items,
  columns = 1,
  accentColor = "#00d4ff",
}: FAQProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const toggleItem = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <section className="relative py-24 bg-[#0a0a0a] overflow-hidden">
      {/* Background effects */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_bottom,rgba(0,212,255,0.03),transparent_50%)]" />

      <div className="relative max-w-4xl mx-auto px-6">
        {/* Header */}
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-4 tracking-tight">
            {title}
          </h2>
          {subtitle && (
            <p className="text-zinc-400 text-lg">
              {subtitle}
            </p>
          )}
        </div>

        {/* FAQ items */}
        <div className={`grid gap-4 ${columns === 2 ? "md:grid-cols-2" : ""}`}>
          {items.map((item, index) => (
            <div
              key={index}
              className="bg-zinc-900/50 border border-zinc-800 rounded-xl overflow-hidden transition-all duration-300"
              style={openIndex === index ? { borderColor: accentColor } : {}}
            >
              {/* Question */}
              <button
                onClick={() => toggleItem(index)}
                className="w-full flex items-center justify-between p-6 text-left"
              >
                <span className="font-medium text-white pr-4">{item.question}</span>
                <span
                  className="shrink-0 w-6 h-6 rounded-full flex items-center justify-center transition-transform duration-300"
                  style={{
                    backgroundColor: openIndex === index ? accentColor : "#27272a",
                    transform: openIndex === index ? "rotate(45deg)" : "rotate(0deg)",
                  }}
                >
                  <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                </span>
              </button>

              {/* Answer */}
              <div
                className={`overflow-hidden transition-all duration-300 ${
                  openIndex === index ? "max-h-96" : "max-h-0"
                }`}
              >
                <div className="px-6 pb-6 text-zinc-400">
                  {item.answer}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default FAQ;