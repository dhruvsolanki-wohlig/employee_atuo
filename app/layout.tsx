import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Wohlig Workforce Automation',
  description:
    'Automated workforce reporting pipeline — Excel upload, AI-powered schema mapping, branded PDF reports, and scheduled email delivery.',
  keywords: 'workforce, automation, report, HR, analytics, Wohlig',
  robots: 'noindex, nofollow',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/wohlig-logo.png" type="image/png" />
      </head>
      <body>{children}</body>
    </html>
  );
}
