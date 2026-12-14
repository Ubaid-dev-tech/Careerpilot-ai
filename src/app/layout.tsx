import type { Metadata } from 'next';
import './globals.css';
import Providers from '@/components/Providers';

export const metadata: Metadata = {
  title: 'CareerPilot AI — Evidence-Based CV Analysis & Pakistani Job Matching',
  description:
    'Upload your CV to receive a transparent ATS-readiness breakdown, line-by-line evidence of weak phrasing, and verified job matches across Lahore, Islamabad, and Karachi.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Inter:wght@300;400;500;600;700&family=Source+Code+Pro:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block"
          rel="stylesheet"
        />
      </head>
      <body className="bg-bg text-text-primary font-body antialiased overflow-x-hidden selection:bg-[#89AACC]/25 selection:text-text-primary">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
