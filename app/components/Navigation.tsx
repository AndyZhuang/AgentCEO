"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/pricing", label: "Pricing" },
];

export default function Navigation() {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-50 bg-[#0a0a0a]/95 backdrop-blur-md border-b border-[#1a1a1a]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo - Asymmetric placement */}
            <Link
              href="/"
              className="group flex items-center gap-2 relative"
            >
              <div className="relative">
                <span className="font-mono text-xl font-bold tracking-tighter text-[#00d4ff] group-hover:text-[#00ffea] transition-colors duration-300">
                  Agent
                </span>
                <span className="font-mono text-xl font-bold tracking-tighter text-white group-hover:text-[#00d4ff] transition-colors duration-300">
                  CEO
                </span>
                {/* Accent line */}
                <div className="absolute -bottom-1 left-0 w-0 h-[2px] bg-gradient-to-r from-[#00d4ff] to-[#00ffea] group-hover:w-full transition-all duration-500" />
              </div>
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden md:flex items-center gap-1">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`relative px-4 py-2 text-sm font-medium tracking-wide transition-all duration-300 group ${
                    pathname === link.href
                      ? "text-[#00d4ff]"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  <span className="relative z-10">{link.label}</span>
                  {/* Active indicator */}
                  {pathname === link.href && (
                    <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[#00d4ff] shadow-[0_0_10px_#00d4ff]" />
                  )}
                  {/* Hover background */}
                  <div className="absolute inset-0 bg-white/5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                </Link>
              ))}
            </div>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setIsOpen(!isOpen)}
              className="md:hidden relative w-10 h-10 flex items-center justify-center group"
              aria-label="Toggle menu"
            >
              <div className="relative w-6 h-5 flex flex-col justify-between">
                <span
                  className={`w-full h-[2px] bg-white transition-all duration-300 origin-left ${
                    isOpen ? "rotate-45 translate-x-[2px]" : ""
                  }`}
                />
                <span
                  className={`w-full h-[2px] bg-[#00d4ff] transition-all duration-300 ${
                    isOpen ? "opacity-0 translate-x-4" : ""
                  }`}
                />
                <span
                  className={`w-full h-[2px] bg-white transition-all duration-300 origin-left ${
                    isOpen ? "-rotate-45 translate-x-[2px]" : ""
                  }`}
                />
              </div>
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Menu Overlay */}
      <div
        className={`fixed inset-0 z-40 md:hidden transition-all duration-500 ${
          isOpen ? "visible" : "invisible"
        }`}
      >
        {/* Backdrop */}
        <div
          className={`absolute inset-0 bg-black/80 backdrop-blur-sm transition-opacity duration-500 ${
            isOpen ? "opacity-100" : "opacity-0"
          }`}
          onClick={() => setIsOpen(false)}
        />

        {/* Slide-out Menu */}
        <div
          className={`absolute top-16 right-0 bottom-0 w-72 bg-[#0f0f0f] border-l border-[#1a1a1a] transform transition-transform duration-500 ease-out ${
            isOpen ? "translate-x-0" : "translate-x-full"
          }`}
        >
          <div className="flex flex-col p-6 pt-8">
            {/* Decorative element */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-[#00d4ff]/5 blur-3xl pointer-events-none" />

            {navLinks.map((link, index) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setIsOpen(false)}
                className={`relative py-4 px-4 text-lg font-medium tracking-wide transition-all duration-300 border-b border-[#1a1a1a]/50 group ${
                  isOpen
                    ? "opacity-100 translate-x-0"
                    : "opacity-0 translate-x-8"
                } ${
                  pathname === link.href
                    ? "text-[#00d4ff]"
                    : "text-zinc-400 hover:text-white hover:pl-6"
                }`}
                style={{
                  transitionDelay: isOpen ? `${index * 75}ms` : "0ms",
                }}
              >
                <span className="relative z-10">{link.label}</span>
                {/* Active indicator */}
                {pathname === link.href && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-[#00d4ff] shadow-[0_0_15px_#00d4ff]" />
                )}
                {/* Hover arrow */}
                <div
                  className={`absolute right-4 top-1/2 -translate-y-1/2 text-[#00d4ff] opacity-0 group-hover:opacity-100 transition-all duration-300 ${
                    pathname === link.href ? "opacity-100" : ""
                  }`}
                >
                  →
                </div>
              </Link>
            ))}

            {/* Bottom decoration */}
            <div className="mt-auto pt-8">
              <div className="h-px bg-gradient-to-r from-transparent via-[#00d4ff]/30 to-transparent" />
              <p className="mt-4 text-xs text-zinc-600 font-mono tracking-wider">
                AGENT CEO v0.1.0
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Spacer for fixed nav */}
      <div className="h-16" />
    </>
  );
}