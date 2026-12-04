import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  ShieldCheck, Lock, KeyRound, Mail, RefreshCw, Search,
  RotateCcw, UserCheck, Ban, Clock, Trash2, LogOut, Sun, Moon, ArrowLeft
} from 'lucide-react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { auth, provider } from '../firebase';
import { BrandMark, Card, GoogleIcon, InputField, SectionHeader } from './ui';
import {
  unlockAdminConsole,
  fetchAdminAccounts,
  runAdminAccountAction,
  purgeExpiredAdminAccounts,
} from '../utils/api';
import { toast } from '../utils/toast';

const actionBtnStyle = {
  height: 30,
  padding: '0 10px',
  borderRadius: 6,
  border: '1px solid var(--border-strong)',
  background: 'var(--bg-raised)',
  color: 'var(--text-primary)',
  fontSize: 12,
  fontWeight: 500,
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
};

function formatDateShort(iso) {
  if (!iso) return '—';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '—';
  return dt.toISOString().split('T')[0];
}

export default function AdminConsole({ isDarkMode, setIsDarkMode }) {
  const [firebaseUser, setFirebaseUser] = useState(() => auth?.currentUser || null);
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [passkey, setPasskey] = useState('');
  const [adminToken, setAdminToken] = useState('');
  const [gateError, setGateError] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  const [accounts, setAccounts] = useState([]);
  const [counts, setCounts] = useState({
    total: 0,
    active: 0,
    pending_deletion: 0,
    suspended: 0,
    purged: 0,
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [confirmPurgeUid, setConfirmPurgeUid] = useState('');
  const [busyUid, setBusyUid] = useState('');

  useEffect(() => {
    if (!auth) return undefined;
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user || null);
      if (!user) {
        setAdminToken('');
        setAccounts([]);
      }
    });
    return () => unsub();
  }, []);

  const loadAccounts = useCallback(async (userObj, token) => {
    if (!userObj || !token) return;
    setIsBusy(true);
    setGateError('');
    try {
      const idToken = await userObj.getIdToken();
      const data = await fetchAdminAccounts(idToken, token);
      setAccounts(data.accounts || []);
      setCounts(
        data.counts || {
          total: (data.accounts || []).length,
          active: 0,
          pending_deletion: 0,
          suspended: 0,
          purged: 0,
        }
      );
      if (data.auto_purged_now > 0) {
        toast(`Automatically purged ${data.auto_purged_now} expired account(s)`);
      }
    } catch (err) {
      if (err?.status === 401 || err?.status === 403) {
        setAdminToken('');
        setAccounts([]);
      }
      setGateError(err.message || 'Could not load accounts.');
    } finally {
      setIsBusy(false);
    }
  }, []);

  const handleAdminEmailSignIn = async (e) => {
    e.preventDefault();
    if (!auth || !emailInput.trim() || !passwordInput) return;
    setGateError('');
    setIsBusy(true);
    try {
      await signInWithEmailAndPassword(auth, emailInput.trim(), passwordInput);
      setPasswordInput('');
    } catch (err) {
      setGateError(err.message?.replace('Firebase: ', '') || 'Sign-in failed.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleAdminGoogleSignIn = async () => {
    if (!auth || !provider) {
      setGateError('Firebase auth is not configured on this environment.');
      return;
    }
    setGateError('');
    setIsBusy(true);
    try {
      await signInWithPopup(auth, provider);
    } catch (err) {
      if (err?.code !== 'auth/popup-closed-by-user') {
        const host = typeof window !== 'undefined' ? window.location.hostname : '';
        if (err?.code === 'auth/unauthorized-domain') {
          setGateError(`Domain "${host}" is not authorized in Firebase Console -> Authentication -> Settings -> Authorized domains.`);
        } else {
          setGateError(err.message?.replace('Firebase: ', '') || 'Google sign-in failed.');
        }
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleUnlockSubmit = async (e) => {
    e.preventDefault();
    if (!firebaseUser) {
      setGateError('Sign in with an authorized admin account first.');
      return;
    }
    if (!passkey.trim()) {
      setGateError('Enter the server admin passkey.');
      return;
    }
    setGateError('');
    setIsBusy(true);
    try {
      const idToken = await firebaseUser.getIdToken();
      const res = await unlockAdminConsole(idToken, passkey);
      setAdminToken(res.admin_token);
      setPasskey('');
      await loadAccounts(firebaseUser, res.admin_token);
      toast('Admin ledger unlocked');
    } catch (err) {
      setGateError(err.message || 'Access denied.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleAccountAction = async (targetUid, action) => {
    if (!firebaseUser || !adminToken) return;
    setBusyUid(targetUid);
    try {
      const idToken = await firebaseUser.getIdToken();
      await runAdminAccountAction(idToken, adminToken, targetUid, action);
      setConfirmPurgeUid('');
      await loadAccounts(firebaseUser, adminToken);
      toast(`Updated account (${action.replace('_', ' ')})`);
    } catch (err) {
      toast(err.message || 'Action failed', 'error');
    } finally {
      setBusyUid('');
    }
  };

  const handlePurgeExpiredNow = async () => {
    if (!firebaseUser || !adminToken) return;
    setIsBusy(true);
    try {
      const idToken = await firebaseUser.getIdToken();
      const res = await purgeExpiredAdminAccounts(idToken, adminToken);
      await loadAccounts(firebaseUser, adminToken);
      toast(`Swept ${res.purged_count || 0} expired account(s)`);
    } catch (err) {
      toast(err.message || 'Sweep failed', 'error');
    } finally {
      setIsBusy(false);
    }
  };

  const handleLockAndSignOut = async () => {
    setAdminToken('');
    setAccounts([]);
    setPasskey('');
    if (auth) {
      try {
        await signOut(auth);
      } catch {
        // ignore sign out error
      }
    }
  };

  const filteredAccounts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return accounts.filter((acc) => {
      const statusOk = statusFilter === 'all' || acc.status === statusFilter;
      if (!statusOk) return false;
      if (!q) return true;
      return (
        (acc.email || '').toLowerCase().includes(q) ||
        (acc.full_name || '').toLowerCase().includes(q) ||
        (acc.uid || '').toLowerCase().includes(q) ||
        (acc.phone || '').toLowerCase().includes(q)
      );
    });
  }, [accounts, statusFilter, searchQuery]);

  if (!adminToken) {
    return (
      <div
        style={{
          minHeight: '100vh',
          background: 'var(--bg-page)',
          color: 'var(--text-primary)',
          display: 'grid',
          placeItems: 'center',
          padding: 24,
        }}
      >
        <div
          style={{
            width: '100%',
            maxWidth: 420,
            background: 'var(--bg-card)',
            border: '1px solid var(--border-strong)',
            borderRadius: 16,
            padding: 32,
            boxShadow: 'var(--shadow-float)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <BrandMark size={28} />
              <span style={{ fontSize: 15, fontWeight: 600 }}>Operations vault</span>
            </div>
            <button
              type="button"
              onClick={() => setIsDarkMode(!isDarkMode)}
              aria-label="Toggle theme"
              style={{
                width: 32,
                height: 32,
                borderRadius: 8,
                border: '1px solid var(--border-hairline)',
                background: 'var(--bg-raised)',
                color: 'var(--text-secondary)',
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
              }}
            >
              {isDarkMode ? <Sun size={15} strokeWidth={1.5} /> : <Moon size={15} strokeWidth={1.5} />}
            </button>
          </div>

          <h1 style={{ fontSize: 20, fontWeight: 500, margin: '0 0 6px' }}>Restricted account console</h1>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '0 0 20px', lineHeight: 1.5 }}>
            Requires an email listed in server configuration and the server passkey.
          </p>

          {gateError && (
            <div
              style={{
                background: 'var(--negative-soft)',
                border: '1px solid var(--negative)',
                color: 'var(--negative)',
                padding: '10px 12px',
                borderRadius: 8,
                marginBottom: 16,
                fontSize: 13,
              }}
            >
              {gateError}
            </div>
          )}

          {!firebaseUser ? (
            <>
              <form onSubmit={handleAdminEmailSignIn}>
                <InputField
                  icon={<Mail size={16} strokeWidth={1.5} />}
                  type="email"
                  placeholder="Admin email address"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  required
                />
                <InputField
                  icon={<Lock size={16} strokeWidth={1.5} />}
                  type="password"
                  placeholder="Password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  required
                />
                <button
                  type="submit"
                  disabled={isBusy}
                  style={{
                    width: '100%',
                    height: 40,
                    borderRadius: 8,
                    border: 'none',
                    background: 'var(--accent)',
                    color: 'var(--accent-fg)',
                    fontSize: 13,
                    fontWeight: 500,
                    cursor: 'pointer',
                  }}
                >
                  {isBusy ? 'Signing in...' : 'Sign in with email'}
                </button>
              </form>

              <div style={{ display: 'flex', alignItems: 'center', margin: '14px 0', gap: 10 }}>
                <div style={{ flex: 1, height: 1, background: 'var(--border-hairline)' }} />
                <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>or</span>
                <div style={{ flex: 1, height: 1, background: 'var(--border-hairline)' }} />
              </div>

              <button
                type="button"
                disabled={isBusy}
                onClick={handleAdminGoogleSignIn}
                style={{
                  width: '100%',
                  height: 40,
                  borderRadius: 8,
                  border: '1px solid var(--border-strong)',
                  background: 'var(--bg-page)',
                  color: 'var(--text-primary)',
                  fontSize: 13,
                  fontWeight: 500,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                }}
              >
                <GoogleIcon size={16} />
                <span>Sign in with Google</span>
              </button>
            </>
          ) : (
            <form onSubmit={handleUnlockSubmit}>
              <div
                style={{
                  padding: '10px 12px',
                  borderRadius: 8,
                  background: 'var(--bg-raised)',
                  border: '1px solid var(--border-hairline)',
                  marginBottom: 14,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0 }}>Signed in as</p>
                  <p className="mono" style={{ fontSize: 12, margin: '2px 0 0', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {firebaseUser.email}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleLockAndSignOut}
                  style={{ ...actionBtnStyle, height: 28 }}
                >
                  Switch
                </button>
              </div>

              <InputField
                icon={<KeyRound size={16} strokeWidth={1.5} />}
                type="password"
                placeholder="Server admin passkey"
                value={passkey}
                onChange={(e) => setPasskey(e.target.value)}
                required
              />

              <button
                type="submit"
                disabled={isBusy}
                style={{
                  width: '100%',
                  height: 42,
                  borderRadius: 8,
                  border: 'none',
                  background: isDarkMode ? '#eef1ef' : 'var(--accent)',
                  color: isDarkMode ? '#151817' : '#ffffff',
                  fontSize: 13,
                  fontWeight: 500,
                  cursor: isBusy ? 'wait' : 'pointer',
                }}
              >
                {isBusy ? 'Verifying...' : 'Unlock account ledger'}
              </button>
            </form>
          )}

          <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid var(--border-hairline)', textAlign: 'center' }}>
            <a
              href="/"
              style={{
                color: 'var(--text-secondary)',
                fontSize: 12,
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <ArrowLeft size={13} strokeWidth={1.5} />
              <span>Return to public site</span>
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-page)', color: 'var(--text-primary)' }}>
      <header
        style={{
          height: 64,
          borderBottom: '1px solid var(--border-hairline)',
          background: 'var(--bg-deep)',
          padding: '0 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <BrandMark size={26} />
          <span style={{ fontSize: 15, fontWeight: 600 }}>HealthCatch Ops</span>
          <span className="mono" style={{ fontSize: 11, color: 'var(--positive)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--positive)' }} />
            Supabase connected
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="mono hc-hide-mobile" style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
            {firebaseUser?.email}
          </span>
          <button
            type="button"
            onClick={() => setIsDarkMode(!isDarkMode)}
            aria-label="Toggle theme"
            style={{ ...actionBtnStyle, width: 32, height: 32, padding: 0, justifyContent: 'center' }}
          >
            {isDarkMode ? <Sun size={14} strokeWidth={1.5} /> : <Moon size={14} strokeWidth={1.5} />}
          </button>
          <button type="button" onClick={() => setAdminToken('')} style={actionBtnStyle}>
            <Lock size={13} strokeWidth={1.5} />
            <span>Lock</span>
          </button>
          <button type="button" onClick={handleLockAndSignOut} style={actionBtnStyle}>
            <LogOut size={13} strokeWidth={1.5} />
            <span>Sign out</span>
          </button>
        </div>
      </header>

      <main style={{ maxWidth: 1200, margin: '0 auto', padding: '24px 24px 64px' }}>
        <SectionHeader
          label="Account governance"
          title="Member accounts & deletion queue"
          subtitle="Manage verification status, suspended sessions, and 14-day deletion recovery windows stored in Supabase"
          action={
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => loadAccounts(firebaseUser, adminToken)}
                style={actionBtnStyle}
              >
                <RefreshCw size={13} strokeWidth={1.5} />
                <span>Refresh</span>
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={handlePurgeExpiredNow}
                style={{ ...actionBtnStyle, color: 'var(--negative)', borderColor: 'var(--negative)' }}
              >
                <Trash2 size={13} strokeWidth={1.5} />
                <span>Sweep expired (14d+)</span>
              </button>
            </div>
          }
        />

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: 12,
            marginBottom: 20,
          }}
        >
          {[
            { label: 'Total accounts', val: counts.total, tone: 'var(--text-primary)' },
            { label: 'Active', val: counts.active, tone: 'var(--positive)' },
            { label: '14-day cooldown', val: counts.pending_deletion, tone: 'var(--accent)' },
            { label: 'Suspended / purged', val: counts.suspended + counts.purged, tone: 'var(--negative)' },
          ].map((stat) => (
            <Card key={stat.label} style={{ padding: 16 }}>
              <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '0 0 6px' }}>{stat.label}</p>
              <p className="tabular" style={{ fontSize: 28, fontWeight: 500, margin: 0, lineHeight: 1, color: stat.tone }}>
                {stat.val}
              </p>
            </Card>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', marginBottom: 16 }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 240 }}>
            <Search size={15} strokeWidth={1.5} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              type="text"
              placeholder="Search name, email, phone, or UID"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                height: 36,
                borderRadius: 8,
                border: '1px solid var(--border-strong)',
                background: 'var(--input-bg)',
                color: 'var(--text-primary)',
                padding: '0 12px 0 36px',
                fontSize: 13,
              }}
            />
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {[
              { id: 'all', label: 'All' },
              { id: 'active', label: 'Active' },
              { id: 'pending_deletion', label: 'Pending deletion' },
              { id: 'suspended', label: 'Suspended' },
              { id: 'purged', label: 'Purged' },
            ].map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  style={{
                    height: 36,
                    padding: '0 12px',
                    borderRadius: 8,
                    border: `1px solid ${active ? 'var(--accent)' : 'var(--border-hairline)'}`,
                    background: active ? 'var(--accent)' : 'var(--bg-card)',
                    color: active ? 'var(--accent-fg)' : 'var(--text-secondary)',
                    fontSize: 12,
                    fontWeight: 500,
                    cursor: 'pointer',
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filteredAccounts.length === 0 ? (
            <Card style={{ padding: 28, textAlign: 'center', color: 'var(--text-secondary)', fontSize: 13 }}>
              {isBusy ? 'Loading accounts from Supabase...' : 'No accounts match the active filter.'}
            </Card>
          ) : (
            filteredAccounts.map((acc) => {
              const isRowBusy = busyUid === acc.uid;
              const isConfirmingPurge = confirmPurgeUid === acc.uid;
              const statusTone =
                acc.status === 'active'
                  ? 'var(--positive)'
                  : acc.status === 'pending_deletion'
                  ? 'var(--accent)'
                  : 'var(--negative)';

              return (
                <Card key={acc.uid} style={{ padding: 16 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      flexWrap: 'wrap',
                      gap: 12,
                    }}
                  >
                    <div style={{ minWidth: 240, flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 15, fontWeight: 500 }}>{acc.full_name || 'Unnamed member'}</span>
                        <span className="mono" style={{ fontSize: 11, color: statusTone, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                          <span style={{ width: 6, height: 6, borderRadius: '50%', background: statusTone }} />
                          {acc.status === 'pending_deletion'
                            ? `Deletion in ${acc.days_remaining}d (purge ${formatDateShort(acc.scheduled_purge_at)})`
                            : acc.status.replace('_', ' ')}
                        </span>
                        <span className="mono" style={{ fontSize: 11, color: acc.verified ? 'var(--positive)' : 'var(--text-muted)' }}>
                          {acc.verified ? `· verified (${acc.verified_method || 'ok'})` : '· unverified'}
                        </span>
                      </div>
                      <p className="mono" style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '4px 0 0' }}>
                        {acc.email} {acc.phone ? `· ${acc.phone}` : ''} {acc.age ? `· Age ${acc.age}` : ''}
                      </p>
                      <p className="mono" style={{ fontSize: 11, color: 'var(--text-muted)', margin: '4px 0 0' }}>
                        UID: {acc.uid} · Provider: {acc.auth_provider || 'password'} · Seen: {formatDateShort(acc.last_seen_at)}
                        {acc.deletion_reason ? ` · Note: ${acc.deletion_reason}` : ''}
                      </p>
                    </div>

                    {acc.status !== 'purged' && (
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                        {!acc.verified && (
                          <button
                            type="button"
                            disabled={isRowBusy}
                            onClick={() => handleAccountAction(acc.uid, 'verify')}
                            style={actionBtnStyle}
                          >
                            <UserCheck size={13} strokeWidth={1.5} />
                            <span>Mark verified</span>
                          </button>
                        )}
                        {(acc.status === 'pending_deletion' || acc.status === 'suspended') && (
                          <button
                            type="button"
                            disabled={isRowBusy}
                            onClick={() => handleAccountAction(acc.uid, 'restore')}
                            style={{ ...actionBtnStyle, borderColor: 'var(--positive)', color: 'var(--positive)' }}
                          >
                            <RotateCcw size={13} strokeWidth={1.5} />
                            <span>Restore</span>
                          </button>
                        )}
                        {acc.status === 'active' && (
                          <>
                            <button
                              type="button"
                              disabled={isRowBusy}
                              onClick={() => handleAccountAction(acc.uid, 'suspend')}
                              style={actionBtnStyle}
                            >
                              <Ban size={13} strokeWidth={1.5} />
                              <span>Suspend</span>
                            </button>
                            <button
                              type="button"
                              disabled={isRowBusy}
                              onClick={() => handleAccountAction(acc.uid, 'schedule_delete')}
                              style={actionBtnStyle}
                            >
                              <Clock size={13} strokeWidth={1.5} />
                              <span>14d cooldown</span>
                            </button>
                          </>
                        )}
                        {!isConfirmingPurge ? (
                          <button
                            type="button"
                            disabled={isRowBusy}
                            onClick={() => setConfirmPurgeUid(acc.uid)}
                            style={{ ...actionBtnStyle, color: 'var(--negative)', borderColor: 'var(--negative)' }}
                          >
                            <Trash2 size={13} strokeWidth={1.5} />
                            <span>Purge</span>
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              disabled={isRowBusy}
                              onClick={() => handleAccountAction(acc.uid, 'purge_now')}
                              style={{ ...actionBtnStyle, background: 'var(--negative)', borderColor: 'var(--negative)', color: '#ffffff' }}
                            >
                              <ShieldCheck size={13} strokeWidth={1.5} />
                              <span>Confirm purge</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmPurgeUid('')}
                              style={actionBtnStyle}
                            >
                              Cancel
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </Card>
              );
            })
          )}
        </div>
      </main>
    </div>
  );
}
