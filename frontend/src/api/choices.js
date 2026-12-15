import api from './axiosInstance';
import { title } from '../utils/title';

const encode = encodeURIComponent;
const unwrap = (r) => r.data.data;
async function rows(path, params, signal) {
  const page = async (n) =>
    unwrap(await api.get(path, { params: { ...params, page: n, size: 100 }, signal }));
  const first = await page(0);
  if (Array.isArray(first)) return first;
  const all = [...(first?.content || [])];
  for (let n = 1; n < (first?.totalPages || 1); n++) all.push(...(await page(n)).content);
  return all;
}
export function kindFor(name, op) {
  if (name === 'id') {
    if (op.path.includes('/readiness/students/')) return 'student';
    if (op.path.includes('/readiness/applications/')) return 'application';
    if (op.path.includes('/readiness/placements/')) return 'placement';
    if (op.path.includes('/courses/skills/')) return 'skill';
    return (
      {
        'student-evaluations': 'evaluation',
        'study-materials': 'material',
        'mock-interviews': 'interview',
        quizzes: 'quiz',
        companies: 'company',
      }[op.group] || op.group.replace(/s$/, '')
    );
  }
  return name.replace(/Ids?$/, '');
}
function describe(r, i, kind) {
  const person = [r.firstName, r.lastName].filter(Boolean).join(' ');
  const principal =
    r.name || person || r.studentName || r.title || r.fileName || r.questionText || r.placementTitle;
  const date = r.scheduledAt || r.evaluatedAt || r.createdAt;
  const label = [
    principal || title(kind) + ' ' + (i + 1),
    r.email || r.studentEmail,
    r.companyName,
    r.studentName && r.placementTitle,
    r.batchName,
    r.interviewType,
    date && new Date(date).toLocaleDateString(),
  ]
    .filter(Boolean)
    .join(' · ');
  return {
    id: kind === 'student' ? r.studentId || r.id : r.id || r.assignmentId || r.fileId || r.questionId,
    label,
  };
}
const routes = {
  student: '/admin/users',
  user: '/admin/users',
  trainer: '/admin/users',
  department: '/admin/departments',
  course: '/admin/courses',
  batch: '/admin/batches',
  skill: '/admin/courses/skills',
  application: '/hr/applications',
  company: '/hr/companies',
  notification: '/notifications/me',
  interview: '/trainer/mock-interviews',
};
export async function optionsFor({ role, kind, batch, parent, student, op, signal }) {
  const prefix = '/' + role.toLowerCase();
  const one = async (path) => unwrap(await api.get(path, { signal }));
  let items;
  if (kind === 'student' && role === 'TRAINER') {
    if (!batch) return [];
    items = (await one('/trainer/student-evaluations/batch/' + encode(batch))).students;
  } else if (kind === 'student' && role === 'STUDENT') {
    items = [await one('/profile')];
  } else if (kind === 'batch' && role === 'STUDENT') items = await one('/student/options/batches');
  else if (kind === 'department' && role === 'HR') items = await one('/hr/options/departments');
  else if (kind === 'application' && role === 'ADMIN')
    items = student ? await one('/admin/options/applications?studentId=' + encode(student)) : [];
  else if (kind === 'evaluation')
    items = student ? await one('/trainer/student-evaluations/student/' + encode(student)) : [];
  else if (kind === 'student' && batch && role === 'ADMIN') {
    const students = await rows('/admin/users', { role: 'STUDENT' }, signal);
    const members = new Set((await one('/admin/batches/' + encode(batch))).studentIds);
    items = students.filter((s) => members.has(s.id));
  } else if (kind === 'file') {
    if (!parent) return [];
    let path = prefix + '/' + op.group + '/' + encode(parent);
    if (op.path.includes('/submissions/')) {
      if (!student) return [];
      path += '/submissions/' + encode(student);
    }
    const r = await one(path);
    items = r.files || r.referenceFiles || r.answers?.flatMap((a) => a.files || []) || [];
  } else if (kind === 'question') {
    if (!parent) return [];
    if (role === 'TRAINER') items = await one('/trainer/assessments/' + encode(parent) + '/questions');
    else {
      const record = (await rows('/student/assessments', {}, signal)).find((a) => a.id === parent);
      items = record?.questionIds?.map((id, i) => ({ id, name: 'Question ' + (i + 1) })) || [];
    }
  } else {
    const url = kind === 'placement' ? prefix + '/placements' : routes[kind] || prefix + '/' + op.group;
    const params = ['trainer', 'student'].includes(kind) ? { role: kind.toUpperCase() } : {};
    items = await rows(url, params, signal);
  }
  return (items || []).map((r, i) => describe(r, i, kind)).filter((item) => item.id);
}
