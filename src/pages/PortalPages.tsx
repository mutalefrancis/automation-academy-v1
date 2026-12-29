import { useEffect, useState, type FormEvent } from 'react';
import { BookOpen, Megaphone, Plus, Users, CalendarDays, ArrowUpRight, Check, X, UserPlus, Package, Bell, Pencil, Trash2, Star, Search, UserX } from 'lucide-react';
import { supabase, type Profile } from '../lib/supabase';
import { useAuth } from '../lib/AuthContext';

type Post={id:string;title:string;body:string;category:string;link_url:string|null;created_at:string;author_id:string;featured?:boolean;author:{full_name:string}|null};
type Course={id:string;title:string;description:string;category:string;status:string;created_at:string;created_by:string|null};
type CourseWithTutor=Course & {tutor_name?:string};
type Bundle={id:string;name:string;description:string;price:number;currency:string;sort_order:number;bundle_courses:{course_id:string;courses:{title:string;status:string}|null}[]};
type BundleRequest={id:string;student_id:string;bundle_id:string;status:string;created_at:string;student:{full_name:string;email:string}|null;bundle:{name:string}|null};
type StaffRow={id:string;full_name:string;role:string;avatar_url?:string|null;tutor_bio?:string|null;average_rating?:number|null;rating_count?:number};

const dateLabel=(value:string)=>new Date(value).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'});
const priceLabel=(price:number,currency:string)=>`${currency} ${price.toFixed(0)}`;

async function loadTutorNameMap(ids:string[]):Promise<Record<string,string>>{
  const unique=[...new Set(ids.filter(Boolean))];
  if(!unique.length)return {};
  const {data}=await supabase!.from('staff_directory').select('id,full_name').in('id',unique);
  const map:Record<string,string>={};
  ((data??[]) as {id:string;full_name:string}[]).forEach(s=>{map[s.id]=s.full_name;});
  return map;
}

export function HallPage(){
  const [posts,setPosts]=useState<Post[]>([]);
  const [staff,setStaff]=useState<StaffRow[]>([]);
  const [loading,setLoading]=useState(true);
  const [filter,setFilter]=useState('All');
  const load=async()=>{
    const {data}=await supabase!.from('posts').select('id,title,body,category,link_url,created_at,author_id,featured').eq('published',true).order('featured',{ascending:false}).order('created_at',{ascending:false});
    const rawPosts=(data??[]) as Omit<Post,'author'>[];
    const staffMap=await loadTutorNameMap(rawPosts.map(p=>p.author_id));
    const {data:allStaff}=await supabase!.from('staff_directory').select('id,full_name,role,avatar_url').order('full_name');
    setStaff((allStaff??[]) as StaffRow[]);
    setPosts(rawPosts.map(p=>({...p,author:{full_name:staffMap[p.author_id]??''}})));
    setLoading(false);
  };
  useEffect(()=>{void load();},[]);
  const featured=posts.find(p=>p.featured);
  const filtered=(filter==='All'?posts:posts.filter(p=>p.category===filter)).filter(p=>p.id!==featured?.id);
  return <>
    <div className="page-heading"><div><span className="eyebrow">YOUR ACADEMY SPACE</span><h1>Main Hall</h1><p>News, learning opportunities and updates from the academy.</p></div><div className="heading-icon"><Megaphone size={23}/></div></div>
    <section className="welcome-banner"><div><span className="banner-kicker">AUTOMATION ACADEMY</span><h2>Learn. Build. Automate.</h2><p>Stay connected with your learning community.</p></div><div className="banner-symbol"><BookOpen size={56}/></div></section>
    {staff.length>0&&<>
      <div className="section-heading"><div><h2>Academy staff</h2><p>The people guiding your learning</p></div><a className="section-link" href="/staff">View all <ArrowUpRight size={14}/></a></div>
      <div className="staff-strip">{staff.slice(0,4).map(person=><a className="staff-strip-card" key={person.id} href="/staff"><div className="staff-avatar small">{person.full_name.charAt(0)}</div><div><strong>{person.full_name}</strong><span>{person.role==='admin'?'Administrator':'Tutor'}</span></div></a>)}</div>
    </>}
    {featured && <section className="featured-post">
      <div className="featured-badge"><Star size={13}/> Featured announcement</div>
      <span className="category-pill">{featured.category}</span>
      <h2>{featured.title}</h2>
      <p>{featured.body}</p>
      <div className="post-footer"><span className="author-dot">{featured.author?.full_name?.charAt(0)??'A'}</span><span>Posted by {featured.author?.full_name||'Academy team'}</span><span>· {dateLabel(featured.created_at)}</span>{featured.link_url&&<a href={featured.link_url} target="_blank" rel="noreferrer">Open resource <ArrowUpRight size={14}/></a>}</div>
    </section>}
    <div className="section-heading"><div><h2>Latest updates</h2><p>What's happening at the academy</p></div></div>
    <div className="filter-row">{['All','News','Courses','Videos','Notices'].map(x=><button key={x} onClick={()=>setFilter(x)} className={`filter-chip ${filter===x?'active':''}`}>{x}</button>)}</div>
    {loading?<div className="empty-state">Loading updates...</div>:filtered.length===0?<div className="empty-state"><Bell size={28}/><strong>No updates yet</strong><span>New academy announcements will appear here.</span></div>:<div className="post-list">{filtered.map(post=><article className="post-card" key={post.id}><div className="post-meta"><span className="category-pill">{post.category}</span><span>{dateLabel(post.created_at)}</span></div><h3>{post.title}</h3><p className="post-body">{post.body}</p><div className="post-footer"><span className="author-dot">{post.author?.full_name?.charAt(0)??'A'}</span><span>Posted by {post.author?.full_name||'Academy team'}</span>{post.link_url&&<a href={post.link_url} target="_blank" rel="noreferrer">Open resource <ArrowUpRight size={14}/></a>}</div></article>)}</div>}
  </>;
}

