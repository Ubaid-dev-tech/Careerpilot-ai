import type { Metadata } from 'next';
import './globals.css';
import Providers from '@/components/Providers';

export const metadata: Metadata = {
  title: 'CareerPilot AI — Evidence-Based CV Analysis & Pakistani Job Matching',
  description:
    'Upload your CV to receive a transparent ATS-readiness breakdown, line-by-line evidence of weak phrasing, and verified job matches across Pakistan.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Caveat:wght@500;600;700&family=DM+Sans:wght@400;500;600;700&family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600;700&family=Source+Code+Pro:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block"
          rel="stylesheet"
        />
      </head>
      <body className="bg-editorial-canvas text-editorial-ink font-body antialiased overflow-x-hidden selection:bg-editorial-accent/20 selection:text-editorial-ink">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
