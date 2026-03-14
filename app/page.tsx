import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen bg-[#0a0a0a] relative overflow-hidden">
      {/* Background grid pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(0,212,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(0,212,255,0.03)_1px,transparent_1px)] bg-[size:64px_64px]" />
      
      {/* Gradient orbs for depth */}
      <div className="absolute top-1/3 left-1/3 w-[500px] h-[500px] bg-[#00d4ff]/10 rounded-full blur-[150px] pointer-events-none" />
      <div className="absolute bottom-1/3 right-1/3 w-[400px] h-[400px] bg-[#00ffea]/5 rounded-full blur-[128px] pointer-events-none" />

      {/* Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 sm:py-32">
        <div className="flex flex-col items-center text-center">
          {/* Status indicator */}
          <div className="flex items-center gap-3 mb-8">
            <div className="w-2 h-2 rounded-full bg-[#00d4ff] shadow-[0_0_10px_#00d4ff] animate-pulse" />
            <span className="text-xs font-mono text-zinc-500 tracking-widest uppercase">
              Platform Online
            </span>
          </div>

          {/* Main heading */}
          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight mb-6">
            <span className="text-white">Agent</span>
            <span className="text-[#00d4ff]">CEO</span>
          </h1>

          {/* Subtitle */}
          <p className="text-xl sm:text-2xl text-zinc-400 max-w-2xl mb-12 leading-relaxed">
            Orchestrate AI agents with precision. 
            <span className="text-white"> Build</span>, 
            <span className="text-white"> deploy</span>, and 
            <span className="text-white"> scale</span> your autonomous workforce.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row gap-4">
            <Link
              href="/dashboard"
              className="group relative px-8 py-4 bg-[#00d4ff] text-[#0a0a0a] font-semibold rounded-lg overflow-hidden transition-all duration-300 hover:shadow-[0_0_30px_rgba(0,212,255,0.5)]"
            >
              <span className="relative z-10">Launch Dashboard</span>
              <div className="absolute inset-0 bg-[#00ffea] transform translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
            </Link>
            <Link
              href="/pricing"
              className="px-8 py-4 border border-[#1a1a1a] text-white font-semibold rounded-lg hover:border-[#00d4ff]/50 hover:bg-[#00d4ff]/5 transition-all duration-300"
            >
              View Pricing
            </Link>
          </div>

          {/* Feature highlights */}
          <div className="mt-20 grid grid-cols-1 sm:grid-cols-3 gap-8 w-full max-w-3xl">
            <div className="text-center">
              <div className="text-3xl font-bold text-[#00d4ff] mb-2">∞</div>
              <div className="text-sm text-zinc-500 font-mono tracking-wider uppercase">Scalable</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-[#00d4ff] mb-2">&lt;1ms</div>
              <div className="text-sm text-zinc-500 font-mono tracking-wider uppercase">Response</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-[#00d4ff] mb-2">24/7</div>
              <div className="text-sm text-zinc-500 font-mono tracking-wider uppercase">Uptime</div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom gradient fade */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-[#0a0a0a] to-transparent pointer-events-none" />
    </main>
  );
}