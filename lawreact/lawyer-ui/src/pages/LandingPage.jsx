import React from "react";
import { Link } from "react-router-dom";
import { useTenantBranding } from "../hooks/useTenantBranding";

const SERVICES = [
  { icon: "⚖️", title: "Civil Litigation", desc: "Representation and strategy for civil disputes, from filing through trial and appeal." },
  { icon: "🏢", title: "Corporate Law", desc: "Contracts, compliance, and counsel for businesses of every size." },
  { icon: "🏠", title: "Property Disputes", desc: "Title, tenancy, and property litigation handled end to end." },
  { icon: "👪", title: "Family Law", desc: "Sensitive, thorough handling of family and matrimonial matters." },
];

export default function LandingPage() {
  const { firmName, logoUrl } = useTenantBranding();
  return (
    <div className="min-h-screen bg-white text-gray-900 font-sans">
      {/* Utility bar */}
      <div className="hidden sm:flex items-center justify-between px-8 py-2 text-xs bg-gray-50 border-b border-gray-100 text-gray-500">
        <div className="flex items-center gap-6">
          <span>✉️ contact@matterly.law</span>
          <span>📍 88 Broklyn Golden Street, New York</span>
        </div>
        <div className="flex items-center gap-4">
          <a href="#" className="hover:text-purple-700">Help</a>
          <span>/</span>
          <a href="#contact" className="hover:text-purple-700">Support</a>
          <span>/</span>
          <a href="#contact" className="hover:text-purple-700">Contact</a>
        </div>
      </div>

      {/* Main nav */}
      <header className="flex items-center justify-between px-8 py-4 border-b border-gray-100">
        <div className="flex items-center gap-2 text-xl font-bold text-purple-900">
          {logoUrl ? <img src={logoUrl} alt={firmName} className="h-8 w-8 object-contain" /> : <span>⚖️</span>} {firmName}
        </div>
        <nav className="hidden md:flex items-center gap-8 text-sm font-semibold text-gray-700">
          <a href="#home" className="hover:text-purple-700">Home</a>
          <a href="#services" className="hover:text-purple-700">Practice Areas</a>
          <a href="#about" className="hover:text-purple-700">About</a>
          <a href="#contact" className="hover:text-purple-700">Contact</a>
        </nav>
        <div className="flex items-center gap-4">
          <span className="hidden sm:block text-sm font-semibold text-gray-700">📞 +1 (800) 555-0199</span>
          <Link to="/login" className="px-5 py-2 text-sm font-bold text-white bg-purple-700 hover:bg-purple-800 rounded-lg transition-colors">
            Sign In
          </Link>
        </div>
      </header>

      {/* Hero */}
      <section id="home" className="relative bg-purple-950 text-white overflow-hidden">
        <div className="max-w-3xl mx-auto px-8 py-28 relative z-10">
          <div className="flex items-center gap-2 text-amber-400 text-sm font-bold mb-4">
            <span>★★★★★</span>
            <span className="text-gray-300 font-semibold tracking-wide uppercase text-xs">Trusted by 500+ clients</span>
          </div>
          <h1 className="text-5xl font-bold leading-tight mb-6">
            Your Legal <span className="text-amber-400">Success</span> is Our Mission
          </h1>
          <p className="text-gray-300 text-lg mb-8 max-w-xl">
            Trusted for over 20 years, {firmName} delivers award-winning legal services with integrity, professionalism, and proven results.
          </p>
          <div className="flex gap-4">
            <a href="#contact" className="px-6 py-3 text-sm font-bold bg-amber-500 hover:bg-amber-600 text-purple-950 rounded-lg transition-colors">
              Book a Consultation
            </a>
            <a href="#services" className="px-6 py-3 text-sm font-bold border border-white/40 hover:bg-white/10 rounded-lg transition-colors">
              Our Services
            </a>
          </div>
        </div>
      </section>

      {/* Services */}
      <section id="services" className="max-w-6xl mx-auto px-8 py-20">
        <div className="text-center mb-12">
          <p className="text-purple-700 font-bold text-xs uppercase tracking-wider mb-2">What We Do</p>
          <h2 className="text-3xl font-bold text-gray-900">Practice Areas</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {SERVICES.map((s) => (
            <div key={s.title} className="p-6 border border-gray-100 rounded-xl hover:shadow-lg transition-shadow">
              <div className="text-3xl mb-3">{s.icon}</div>
              <h3 className="font-bold text-gray-900 mb-2">{s.title}</h3>
              <p className="text-sm text-gray-500">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* About */}
      <section id="about" className="bg-gray-50 py-20">
        <div className="max-w-4xl mx-auto px-8 text-center">
          <p className="text-purple-700 font-bold text-xs uppercase tracking-wider mb-2">About Us</p>
          <h2 className="text-3xl font-bold text-gray-900 mb-6">Two Decades of Trusted Counsel</h2>
          <p className="text-gray-600 leading-relaxed">
            {firmName} has represented individuals, families, and businesses across a wide range of legal
            matters for over 20 years. Our team combines deep courtroom experience with a client-first
            approach, keeping you informed and prepared at every stage of your matter.
          </p>
        </div>
      </section>

      {/* Contact / CTA */}
      <section id="contact" className="max-w-4xl mx-auto px-8 py-20 text-center">
        <h2 className="text-3xl font-bold text-gray-900 mb-4">Ready to discuss your matter?</h2>
        <p className="text-gray-500 mb-8">Reach out for a consultation, or sign in if you're already a client of the firm.</p>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <a href="mailto:contact@matterly.law" className="px-6 py-3 text-sm font-bold bg-purple-700 hover:bg-purple-800 text-white rounded-lg transition-colors">
            ✉️ contact@matterly.law
          </a>
          <Link to="/login" className="px-6 py-3 text-sm font-bold border border-purple-200 text-purple-700 hover:bg-purple-50 rounded-lg transition-colors">
            Sign In to Client Portal
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-100 py-8">
        <div className="max-w-6xl mx-auto px-8 flex flex-wrap items-center justify-between gap-4 text-xs text-gray-400">
          <span>© {new Date().getFullYear()} {firmName}. All rights reserved.</span>
          <div className="flex items-center gap-4">
            <a href="#home" className="hover:text-purple-700">Home</a>
            <a href="#services" className="hover:text-purple-700">Practice Areas</a>
            <a href="#contact" className="hover:text-purple-700">Contact</a>
            <Link to="/login" className="hover:text-purple-700">Sign In</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