export function CoursesPage(){
  const {user,profile}=useAuth();
  const isStudent=profile?.role==='student';
  const [courses,setCourses]=useState<CourseWithTutor[]>([]);
  const [bundles,setBundles]=useState<Bundle[]>([]);
  const [enrolledIds,setEnrolledIds]=useState<Set<string>>(new Set());
  const [bundleRequests,setBundleRequests]=useState<Record<string,'pending'|'approved'|'rejected'>>({});
  const [loading,setLoading]=useState(true);
  const [busyCourse,setBusyCourse]=useState('');
  const [busyBundle,setBusyBundle]=useState('');
  const [message,setMessage]=useState('');
  const [search,setSearch]=useState('');

  const load=async()=>{
    const [cRes,bRes,eRes,brRes]=await Promise.all([
      supabase!.from('courses').select('*').eq('status','published').order('created_at',{ascending:false}),
      supabase!.from('bundles').select('*,bundle_courses(course_id,courses(title,status))').eq('active',true).order('sort_order'),
      isStudent&&user?supabase!.from('enrollments').select('course_id').eq('student_id',user.id):Promise.resolve({data:[]}),
      isStudent&&user?supabase!.from('bundle_requests').select('bundle_id,status').eq('student_id',user.id):Promise.resolve({data:[]})
    ]);
    const rawCourses=(cRes.data??[]) as Course[];
    const tutorMap=await loadTutorNameMap(rawCourses.map(c=>c.created_by||''));
    setCourses(rawCourses.map(c=>({...c,tutor_name:tutorMap[c.created_by||'']||''})));
    setBundles((bRes.data??[]) as unknown as Bundle[]);
    setEnrolledIds(new Set(((eRes.data??[]) as {course_id:string}[]).map(e=>e.course_id)));
    const map:Record<string,'pending'|'approved'|'rejected'>={};
    ((brRes.data??[]) as {bundle_id:string;status:'pending'|'approved'|'rejected'}[]).forEach(r=>{map[r.bundle_id]=r.status;});
    setBundleRequests(map);
    setLoading(false);
  };
  useEffect(()=>{void load();},[user,isStudent]);

  const enrol=async(courseId:string)=>{
    if(!user||!isStudent)return;
    setBusyCourse(courseId);setMessage('');
    const {error}=await supabase!.from('enrollments').insert({student_id:user.id,course_id:courseId,status:'active'});
    setBusyCourse('');
    if(error)setMessage(error.message);else{setMessage('Enrolled successfully.');void load();}
  };

  const chooseBundle=async(bundleId:string)=>{
    if(!user||!isStudent)return;
    setBusyBundle(bundleId);setMessage('');
    const {error}=await supabase!.from('bundle_requests').insert({student_id:user.id,bundle_id:bundleId,status:'pending'});
    setBusyBundle('');
    if(error)setMessage(error.message);else{setMessage('Bundle request sent. An administrator will review it.');void load();}
  };

  const q=search.trim().toLowerCase();
  const filteredCourses=q?courses.filter(c=>c.title.toLowerCase().includes(q)||c.description.toLowerCase().includes(q)||c.category.toLowerCase().includes(q)||(c.tutor_name||'').toLowerCase().includes(q)):courses;

  return <>
    <div className="page-heading"><div><span className="eyebrow">LEARNING DIRECTORY</span><h1>Courses &amp; Bundles</h1><p>Explore programmes and tutoring bundles offered by Automation Academy.</p></div><div className="heading-icon"><BookOpen size={23}/></div></div>
    {!isStudent&&<div className="success-box page-message">Preview mode: only students can choose bundles or enrol in courses.</div>}
    {message&&<div className="success-box page-message">{message}</div>}

    <div className="section-heading"><div><h2>Tutoring bundles</h2><p>Choose a bundle for focused or ongoing support</p></div></div>
    {bundles.length===0?<div className="empty-state"><Package size={28}/><strong>No bundles available</strong><span>Check back soon.</span></div>:<div className="bundle-grid">{bundles.map(b=>{
      const reqStatus=bundleRequests[b.id];
      const courseTitles=(b.bundle_courses??[]).map(bc=>bc.courses?.title).filter(Boolean) as string[];
      return <article className="bundle-card" key={b.id}>
        <div className="bundle-head"><div className="bundle-icon"><Package size={20}/></div><span className="bundle-price">{priceLabel(b.price,b.currency)}</span></div>
        <h3>{b.name}</h3>
        <p>{b.description}</p>
        {courseTitles.length>0&&<div className="bundle-tags">{courseTitles.map(t=><span className="bundle-tag" key={t}>{t}</span>)}</div>}
        {isStudent && (
          reqStatus==='approved'?<span className="enrolled-pill"><Check size={14}/> Active - enrolled</span>
          :reqStatus==='pending'?<span className="pending-pill">Request pending</span>
          :reqStatus==='rejected'?<span className="rejected-pill">Request rejected</span>
          :<button className="primary-button compact" disabled={busyBundle===b.id} onClick={()=>void chooseBundle(b.id)}>{busyBundle===b.id?'Sending...':'Choose bundle'}</button>
        )}
      </article>;
    })}</div>}

    <div className="section-heading"><div><h2>Courses</h2><p>{isStudent?'Enrol directly in individual published courses':'Published courses available to learners'}</p></div></div>
    <div className="search-row">
      <Search size={16}/>
      <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search courses by title, category or tutor name..." />
    </div>
    {loading?<div className="empty-state">Loading courses...</div>:courses.length===0?<div className="empty-state"><BookOpen size={28}/><strong>No published courses yet</strong><span>When the academy publishes courses, they will appear here.</span></div>:filteredCourses.length===0?<div className="empty-state"><Search size={28}/><strong>No courses match your search</strong><span>Try a different title or tutor name.</span></div>:<div className="course-grid">{filteredCourses.map(c=>{
      const isEnrolled=enrolledIds.has(c.id);
      return <article className="course-card" key={c.id}>
        <div className="course-art"><BookOpen size={30}/><span>{c.category}</span></div>
        <div className="course-card-body">
          <h3>{c.title}</h3>
          {c.tutor_name&&<span className="course-tutor">Tutor: {c.tutor_name}</span>}
          <p>{c.description}</p>
          <div className="course-footer-row">
            <span className="course-date">Added {dateLabel(c.created_at)}</span>
            {isStudent && (isEnrolled
              ? <span className="enrolled-pill"><Check size={14}/> Enrolled</span>
              : <button className="primary-button compact" disabled={busyCourse===c.id} onClick={()=>void enrol(c.id)}>{busyCourse===c.id?'Enrolling...':'Enrol'}</button>
            )}
          </div>
        </div>
      </article>;
    })}</div>}
  </>;
}

