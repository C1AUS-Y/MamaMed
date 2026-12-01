import { useEffect, useState } from 'react';
import { Activity, FileText, HeartPulse, LayoutDashboard, LogOut, MessageCircle, Pill, Plus, Receipt, ShieldCheck, Stethoscope, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import '../styles/globals.css';
import '../styles/auth.css';
import '../styles/auth-extra.css';
import '../styles/ui-polish.css';
import '../styles/responsive.css';

type Section = 'Overview' | 'Medicines' | 'Medical records' | 'Symptoms & history' | 'Expenses' | 'Ask the assistant';
type Row = Record<string, any>;

const navigationItems: [Section, any][] = [['Overview', LayoutDashboard], ['Medicines', Pill], ['Medical records', FileText], ['Symptoms & history', HeartPulse], ['Expenses', Receipt], ['Ask the assistant', MessageCircle]];

function Auth() {
  const [authMode, setAuthMode] = useState<'signin' | 'signup' | 'reset'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
  const rules = [
    ['At least 8 characters', password.length >= 8],
    ['One uppercase letter', /[A-Z]/.test(password)],
    ['One lowercase letter', /[a-z]/.test(password)],
    ['One number', /\d/.test(password)],
  ];
  const passwordRequirementsMet = rules.every(([, isMet]) => isMet);

  async function submitAuthForm(event: any) {
    event.preventDefault();
    setError('');
    setNotice('');
    if ((authMode === 'signup' || authMode === 'reset') && !emailValid) {
      setError('Enter a valid email address.');
      return;
    }
    if (authMode === 'signup' && !passwordRequirementsMet) {
      setError('Complete the password requirements first.');
      return;
    }
    if (authMode === 'signup' && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setIsSubmitting(true);
    const authResult =
      authMode === 'signin'
        ? await supabase.auth.signInWithPassword({ email, password })
        : authMode === 'signup'
          ? await supabase.auth.signUp({ email, password })
          : await supabase.auth.resetPasswordForEmail(email, {
              redirectTo: `${window.location.origin}/reset-password`,
            });
    if (authResult.error) {
      const message = authResult.error.message.replace('Invalid login credentials', 'Email or password is incorrect.');
      setError(message);
    } else {
      const message = authMode === 'signup'
        ? 'Account created. Check your email to verify it before signing in.'
        : authMode === 'reset'
          ? 'If an account exists for that email, a reset link has been sent.'
          : '';
      setNotice(message);
    }
    setIsSubmitting(false);
  }
  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="brand">
          <span className="brand-mark">
            <HeartPulse size={19} />
          </span>
          MamaMed
        </div>
        <h1>{authMode === 'reset' ? 'Reset your password' : 'Your health, in one place.'}</h1>
        <p className="muted-copy">{authMode === 'reset' ? 'Enter your email and we’ll send a secure reset link.' : 'A calm, private space to organize your care.'}</p>
        <form onSubmit={submitAuthForm}>
          <label>
            Email
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" aria-invalid={email.length > 0 && !emailValid} />
            {(authMode === 'signup' || authMode === 'reset') && email.length > 0 && <span className={emailValid ? 'field-valid' : 'field-invalid'}>{emailValid ? '✓ Valid email format' : 'Enter a valid email format'}</span>}
          </label>
          {authMode !== 'reset' && (
            <label>
              Password
              <input type="password" minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'} />
            </label>
          )}
          {authMode === 'signup' && (
            <div className="password-rules" aria-live="polite">
              {rules.map(([label, isMet]) => (
                <span className={isMet ? 'rule met' : 'rule'} key={label as string}>
                  {isMet ? '✓' : '○'} {label}
                </span>
              ))}
            </div>
          )}
          {authMode === 'signup' && (
            <label>
              Confirm password
              <input type="password" minLength={8} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} autoComplete="new-password" />
              {confirmPassword.length > 0 && <span className={password === confirmPassword ? 'field-valid' : 'field-invalid'}>{password === confirmPassword ? '✓ Passwords match' : 'Passwords do not match'}</span>}
            </label>
          )}
          {(error || notice) && <p className={error ? 'form-error' : 'form-notice'}>{error || notice}</p>}
          <button className="primary submit" disabled={isSubmitting}>
            {isSubmitting ? 'Please wait…' : authMode === 'signin' ? 'Sign in' : authMode === 'signup' ? 'Create account' : 'Send reset link'}
          </button>
        </form>
        {authMode === 'signin' && (
          <button
            className="link-button"
            onClick={() => {
              setAuthMode('reset');
              setError('');
            }}
          >
            Forgot password?
          </button>
        )}
        <button
          className="link-button"
          onClick={() => {
            setAuthMode(authMode === 'signin' || authMode === 'reset' ? 'signup' : 'signin');
            setError('');
            setNotice('');
          }}
        >
          {authMode === 'signup' ? 'Already have an account? Sign in' : 'Need an account? Create one'}
        </button>
      </div>
    </div>
  );
}

