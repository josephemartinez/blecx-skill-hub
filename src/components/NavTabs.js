'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const tabs = [
  { href: '/finder', label: 'Skill Finder' },
  { href: '/import', label: 'Importar' },
  { href: '/my-skills', label: 'Mis Skills' }
];

export default function NavTabs() {
  const pathname = usePathname();
  return (
    <header className="border-b border-gray-800 bg-gray-900">
      <div className="max-w-5xl mx-auto px-4 flex items-center justify-between h-14">
        <span className="text-lg font-bold text-cyan-400">Blecx Skill Hub</span>
        <nav className="flex gap-1">
          {tabs.map(tab => {
            const active = pathname.startsWith(tab.href);
            return (
              <Link key={tab.href} href={tab.href}
                className={`px-4 py-2 rounded-lg text-sm transition-colors ${active ? 'bg-gray-700 text-white' : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800'}`}>
                {tab.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
