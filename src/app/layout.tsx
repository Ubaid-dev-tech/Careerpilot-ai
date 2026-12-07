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
    <html lang="en">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700&family=Source+Code+Pro:wght@400;500;600&family=Wix+Madefor+Display:wght@600;700&display=swap"
          rel="stylesheet"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block"
          rel="stylesheet"
        />
      </head>
      <body className="bg-[#F8FAFC] text-[#0F172A] font-body antialiased overflow-x-hidden selection:bg-[#10B981]/20 selection:text-[#0F172A]">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
