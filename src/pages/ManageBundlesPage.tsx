import { useEffect, useState, type FormEvent } from 'react';
import { Package, Plus, Trash2, Edit3, Check } from 'lucide-react';
import { supabase } from '../lib/supabase';

type Bundle = {
  id: string;
  name: string;
  description: string;
  price: number;
  currency: string;
  active: boolean;
  sort_order: number;
  bundle_courses: { course_id: string; courses: { title: string } | null }[];
};
type Course = { id: string; title: string; status: string };

export function ManageBundlesPage() {
  const [bundles, setBundles] = useState<Bundle[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [sortOrder, setSortOrder] = useState('0');
  const [active, setActive] = useState(true);
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);

  const load = async () => {
    const [bRes, cRes] = await Promise.all([
      supabase!.from('bundles').select('*,bundle_courses(course_id,courses(title))').order('sort_order'),
      supabase!.from('courses').select('id,title,status').order('title'),
    ]);
    setBundles((bRes.data ?? []) as unknown as Bundle[]);
    setCourses((cRes.data ?? []) as Course[]);
    setLoading(false);
  };
  useEffect(() => { void load(); }, []);

  const reset = () => {
    setEditingId(null); setName(''); setDescription(''); setPrice(''); setSortOrder('0'); setActive(true); setSelectedCourseIds([]); setShowForm(false);
  };
  const openNew = () => { reset(); setMessage(''); setShowForm(true); };
  const openEdit = (b: Bundle) => {
    setEditingId(b.id); setName(b.name); setDescription(b.description); setPrice(String(b.price)); setSortOrder(String(b.sort_order)); setActive(b.active);
    setSelectedCourseIds(b.bundle_courses.map(bc => bc.course_id)); setMessage(''); setShowForm(true);
  };

  const toggleCourse = (id: string) => {
    setSelectedCourseIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setMessage('');
    const payload = { name, description, price: parseFloat(price) || 0, active, sort_order: parseInt(sortOrder) || 0 };
    let error;
    let bundleId = editingId;
    if (editingId) {
      ({ error } = await supabase!.from('bundles').update(payload).eq('id', editingId));
    } else {
      const res = await supabase!.from('bundles').insert(payload).select('id').single();
      error = res.error; bundleId = res.data?.id;
    }
    if (error) { setMessage(error.message); setBusy(false); return; }
    if (bundleId) {
      const { error: rpcErr } = await supabase!.rpc('set_bundle_courses', { p_bundle_id: bundleId, p_course_ids: selectedCourseIds });
      if (rpcErr) { setMessage(rpcErr.message); setBusy(false); return; }
    }
    setBusy(false); setMessage(editingId ? 'Bundle updated.' : 'Bundle created.'); reset(); void load();
  };

  const remove = async (b: Bundle) => {
    if (!window.confirm(`Delete "${b.name}"?`)) return;
    setMessage('');
    const { error } = await supabase!.from('bundles').delete().eq('id', b.id);
    if (error) setMessage(error.message);
    else { setMessage('Bundle deleted.'); void load(); }
  };

  return <>
    <div className="page-heading"><div><span className="eyebrow">BUNDLE MANAGEMENT</span><h1>Manage bundles</h1><p>Edit bundle names, prices, and linked courses.</p></div><button className="primary-button compact" onClick={openNew}><Plus size={17}/> New bundle</button></div>
    {message && <div className="success-box page-message">{message}</div>}
    {showForm && <form className="panel-form" onSubmit={save}>
      <div className="section-heading"><div><h2>{editingId ? 'Edit bundle' : 'Create bundle'}</h2><p>Define bundle details and link courses.</p></div></div>
      <label>Bundle name<input value={name} onChange={e=>setName(e.target.value)} required /></label>
      <label>Description<textarea rows={3} value={description} onChange={e=>setDescription(e.target.value)} required /></label>
      <div className="staff-add-row">
        <label>Price (ZMW)<input type="number" step="0.01" value={price} onChange={e=>setPrice(e.target.value)} required /></label>
        <label>Sort order<input type="number" value={sortOrder} onChange={e=>setSortOrder(e.target.value)} /></label>
      </div>
      <label style={{display:'flex',alignItems:'center',gap:'8px'}}>
        <input type="checkbox" checked={active} onChange={e=>setActive(e.target.checked)} /> Active (visible to students)
      </label>
      <div className="section-heading"><div><h3 style={{margin:0,fontSize:13,fontFamily:'Manrope'}}>Included courses</h3><p>Select courses included in this bundle.</p></div></div>
      <div style={{display:'flex',flexWrap:'wrap',gap:'8px'}}>
        {courses.map(c=><button type="button" key={c.id} onClick={()=>toggleCourse(c.id)} className={`filter-chip ${selectedCourseIds.includes(c.id)?'active':''}`}>{selectedCourseIds.includes(c.id)&&<Check size={12}/>} {c.title}</button>)}
      </div>
      <div className="form-actions">
        <button type="button" className="secondary-button" onClick={reset}>Cancel</button>
        <button className="primary-button" disabled={busy}>{busy?'Saving...':'Save bundle'}</button>
      </div>
    </form>}
    {loading ? <div className="empty-state">Loading bundles...</div>
    : bundles.length === 0 ? <div className="empty-state"><Package size={28}/><strong>No bundles yet</strong><span>Create the first bundle.</span></div>
    : <div className="bundle-grid">{bundles.map(b=><article className="bundle-card" key={b.id}>
      <div className="bundle-head"><div className="bundle-icon"><Package size={20}/></div><span className="bundle-price">{b.currency} {b.price.toFixed(0)}</span></div>
      <h3>{b.name}</h3>
      <p>{b.description}</p>
      <div className="bundle-tags">
        {b.bundle_courses.map(bc=><span className="bundle-tag" key={bc.course_id}>{bc.courses?.title ?? 'Unknown'}</span>)}
        {!b.active && <span className="bundle-tag" style={{background:'#fff0ef',color:'#b24f48'}}>Inactive</span>}
      </div>
      <div style={{display:'flex',gap:'8px',marginTop:'auto',paddingTop:'12px'}}>
        <button className="edit-button" onClick={()=>openEdit(b)}><Edit3 size={13}/> Edit</button>
        <button className="reject-button" onClick={()=>void remove(b)}><Trash2 size={13}/> Delete</button>
      </div>
    </article>)}</div>}
  </>;
}