function App() {
  const [session, setSession] = useState<any>();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setIsLoading(false);
    });
    const authSubscription = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
    return () => authSubscription.data.subscription.unsubscribe();
  }, []);
  return isLoading ? <div className="loading">Loading MamaMed…</div> : session ? <Workspace user={session.user} /> : <Auth />;
}

function Workspace({ user }: { user: any }) {
  const [activeSection, setActiveSection] = useState<Section>('Overview');
  const [modalSection, setModalSection] = useState<Section | null>(null);
  const [data, setData] = useState<any>({
    medicines: [],
    medical_records: [],
    symptoms: [],
    expenses: [],
  });
  const [refreshKey, setRefreshKey] = useState(0);
  useEffect(() => {
    (async () => {
      const ts = ['medicines', 'medical_records', 'symptoms', 'expenses'];
      const rs = await Promise.all(ts.map((t) => supabase.from(t).select('*').order('created_at', { ascending: false })));
      const d: any = {};
      ts.forEach((t, i) => (d[t] = rs[i].data || []));
      setData(d);
    })();
  }, [refreshKey]);

  async function addEntry(section: Section, entry: Row) {
    const tableName = section === 'Medicines' ? 'medicines' : section === 'Medical records' ? 'medical_records' : section === 'Expenses' ? 'expenses' : 'symptoms';
    const insertResult = await supabase.from(tableName).insert({ user_id: user.id, ...entry });
    if (insertResult.error) alert(insertResult.error.message);
    else {
      setModalSection(null);
      setRefreshKey((currentKey) => currentKey + 1);
    }
  }

  async function toggleMedicine(medicineId: string, isTaken: boolean) {
    await supabase.from('medicines').update({ taken_today: !isTaken }).eq('id', medicineId);
    setRefreshKey((currentKey) => currentKey + 1);
  }
  const name = user.email?.split('@')[0] || 'there';

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">
            <HeartPulse size={19} />
          </span>
          MamaMed
        </div>
        <div className="profile">
          <div className="avatar">{name[0].toUpperCase()}</div>
          <div>
            <strong>{name}</strong>
            <small>Personal health space</small>
          </div>
        </div>
        <nav>
          {navigationItems.map(([sectionName, SectionIcon]) => (
            <button key={sectionName} className={activeSection === sectionName ? 'nav-item active' : 'nav-item'} onClick={() => setActiveSection(sectionName)}>
              <SectionIcon size={18} />
              <span>{sectionName}</span>
            </button>
          ))}
        </nav>
        <button className="nav-item logout" onClick={() => supabase.auth.signOut()}>
          <LogOut size={18} />
          <span>Sign out</span>
        </button>
      </aside>
      <main className="main">
        <header className="topbar">
          <div>
            <p className="eyebrow">MamaMed</p>
            <h1>{activeSection === 'Overview' ? `Good morning, ${name}` : activeSection}</h1>
          </div>
        </header>
        {activeSection === 'Overview' ? <Dashboard data={data} go={setActiveSection} /> : activeSection === 'Ask the assistant' ? <Assistant /> : <Page section={activeSection} data={data} add={() => setModalSection(activeSection)} toggle={toggleMedicine} />}
        <footer>
          <span>
            <ShieldCheck size={14} /> Your information is private and secure
          </span>
          <span>For personal organization only—not medical advice.</span>
        </footer>
      </main>
      {modalSection && <Modal section={modalSection} close={() => setModalSection(null)} save={(entry) => addEntry(modalSection, entry)} />}
    </div>
  );
}

