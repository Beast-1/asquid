import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  KeyRound,
  Lock,
  ShieldCheck,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { useEcosystem } from '../context/EcosystemContext';
import { SeoHead } from '../components/SeoHead';

type AuthMode = 'signin' | 'register' | 'team';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    actor,
    authLoading,
    needsAdminSetup,
    passcodeConfigured,
    setupTeamMembers,
    signIn,
    registerAccount,
    claimAdminAccount,
  } = useEcosystem();

  const routeState = (location.state as {
    from?: string;
    defaultMode?: AuthMode;
    defaultRole?: 'customer' | 'owner';
  } | null) ?? null;

  const returnTo = routeState?.from || '/dashboard';

  const [mode, setMode] = useState<AuthMode>(() =>
    routeState?.defaultMode ?? (needsAdminSetup ? 'team' : 'signin')
  );
  const manualTabPickedRef = useRef(Boolean(routeState?.defaultMode));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!authLoading && needsAdminSetup && !manualTabPickedRef.current) {
      setMode('team');
    }
  }, [authLoading, needsAdminSetup]);

  // Sign In state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register state
  const [regRole, setRegRole] = useState<'customer' | 'owner'>(
    () => routeState?.defaultRole ?? 'customer'
  );
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regTown, setRegTown] = useState('Gangtok, Sikkim');
  const [regPassword, setRegPassword] = useState('');

  // Team / First-Run Claim state
  const [claimUserId, setClaimUserId] = useState('usr-admin-1');
  const [claimPassword, setClaimPassword] = useState('');
  const [claimPartnerPassword, setClaimPartnerPassword] = useState('');
  const [teamEmail, setTeamEmail] = useState('gaurav@azuresquid.in');
  const [teamSecret, setTeamSecret] = useState('');

  if (!authLoading && actor) {
    return <Navigate to={returnTo} replace />;
  }

  async function handleSignIn(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await signIn({ email: loginEmail.trim(), password: loginPassword });
      navigate(returnTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setBusy(false);
    }
  }

  async function handleRegister(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await registerAccount({
        role: regRole,
        name: regName.trim(),
        email: regEmail.trim(),
        phone: regPhone.trim(),
        town: regTown.trim(),
        password: regPassword,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create account');
    } finally {
      setBusy(false);
    }
  }

  async function handleClaimAdmin(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await claimAdminAccount({
        userId: claimUserId,
        password: claimPassword,
        partnerPassword: claimPartnerPassword.trim() || undefined,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not complete initial team setup');
    } finally {
      setBusy(false);
    }
  }

  async function handleTeamSignIn(e: FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await signIn({
        email: teamEmail.trim(),
        password: passcodeConfigured ? undefined : teamSecret,
        passcode: passcodeConfigured ? teamSecret : undefined,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid team credentials');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-[calc(100vh-72px)] bg-[#FAFAF7] py-10 px-4 sm:px-6 flex items-center justify-center">
      <SeoHead
        title="Sign In | Azure Squid Properties"
        description="Sign in to your Azure Squid Customer, Property Owner, or Operations workspace."
        canonicalPath="/login"
        noindex
      />

      <div className="w-full max-w-[980px] grid lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Brand Context Panel */}
        <section className="lg:col-span-5 bg-[#0B1A30] text-[#FAFAF7] rounded-2xl p-7 sm:p-8 flex flex-col justify-between">
          <div className="space-y-5">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#FAFAF7]/75 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Marketplace
            </Link>

            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#00D4FF]">
                Azure Squid Workspace
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight mt-2 leading-tight">
                Verified spaces &amp; managed property operations.
              </h1>
              <p className="text-sm text-[#FAFAF7]/75 mt-3 leading-relaxed">
                Sign in to access your role-scoped dashboard — track property enquiries, manage owner listings and PG beds, or run verification and CRM pipelines.
              </p>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-white/10 space-y-3 text-xs text-[#FAFAF7]/80">
            <div className="flex items-start gap-2.5">
              <UserCheck className="w-4 h-4 text-[#00D4FF] shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-white">Customers:</span> Track enquiries, upcoming site visits &amp; shortlisted stays.
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Building2 className="w-4 h-4 text-[#00D4FF] shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-white">Property Owners:</span> Submit spaces, manage PG beds &amp; confirm visit slots.
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#00D4FF] shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-white">Operations Team:</span> Protected command console with encrypted sessions.
              </div>
            </div>
          </div>
        </section>

        {/* Right Interactive Auth Form Card */}
        <section className="lg:col-span-7 bg-white border border-[#E4E6E1] rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
          <div className="space-y-6">
            {/* Mode Switcher */}
            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F3F2EC] rounded-xl border border-[#E4E6E1]">
              <button
                type="button"
                onClick={() => {
                  manualTabPickedRef.current = true;
                  setMode('signin');
                  setError('');
                }}
                className={`flex-1 min-w-[100px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'signin'
                    ? 'bg-[#0B1A30] text-white shadow-xs'
                    : 'text-[#5A687A] hover:text-[#0B1A30]'
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  manualTabPickedRef.current = true;
                  setMode('register');
                  setError('');
                }}
                className={`flex-1 min-w-[120px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'register'
                    ? 'bg-[#0B1A30] text-white shadow-xs'
                    : 'text-[#5A687A] hover:text-[#0B1A30]'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                Create Account
              </button>
              <button
                type="button"
                onClick={() => {
                  manualTabPickedRef.current = true;
                  setMode('team');
                  setError('');
                }}
                className={`flex-1 min-w-[115px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'team'
                    ? 'bg-[#0B1A30] text-white shadow-xs'
                    : 'text-[#5A687A] hover:text-[#0B1A30]'
                }`}
              >
                <KeyRound className="w-3.5 h-3.5" />
                {needsAdminSetup ? 'Team Setup' : 'Team Access'}
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs font-medium text-[#B91C1C]"
              >
                {error}
              </div>
            )}

            {authLoading ? (
              <div className="py-12 space-y-3">
                <div className="h-10 rounded-xl bg-[#F3F2EC] animate-pulse" />
                <div className="h-10 rounded-xl bg-[#F3F2EC] animate-pulse" />
                <div className="h-11 rounded-xl bg-[#F3F2EC] animate-pulse" />
              </div>
            ) : mode === 'signin' ? (
              <form onSubmit={handleSignIn} className="space-y-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#0B1A30]">
                    Sign in to your account
                  </h2>
                  <p className="text-xs text-[#5A687A] mt-1">
                    Customers and Property Owners can sign in below. First-time user? Switch to Create Account.
                  </p>
                </div>

                <div>
                  <label htmlFor="login-email" className="block text-xs font-semibold text-[#0B1A30] mb-1.5">
                    Email address
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#E4E6E1] bg-[#FAFAF7] text-sm text-[#0B1A30] focus:outline-none focus:border-[#0088FF]"
                  />
                </div>

                <div>
                  <label htmlFor="login-password" className="block text-xs font-semibold text-[#0B1A30] mb-1.5">
                    Password
                  </label>
                  <input
                    id="login-password"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#E4E6E1] bg-[#FAFAF7] text-sm text-[#0B1A30] focus:outline-none focus:border-[#0088FF]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full h-11 rounded-xl bg-[#0B1A30] hover:bg-[#1155CC] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  {busy ? 'Signing in...' : 'Sign In'}
                </button>

                {needsAdminSetup && (
                  <div className="p-3.5 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] flex items-center justify-between gap-3 text-xs text-[#1E3A8A]">
                    <span>Operations team not set up yet? Claim initial admin access.</span>
                    <button
                      type="button"
                      onClick={() => setMode('team')}
                      className="px-3 py-1.5 rounded-lg bg-[#1155CC] text-white font-semibold whitespace-nowrap cursor-pointer"
                    >
                      Setup Team
                    </button>
                  </div>
                )}
              </form>
            ) : mode === 'register' ? (
              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#0B1A30]">
                    Create your Azure Squid account
                  </h2>
                  <p className="text-xs text-[#5A687A] mt-1">
                    Choose whether you are looking for spaces or managing a property listing.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setRegRole('customer')}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      regRole === 'customer'
                        ? 'border-[#1155CC] bg-[#EFF6FF]'
                        : 'border-[#E4E6E1] bg-[#FAFAF7] hover:border-[#0088FF]'
                    }`}
                  >
                    <div className="text-xs font-semibold text-[#0B1A30]">Customer</div>
                    <div className="text-[11px] text-[#5A687A] mt-0.5">
                      Shortlist, enquire &amp; book visits
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRegRole('owner')}
                    className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                      regRole === 'owner'
                        ? 'border-[#1155CC] bg-[#EFF6FF]'
                        : 'border-[#E4E6E1] bg-[#FAFAF7] hover:border-[#0088FF]'
                    }`}
                  >
                    <div className="text-xs font-semibold text-[#0B1A30]">Property Owner</div>
                    <div className="text-[11px] text-[#5A687A] mt-0.5">
                      List stays, PGs, flats or land
                    </div>
                  </button>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="reg-name" className="block text-xs font-semibold text-[#0B1A30] mb-1">
                      Full Name
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full h-10 px-3 rounded-xl border border-[#E4E6E1] bg-[#FAFAF7] text-sm text-[#0B1A30] focus:outline-none focus:border-[#0088FF]"
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-phone" className="block text-xs font-semibold text-[#0B1A30] mb-1">
                      Phone / WhatsApp
                    </label>
                    <input
                      id="reg-phone"
                      type="tel"
                      required
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="+91 98..."
                      className="w-full h-10 px-3 rounded-xl border border-[#E4E6E1] bg-[#FAFAF7] text-sm text-[#0B1A30] focus:outline-none focus:border-[#0088FF]"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="reg-email" className="block text-xs font-semibold text-[#0B1A30] mb-1">
                      Email
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full h-10 px-3 rounded-xl border border-[#E4E6E1] bg-[#FAFAF7] text-sm text-[#0B1A30] focus:outline-none focus:border-[#0088FF]"
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-town" className="block text-xs font-semibold text-[#0B1A30] mb-1">
                      City / Town
                    </label>
                    <input
                      id="reg-town"
                      type="text"
                      required
                      value={regTown}
                      onChange={(e) => setRegTown(e.target.value)}
                      placeholder="Gangtok, Sikkim"
                      className="w-full h-10 px-3 rounded-xl border border-[#E4E6E1] bg-[#FAFAF7] text-sm text-[#0B1A30] focus:outline-none focus:border-[#0088FF]"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="reg-password" className="block text-xs font-semibold text-[#0B1A30] mb-1">
                    Password (minimum 8 characters)
                  </label>
                  <input
                    id="reg-password"
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className="w-full h-10 px-3 rounded-xl border border-[#E4E6E1] bg-[#FAFAF7] text-sm text-[#0B1A30] focus:outline-none focus:border-[#0088FF]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full h-11 rounded-xl bg-[#0B1A30] hover:bg-[#1155CC] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  {busy
                    ? 'Creating account...'
                    : `Create ${regRole === 'owner' ? 'Property Owner' : 'Customer'} Account`}
                </button>
              </form>
            ) : needsAdminSetup ? (
              <form onSubmit={handleClaimAdmin} className="space-y-4">
                <div className="p-3.5 rounded-xl bg-[#F3F2EC] border border-[#E4E6E1] space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#0B1A30]">
                    <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
                    First-Run Operations Setup
                  </div>
                  <p className="text-xs text-[#5A687A] leading-relaxed">
                    No operations password is configured yet. Set a password to claim your team desk—once saved, this setup locks permanently.
                  </p>
                </div>

                <div>
                  <label htmlFor="claim-user" className="block text-xs font-semibold text-[#0B1A30] mb-1.5">
                    Primary Operator Account
                  </label>
                  <select
                    id="claim-user"
                    value={claimUserId}
                    onChange={(e) => setClaimUserId(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-[#E4E6E1] bg-[#FAFAF7] text-sm text-[#0B1A30] focus:outline-none focus:border-[#0088FF]"
                  >
                    {(setupTeamMembers.length > 0
                      ? setupTeamMembers
                      : [
                          {
                            id: 'usr-admin-1',
                            name: 'Gaurav Timsina',
                            email: 'gaurav@azuresquid.in',
                            role: 'admin' as const,
                            title: 'Co-Lead · Supply, Verification & Revenue',
                          },
                          {
                            id: 'usr-ops-1',
                            name: 'Darpan Dahal',
                            email: 'darpan@azuresquid.in',
                            role: 'ops_manager' as const,
                            title: 'Co-Lead · Client CRM, Visits & Support',
                          },
                        ]
                    ).map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({m.email})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="claim-password" className="block text-xs font-semibold text-[#0B1A30] mb-1.5">
                    Choose Password (min 8 characters)
                  </label>
                  <input
                    id="claim-password"
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={claimPassword}
                    onChange={(e) => setClaimPassword(e.target.value)}
                    placeholder="Set your operations password"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#E4E6E1] bg-[#FAFAF7] text-sm text-[#0B1A30] focus:outline-none focus:border-[#0088FF]"
                  />
                </div>

                <div>
                  <label htmlFor="claim-partner-password" className="block text-xs font-semibold text-[#0B1A30] mb-1.5">
                    Co-Lead Password (optional)
                  </label>
                  <input
                    id="claim-partner-password"
                    type="password"
                    minLength={8}
                    autoComplete="new-password"
                    value={claimPartnerPassword}
                    onChange={(e) => setClaimPartnerPassword(e.target.value)}
                    placeholder="Optional password for the second operator"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#E4E6E1] bg-[#FAFAF7] text-sm text-[#0B1A30] focus:outline-none focus:border-[#0088FF]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full h-11 rounded-xl bg-[#0B1A30] hover:bg-[#1155CC] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  {busy ? 'Securing workspace...' : 'Claim Operations Access & Sign In'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleTeamSignIn} className="space-y-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#0B1A30]">
                    Operations Team Sign In
                  </h2>
                  <p className="text-xs text-[#5A687A] mt-1">
                    {passcodeConfigured
                      ? 'Select your operator email and enter the configured operations access passcode or password.'
                      : 'Sign in with your claimed operations email and password.'}
                  </p>
                </div>

                <div>
                  <label htmlFor="team-email" className="block text-xs font-semibold text-[#0B1A30] mb-1.5">
                    Operator Account
                  </label>
                  <select
                    id="team-email"
                    value={teamEmail}
                    onChange={(e) => setTeamEmail(e.target.value)}
                    className="w-full h-11 px-3 rounded-xl border border-[#E4E6E1] bg-[#FAFAF7] text-sm text-[#0B1A30] focus:outline-none focus:border-[#0088FF]"
                  >
                    <option value="gaurav@azuresquid.in">
                      Gaurav Timsina · Partner A (Supply &amp; Admin)
                    </option>
                    <option value="darpan@azuresquid.in">
                      Darpan Dahal · Partner B (CRM &amp; Visits)
                    </option>
                  </select>
                </div>

                <div>
                  <label htmlFor="team-secret" className="block text-xs font-semibold text-[#0B1A30] mb-1.5">
                    {passcodeConfigured ? 'Access Passcode or Password' : 'Password'}
                  </label>
                  <input
                    id="team-secret"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={teamSecret}
                    onChange={(e) => setTeamSecret(e.target.value)}
                    placeholder={passcodeConfigured ? 'Enter passcode or password' : 'Enter your password'}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#E4E6E1] bg-[#FAFAF7] text-sm text-[#0B1A30] focus:outline-none focus:border-[#0088FF]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full h-11 rounded-xl bg-[#0B1A30] hover:bg-[#1155CC] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  {busy ? 'Verifying...' : 'Sign In to Operations Console'}
                </button>
              </form>
            )}
          </div>

          <p className="mt-6 pt-4 border-t border-[#E4E6E1] text-[11px] text-[#5A687A] leading-relaxed">
            Sessions are cryptographically signed on the server. Public marketplace browsing, search, and Demand Board remain accessible without signing in.
          </p>
        </section>
      </div>
    </main>
  );
}