export function DashboardPage(){
  const {profile}=useAuth();
  const isAdmin = profile?.role === 'admin';
  const [stats,setStats]=useState({pending:0,students:0,courses:0,posts:0,requests:0});
  const [recentPosts,setRecentPosts]=useState<Post[]>([]);
  const [showPost,setShowPost]=useState(false);const [title,setTitle]=useState('');const [body,setBody]=useState('');const [category,setCategory]=useState('News');const [link,setLink]=useState('');const [message,setMessage]=useState('');const [busy,setBusy]=useState(false);

  const load=async()=>{
    const [pending,students,courses,posts,requests,pRes]=await Promise.all([
      supabase!.from('profiles').select('id',{count:'exact',head:true}).eq('role','student').eq('status','pending'),
      supabase!.from('profiles').select('id',{count:'exact',head:true}).eq('role','student').eq('status','approved'),
      supabase!.from('courses').select('id',{count:'exact',head:true}),
      supabase!.from('posts').select('id',{count:'exact',head:true}),
      supabase!.from('bundle_requests').select('id',{count:'exact',head:true}).eq('status','pending'),
      supabase!.from('posts').select('id,title,featured,created_at,category').order('created_at',{ascending:false}).limit(10),
    ]);
    setStats({pending:pending.count??0,students:students.count??0,courses:courses.count??0,posts:posts.count??0,requests:requests.count??0});
    setRecentPosts((pRes.data??[]) as Post[]);
  };
  useEffect(()=>{void load();},[]);

  const publish=async(e:FormEvent)=>{e.preventDefault();setBusy(true);setMessage('');const {error}=await supabase!.from('posts').insert({title,body,category,link_url:link||null,author_id:profile!.id,published:true});setBusy(false);if(error)setMessage(error.message);else{setMessage('Announcement published.');setTitle('');setBody('');setLink('');setShowPost(false);void load();}};

  const toggleFeature=async(id:string,current:boolean)=>{
    const {error}=await supabase!.rpc('set_post_featured',{p_post_id:id,p_featured:!current});
    if(error)setMessage(error.message);else{setMessage(!current?'Post featured.':'Post unfeatured.');void load();}
  };

  return <><div className="page-heading"><div><span className="eyebrow">ACADEMY MANAGEMENT</span><h1>Tutor dashboard</h1><p>Manage the academy's content and community.</p></div><button className="primary-button compact" onClick={()=>setShowPost(!showPost)}><Plus size={17}/> Create post</button></div>
    <div className="stats-grid">
      {isAdmin && <div className="stat-card"><span>Pending learners</span><strong>{stats.pending}</strong><small>Awaiting approval</small></div>}
      {isAdmin && <div className="stat-card"><span>Approved learners</span><strong>{stats.students}</strong><small>Active accounts</small></div>}
      <div className="stat-card"><span>Courses</span><strong>{stats.courses}</strong><small>All courses</small></div>
      <div className="stat-card"><span>Hall posts</span><strong>{stats.posts}</strong><small>Published updates</small></div>
      {isAdmin && <div className="stat-card"><span>Pending requests</span><strong>{stats.requests}</strong><small>Bundle requests</small></div>}
    </div>
    {showPost&&<form className="panel-form" onSubmit={publish}><div className="section-heading"><div><h2>New Main Hall post</h2><p>Share an update with academy members.</p></div></div><label>Post title<input value={title} onChange={e=>setTitle(e.target.value)} required/></label><label>Category<select value={category} onChange={e=>setCategory(e.target.value)}><option>News</option><option>Courses</option><option>Videos</option><option>Notices</option></select></label><label>Message<textarea value={body} onChange={e=>setBody(e.target.value)} rows={4} required/></label><label>Related link <span className="optional">(optional)</span><input type="url" value={link} onChange={e=>setLink(e.target.value)} placeholder="https://..."/></label>{message&&<div className="success-box">{message}</div>}<div className="form-actions"><button type="button" className="secondary-button" onClick={()=>setShowPost(false)}>Cancel</button><button className="primary-button" disabled={busy}>{busy?'Publishing...':'Publish post'}</button></div></form>}

    {isAdmin && <div className="panel-form">
      <div className="section-heading"><div><h2>Main Hall posts</h2><p>Choose one post to feature on Main Hall.</p></div></div>
      {recentPosts.length===0?<div className="empty-state">No posts yet.</div>:<div className="table-card"><div className="table-scroll"><table className="data-table"><thead><tr><th>Title</th><th>Category</th><th>Date</th><th>Featured</th></tr></thead><tbody>{recentPosts.map(p=><tr key={p.id}><td><strong>{p.title}</strong></td><td>{p.category}</td><td>{dateLabel(p.created_at)}</td><td><button onClick={()=>void toggleFeature(p.id,!!p.featured)} className={p.featured?'approve-button':'edit-button'}><Star size={13}/> {p.featured?'Unfeature':'Feature'}</button></td></tr>)}</tbody></table></div></div>}
    </div>}

    <div className="management-grid">
      <div className="management-card"><div className="management-icon"><Users/></div><h3>Learners</h3><p>{isAdmin?'Review new registrations and manage learner accounts.':'View learners registered in the academy.'}</p><a href="/learners">{isAdmin?'Manage learners':'View learners'} <ArrowUpRight size={14}/></a></div>
      <div className="management-card"><div className="management-icon"><BookOpen/></div><h3>Courses</h3><p>{isAdmin?'Create courses and keep the academy catalogue updated.':'Manage the courses you have created.'}</p><a href="/manage-courses">Manage courses <ArrowUpRight size={14}/></a></div>
      {isAdmin && <div className="management-card"><div className="management-icon"><Package/></div><h3>Bundle requests</h3><p>Review student requests for tutoring bundles.</p><a href="/bundle-requests">Manage requests <ArrowUpRight size={14}/></a></div>}
      {isAdmin && <div className="management-card"><div className="management-icon"><CalendarDays/></div><h3>Staff</h3><p>Maintain tutor profiles and academy staff information.</p><a href="/staff">Manage staff <ArrowUpRight size={14}/></a></div>}
      {isAdmin && <div className="management-card"><div className="management-icon"><Users/></div><h3>Enrolments</h3><p>View and manage student course enrolments.</p><a href="/enrolments">Manage enrolments <ArrowUpRight size={14}/></a></div>}
      {isAdmin && <div className="management-card"><div className="management-icon"><Package/></div><h3>Bundles</h3><p>Edit bundle prices, descriptions, and courses.</p><a href="/manage-bundles">Manage bundles <ArrowUpRight size={14}/></a></div>}
    </div>
    <p className="dashboard-note">Signed in as {profile?.full_name}.{!isAdmin && ' As a tutor, you can publish posts and manage your own courses.'}</p>
  </>;
}