function Dashboard({ data, go }: { data: any; go: (s: Section) => void }) {
  const cards: any[] = [
    ['Medicines', Pill, data.medicines.filter((x: Row) => !x.taken_today).length + ' due today'],
    ['Medical records', FileText, data.medical_records.length + ' saved'],
    ['Symptoms & history', Activity, data.symptoms.length + ' entries'],
    ['Expenses', Receipt, data.expenses.length + ' tracked'],
  ];

  return (
    <>
      <section className="welcome">
        <div>
          <span className="soft-label">
            <ShieldCheck size={15} /> Your health, in one place
          </span>
          <h2>Keep your care organized.</h2>
          <p>Track your care privately and one small step at a time.</p>
        </div>
        <button className="primary" onClick={() => go('Medicines')}>
          <Pill size={18} /> View medicines
        </button>
      </section>
      <div className="content-grid">
        <section>
          <div className="section-heading">
            <div>
              <p className="eyebrow">Today</p>
              <h3>At a glance</h3>
            </div>
          </div>
          <div className="stat-grid">
            {cards.map(([label, I, value]) => (
              <button className="stat-card peach" key={label} onClick={() => go(label as Section)}>
                <I />
                <span>
                  {label}
                  <strong>{value}</strong>
                </span>
              </button>
            ))}
          </div>
        </section>
        <aside className="assistant-card">
          <Stethoscope size={22} />
          <h3>Have a health question?</h3>
          <p>Ask the assistant to explain a term or prepare questions for your doctor.</p>
          <button className="assistant-button" onClick={() => go('Ask the assistant')}>
            <MessageCircle size={17} /> Ask the assistant
          </button>
        </aside>
      </div>
    </>
  );
}

const pageDetails = { Medicines: { table: 'medicines', eyebrow: 'Daily rhythm', description: 'Stay on top of every dose.' }, 'Medical records': { table: 'medical_records', eyebrow: 'Your documents', description: 'Keep important health information easy to find.' }, 'Symptoms & history': { table: 'symptoms', eyebrow: 'Your wellbeing', description: 'Notice patterns and keep a gentle record.' }, Expenses: { table: 'expenses', eyebrow: 'Care spending', description: 'A simple view of what care costs.' } } as const;

function Page({ section, data, add, toggle }: { section: Section; data: any; add: () => void; toggle: (id: string, b: boolean) => void }) {
  const details = pageDetails[section as keyof typeof pageDetails];
  const rows = data[details.table];
  const pageClass = section.toLowerCase().replace(/[^a-z]+/g, '-') + '-page';
  const schedule = (medicine: Row) => medicine.frequency === 'weekly' ? 'Weekly' : medicine.frequency === 'interval' ? `Every ${medicine.interval_value || 1} ${medicine.interval_unit || 'days'}` : medicine.frequency === 'custom' ? 'Custom schedule' : 'Every day';
  const icon = section === 'Medical records' ? <FileText size={18} /> : section === 'Expenses' ? <Receipt size={18} /> : <Activity size={18} />;

  return (
    <section className={`page-section ${pageClass}`}>
      <div className="page-intro">
        <div>
          <p className="eyebrow">{details.eyebrow}</p>
          <h2>{section}</h2>
          <p>{details.description}</p>
        </div>
        <button className="primary" onClick={add}>
          <Plus size={18} /> Add
        </button>
      </div>
      <div className="detail-list">
        {!rows.length && <div className="empty">Nothing here yet. Add your first entry.</div>}
        {rows.map((x: Row) => (
          <div className="detail-row" key={x.id}>
            {section === 'Medicines' ? (
              <button className={x.taken_today ? 'check checked' : 'check'} onClick={() => toggle(x.id, x.taken_today)}>
                {x.taken_today ? '✓' : ''}
              </button>
            ) : (
              <span className="row-icon">{icon}</span>
            )}
            <div className="row-content">
              <strong>{x.name || x.title || x.label}</strong>
              <small>{section === 'Medicines' ? `${x.dose} · ${x.time} · ${schedule(x)}` : section === 'Expenses' ? `₱${Number(x.amount).toLocaleString()}` : x.type || x.note || 'Logged'}</small>
            </div>
            {section === 'Medicines' && <span className={x.taken_today ? 'status-pill done' : 'status-pill'}>{x.taken_today ? 'Taken' : 'Due'}</span>}
            {section === 'Expenses' && <strong className="expense-value">₱{Number(x.amount).toLocaleString()}</strong>}
          </div>
        ))}
      </div>
    </section>
  );
}

