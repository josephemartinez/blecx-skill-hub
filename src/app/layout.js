import './globals.css';

export const metadata = {
  title: 'Blecx Skill Hub',
  description: 'Search, import, and organize Claude Code skills'
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body className="bg-gray-950 text-gray-100 min-h-screen">
        {children}
      </body>
    </html>
  );
}