export function LearnersPage(){
  const {profile}=useAuth();
  const isAdmin=profile?.role==='admin';
  const [learners,setLearners]=useState<Profile[]>([]);const [loading,setLoading]=useState(true);const [message,setMessage]=useState('');const [busyId,setBusyId]=useState('');
  const load=async()=>{const {data,error}=await supabase!.from('profiles').select('*').eq('role','student').order('created_at',{ascending:false});if(error)setMessage(error.message);setLearners((data??[]) as Profile[]);setLoading(false);};
  useEffect(()=>{void load();},[]);
  const review=async(id:string,decision:'approved'|'rejected')=>{setBusyId(id);setMessage('');const {error}=await supabase!.rpc('review_student',{p_student_id:id,p_decision:decision});setBusyId('');if(error)setMessage(error.message);else{setMessage(`Learner ${decision}.`);void load();}};
  const approveTutor=async(id:string)=>{setBusyId(id);setMessage('');const {error}=await supabase!.rpc('approve_tutor_applicant',{p_user_id:id});setBusyId('');if(error)setMessage(error.message);else{setMessage('Tutor applicant approved.');void load();}};
  return <><div className="page-heading"><div><span className="eyebrow">LEARNER DIRECTORY</span><h1>{isAdmin?'Manage learners':'Learners'}</h1><p>{isAdmin?'All learners registered in the academy. Approve or reject pending requests.':'All learners registered in the academy.'}</p></div><div className="heading-icon"><Users size={23}/></div></div>{message&&<div className="success-box page-message">{message}</div>}{loading?<div className="empty-state">Loading learners...</div>:learners.length===0?<div className="empty-state"><Users size={28}/><strong>No learner accounts yet</strong><span>New registrations will appear here.</span></div>:<div className="table-card"><div className="table-scroll"><table className="data-table"><thead><tr><th>Learner</th><th>Registered</th><th>Status</th>{isAdmin&&<th>Action</th>}</tr></thead><tbody>{learners.map(person=><tr key={person.id}><td><strong>{person.full_name}</strong><small>{person.email}</small>{person.requested_role==='tutor'&&<><br/><span className="category-pill">Tutor applicant</span>{person.tutor_bio&&<small>{person.tutor_bio}</small>}</>}</td><td>{dateLabel(person.created_at)}</td><td><span className={`status-pill ${person.status}`}>{person.status}</span></td>{isAdmin&&<td>{person.status==='pending'?<div className="inline-actions"><button className="approve-button" disabled={busyId===person.id} onClick={()=>void review(person.id,'approved')}><Check size={14}/> Approve</button>{person.requested_role==='tutor'&&<button className="approve-button" disabled={busyId===person.id} onClick={()=>void approveTutor(person.id)}><UserPlus size={14}/> Approve as tutor</button>}<button className="reject-button" disabled={busyId===person.id} onClick={()=>void review(person.id,'rejected')}><X size={14}/> Reject</button></div>:<span className="muted-cell">-</span>}</td>}</tr>)}</tbody></table></div></div>}</>;
}

