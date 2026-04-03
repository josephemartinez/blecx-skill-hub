import './globals.css';
import NavTabs from '../components/NavTabs.js';

export const metadata = {
  title: 'Blecx Skill Hub',
  description: 'Search, import, and organize Claude Code skills'
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body className="bg-gray-950 text-gray-100 min-h-screen flex flex-col">
        <NavTabs />
        <main className="flex-1 max-w-5xl mx-auto w-full px-4 py-6">
          {children}
        </main>
      </body>
    </html>
  );
}
