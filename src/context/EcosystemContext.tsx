import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  apiChangePassword,
  apiClaimAdmin,
  apiFetchAuthMe,
  apiFetchWorkspaceBootstrap,
  apiLogin,
  apiLogout,
  apiRegister,
  apiUpdateProfile,
  setInMemoryAuthToken,
  type AuthMeResponse,
} from '../lib/ecosystemApi';
import type { EcosystemUser, UserRole, WorkspaceBootstrapPayload } from '../types/ecosystem';

interface EcosystemContextValue {
  actor: EcosystemUser | null;
  authLoading: boolean;
  needsAdminSetup: boolean;
  passcodeConfigured: boolean;
  setupTeamMembers: Array<{
    id: string;
    name: string;
    email: string;
    role: UserRole;
    title: string;
  }>;
  availableUsers: EcosystemUser[];
  workspace: WorkspaceBootstrapPayload | null;
  workspaceLoading: boolean;
  signIn: (payload: { email: string; password?: string; passcode?: string }) => Promise<EcosystemUser>;
  registerAccount: (payload: {
    name: string;
    email: string;
    phone: string;
    town: string;
    role: 'customer' | 'owner';
    password: string;
  }) => Promise<EcosystemUser>;
  claimAdminAccount: (payload: {
    userId: string;
    password: string;
    partnerPassword?: string;
  }) => Promise<EcosystemUser>;
  signOut: () => Promise<void>;
  updateProfile: (payload: {
    name?: string;
    phone?: string;
    town?: string;
    title?: string;
  }) => Promise<EcosystemUser>;
  changePassword: (payload: {
    currentPassword: string;
    newPassword: string;
  }) => Promise<EcosystemUser>;
  refreshWorkspace: () => Promise<void>;
  refreshAuth: () => Promise<void>;
  unreadNotifications: number;
}

const EcosystemContext = createContext<EcosystemContextValue | null>(null);

export function EcosystemProvider({ children }: { children: React.ReactNode }) {
  const [actor, setActor] = useState<EcosystemUser | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [needsAdminSetup, setNeedsAdminSetup] = useState<boolean>(false);
  const [passcodeConfigured, setPasscodeConfigured] = useState<boolean>(false);
  const [setupTeamMembers, setSetupTeamMembers] = useState<AuthMeResponse['teamMembers']>([]);
  const [workspace, setWorkspace] = useState<WorkspaceBootstrapPayload | null>(null);
  const [workspaceLoading, setWorkspaceLoading] = useState<boolean>(false);

  const loadWorkspace = useCallback(async () => {
    setWorkspaceLoading(true);
    try {
      const data = await apiFetchWorkspaceBootstrap();
      setWorkspace(data);
      setActor(data.actor);
    } catch {
      setWorkspace(null);
    } finally {
      setWorkspaceLoading(false);
    }
  }, []);

  const refreshAuth = useCallback(async () => {
    setAuthLoading(true);
    try {
      const me = await apiFetchAuthMe();
      setNeedsAdminSetup(me.needsAdminSetup);
      setPasscodeConfigured(me.passcodeConfigured);
      setSetupTeamMembers(me.teamMembers ?? []);
      if (me.authenticated && me.user) {
        setActor(me.user);
        await loadWorkspace();
      } else {
        setActor(null);
        setWorkspace(null);
      }
    } catch {
      setActor(null);
      setWorkspace(null);
    } finally {
      setAuthLoading(false);
    }
  }, [loadWorkspace]);

  useEffect(() => {
    void refreshAuth();
  }, [refreshAuth]);

  const signIn = useCallback(
    async (payload: { email: string; password?: string; passcode?: string }) => {
      const { user } = await apiLogin(payload);
      setActor(user);
      setNeedsAdminSetup(false);
      await loadWorkspace();
      return user;
    },
    [loadWorkspace]
  );

  const registerAccount = useCallback(
    async (payload: {
      name: string;
      email: string;
      phone: string;
      town: string;
      role: 'customer' | 'owner';
      password: string;
    }) => {
      const { user } = await apiRegister(payload);
      setActor(user);
      await loadWorkspace();
      return user;
    },
    [loadWorkspace]
  );

  const claimAdminAccount = useCallback(
    async (payload: { userId: string; password: string; partnerPassword?: string }) => {
      const { user } = await apiClaimAdmin(payload);
      setActor(user);
      setNeedsAdminSetup(false);
      setSetupTeamMembers([]);
      await loadWorkspace();
      return user;
    },
    [loadWorkspace]
  );

  const signOut = useCallback(async () => {
    await apiLogout();
    setInMemoryAuthToken(null);
    setActor(null);
    setWorkspace(null);
    await refreshAuth();
  }, [refreshAuth]);

  const updateProfile = useCallback(
    async (payload: { name?: string; phone?: string; town?: string; title?: string }) => {
      const updated = await apiUpdateProfile(payload);
      setActor(updated);
      await loadWorkspace();
      return updated;
    },
    [loadWorkspace]
  );

  const changePassword = useCallback(
    async (payload: { currentPassword: string; newPassword: string }) => {
      const { user } = await apiChangePassword(payload);
      setActor(user);
      await loadWorkspace();
      return user;
    },
    [loadWorkspace]
  );

  const refreshWorkspace = useCallback(async () => {
    if (!actor) return;
    await loadWorkspace();
  }, [actor, loadWorkspace]);

  const availableUsers = workspace?.availableDemoUsers ?? (actor ? [actor] : []);
  const unreadNotifications =
    workspace?.notifications?.filter((n) => !n.read).length ?? 0;

  return (
    <EcosystemContext.Provider
      value={{
        actor,
        authLoading,
        needsAdminSetup,
        passcodeConfigured,
        setupTeamMembers: setupTeamMembers ?? [],
        availableUsers,
        workspace,
        workspaceLoading,
        signIn,
        registerAccount,
        claimAdminAccount,
        signOut,
        updateProfile,
        changePassword,
        refreshWorkspace,
        refreshAuth,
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