function Assistant() {
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState(['Hi. I can help explain medical terms and prepare questions for your doctor.']);
  function send() {
    if (!question.trim()) return;
    setMessages((currentMessages) => [...currentMessages, question, 'The Gemini connection is ready for the next secure function step. For urgent symptoms, contact a qualified professional.']);
    setQuestion('');
  }

  return (
    <section className="page-section">
      <div className="page-intro">
        <div>
          <p className="eyebrow">Personal health assistant</p>
          <h2>Ask a question</h2>
        </div>
      </div>
      <div className="chat-card">
        <div className="messages">
          {messages.map((message, messageIndex) => (
            <div className={messageIndex % 2 ? 'message user-message' : 'message assistant-message'} key={messageIndex}>
              {message}
            </div>
          ))}
        </div>
        <div className="chat-input">
          <input value={question} onChange={(event) => setQuestion(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && send()} placeholder="Ask about a term or medicine…" />
          <button className="primary" onClick={send}>
            Send
          </button>
        </div>
      </div>
    </section>
  );
}

function Modal({ section, close, save }: { section: Section; close: () => void; save: (v: Row) => void }) {
  const [v, setV] = useState<Row>({
    frequency: 'daily',
    interval_unit: 'days',
    days_of_week: [],
    dose_times: ['08:00'],
  });

  const renderField = (n: string, l: string, type = 'text', required = true) => (
    <label>
      {l}
      <input required={required} type={type} value={v[n] || ''} onChange={(e) => setV({ ...v, [n]: e.target.value })} />
    </label>
  );

  const renderSelect = (n: string, l: string, options: string[]) => (
    <label>
      {l}
      <select value={v[n] || options[0]} onChange={(e) => setV({ ...v, [n]: e.target.value })}>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );

  const days = [['Mon', 1], ['Tue', 2], ['Wed', 3], ['Thu', 4], ['Fri', 5], ['Sat', 6], ['Sun', 0]] as const;
  const toggleDay = (day: number) =>
    setV({
      ...v,
      days_of_week: v.days_of_week.includes(day) ? v.days_of_week.filter((x: number) => x !== day) : [...v.days_of_week, day],
    });

  const addTime = () => setV({ ...v, dose_times: [...v.dose_times, '12:00'] });
  const updateTime = (i: number, value: string) =>
    setV({
      ...v,
      dose_times: v.dose_times.map((x: string, n: number) => (n === i ? value : x)),
    });

  return (
    <div className="modal-backdrop" onClick={close}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <button className="close-button" onClick={close}>
          <X size={18} />
        </button>
        <p className="eyebrow">MamaMed</p>
        <h2>Add {section}</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (section === 'Medicines') {
              save({
                ...v,
                days_of_week: v.days_of_week,
                schedule_config: {
                  frequency: v.frequency,
                  days_of_week: v.days_of_week,
                  dose_times: v.dose_times,
                  interval_value: v.interval_value || null,
                  interval_unit: v.interval_unit || null,
                },
              });
            } else save(v);
          }}
        >
          {section === 'Medicines' && (
            <>
              <div className="form-two-col">
                {renderField('name', 'Medicine name')}
                {renderField('dose', 'Dosage')}
              </div>
              <div className="schedule-times">
                <div className="schedule-label">Dose times</div>
                {v.dose_times.map((time: string, i: number) => (
                  <div className="time-row" key={i}>
                    <input required type="time" value={time} onChange={(e) => updateTime(i, e.target.value)} />
                    {i === v.dose_times.length - 1 && (
                      <button type="button" className="small-button" onClick={addTime}>
                        + Add time
                      </button>
                    )}
                  </div>
                ))}
              </div>
              {renderSelect('frequency', 'How often?', ['daily', 'weekly', 'interval', 'custom'])}
              {(v.frequency === 'weekly' || v.frequency === 'custom') && (
                <div className="day-picker">
                  <span className="schedule-label">Days of the week</span>
                  <div>
                    {days.map(([label, day]) => (
                      <button type="button" key={label} className={v.days_of_week.includes(day) ? 'day-chip selected' : 'day-chip'} onClick={() => toggleDay(day)}>
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {v.frequency === 'interval' && (
                <div className="form-two-col">
                  {renderField('interval_value', 'Every', 'number')}
                  {renderSelect('interval_unit', 'Interval unit', ['hours', 'days', 'weeks'])}
                </div>
              )}
              {
                <div className="form-two-col">
                  {renderField('start_date', 'Starts', 'date')}
                  {renderField('end_date', 'Ends', 'date', false)}
                </div>
              }
            </>
          )}
          {section === 'Medical records' && (
            <>
              {renderField('title', 'Record name')}
              {renderField('type', 'Type')}
            </>
          )}
          {section === 'Expenses' && (
            <>
              {renderField('label', 'Description')}
              {renderField('amount', 'Amount', 'number')}
            </>
          )}
          {section === 'Symptoms & history' && (
            <>
              {renderField('label', 'How are you feeling?')}
              {renderField('note', 'Notes', 'text', false)}
            </>
          )}
          <button className="primary submit">
            <Plus size={18} /> Save
          </button>
        </form>
      </div>
    </div>
  );
}
export default App;