export function ManageCoursesPage(){
  const {profile}=useAuth();
  const isAdmin=profile?.role==='admin';
  const [courses,setCourses]=useState<CourseWithTutor[]>([]);
  const [loading,setLoading]=useState(true);
  const [showForm,setShowForm]=useState(false);
  const [editingId,setEditingId]=useState<string|null>(null);
  const [title,setTitle]=useState('');
  const [description,setDescription]=useState('');
  const [category,setCategory]=useState('PLC');
  const [status,setStatus]=useState('draft');
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);

  const load=async()=>{
    const {data}=await supabase!.from('courses').select('*').order('created_at',{ascending:false});
    const raw=(data??[]) as Course[];
    const tutorMap=await loadTutorNameMap(raw.map(c=>c.created_by||''));
    setCourses(raw.map(c=>({...c,tutor_name:tutorMap[c.created_by||'']||''})));
    setLoading(false);
  };
  useEffect(()=>{void load();},[]);

  const resetForm=()=>{setEditingId(null);setTitle('');setDescription('');setCategory('PLC');setStatus('draft');setShowForm(false);};
  const openNew=()=>{resetForm();setMessage('');setShowForm(true);};
  const openEdit=(c:Course)=>{setEditingId(c.id);setTitle(c.title);setDescription(c.description);setCategory(c.category);setStatus(c.status);setMessage('');setShowForm(true);};

  const submit=async(e:FormEvent)=>{
    e.preventDefault();setBusy(true);setMessage('');
    const payload={title,description,category,status};
    let error;
    if(editingId){
      ({error}=await supabase!.from('courses').update(payload).eq('id',editingId));
    } else {
      ({error}=await supabase!.from('courses').insert({...payload,created_by:profile!.id}));
    }
    setBusy(false);
    if(error)setMessage(error.message);
    else{setMessage(editingId?'Course updated.':'Course created.');resetForm();void load();}
  };

  const changeStatus=async(id:string,next:string)=>{const {error}=await supabase!.from('courses').update({status:next}).eq('id',id);if(error)setMessage(error.message);else{setMessage(`Course ${next}.`);void load();}};

  const remove=async(c:Course)=>{
    if(!window.confirm(`Delete "${c.title}"? This cannot be undone.`))return;
    setMessage('');
    const {error}=await supabase!.from('courses').delete().eq('id',c.id);
    if(error)setMessage(error.message);else{setMessage('Course deleted.');void load();}
  };

  const visibleCourses = isAdmin ? courses : courses.filter(c=>c.created_by === profile?.id);

  return <>
    <div className="page-heading"><div><span className="eyebrow">ACADEMY CATALOGUE</span><h1>{isAdmin?'Manage courses':'My courses'}</h1><p>{isAdmin?'Create and maintain the courses displayed to learners.':'Create and manage the courses you tutor.'}</p></div><button className="primary-button compact" onClick={openNew}><Plus size={17}/> New course</button></div>
    {message&&<div className="success-box page-message">{message}</div>}
    {showForm&&<form className="panel-form" onSubmit={submit}>
      <div className="section-heading"><div><h2>{editingId?'Edit course':'Create a course'}</h2><p>{editingId?'Update the course details.':'Add a programme to the academy catalogue.'}</p></div></div>
      <label>Course title<input value={title} onChange={e=>setTitle(e.target.value)} required placeholder="e.g. Siemens S7-1200 Fundamentals"/></label>
      <label>Category<select value={category} onChange={e=>setCategory(e.target.value)}><option>PLC</option><option>HMI</option><option>Single Chip Technology</option><option>Mechatronics</option><option>General</option></select></label>
      <label>Description<textarea rows={3} value={description} onChange={e=>setDescription(e.target.value)} required/></label>
      <label>Publication status<select value={status} onChange={e=>setStatus(e.target.value)}><option value="draft">Save as draft</option><option value="published">Publish immediately</option><option value="archived">Archived</option></select></label>
      <div className="form-actions"><button type="button" className="secondary-button" onClick={resetForm}>Cancel</button><button className="primary-button" disabled={busy}>{busy?'Saving...':(editingId?'Save changes':'Save course')}</button></div>
    </form>}
    {loading?<div className="empty-state">Loading courses...</div>:visibleCourses.length===0?<div className="empty-state"><BookOpen size={28}/><strong>{isAdmin?'No courses created':'You have not created any courses yet'}</strong><span>{isAdmin?"Create the academy's first course.":'Click "New course" to add your first course.'}</span></div>:<div className="table-card"><div className="table-scroll"><table className="data-table"><thead><tr><th>Course</th><th>Tutor</th><th>Category</th><th>Status</th><th>Action</th></tr></thead><tbody>{visibleCourses.map(course=><tr key={course.id}><td><strong>{course.title}</strong><small>{course.description}</small></td><td>{course.tutor_name||'-'}</td><td>{course.category}</td><td><span className={`status-pill ${course.status}`}>{course.status}</span></td><td><div className="inline-actions"><button className="edit-button" onClick={()=>openEdit(course)}><Pencil size={13}/> Edit</button>{course.status==='published'?<button className="reject-button" onClick={()=>void changeStatus(course.id,'archived')}>Archive</button>:<button className="approve-button" onClick={()=>void changeStatus(course.id,'published')}>Publish</button>}{isAdmin&&<button className="reject-button" onClick={()=>void remove(course)}><Trash2 size={13}/> Delete</button>}</div></td></tr>)}</tbody></table></div></div>}
  </>;
}

