import './globals.css';

export const metadata = {
  title: 'Monarch FollowUp Assistant — Freelancers ke liye AI tool',
  description: 'Roz 20 asli business contacts, AI WhatsApp messages, follow-up aur payment tracker. 1 month free trial. Made by Monarch Media.',
  icons: { icon: '/monarch-logo.svg' },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#fff8ec',
};

export default function RootLayout({ children }) {
  return (
    <html lang="hi">
      <body>{children}</body>
    </html>
  );
}
