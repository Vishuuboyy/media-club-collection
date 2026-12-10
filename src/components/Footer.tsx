import { Link } from 'react-router-dom';
import { BrandLogo } from './BrandLogo.tsx';

export function Footer() {
  return (
    <footer className="relative bg-gradient-to-b from-[#2A0409]/85 via-[#1C0205]/95 to-[#120103] backdrop-blur-2xl border-t border-[#FFF6F7]/14 shadow-[0_-24px_60px_-14px_rgba(8,0,2,0.85),inset_0_1px_0_rgba(255,228,232,0.16)]">
      <div className="max-w-6xl mx-auto px-5 sm:px-8 pt-14 pb-10">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-10 pb-12">
          <div className="col-span-2 sm:col-span-1 space-y-3">
            <Link
              to="/"
              aria-label="MEDIA CLUB Collection Home"
              className="inline-flex items-center gap-2.5 text-[#FFF6F7]"
            >
              <BrandLogo size="md" variant="white-on-black" />
            </Link>
            <p className="text-[11px] font-mono tracking-[0.18em] uppercase text-[#FF5E67]">
              MEDIA CLUB Collection
            </p>
            <p className="text-xs text-[#DFB4BA] leading-relaxed max-w-[22ch]">
              Campus cinema, editorial photography, posters, and internal production archive.
            </p>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold text-[#FFF6F7]">Explore</p>
            <ul className="space-y-2 text-xs text-[#DFB4BA]">
              <li>
                <Link to="/works" className="hover:text-white transition-colors">
                  All Works
                </Link>
              </li>
              <li>
                <Link to="/events" className="hover:text-white transition-colors">
                  Event Editions
                </Link>
              </li>
              <li>
                <Link to="/team" className="hover:text-white transition-colors">
                  Meet the Collective
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold text-[#FFF6F7]">Club Hub</p>
            <ul className="space-y-2 text-xs text-[#DFB4BA]">
              <li>
                <Link to="/submit" className="hover:text-white transition-colors">
                  Submit Work
                </Link>
              </li>
              <li>
                <Link to="/vault" className="hover:text-white transition-colors">
                  Club Asset Vault
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:text-white transition-colors">
                  Admin Moderation
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-semibold text-[#FFF6F7]">Featured Events</p>
            <ul className="space-y-2 text-xs text-[#DFB4BA]">
              <li>
                <Link to="/events/techfest-2026" className="hover:text-white transition-colors">
                  TechFest 2026
                </Link>
              </li>
              <li>
                <Link to="/events/qiskit-fall-fest" className="hover:text-white transition-colors">
                  Qiskit Fall Fest
                </Link>
              </li>
              <li>
                <Link to="/events/pulse-cultural-night" className="hover:text-white transition-colors">
                  Pulse Cultural Night
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 border-t border-[#FFF6F7]/12 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#DFB4BA]">
          <p>Copyright © {new Date().getFullYear()} MEDIA CLUB Collection. All rights reserved.</p>
          <p className="font-mono tabular-nums">Velvet Crimson · 3D Glass Edition</p>
        </div>
      </div>
    </footer>
  );
}