export function BundleRequestsPage(){
  const [requests,setRequests]=useState<BundleRequest[]>([]);
  const [loading,setLoading]=useState(true);
  const [message,setMessage]=useState('');
  const [busyId,setBusyId]=useState('');

  const load=async()=>{
    const {data,error}=await supabase!
      .from('bundle_requests')
      .select('id,student_id,bundle_id,status,created_at,student:profiles!bundle_requests_student_id_fkey(full_name,email),bundle:bundles!bundle_requests_bundle_id_fkey(name)')
      .order('created_at',{ascending:false});
    if(error)setMessage(error.message);
    setRequests((data??[]) as unknown as BundleRequest[]);
    setLoading(false);
  };
  useEffect(()=>{void load();},[]);

  const approve=async(id:string)=>{setBusyId(id);setMessage('');const {error}=await supabase!.rpc('approve_bundle_request',{p_request_id:id});setBusyId('');if(error)setMessage(error.message);else{setMessage('Request approved and student enrolled in bundle courses.');void load();}};
  const reject=async(id:string)=>{setBusyId(id);setMessage('');const {error}=await supabase!.rpc('reject_bundle_request',{p_request_id:id});setBusyId('');if(error)setMessage(error.message);else{setMessage('Request rejected.');void load();}};

  return <><div className="page-heading"><div><span className="eyebrow">BUNDLE ENQUIRIES</span><h1>Bundle requests</h1><p>Review student requests for tutoring bundles.</p></div><div className="heading-icon"><Package size={23}/></div></div>
    {message&&<div className="success-box page-message">{message}</div>}
    {loading?<div className="empty-state">Loading requests...</div>:requests.length===0?<div className="empty-state"><Package size={28}/><strong>No bundle requests yet</strong><span>Student requests will appear here.</span></div>:<div className="table-card"><div className="table-scroll"><table className="data-table"><thead><tr><th>Student</th><th>Bundle</th><th>Requested</th><th>Status</th><th>Action</th></tr></thead><tbody>{requests.map(r=><tr key={r.id}><td><strong>{r.student?.full_name??'Unknown'}</strong><small>{r.student?.email??''}</small></td><td>{r.bundle?.name??'-'}</td><td>{dateLabel(r.created_at)}</td><td><span className={`status-pill ${r.status}`}>{r.status}</span></td><td>{r.status==='pending'?<div className="inline-actions"><button className="approve-button" disabled={busyId===r.id} onClick={()=>void approve(r.id)}><Check size={14}/> Approve</button><button className="reject-button" disabled={busyId===r.id} onClick={()=>void reject(r.id)}><X size={14}/> Reject</button></div>:<span className="muted-cell">-</span>}</td></tr>)}</tbody></table></div></div>}
  </>;
}

