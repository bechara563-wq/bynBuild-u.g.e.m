import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  Plus,
  Search,
  Trash2,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import { StudentCharacterAvatar } from '../components/StudentCharacterAvatar';
import { SectionGlassIcon } from '../components/glass/GlassIcon3D';
import { GlassCard, GlassSkeleton } from '../components/glass/GlassPrimitives';
import { useAuth } from '../contexts/AuthContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { FIXED_STUDENT_FACULTY } from '../utils/constants';
import { adminAuthFetch } from '../lib/firebase';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import type { StudentAvatarCharacter, StudentRecord } from '../types';
import { formatMauritanianPhone } from '../utils/validation';

const PAGE_SIZE = 25;

interface StudentFormState {
  fullName: string;
  phone: string;
  universityId: string;
  faculty: string;
  major: string;
  academicLevel: string;
  avatarCharacter: StudentAvatarCharacter | '';
}

const EMPTY_FORM: StudentFormState = {
  fullName: '',
  phone: '',
  universityId: '',
  faculty: FIXED_STUDENT_FACULTY,
  major: '',
  academicLevel: '',
  avatarCharacter: '',
};

export function AdminStudentsPage() {
  const navigate = useNavigate();
  const { adminProfile, adminLoading } = useAuth();

  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalStudents, setTotalStudents] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [facultyFilter, setFacultyFilter] = useState('');
  const [majorFilter, setMajorFilter] = useState('');
  const [levelFilter, setLevelFilter] = useState('');
  const debouncedSearch = useDebouncedValue(searchQuery, 300);
  const debouncedFaculty = useDebouncedValue(facultyFilter, 300);
  const debouncedMajor = useDebouncedValue(majorFilter, 300);
  const debouncedLevel = useDebouncedValue(levelFilter, 300);
  const fetchAbortRef = useRef<AbortController | null>(null);

  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [showAddForm, setShowAddForm] = useState(false);
  const [addForm, setAddForm] = useState<StudentFormState>(EMPTY_FORM);
  const [savingAdd, setSavingAdd] = useState(false);

  const [editingStudent, setEditingStudent] = useState<StudentRecord | null>(null);
  const [editForm, setEditForm] = useState<StudentFormState>(EMPTY_FORM);
  const [savingEdit, setSavingEdit] = useState(false);

  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const canManage =
    adminProfile?.isSuperAdmin || adminProfile?.permissions.includes('manage_students');
  const canEdit =
    adminProfile?.isSuperAdmin || adminProfile?.permissions.includes('edit_students');

  useEffect(() => {
    if (!adminLoading) {
      if (!adminProfile) navigate('/admin/login', { replace: true });
      else if (!canManage && !canEdit) navigate('/forbidden', { replace: true });
    }
  }, [adminLoading, adminProfile, canManage, canEdit, navigate]);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, debouncedFaculty, debouncedMajor, debouncedLevel]);

  const fetchStudents = useCallback(async () => {
    if (fetchAbortRef.current) {
      fetchAbortRef.current.abort();
    }
    const controller = new AbortController();
    fetchAbortRef.current = controller;

    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', String(PAGE_SIZE));
      if (debouncedSearch.trim()) params.set('q', debouncedSearch.trim());
      if (debouncedFaculty.trim()) params.set('faculty', debouncedFaculty.trim());
      if (debouncedMajor.trim()) params.set('major', debouncedMajor.trim());
      if (debouncedLevel.trim()) params.set('level', debouncedLevel.trim());

      const res = await adminAuthFetch(`/api/admin/students?${params.toString()}`, {
        signal: controller.signal,
      });
      const json = await res.json();
      if (controller.signal.aborted) return;
      if (res.ok) {
        const list = json.students || [];
        setStudents(list);
        const pag = json.pagination;
        if (pag) {
          setTotalStudents(Number(pag.total ?? list.length));
          setTotalPages(Math.max(1, Number(pag.totalPages ?? 1)));
        } else {
          setTotalStudents(list.length);
          setTotalPages(1);
        }
      } else {
        setFeedback({ type: 'err', text: json.error || 'تعذر تحميل قائمة الطلبة.' });
      }
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      setFeedback({ type: 'err', text: 'تعذر الاتصال بالخادم.' });
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, [page, debouncedSearch, debouncedFaculty, debouncedMajor, debouncedLevel]);

  useEffect(() => {
    if (adminProfile && (canManage || canEdit)) {
      void fetchStudents();
    }
    return () => {
      fetchAbortRef.current?.abort();
    };
  }, [adminProfile, canManage, canEdit, fetchStudents]);

  const handleAddStudent = async (event: React.FormEvent) => {
    event.preventDefault();
    setFeedback(null);
    setSavingAdd(true);
    try {
      const res = await adminAuthFetch('/api/admin/students', {
        method: 'POST',
        body: JSON.stringify({
          ...addForm,
          avatarCharacter: addForm.avatarCharacter || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: json.error || 'تعذر إضافة الطالب.' });
        return;
      }
      setFeedback({ type: 'ok', text: json.message });
      setAddForm(EMPTY_FORM);
      setShowAddForm(false);
      await fetchStudents();
    } finally {
      setSavingAdd(false);
    }
  };

  const openEditModal = (student: StudentRecord) => {
    setEditingStudent(student);
    setEditForm({
      fullName: student.fullName,
      phone: student.phone.replace(/^\+222/, ''),
      universityId: student.universityId,
      faculty: student.faculty,
      major: student.major,
      academicLevel: student.academicLevel,
      avatarCharacter: student.avatarCharacter || '',
    });
  };

  const handleSaveEdit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editingStudent) return;
    setFeedback(null);
    setSavingEdit(true);
    try {
      const res = await adminAuthFetch(`/api/admin/students/${editingStudent.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          ...editForm,
          avatarCharacter: editForm.avatarCharacter || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: json.error || 'تعذر تحديث الطالب.' });
        return;
      }
      setFeedback({ type: 'ok', text: json.message });
      setEditingStudent(null);
      await fetchStudents();
    } finally {
      setSavingEdit(false);
    }
  };

  const handleToggleStudentActive = async (student: StudentRecord) => {
    setFeedback(null);
    const nextActive = !student.isActive;
    const prevStudents = students;
    setStudents((prev) =>
      prev.map((s) => (s.id === student.id ? { ...s, isActive: nextActive } : s))
    );

    try {
      const res = await adminAuthFetch(`/api/admin/students/${student.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: nextActive }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStudents(prevStudents);
        setFeedback({ type: 'err', text: json.error || 'تعذر تغيير حالة الحساب.' });
        return;
      }
      setFeedback({
        type: 'ok',
        text: student.isActive ? 'تم تعطيل حساب الطالب.' : 'تمت إعادة تفعيل حساب الطالب.',
      });
    } catch {
      setStudents(prevStudents);
      setFeedback({ type: 'err', text: 'تعذر الاتصال بالخادم لتحديث حالة الطالب.' });
    }
  };

  const handleDeleteStudent = async (id: number) => {
    setFeedback(null);
    const res = await adminAuthFetch(`/api/admin/students/${id}`, {
      method: 'DELETE',
    });
    const json = await res.json();
    if (!res.ok) {
      setFeedback({ type: 'err', text: json.error || 'تعذر حذف الطالب.' });
      return;
    }
    setFeedback({ type: 'ok', text: json.message });
    setConfirmDeleteId(null);
    await fetchStudents();
  };

  if (adminLoading || !adminProfile) return null;

  return (
    <DashboardLayout role="admin" pageTitle="إدارة الطلبة">
      {feedback && (
        <div
          role="status"
          className={`rounded-xl ugem-glass-panel p-4 flex items-center gap-2.5 text-sm ${
            feedback.type === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-[#0D4A2E] dark:text-[#34D399]'
              : 'border-rose-500/40 bg-rose-500/10 text-[#B91C1C] dark:text-[#F87171]'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <GlassCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <SectionGlassIcon section="students" size="sm" />
            <h2 className="font-display font-bold text-lg">البحث والتصفية</h2>
          </div>
          {canEdit && (
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-xl bg-gradient-to-l from-[#0D4A2E] via-[#15803D] to-[#10B981] text-white text-xs font-semibold hover:brightness-110 shadow-sm cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>{showAddForm ? 'إغلاق نموذج الإضافة' : 'إضافة طالب يدوياً'}</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="h-4 w-4 absolute right-3 top-3 text-[#4B6255] dark:text-[#9AB3A4]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="بحث بالاسم، الرقم الجامعي، أو الهاتف"
              className="w-full min-h-[40px] rounded-xl ugem-glass-input pr-9 pl-3 py-2 text-xs"
            />
          </div>
          <input
            type="text"
            value={facultyFilter}
            onChange={(e) => setFacultyFilter(e.target.value)}
            placeholder="تصفية حسب الكلية"
            className="w-full min-h-[40px] rounded-xl ugem-glass-input px-3 py-2 text-xs"
          />
          <input
            type="text"
            value={majorFilter}
            onChange={(e) => setMajorFilter(e.target.value)}
            placeholder="تصفية حسب التخصص"
            className="w-full min-h-[40px] rounded-xl ugem-glass-input px-3 py-2 text-xs"
          />
          <input
            type="text"
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            placeholder="تصفية حسب المستوى"
            className="w-full min-h-[40px] rounded-xl ugem-glass-input px-3 py-2 text-xs"
          />
        </div>

        {showAddForm && canEdit && (
          <form
            onSubmit={handleAddStudent}
            className="pt-4 border-t border-emerald-950/10 dark:border-white/10 space-y-4"
          >
            <h3 className="font-display font-bold text-sm">إضافة طالب جديد من الإدارة</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <input
                type="text"
                required
                placeholder="الاسم الكامل"
                value={addForm.fullName}
                onChange={(e) => setAddForm((p) => ({ ...p, fullName: e.target.value }))}
                className="min-h-[40px] rounded-xl ugem-glass-input px-3 py-2 text-xs"
              />
              <input
                type="tel"
                required
                dir="ltr"
                maxLength={8}
                placeholder="رقم الهاتف (8 أرقام بعد +222)"
                value={addForm.phone}
                onChange={(e) =>
                  setAddForm((p) => ({ ...p, phone: e.target.value.replace(/\D/g, '') }))
                }
                className="min-h-[40px] rounded-xl ugem-glass-input px-3 py-2 text-xs font-mono-num"
              />
              <input
                type="text"
                required
                placeholder="الرقم الجامعي"
                value={addForm.universityId}
                onChange={(e) => setAddForm((p) => ({ ...p, universityId: e.target.value }))}
                className="min-h-[40px] rounded-xl ugem-glass-input px-3 py-2 text-xs font-mono-num"
              />
              <input
                type="text"
                required
                placeholder="الكلية"
                value={addForm.faculty}
                onChange={(e) => setAddForm((p) => ({ ...p, faculty: e.target.value }))}
                className="min-h-[40px] rounded-xl ugem-glass-input px-3 py-2 text-xs"
              />
              <input
                type="text"
                required
                placeholder="التخصص"
                value={addForm.major}
                onChange={(e) => setAddForm((p) => ({ ...p, major: e.target.value }))}
                className="min-h-[40px] rounded-xl ugem-glass-input px-3 py-2 text-xs"
              />
              <input
                type="text"
                required
                placeholder="المستوى الدراسي"
                value={addForm.academicLevel}
                onChange={(e) => setAddForm((p) => ({ ...p, academicLevel: e.target.value }))}
                className="min-h-[40px] rounded-xl ugem-glass-input px-3 py-2 text-xs"
              />
              <select
                value={addForm.avatarCharacter}
                onChange={(e) =>
                  setAddForm((p) => ({
                    ...p,
                    avatarCharacter: (e.target.value as StudentAvatarCharacter | '') || '',
                  }))
                }
                aria-label="شخصية البطاقة"
                className="min-h-[40px] rounded-xl ugem-glass-input px-3 py-2 text-xs"
              >
                <option value="">الشخصية: يختارها الطالب لاحقاً</option>
                <option value="male">شخصية طالب (ذكر)</option>
                <option value="female">شخصية طالبة (أنثى)</option>
              </select>
            </div>
            <button
              type="submit"
              disabled={savingAdd}
              className="min-h-[40px] px-5 py-2 rounded-xl bg-gradient-to-l from-[#0D4A2E] to-[#15803D] text-white text-xs font-semibold hover:brightness-110 cursor-pointer"
            >
              {savingAdd ? 'جارٍ الحفظ...' : 'حفظ وإضافة الطالب'}
            </button>
          </form>
        )}
      </GlassCard>

      <GlassCard padding="none" className="overflow-hidden">
        <div className="p-5 border-b border-emerald-950/10 dark:border-white/10 flex items-center justify-between">
          <h2 className="font-display font-bold text-lg">سجل الطلبة ({students.length})</h2>
        </div>

        {loading ? (
          <div className="p-5 space-y-3">
            <GlassSkeleton className="h-14 rounded-xl" />
            <GlassSkeleton className="h-48 rounded-xl" />
          </div>
        ) : students.length === 0 ? (
          <p className="py-12 text-center text-xs text-[#4B6255] dark:text-[#9AB3A4]">
            لا توجد سجلات طلبة مطابقة لمعايير البحث الحالية.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-emerald-950/[0.04] dark:bg-white/[0.04] text-[#4B6255] dark:text-[#9AB3A4] border-b border-emerald-950/10 dark:border-white/10">
                <tr>
                  <th className="py-3 px-4 font-semibold">الاسم الكامل</th>
                  <th className="py-3 px-4 font-semibold">الرقم الجامعي</th>
                  <th className="py-3 px-4 font-semibold">رقم الهاتف</th>
                  <th className="py-3 px-4 font-semibold">الكلية</th>
                  <th className="py-3 px-4 font-semibold">التخصص</th>
                  <th className="py-3 px-4 font-semibold">المستوى</th>
                  <th className="py-3 px-4 font-semibold">تاريخ التسجيل</th>
                  <th className="py-3 px-4 font-semibold">الحالة</th>
                  <th className="py-3 px-4 font-semibold">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-950/10 dark:divide-white/10">
                {students.map((student) => (
                  <tr key={student.id} className="hover:bg-emerald-500/[0.04] transition-colors">
                    <td className="py-3 px-4 font-semibold whitespace-nowrap">
                      <div className="inline-flex items-center gap-2.5">
                        <StudentCharacterAvatar
                          character={student.avatarCharacter}
                          fullName={student.fullName}
                          size="xs"
                        />
                        <span>{student.fullName}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono-num whitespace-nowrap">{student.universityId}</td>
                    <td className="py-3 px-4 font-mono-num whitespace-nowrap" dir="ltr">
                      {formatMauritanianPhone(student.phone)}
                    </td>
                    <td className="py-3 px-4">{student.faculty}</td>
                    <td className="py-3 px-4">{student.major}</td>
                    <td className="py-3 px-4">{student.academicLevel}</td>
                    <td className="py-3 px-4 font-mono-num whitespace-nowrap">
                      {new Date(student.registeredAt).toLocaleDateString('ar-MR')}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`font-semibold ${
                          student.isActive
                            ? 'text-[#0D4A2E] dark:text-[#34D399]'
                            : 'text-[#B91C1C] dark:text-[#F87171]'
                        }`}
                      >
                        {student.isActive ? 'نشط' : 'معطّل'}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        {canEdit && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEditModal(student)}
                              title="تعديل البيانات"
                              className="h-8 px-2.5 rounded-lg ugem-glass-surface hover:border-emerald-500/40 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              <span>تعديل</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleStudentActive(student)}
                              className="h-8 px-2.5 rounded-lg ugem-glass-surface hover:border-emerald-500/40 inline-flex items-center gap-1 cursor-pointer"
                            >
                              {student.isActive ? (
                                <>
                                  <UserX className="h-3.5 w-3.5 text-[#B91C1C]" />
                                  <span>تعطيل</span>
                                </>
                              ) : (
                                <>
                                  <UserCheck className="h-3.5 w-3.5 text-[#0D4A2E]" />
                                  <span>تفعيل</span>
                                </>
                              )}
                            </button>
                          </>
                        )}
                        {canManage &&
                          (confirmDeleteId === student.id ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleDeleteStudent(student.id)}
                                className="h-8 px-2.5 rounded-lg bg-[#B91C1C] text-white font-semibold cursor-pointer"
                              >
                                تأكيد الحذف
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="h-8 px-2 rounded-lg ugem-glass-surface cursor-pointer"
                              >
                                إلغاء
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(student.id)}
                              title="حذف آمن"
                              className="h-8 w-8 rounded-lg border border-rose-500/35 bg-rose-500/10 text-[#B91C1C] dark:text-[#F87171] inline-flex items-center justify-center hover:bg-rose-500/20 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!loading && totalStudents > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-emerald-950/10 dark:border-white/10 text-xs">
            <p className="text-[#4B6255] dark:text-[#9AB3A4]">
              إجمالي الطلبة:{' '}
              <span className="font-mono-num font-bold text-[#0D4A2E] dark:text-[#34D399]">
                {totalStudents}
              </span>{' '}
              — صفحة{' '}
              <span className="font-mono-num font-bold">{page}</span> من{' '}
              <span className="font-mono-num font-bold">{totalPages}</span>
            </p>
            {totalPages > 1 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="h-8 px-3 rounded-lg ugem-glass-surface font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  السابق
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="h-8 px-3 rounded-lg ugem-glass-surface font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  التالي
                </button>
              </div>
            )}
          </div>
        )}
      </GlassCard>

      {editingStudent && (
        <div className="fixed inset-0 z-50 bg-[#06120C]/65 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl ugem-glass-panel p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-emerald-950/10 dark:border-white/10">
              <div className="flex items-center gap-2.5">
                <SectionGlassIcon section="students" size="sm" />
                <h3 className="font-display font-bold text-base">تعديل بيانات الطالب</h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingStudent(null)}
                className="h-8 w-8 rounded-lg ugem-glass-surface inline-flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-3">
              <input
                type="text"
                required
                value={editForm.fullName}
                onChange={(e) => setEditForm((p) => ({ ...p, fullName: e.target.value }))}
                placeholder="الاسم الكامل"
                className="w-full min-h-[42px] rounded-xl ugem-glass-input px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="tel"
                  required
                  dir="ltr"
                  maxLength={8}
                  value={editForm.phone}
                  onChange={(e) =>
                    setEditForm((p) => ({ ...p, phone: e.target.value.replace(/\D/g, '') }))
                  }
                  placeholder="رقم الهاتف"
                  className="w-full min-h-[42px] rounded-xl ugem-glass-input px-3 py-2 text-sm font-mono-num"
                />
                <input
                  type="text"
                  required
                  value={editForm.universityId}
                  onChange={(e) => setEditForm((p) => ({ ...p, universityId: e.target.value }))}
                  placeholder="الرقم الجامعي"
                  className="w-full min-h-[42px] rounded-xl ugem-glass-input px-3 py-2 text-sm font-mono-num"
                />
              </div>
              <input
                type="text"
                required
                value={editForm.faculty}
                onChange={(e) => setEditForm((p) => ({ ...p, faculty: e.target.value }))}
                placeholder="الكلية"
                className="w-full min-h-[42px] rounded-xl ugem-glass-input px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                value={editForm.major}
                onChange={(e) => setEditForm((p) => ({ ...p, major: e.target.value }))}
                placeholder="التخصص"
                className="w-full min-h-[42px] rounded-xl ugem-glass-input px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                value={editForm.academicLevel}
                onChange={(e) => setEditForm((p) => ({ ...p, academicLevel: e.target.value }))}
                placeholder="المستوى الدراسي"
                className="w-full min-h-[42px] rounded-xl ugem-glass-input px-3 py-2 text-sm"
              />
              <select
                value={editForm.avatarCharacter}
                onChange={(e) =>
                  setEditForm((p) => ({
                    ...p,
                    avatarCharacter: (e.target.value as StudentAvatarCharacter | '') || '',
                  }))
                }
                aria-label="شخصية البطاقة"
                className="w-full min-h-[42px] rounded-xl ugem-glass-input px-3 py-2 text-sm"
              >
                <option value="">الشخصية: غير محددة (يختارها الطالب)</option>
                <option value="male">شخصية طالب (ذكر)</option>
                <option value="female">شخصية طالبة (أنثى)</option>
              </select>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  className="min-h-[40px] px-4 py-2 rounded-xl ugem-glass-surface text-xs font-semibold cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="min-h-[40px] px-5 py-2 rounded-xl bg-gradient-to-l from-[#0D4A2E] to-[#15803D] text-white text-xs font-semibold hover:brightness-110 shadow-sm cursor-pointer"
                >
                  {savingEdit ? 'جارٍ التحديث...' : 'حفظ التعديلات'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
