'use client';

import dynamic from 'next/dynamic';

const KeyConnectModal = dynamic(
  () => import('@/components/auth/KeyConnectModal').then((m) => m.KeyConnectModal),
  { ssr: false }
);

const RecipeModal = dynamic(
  () => import('@/components/landing/RecipeModal').then((m) => m.RecipeModal),
  { ssr: false }
);

const AgentWidget = dynamic(
  () => import('@/components/agent/AgentWidget').then((m) => m.AgentWidget),
  { ssr: false }
);

export function ClientOverlays() {
  return (
    <>
      <KeyConnectModal />
      <RecipeModal />
      <AgentWidget />
    </>
  );
}
