import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEMO_USERS } from '../data/ecosystemSeed';
import {
  apiFetchWorkspaceBootstrap,
  getActiveDemoUserId,
  setActiveDemoUserId,
} from '../lib/ecosystemApi';
import type { EcosystemUser, UserRole, WorkspaceBootstrapPayload } from '../types/ecosystem';

interface EcosystemContextValue {
  actor: EcosystemUser;
  availableUsers: EcosystemUser[];
  workspace: WorkspaceBootstrapPayload | null;
  workspaceLoading: boolean;
  switchDemoUser: (userId: string) => Promise<void>;
  switchDemoRole: (role: UserRole) => Promise<void>;
  refreshWorkspace: () => Promise<void>;
  unreadNotifications: number;
}

const EcosystemContext = createContext<EcosystemContextValue | null>(null);

export function EcosystemProvider({ children }: { children: React.ReactNode }) {
  const [actorId, setActorId] = useState<string>(() => getActiveDemoUserId());
  const [workspace, setWorkspace] = useState<WorkspaceBootstrapPayload | null>(null);
  const [workspaceLoading, setWorkspaceLoading] = useState<boolean>(false);

  const loadWorkspace = useCallback(async (targetUserId: string) => {
    setWorkspaceLoading(true);
    try {
      const data = await apiFetchWorkspaceBootstrap(targetUserId);
      setWorkspace(data);
    } catch {
      // Keep previous workspace state if transient error
    } finally {
      setWorkspaceLoading(false);
    }
  }, []);

  useEffect(() => {
    const isDashboardRoute =
      typeof window !== 'undefined' && window.location.pathname.startsWith('/dashboard');
    if (isDashboardRoute) {
      loadWorkspace(actorId);
      return;
    }
    if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(() => loadWorkspace(actorId), { timeout: 1200 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = window.setTimeout(() => loadWorkspace(actorId), 400);
    return () => window.clearTimeout(timer);
  }, [actorId, loadWorkspace]);

  const switchDemoUser = useCallback(
    async (userId: string) => {
      setActiveDemoUserId(userId);
      setActorId(userId);
      await loadWorkspace(userId);
    },
    [loadWorkspace]
  );

  const switchDemoRole = useCallback(
    async (role: UserRole) => {
      const list = workspace?.availableDemoUsers ?? DEMO_USERS;
      const match = list.find((u) => u.role === role) ?? DEMO_USERS[0];
      await switchDemoUser(match.id);
    },
    [workspace, switchDemoUser]
  );

  const refreshWorkspace = useCallback(async () => {
    await loadWorkspace(actorId);
  }, [actorId, loadWorkspace]);

  const availableUsers = workspace?.availableDemoUsers ?? DEMO_USERS;
  const actor =
    workspace?.actor ?? availableUsers.find((u) => u.id === actorId) ?? DEMO_USERS[0];

  const unreadNotifications =
    workspace?.notifications?.filter((n) => !n.read).length ?? 0;

  return (
    <EcosystemContext.Provider
      value={{
        actor,
        availableUsers,
        workspace,
        workspaceLoading,
        switchDemoUser,
        switchDemoRole,
        refreshWorkspace,
        unreadNotifications,
      }}
    >
      {children}
    </EcosystemContext.Provider>
  );
}

export function useEcosystem() {
  const ctx = useContext(EcosystemContext);
  if (!ctx) {
    throw new Error('useEcosystem must be used inside EcosystemProvider');
  }
  return ctx;
}