export function StaffPage(){
  const {profile}=useAuth();
  const isAdmin=profile?.role==='admin';
  const [staff,setStaff]=useState<StaffRow[]>([]);
  const [candidates,setCandidates]=useState<Profile[]>([]);
  const [selected,setSelected]=useState('');
  const [loading,setLoading]=useState(true);
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const [search,setSearch]=useState('');
  const [ratingInputs,setRatingInputs]=useState<Record<string,{rating:number;comment:string}>>({});
  const [busyRate,setBusyRate]=useState('');

  const load=async()=>{
    let list:StaffRow[]=[];
    if(isAdmin){
      const [a,b]=await Promise.all([
        supabase!.from('profiles').select('id,full_name,role,avatar_url,tutor_bio').in('role',['admin','tutor']).eq('status','approved').order('full_name'),
        supabase!.from('profiles').select('id,full_name,email').eq('role','student').eq('status','approved').order('full_name')
      ]);
      list=(a.data??[]) as StaffRow[];
      setCandidates((b.data??[]) as Profile[]);
    } else {
      const {data}=await supabase!.from('staff_directory').select('id,full_name,role,avatar_url,tutor_bio').order('full_name');
      list=(data??[]) as StaffRow[];
    }
    const {data:summ}=await supabase!.from('tutor_rating_summary').select('tutor_id,average_rating,rating_count');
    const sumMap:Record<string,{average_rating:number|null;rating_count:number}>={};
    ((summ??[]) as {tutor_id:string;average_rating:number|null;rating_count:number}[]).forEach(s=>{sumMap[s.tutor_id]={average_rating:s.average_rating===null?null:Number(s.average_rating),rating_count:s.rating_count};});
    setStaff(list.map(s=>({...s,average_rating:sumMap[s.id]?.average_rating??null,rating_count:sumMap[s.id]?.rating_count??0})));
    if(profile?.role==='student'){
      const {data:mine}=await supabase!.from('tutor_ratings').select('tutor_id,rating,comment').eq('student_id',profile.id);
      const ri:Record<string,{rating:number;comment:string}>={};
      ((mine??[]) as {tutor_id:string;rating:number;comment:string|null}[]).forEach(r=>{ri[r.tutor_id]={rating:r.rating,comment:r.comment??''};});
      setRatingInputs(ri);
    }
    setLoading(false);
  };
  useEffect(()=>{void load();},[isAdmin, profile?.id, profile?.role]);

  const promote=async()=>{if(!selected)return;setBusy(true);setMessage('');const {error}=await supabase!.rpc('set_academy_role',{p_user_id:selected,p_role:'tutor'});setBusy(false);if(error)setMessage(error.message);else{setMessage('Tutor added to staff.');setSelected('');void load();}};

  const saveRating=async(tutorId:string)=>{
    const input=ratingInputs[tutorId]||{rating:0,comment:''};
    if(!profile || input.rating<1){setMessage('Please select 1-5 stars first.');return;}
    setBusyRate(tutorId);setMessage('');
    const {error}=await supabase!.from('tutor_ratings').upsert({student_id:profile.id,tutor_id:tutorId,rating:input.rating,comment:input.comment.trim()||null,updated_at:new Date().toISOString()},{onConflict:'student_id,tutor_id'});
    setBusyRate('');
    if(error)setMessage(error.message);else{setMessage('Rating saved.');void load();}
  };

  const tutorAction=async(id:string,action:'demote'|'suspend'|'remove')=>{
    const labels={demote:'Demote this tutor to learner?',suspend:'Suspend this account?',remove:'Remove tutor access permanently? The account will be demoted and suspended.'};
    if(!window.confirm(labels[action]))return;
    setBusy(true);setMessage('');
    const fn=action==='demote'?'demote_tutor':action==='suspend'?'suspend_account':'remove_tutor_access';
    const {error}=await supabase!.rpc(fn,{p_user_id:id});
    setBusy(false);
    if(error)setMessage(error.message);else{setMessage('Tutor updated.');void load();}
  };

  const q=search.trim().toLowerCase();
  const filteredStaff=q?staff.filter(s=>s.full_name.toLowerCase().includes(q)||s.role.toLowerCase().includes(q)||(s.tutor_bio||'').toLowerCase().includes(q)):staff;

  return <>
    <div className="page-heading"><div><span className="eyebrow">THE PEOPLE BEHIND THE ACADEMY</span><h1>Academy staff</h1><p>{isAdmin?'View academy staff and appoint approved learners as tutors.':'Meet the people guiding your learning.'}</p></div><div className="heading-icon"><Users size={23}/></div></div>
    {message&&<div className="success-box page-message">{message}</div>}
    {isAdmin&&<div className="panel-form"><div className="section-heading"><div><h2>Add a tutor</h2><p>Select an existing approved learner to give them tutor access.</p></div></div><div className="staff-add-row"><select value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Select an approved learner</option>{candidates.map(person=><option value={person.id} key={person.id}>{person.full_name} - {person.email}</option>)}</select><button className="primary-button" disabled={!selected||busy} onClick={()=>void promote()}><UserPlus size={16}/>{busy?'Adding...':'Add as tutor'}</button></div></div>}
    <div className="search-row"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search staff by name or role..." /></div>
    {loading?<div className="empty-state">Loading staff...</div>:filteredStaff.length===0?<div className="empty-state"><Search size={28}/><strong>No staff match your search</strong><span>Try another name or role.</span></div>:<div className="staff-grid">{filteredStaff.map(person=><div className="staff-card" key={person.id}>
      <div className="staff-avatar">{person.full_name.charAt(0)}</div>
      <h3>{person.full_name}</h3>
      <span>{person.role==='admin'?'Administrator':'Tutor'}</span>
      {person.tutor_bio&&<p className="staff-bio">{person.tutor_bio}</p>}
      {person.role==='tutor'&&<div className="rating-summary"><Star size={14}/> {person.average_rating?`${person.average_rating} (${person.rating_count})`:'No ratings yet'}</div>}
      {profile?.role==='student'&&person.role==='tutor'&&<div className="rating-form">
        <div className="star-row">{[1,2,3,4,5].map(n=><button key={n} type="button" className={`star-btn ${(ratingInputs[person.id]?.rating||0)>=n?'active':''}`} onClick={()=>setRatingInputs(prev=>({...prev,[person.id]:{rating:n,comment:prev[person.id]?.comment||''}}))}><Star size={16}/></button>)}</div>
        <input value={ratingInputs[person.id]?.comment||''} onChange={e=>setRatingInputs(prev=>({...prev,[person.id]:{rating:prev[person.id]?.rating||0,comment:e.target.value}}))} placeholder="Optional comment"/>
        <button className="primary-button compact" disabled={busyRate===person.id} onClick={()=>void saveRating(person.id)}>{busyRate===person.id?'Saving...':'Rate tutor'}</button>
      </div>}
      {isAdmin&&person.role==='tutor'&&<div className="inline-actions" style={{justifyContent:'center',marginTop:'10px'}}>
        <button className="edit-button" disabled={busy} onClick={()=>void tutorAction(person.id,'demote')}>Demote</button>
        <button className="reject-button" disabled={busy} onClick={()=>void tutorAction(person.id,'suspend')}>Suspend</button>
        <button className="reject-button" disabled={busy} onClick={()=>void tutorAction(person.id,'remove')}><UserX size={12}/> Remove</button>
      </div>}
    </div>)}</div>}
  </>;
}