'use client';

import { ThemeProvider as NextThemesProvider, useTheme } from 'next-themes';
import { MotionConfig } from 'motion/react';
import { Toaster } from 'sonner';
import { useEffect } from 'react';
import { useAppStore } from '@/store/appStore';

interface AppProvidersProps {
  children: React.ReactNode;
  nonce?: string;
}

function ThemeAwareToaster() {
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme === 'dark' ? 'dark' : 'light';

  return (
    <Toaster
      theme={theme}
      richColors
      position="bottom-left"
      offset={24}
      mobileOffset={16}
      toastOptions={{
        style: {
          fontFamily: 'var(--font-sans)',
          borderRadius: '14px',
        },
      }}
    />
  );
}

export function AppProviders({ children, nonce }: AppProvidersProps) {
  const hydrateKeyFromVault = useAppStore((s) => s.hydrateKeyFromVault);

  useEffect(() => {
    void hydrateKeyFromVault();
  }, [hydrateKeyFromVault]);

  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      nonce={nonce}
    >
      <MotionConfig reducedMotion="user">
        {children}
        <ThemeAwareToaster />
      </MotionConfig>
    </NextThemesProvider>
  );
}
