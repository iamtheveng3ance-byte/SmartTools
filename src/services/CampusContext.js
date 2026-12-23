import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'smarttools-campus-v1';
const EMPTY = { subjects: [], students: [], attendance: [], syllabus: [], assignments: [], submissions: [] };

const CampusContext = createContext(null);

const makeId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const norm = (text) => String(text || '').trim().toLowerCase();

export const todayKey = () => {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

function parseData(raw) {
  try {
    const data = JSON.parse(raw);
    return {
      subjects: Array.isArray(data.subjects) ? data.subjects : [],
      students: Array.isArray(data.students) ? data.students : [],
      attendance: Array.isArray(data.attendance) ? data.attendance : [],
      syllabus: Array.isArray(data.syllabus) ? data.syllabus : [],
      assignments: Array.isArray(data.assignments) ? data.assignments : [],
      submissions: Array.isArray(data.submissions) ? data.submissions : [],
    };
  } catch (error) {
    return EMPTY;
  }
}

const pad2 = (n) => String(n).padStart(2, '0');
const parseKey = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const shiftDate = (key, days) => {
  const d = parseKey(key);
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
};
export const prettyDate = (key) => {
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const d = parseKey(key);
  return `${names[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
};

// graded > late > submitted > pending
export function submissionStatus(assignment, submission) {
  if (!submission) return 'pending';
  if (submission.marks !== null && submission.marks !== undefined) return 'graded';
  if (submission.receivedOn) return submission.receivedOn > assignment.deadline ? 'late' : 'submitted';
  return 'pending';
}

export function CampusProvider({ children }) {
  const [data, setData] = useState(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) setData(parseData(raw));
      })
      .catch((error) => console.log('Campus load error:', error))
      .finally(() => setLoaded(true));
  }, []);

  // Autosave 0.3 seconds after every change. Never saves before loading finished.
  useEffect(() => {
    if (!loaded) return undefined;
    setSaving(true);
    const timer = setTimeout(async () => {
      try {
        await AsyncStorage.setItem(KEY, JSON.stringify(data));
      } catch (error) {
        console.log('Campus save error:', error);
      }
      setSaving(false);
    }, 300);
    return () => clearTimeout(timer);
  }, [data, loaded]);

  const { subjects, students, attendance, syllabus, assignments, submissions } = data;

  // ---------- Subjects ----------
  const createSubject = (fields) => {
    const name = String(fields.name || '').trim();
    const code = String(fields.code || '').trim();
    if (!name || !code) return { ok: false, error: 'Subject name and code are required.' };
    if (subjects.some((s) => norm(s.code) === norm(code) && norm(s.section) === norm(fields.section))) {
      return { ok: false, error: 'A subject with this code and section already exists.' };
    }
    const id = makeId();
    const subject = {
      id,
      name,
      code,
      department: String(fields.department || '').trim(),
      semester: String(fields.semester || '').trim(),
      section: String(fields.section || '').trim(),
      timing: String(fields.timing || '').trim(),
      room: String(fields.room || '').trim(),
      teacher: String(fields.teacher || '').trim(),
      session: String(fields.session || '').trim(),
      createdAt: Date.now(),
    };
    setData((prev) => ({ ...prev, subjects: [subject, ...prev.subjects] }));
    return { ok: true, id };
  };

  const updateSubject = (id, patch) =>
    setData((prev) => ({
      ...prev,
      subjects: prev.subjects.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));

  // Deleting a subject also removes its attendance. Students stay in the system.
  const deleteSubject = (id) =>
    setData((prev) => ({
      subjects: prev.subjects.filter((s) => s.id !== id),
      students: prev.students.map((st) => ({
        ...st,
        subjectIds: st.subjectIds.filter((sid) => sid !== id),
      })),
      attendance: prev.attendance.filter((a) => a.subjectId !== id),
      syllabus: prev.syllabus.filter((topic) => topic.subjectId !== id),
      assignments: prev.assignments.filter((a) => a.subjectId !== id),
      submissions: prev.submissions.filter((sub) => {
        const owner = prev.assignments.find((a) => a.id === sub.assignmentId);
        return !owner || owner.subjectId !== id;
      }),
    }));

  // ---------- Students ----------
  const studentsOf = (subjectId) =>
    students
      .filter((st) => st.subjectIds.includes(subjectId))
      .sort((a, b) => a.rollNo.localeCompare(b.rollNo, undefined, { numeric: true }));

  const buildStudent = (fields, subjectId) => ({
    id: makeId(),
    name: String(fields.name || '').trim(),
    rollNo: String(fields.rollNo || '').trim(),
    regNo: String(fields.regNo || '').trim(),
    department: String(fields.department || '').trim(),
    semester: String(fields.semester || '').trim(),
    section: String(fields.section || '').trim(),
    email: String(fields.email || '').trim(),
    phone: String(fields.phone || '').trim(),
    subjectIds: [subjectId],
  });

  const addStudent = (fields, subjectId) => {
    if (!String(fields.name || '').trim() || !String(fields.rollNo || '').trim()) {
      return { ok: false, error: 'Name and roll number are required.' };
    }
    const existing = students.find((st) => norm(st.rollNo) === norm(fields.rollNo));
    if (existing && existing.subjectIds.includes(subjectId)) {
      return { ok: false, error: 'This roll number is already in this subject.' };
    }
    setData((prev) => {
      const found = prev.students.find((st) => norm(st.rollNo) === norm(fields.rollNo));
      if (found) {
        return {
          ...prev,
          students: prev.students.map((st) =>
            st.id === found.id ? { ...st, subjectIds: [...st.subjectIds, subjectId] } : st
          ),
        };
      }
      return { ...prev, students: [...prev.students, buildStudent(fields, subjectId)] };
    });
    return { ok: true };
  };

  // rows: array of objects with name, rollNo, etc. Returns how many were added or skipped.
  const importStudents = (rows, subjectId) => {
    let added = 0;
    let skipped = 0;
    const list = [...students];
    rows.forEach((row) => {
      const name = String(row.name || '').trim();
      const rollNo = String(row.rollNo || '').trim();
      if (!name || !rollNo) {
        skipped += 1;
        return;
      }
      const index = list.findIndex((st) => norm(st.rollNo) === norm(rollNo));
      if (index >= 0) {
        if (list[index].subjectIds.includes(subjectId)) {
          skipped += 1;
          return;
        }
        list[index] = { ...list[index], subjectIds: [...list[index].subjectIds, subjectId] };
      } else {
        list.push(buildStudent(row, subjectId));
      }
      added += 1;
    });
    setData((prev) => ({ ...prev, students: list }));
    return { added, skipped };
  };

  const updateStudent = (id, patch) =>
    setData((prev) => ({
      ...prev,
      students: prev.students.map((st) => (st.id === id ? { ...st, ...patch } : st)),
    }));

  // Removes the student from one subject. If no subject is left, the student record is deleted.
  const removeStudent = (studentId, subjectId) =>
    setData((prev) => ({
      ...prev,
      students: prev.students
        .map((st) =>
          st.id === studentId
            ? { ...st, subjectIds: st.subjectIds.filter((sid) => sid !== subjectId) }
            : st
        )
        .filter((st) => st.subjectIds.length > 0),
    }));

  // ---------- Syllabus ----------
  const topicsOf = (subjectId) =>
    syllabus
      .filter((topic) => topic.subjectId === subjectId)
      .sort(
        (a, b) =>
          String(a.week).localeCompare(String(b.week), undefined, { numeric: true }) ||
          a.createdAt - b.createdAt
      );

  const addTopic = (subjectId, fields) => {
    const title = String(fields.title || '').trim();
    if (!title) return { ok: false, error: 'Please enter the topic title.' };
    const topic = {
      id: makeId(),
      subjectId,
      week: String(fields.week || '').trim(),
      title,
      details: String(fields.details || '').trim(),
      done: false,
      createdAt: Date.now(),
    };
    setData((prev) => ({ ...prev, syllabus: [...prev.syllabus, topic] }));
    return { ok: true };
  };

  const updateTopic = (id, patch) =>
    setData((prev) => ({
      ...prev,
      syllabus: prev.syllabus.map((topic) => (topic.id === id ? { ...topic, ...patch } : topic)),
    }));

  const deleteTopic = (id) =>
    setData((prev) => ({ ...prev, syllabus: prev.syllabus.filter((topic) => topic.id !== id) }));

  // ---------- Assignments ----------
  const assignmentsOf = (subjectId) =>
    assignments
      .filter((a) => a.subjectId === subjectId)
      .sort((a, b) => (a.deadline < b.deadline ? 1 : -1));

  const createAssignment = (subjectId, fields) => {
    const title = String(fields.title || '').trim();
    const totalMarks = parseFloat(fields.totalMarks);
    if (!title) return { ok: false, error: 'Please enter the assignment title.' };
    if (!(totalMarks > 0)) return { ok: false, error: 'Total marks must be more than 0.' };
    const assignment = {
      id: makeId(),
      subjectId,
      title,
      instructions: String(fields.instructions || '').trim(),
      totalMarks,
      deadline: fields.deadline,
      createdAt: Date.now(),
    };
    setData((prev) => ({ ...prev, assignments: [assignment, ...prev.assignments] }));
    return { ok: true };
  };

  const updateAssignment = (id, patch) =>
    setData((prev) => ({
      ...prev,
      assignments: prev.assignments.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    }));

  const deleteAssignment = (id) =>
    setData((prev) => ({
      ...prev,
      assignments: prev.assignments.filter((a) => a.id !== id),
      submissions: prev.submissions.filter((sub) => sub.assignmentId !== id),
    }));

  const submissionFor = (assignmentId, studentId) =>
    submissions.find((sub) => sub.assignmentId === assignmentId && sub.studentId === studentId) || null;

  // patch: { receivedOn: 'YYYY-MM-DD' | null, marks: number | null, feedback: string }
  const saveSubmission = (assignmentId, studentId, patch) =>
    setData((prev) => {
      const rest = prev.submissions.filter(
        (sub) => !(sub.assignmentId === assignmentId && sub.studentId === studentId)
      );
      const empty = !patch.receivedOn && (patch.marks === null || patch.marks === undefined) && !patch.feedback;
      if (empty) return { ...prev, submissions: rest };
      return {
        ...prev,
        submissions: [...rest, { id: makeId(), assignmentId, studentId, updatedAt: Date.now(), ...patch }],
      };
    });

  // ---------- Attendance ----------
  // records: { [studentId]: 'P' | 'A' | 'L' }. One register per subject per date.
  const getAttendance = (subjectId, date) =>
    attendance.find((a) => a.subjectId === subjectId && a.date === date) || null;

  const saveAttendance = (subjectId, date, records) => {
    const now = Date.now();
    setData((prev) => {
      const old = prev.attendance.find((a) => a.subjectId === subjectId && a.date === date);
      const entry = {
        id: old ? old.id : makeId(),
        subjectId,
        date,
        records,
        createdAt: old ? old.createdAt : now,
        updatedAt: now,
        log: [...(old ? old.log : []), { at: now, action: old ? 'edited' : 'created' }],
      };
      return {
        ...prev,
        attendance: old
          ? prev.attendance.map((a) => (a.id === old.id ? entry : a))
          : [entry, ...prev.attendance],
      };
    });
  };

  // Percentage follows the spec example: present / total classes.
  const studentStats = (subjectId, studentId) => {
    const sessions = attendance.filter((a) => a.subjectId === subjectId && a.records[studentId]);
    const count = (code) => sessions.filter((a) => a.records[studentId] === code).length;
    const total = sessions.length;
    const present = count('P');
    return {
      total,
      present,
      absent: count('A'),
      late: count('L'),
      percent: total === 0 ? 0 : Math.round((present / total) * 10000) / 100,
    };
  };

  return (
    <CampusContext.Provider
      value={{
        loaded,
        saving,
        subjects,
        students,
        attendance,
        syllabus,
        assignments,
        submissions,
        createSubject,
        updateSubject,
        deleteSubject,
        studentsOf,
        addStudent,
        importStudents,
        updateStudent,
        removeStudent,
        assignmentsOf,
        createAssignment,
        updateAssignment,
        deleteAssignment,
        submissionFor,
        saveSubmission,
        topicsOf,
        addTopic,
        updateTopic,
        deleteTopic,
        getAttendance,
        saveAttendance,
        studentStats,
      }}
    >
      {children}
    </CampusContext.Provider>
  );
}

export function useCampus() {
  const context = useContext(CampusContext);
  if (!context) throw new Error('useCampus must be used inside CampusProvider');
  return context;
}