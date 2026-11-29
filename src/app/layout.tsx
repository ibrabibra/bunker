import type { Metadata } from 'next';
import { MotionProvider } from '@/components/MotionProvider';
import './globals.css';

export const metadata: Metadata = {
  title: 'Бункер Онлайн — Социальная игра на выживание',
  description:
    'Социальная игра на выживание и дебаты со встроенным голосовым чатом',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru">
      <body className="min-h-screen bg-bunker-bg font-sans text-slate-900 antialiased selection:bg-amber-200 selection:text-amber-950">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
