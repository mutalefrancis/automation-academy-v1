import { useEffect, useState, type FormEvent } from 'react';
import { Users, BookOpen, Plus, Trash2 } from 'lucide-react';
import { supabase, type Profile } from '../lib/supabase';

type Enrollment = {
  id: string;
  student_id: string;
  course_id: string;
  status: string;
  enrolled_at: string;
  student: { full_name: string; email: string } | null;
  course: { title: string; category: string; status: string } | null;
};
type Course = { id: string; title: string; status: string };

const dateLabel = (v: string) => new Date(v).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'});

export function EnrolmentsPage() {
  const [enrolments, setEnrolments] = useState<Enrollment[]>([]);
  const [students, setStudents] = useState<Profile[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('');
  const [busyRow, setBusyRow] = useState('');

  const load = async () => {
    const [eRes, sRes, cRes] = await Promise.all([
      supabase!.from('enrollments')
        .select('id,student_id,course_id,status,enrolled_at,student:profiles!enrollments_student_id_fkey(full_name,email),course:courses!enrollments_course_id_fkey(title,category,status)')
        .order('enrolled_at', { ascending: false }),
      supabase!.from('profiles').select('id,full_name,email').eq('role','student').eq('status','approved').order('full_name'),
      supabase!.from('courses').select('id,title,status').eq('status','published').order('title'),
    ]);
    setEnrolments((eRes.data ?? []) as unknown as Enrollment[]);
    setStudents((sRes.data ?? []) as Profile[]);
    setCourses((cRes.data ?? []) as Course[]);
    setLoading(false);
  };
  useEffect(() => { void load(); }, []);

  const enrol = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !selectedCourse) return;
    setBusy(true); setMessage('');
    const { error } = await supabase!.from('enrollments').insert({ student_id: selectedStudent, course_id: selectedCourse, status: 'active' });
    setBusy(false);
    if (error) setMessage(error.message);
    else { setMessage('Student enrolled.'); setSelectedStudent(''); setSelectedCourse(''); void load(); }
  };

  const remove = async (id: string) => {
    if (!window.confirm('Remove this enrolment?')) return;
    setBusyRow(id); setMessage('');
    const { error } = await supabase!.from('enrollments').delete().eq('id', id);
    setBusyRow('');
    if (error) setMessage(error.message);
    else { setMessage('Enrolment removed.'); void load(); }
  };

  return <>
    <div className="page-heading"><div><span className="eyebrow">ACADEMY RECORDS</span><h1>Enrolments</h1><p>Manage student course enrolments.</p></div><div className="heading-icon"><BookOpen size={23}/></div></div>
    {message && <div className="success-box page-message">{message}</div>}

    <form className="panel-form" onSubmit={enrol}>
      <div className="section-heading"><div><h2>Manually enrol a student</h2><p>Enrol an approved learner into a published course.</p></div></div>
      <div className="staff-add-row">
        <select value={selectedStudent} onChange={e=>setSelectedStudent(e.target.value)}>
          <option value="">Select a student</option>
          {students.map(s=><option key={s.id} value={s.id}>{s.full_name} â€” {s.email}</option>)}
        </select>
        <select value={selectedCourse} onChange={e=>setSelectedCourse(e.target.value)}>
          <option value="">Select a course</option>
          {courses.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}
        </select>
        <button className="primary-button" disabled={!selectedStudent||!selectedCourse||busy}><Plus size={16}/>{busy?'Enrolling...':'Enrol'}</button>
      </div>
    </form>

    {loading ? <div className="empty-state">Loading enrolments...</div>
    : enrolments.length === 0 ? <div className="empty-state"><Users size={28}/><strong>No enrolments yet</strong><span>Students will appear here once they enrol.</span></div>
    : <div className="table-card"><div className="table-scroll"><table className="data-table">
      <thead><tr><th>Student</th><th>Course</th><th>Enrolled</th><th>Status</th><th>Action</th></tr></thead>
      <tbody>{enrolments.map(en=><tr key={en.id}>
        <td><strong>{en.student?.full_name ?? 'Unknown'}</strong><small>{en.student?.email ?? ''}</small></td>
        <td>{en.course?.title ?? '-'}</td>
        <td>{dateLabel(en.enrolled_at)}</td>
        <td><span className={`status-pill ${en.status}`}>{en.status}</span></td>
        <td><button className="reject-button" disabled={busyRow===en.id} onClick={()=>void remove(en.id)}><Trash2 size={13}/> Remove</button></td>
      </tr>)}</tbody>
    </table></div></div>}
  </>;
}