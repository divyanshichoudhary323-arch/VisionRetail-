import React, { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import {
  AdminStats, AdminUser, HistoryItem, SupportItem, UserSettings,
  clearHistory, deleteHistoryItem, getAdminErrors, getAdminFeedback, getAdminStats,
  getAdminUsers, getHistory, getSettings, submitErrorReport, submitFeedback,
  updateAdminError, updateAdminFeedback, updateAdminUser, updateSettings,
} from '@/services/module9Api';
import { applyUserPreferences } from '@/services/userPreferences';

const fieldClass = 'w-full min-h-11 rounded-lg bg-jet-surface text-silver px-3 py-2 border border-aubergine-border focus:outline-none focus:border-cyan focus:ring-2 focus:ring-cyan/30';
const labelClass = 'block text-sm font-semibold text-silver mb-1.5';
const panelClass = 'rounded-xl border border-aubergine-border bg-aubergine p-5 sm:p-6';

export const ScanHistoryPanel: React.FC = () => {
  const { token } = useAuth();
  const [data, setData] = useState<{ total: number; save_scan_history_enabled: boolean; items: HistoryItem[] } | null>(null);
  const [selected, setSelected] = useState<HistoryItem | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    if (!token) return;
    try { setError(''); setData(await getHistory(token)); } catch (e) { setError((e as Error).message); }
  }, [token]);
  useEffect(() => { void load(); }, [load]);
  const remove = async (id: number) => {
    if (!token || !window.confirm('Delete this scan from your history?')) return;
    try { setBusy(true); await deleteHistoryItem(token, id); if (selected?.id === id) setSelected(null); await load(); }
    catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  const clear = async () => {
    if (!token || !data?.items.length || !window.confirm('Delete all saved scan history for your account?')) return;
    try { setBusy(true); await clearHistory(token); setSelected(null); await load(); }
    catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  return <section className="space-y-5" aria-labelledby="history-title">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 id="history-title" className="text-2xl font-bold text-white">Scan history</h2><p className="text-sm text-silver-muted mt-1">Review and delete scans saved to your account.</p></div><div className="flex gap-2"><Button variant="outline" size="sm" onClick={() => void load()}>Refresh</Button><Button variant="warning" size="sm" disabled={busy || !data?.items.length} onClick={() => void clear()}>Clear all</Button></div></div>
    {error && <p role="alert" className="rounded-lg border border-marigold/60 bg-marigold/10 p-3 text-marigold">{error}</p>}
    {data && !data.save_scan_history_enabled && <p role="status" className="rounded-lg border border-marigold/60 bg-marigold/10 p-3 text-marigold">History saving is disabled in Privacy Settings. Existing entries remain available until you delete them.</p>}
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(280px,.8fr)]">
      <div className="space-y-3" aria-live="polite">
        {data?.items.map(item => <Card key={item.id} className="p-4 border-aubergine-border bg-jet-surface"><div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-bold text-white">{item.product_name}</h3><p className="mt-1 text-sm text-silver-muted">{item.category || item.scan_type} · {new Date(item.scanned_at).toLocaleString()}</p><p className="mt-2 text-sm text-silver">{item.summary || 'No scan summary was saved.'}</p>{item.is_simulated && <span className="mt-2 inline-block rounded-full border border-marigold/50 px-2 py-0.5 text-xs text-marigold">Demo result</span>}</div><div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => setSelected(item)}>Details</Button><Button size="sm" variant="ghost" onClick={() => void remove(item.id)} disabled={busy}>Delete</Button></div></div></Card>)}
        {data && data.items.length === 0 && <div className={panelClass}><h3 className="font-semibold text-white">No saved scans yet</h3><p className="mt-1 text-sm text-silver-muted">Scans will appear here when history saving is enabled in your privacy settings.</p></div>}
      </div>
      <Card className="p-5 border-aubergine-border bg-jet-surface self-start" aria-live="polite"><h3 className="font-bold text-white">{selected ? 'Scan details' : 'Your history'}</h3>{selected ? <div className="mt-3 space-y-2 text-sm"><p><span className="text-silver-muted">Product:</span> {selected.product_name}</p><p><span className="text-silver-muted">Type:</span> {selected.scan_type}</p><p><span className="text-silver-muted">Scanned:</span> {new Date(selected.scanned_at).toLocaleString()}</p><p><span className="text-silver-muted">Summary:</span> {selected.summary || 'Not available'}</p><h4 className="pt-2 font-semibold text-white">Saved details</h4><pre className="max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-jet p-3 text-xs text-silver">{JSON.stringify(selected.details, null, 2)}</pre><Button variant="outline" size="sm" onClick={() => setSelected(null)}>Close details</Button></div> : <p className="mt-2 text-sm text-silver-muted">{data ? `${data.total} saved scan${data.total === 1 ? '' : 's'}` : 'Loading your scans…'} Select Details to inspect a saved scan.</p>}</Card>
    </div>
  </section>;
};

export const SettingsPanel: React.FC = () => {
  const { token } = useAuth();
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [allergens, setAllergens] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (token) void getSettings(token).then(s => { setSettings(s); setAllergens(s.dietary_allergens.join(', ')); applyUserPreferences(s); }).catch(e => setError(e.message)); }, [token]);
  const change = <K extends keyof UserSettings>(key: K, value: UserSettings[K]) => setSettings(prev => prev ? { ...prev, [key]: value } : prev);
  const save = async (event: React.FormEvent) => {
    event.preventDefault(); if (!token || !settings) return;
    try { setBusy(true); setError(''); const saved = await updateSettings(token, { full_name: settings.full_name, language: settings.language, voice_name: settings.voice_name || null, speech_speed: settings.speech_speed, auto_speak: settings.auto_speak, high_contrast_focus: settings.high_contrast_focus, reduced_motion: settings.reduced_motion, large_text: settings.large_text, save_scan_history: settings.save_scan_history, share_anonymous_diagnostics: settings.share_anonymous_diagnostics, dietary_allergens: allergens.split(',').map(x => x.trim()).filter(Boolean) }); setSettings(saved); applyUserPreferences(saved); setAllergens(saved.dietary_allergens.join(', ')); setNotice('Settings saved.'); }
    catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  const toggle = (key: keyof UserSettings, title: string, help: string) => <label className="flex gap-3 rounded-lg border border-aubergine-border bg-jet-surface p-3"><input className="mt-1 h-5 w-5 accent-cyan" type="checkbox" checked={Boolean(settings?.[key])} onChange={e => change(key, e.target.checked as UserSettings[typeof key])} /><span><span className="block font-semibold text-white">{title}</span><span className="text-xs text-silver-muted">{help}</span></span></label>;
  return <section className="space-y-5" aria-labelledby="settings-title"><div><h2 id="settings-title" className="text-2xl font-bold text-white">Settings &amp; privacy</h2><p className="mt-1 text-sm text-silver-muted">Manage your account, language, voice, accessibility, and saved data.</p></div>
    {error && <p role="alert" className="rounded-lg border border-marigold/60 bg-marigold/10 p-3 text-marigold">{error}</p>}{notice && <p role="status" className="rounded-lg border border-cyan/50 bg-cyan/10 p-3 text-cyan">{notice}</p>}
    {settings && <form onSubmit={save} className="space-y-5"><div className={panelClass}><h3 className="mb-4 text-lg font-bold text-white">Account and voice</h3><div className="grid gap-4 sm:grid-cols-2">
      <label><span className={labelClass}>Full name</span><input className={fieldClass} minLength={2} maxLength={255} value={settings.full_name} onChange={e => change('full_name', e.target.value)} required /></label>
      <label><span className={labelClass}>Email address</span><input className={fieldClass} value={settings.email} readOnly aria-readonly="true" /></label>
      <label><span className={labelClass}>Language</span><select className={fieldClass} value={settings.language} onChange={e => change('language', e.target.value)}><option value="en-US">English (US)</option><option value="en-IN">English (India)</option><option value="hi-IN">Hindi (India)</option></select></label>
      <label><span className={labelClass}>Preferred voice name</span><input className={fieldClass} value={settings.voice_name || ''} onChange={e => change('voice_name', e.target.value)} placeholder="Use browser default" /></label>
      <label><span className={labelClass}>Speech speed: {settings.speech_speed.toFixed(2)}×</span><input className="w-full accent-cyan" type="range" min="0.5" max="2" step="0.05" value={settings.speech_speed} onChange={e => change('speech_speed', Number(e.target.value))} /></label>
    </div></div>
    <div className={panelClass}><h3 className="mb-4 text-lg font-bold text-white">Accessibility and privacy</h3><div className="grid gap-3 md:grid-cols-2">{toggle('auto_speak', 'Speak results automatically', 'Read scan and assistant results aloud when available.')}{toggle('high_contrast_focus', 'High contrast focus', 'Keep strong focus indicators for keyboard navigation.')}{toggle('large_text', 'Large text', 'Use the larger text preference across supported screens.')}{toggle('reduced_motion', 'Reduce motion', 'Limit nonessential animation.')}{toggle('save_scan_history', 'Save scan history', 'Allow future scans to be saved to your account. You can delete existing scans in Scan History.')}{toggle('share_anonymous_diagnostics', 'Share anonymous diagnostics', 'Allow anonymous diagnostic information to help improve reliability.')}</div>
      <label className="mt-4 block"><span className={labelClass}>Dietary allergens to watch for</span><input className={fieldClass} value={allergens} onChange={e => setAllergens(e.target.value)} placeholder="Peanuts, Milk, Sesame" /><span className="mt-1 block text-xs text-silver-muted">Separate items with commas. This stores your preferences; it does not replace label verification.</span></label>
    </div><div className="flex justify-end"><Button type="submit" isLoading={busy}>Save settings</Button></div></form>}
  </section>;
};

export const SupportPanel: React.FC = () => {
  const { token } = useAuth();
  const [category, setCategory] = useState('accessibility'); const [subject, setSubject] = useState(''); const [message, setMessage] = useState(''); const [rating, setRating] = useState('');
  const [moduleName, setModuleName] = useState(''); const [severity, setSeverity] = useState('medium'); const [errorMessage, setErrorMessage] = useState(''); const [notice, setNotice] = useState(''); const [error, setError] = useState('');
  const submit = async (event: React.FormEvent) => { event.preventDefault(); if (!token) return; try { setError(''); await submitFeedback(token, { category, subject, message, ...(rating ? { rating: Number(rating) } : {}) }); setSubject(''); setMessage(''); setRating(''); setNotice('Feedback submitted. Thank you.'); } catch (e) { setError((e as Error).message); } };
  const report = async (event: React.FormEvent) => { event.preventDefault(); if (!token) return; try { setError(''); await submitErrorReport(token, { module: moduleName, severity, message: errorMessage }); setModuleName(''); setErrorMessage(''); setNotice('Error report submitted.'); } catch (e) { setError((e as Error).message); } };
  return <section className="space-y-5" aria-labelledby="support-title"><div><h2 id="support-title" className="text-2xl font-bold text-white">Feedback and support</h2><p className="mt-1 text-sm text-silver-muted">Send accessibility feedback or report a problem to the VisionRetail team.</p></div>{notice && <p role="status" className="rounded-lg border border-cyan/50 bg-cyan/10 p-3 text-cyan">{notice}</p>}{error && <p role="alert" className="rounded-lg border border-marigold/60 bg-marigold/10 p-3 text-marigold">{error}</p>}<div className="grid gap-5 lg:grid-cols-2">
    <form onSubmit={submit} className={`${panelClass} space-y-4`}><h3 className="text-lg font-bold text-white">Share feedback</h3><label><span className={labelClass}>Category</span><select className={fieldClass} value={category} onChange={e => setCategory(e.target.value)}><option value="accessibility">Accessibility</option><option value="bug">Bug</option><option value="feature">Feature idea</option><option value="general">General</option></select></label><label><span className={labelClass}>Subject</span><input className={fieldClass} value={subject} onChange={e => setSubject(e.target.value)} minLength={2} maxLength={255} required /></label><label><span className={labelClass}>Message</span><textarea className={fieldClass} rows={4} value={message} onChange={e => setMessage(e.target.value)} minLength={3} maxLength={3000} required /></label><label><span className={labelClass}>Rating (optional)</span><select className={fieldClass} value={rating} onChange={e => setRating(e.target.value)}><option value="">No rating</option>{[1,2,3,4,5].map(n => <option key={n} value={n}>{n} / 5</option>)}</select></label><Button type="submit">Submit feedback</Button></form>
    <form onSubmit={report} className={`${panelClass} space-y-4`}><h3 className="text-lg font-bold text-white">Report an issue</h3><label><span className={labelClass}>Module or screen</span><input className={fieldClass} value={moduleName} onChange={e => setModuleName(e.target.value)} minLength={2} maxLength={100} required /></label><label><span className={labelClass}>Severity</span><select className={fieldClass} value={severity} onChange={e => setSeverity(e.target.value)}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option></select></label><label><span className={labelClass}>What happened?</span><textarea className={fieldClass} rows={5} value={errorMessage} onChange={e => setErrorMessage(e.target.value)} minLength={3} maxLength={2000} required /></label><Button type="submit" variant="outline">Submit issue report</Button></form>
  </div></section>;
};

export const AdminDashboardPanel: React.FC = () => {
  const { token, isAdmin } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null); const [users, setUsers] = useState<AdminUser[]>([]); const [errors, setErrors] = useState<SupportItem[]>([]); const [feedback, setFeedback] = useState<SupportItem[]>([]); const [message, setMessage] = useState(''); const [error, setError] = useState('');
  const load = useCallback(async () => { if (!token || !isAdmin) return; try { setError(''); const [s,u,e,f] = await Promise.all([getAdminStats(token),getAdminUsers(token),getAdminErrors(token),getAdminFeedback(token)]); setStats(s);setUsers(u);setErrors(e);setFeedback(f); } catch (e) { setError((e as Error).message); } }, [token,isAdmin]);
  useEffect(() => { void load(); }, [load]);
  if (!isAdmin) return <section className={panelClass} role="alert"><h2 className="text-xl font-bold text-white">Admin access required</h2><p className="mt-2 text-silver-muted">This dashboard is available to authorized administrators only.</p></section>;
  const run = async (action: () => Promise<unknown>, success: string) => { try { setError(''); await action(); setMessage(success); await load(); } catch (e) { setError((e as Error).message); } };
  const statItems = stats ? [['Users',stats.total_users],['Registered',stats.registered_users],['Guests',stats.guest_users],['Active accounts',stats.active_users],['Saved scans',stats.total_scan_history],['Products',stats.total_catalog_products],['Open reports',stats.open_error_reports],['Pending feedback',stats.pending_feedback]] as const : [];
  return <section className="space-y-5" aria-labelledby="admin-title"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 id="admin-title" className="text-2xl font-bold text-white">Admin dashboard</h2><p className="mt-1 text-sm text-silver-muted">User access, usage totals, issue reports, and feedback.</p></div><Button variant="outline" size="sm" onClick={() => void load()}>Refresh data</Button></div>{error && <p role="alert" className="rounded-lg border border-marigold/60 bg-marigold/10 p-3 text-marigold">{error}</p>}{message && <p role="status" className="rounded-lg border border-cyan/50 bg-cyan/10 p-3 text-cyan">{message}</p>}
    <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">{statItems.map(([title,value]) => <Card key={title} className="p-4 border-aubergine-border bg-aubergine"><p className="text-sm text-silver-muted">{title}</p><p className="mt-1 text-2xl font-extrabold text-white">{value}</p></Card>)}</div>
    <Card className="overflow-hidden border-aubergine-border bg-aubergine p-4"><h3 className="mb-3 text-lg font-bold text-white">User management</h3><div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead><tr className="border-b border-aubergine-border text-silver-muted"><th className="p-2">Name / email</th><th className="p-2">Role</th><th className="p-2">Status</th><th className="p-2">Actions</th></tr></thead><tbody>{users.map(u => <tr key={u.id} className="border-b border-aubergine-border/60"><td className="p-2"><span className="block font-semibold text-white">{u.full_name}</span><span className="text-xs text-silver-muted">{u.email}</span></td><td className="p-2"><label className="sr-only" htmlFor={`role-${u.id}`}>Role for {u.email}</label><select id={`role-${u.id}`} className={`${fieldClass} min-h-9 py-1`} value={u.role} onChange={e => void run(() => updateAdminUser(token!,u.id,{role:e.target.value}),`Updated ${u.email}'s role.`)}><option value="user">User</option><option value="guest">Guest</option><option value="admin">Admin</option></select></td><td className="p-2">{u.is_active ? 'Active' : 'Disabled'}</td><td className="p-2"><Button size="sm" variant={u.is_active?'warning':'outline'} onClick={() => void run(() => updateAdminUser(token!,u.id,{is_active:!u.is_active}),`Updated ${u.email}'s access.`)}>{u.is_active?'Disable':'Enable'}</Button></td></tr>)}</tbody></table></div></Card>
    <div className="grid gap-5 xl:grid-cols-2"><Card className="p-4 border-aubergine-border bg-aubergine"><h3 className="mb-3 text-lg font-bold text-white">Error reports</h3><div className="space-y-3">{errors.map(item => <article key={item.id} className="rounded-lg border border-aubergine-border bg-jet-surface p-3"><div className="flex flex-wrap justify-between gap-2"><strong className="text-white">{item.module} · {item.severity}</strong><label className="sr-only" htmlFor={`err-${item.id}`}>Status for error report {item.id}</label><select id={`err-${item.id}`} className="rounded bg-jet px-2 py-1 text-silver" value={item.status} onChange={e => void run(() => updateAdminError(token!,item.id,e.target.value),'Error report updated.')}><option value="open">Open</option><option value="investigating">Investigating</option><option value="resolved">Resolved</option></select></div><p className="mt-2 text-sm text-silver">{item.message}</p><p className="mt-1 text-xs text-silver-muted">{new Date(item.created_at).toLocaleString()}</p></article>)}{!errors.length && <p className="text-sm text-silver-muted">No reports.</p>}</div></Card>
      <Card className="p-4 border-aubergine-border bg-aubergine"><h3 className="mb-3 text-lg font-bold text-white">User feedback</h3><div className="space-y-3">{feedback.map(item => <article key={item.id} className="rounded-lg border border-aubergine-border bg-jet-surface p-3"><div className="flex flex-wrap justify-between gap-2"><strong className="text-white">{item.subject} · {item.category}</strong><label className="sr-only" htmlFor={`fb-${item.id}`}>Status for feedback {item.id}</label><select id={`fb-${item.id}`} className="rounded bg-jet px-2 py-1 text-silver" value={item.status} onChange={e => void run(() => updateAdminFeedback(token!,item.id,e.target.value,item.admin_notes || ''),'Feedback status updated.')}><option value="new">New</option><option value="reviewed">Reviewed</option><option value="resolved">Resolved</option></select></div><p className="mt-2 text-sm text-silver">{item.message}</p><p className="mt-1 text-xs text-silver-muted">{item.user_email || 'Account'}{item.rating ? ` · ${item.rating}/5` : ''}</p></article>)}{!feedback.length && <p className="text-sm text-silver-muted">No feedback.</p>}</div></Card></div>
  </section>;
};
