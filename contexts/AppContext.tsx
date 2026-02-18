import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { I18nManager } from 'react-native';
import { translations } from '@/constants/translations';
import { STORAGE_KEYS } from '@/constants/config';

export interface Student {
  id: string;
  firstName: string;
  lastName: string;
  nickname?: string;
  phoneNumber: string;
  displayName: string;
  tableDisplayName?: string;
  photo?: string;
  archived: boolean;
  referredByType?: 'student' | 'teacher' | 'text' | 'dontKnow';
  referredById?: string;
  referredByText?: string;
  dynamicAttributes?: Record<string, string>;
  personalAttributes?: Record<string, string>;
  createdAt: string;
  order?: number;
}

export interface Teacher {
  id: string;
  name: string;
  phoneNumber?: string;
  hasWhatsapp: boolean;
  photo?: string;
  archived: boolean;
  referredByType?: 'student' | 'teacher' | 'text' | 'dontKnow';
  referredById?: string;
  referredByText?: string;
  createdAt: string;
}

export interface DynamicLink {
  id: string;
  title: string;
  urlTemplate: string;
  eventId?: string;
  archived?: boolean;
  createdAt: string;
}

export interface EventGroup {
  id: string;
  teacherId: string;
  studentIds: string[];
}

export interface EventAttendance {
  studentId: string;
  attended: boolean;
  status?: 'attended' | 'absent' | 'unknown';
}

export interface TeacherConfirmation {
  teacherId: string;
  status: 'confirmed' | 'declined' | 'unknown';
}

export interface AppEvent {
  id: string;
  name: string;
  date: string;
  time: string;
  location?: string;
  recurring: 'none' | 'weekly' | 'monthly';
  studentIds: string[];
  managerId?: string;
  groups: EventGroup[];
  teacherRatings?: Record<string, number>;
  teacherConfirmations?: TeacherConfirmation[];
  createdAt: string;
}

export interface EventHistoryEntry {
  id: string;
  eventId: string;
  eventName: string;
  date: string;
  time: string;
  location?: string;
  attendance: EventAttendance[];
  groups: EventGroup[];
  managerId?: string;
  teacherRatings?: Record<string, number>;
  teacherConfirmations?: TeacherConfirmation[];
  media?: { type: 'image' | 'video'; uri: string }[];
  expenses?: { expenseId: string; pocketId: string; amount: number }[];
  confirmedAt: string;
}

export interface TrashItem {
  id: string;
  type: 'student' | 'teacher' | 'event';
  data: Student | Teacher | AppEvent;
  deletedAt: string;
}

export interface DynamicAttribute {
  id: string;
  name: string;
  forType: 'student' | 'teacher';
}

export type CurrencyCode = 'USD' | 'ILS' | 'EUR';

export interface Donation {
  id: string;
  donorId: string;
  amount: number;
  pocketId: string;
  currency: CurrencyCode;
  date: string;
  note?: string;
  receipt?: string;
  createdAt: string;
}

export interface Expense {
  id: string;
  pocketId: string;
  amount: number;
  reason: string;
  image?: string;
  receipt?: string;
  date: string;
  historyEventId?: string;
  createdAt: string;
}

export interface Pocket {
  id: string;
  name: string;
  startingAmount: number;
  currency: CurrencyCode;
  createdAt: string;
}

export interface Donor {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  photo?: string;
  createdAt: string;
}

export const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  USD: '$',
  ILS: '\u20AA',
  EUR: '\u20AC',
};

interface AppContextType {
  students: Student[];
  teachers: Teacher[];
  events: AppEvent[];
  eventHistory: EventHistoryEntry[];
  dynamicLinks: DynamicLink[];
  dynamicAttributes: DynamicAttribute[];
  trash: TrashItem[];
  studentOrder: string[];
  donors: Donor[];
  donations: Donation[];
  expenses: Expense[];
  pockets: Pocket[];
  language: 'en' | 'he';
  loaded: boolean;
  t: (key: string) => string;
  isRTL: boolean;
  setLanguage: (lang: 'en' | 'he') => void;
  addStudent: (student: Omit<Student, 'id' | 'createdAt' | 'archived'>) => Student;
  updateStudent: (id: string, data: Partial<Student>) => void;
  archiveStudent: (id: string) => void;
  unarchiveStudent: (id: string) => void;
  trashStudent: (id: string) => void;
  addTeacher: (teacher: Omit<Teacher, 'id' | 'createdAt' | 'archived'>) => Teacher;
  updateTeacher: (id: string, data: Partial<Teacher>) => void;
  archiveTeacher: (id: string) => void;
  unarchiveTeacher: (id: string) => void;
  trashTeacher: (id: string) => void;
  addEvent: (event: Omit<AppEvent, 'id' | 'createdAt'>) => void;
  updateEvent: (id: string, data: Partial<AppEvent>) => void;
  trashEvent: (id: string) => void;
  confirmEventAttendance: (eventId: string, attendance: EventAttendance[], groups: EventGroup[], teacherRatings?: Record<string, number>, media?: { type: 'image' | 'video'; uri: string }[], teacherConfirmations?: TeacherConfirmation[]) => void;
  addDynamicLink: (link: Omit<DynamicLink, 'id' | 'createdAt'>) => void;
  updateDynamicLink: (id: string, data: Partial<DynamicLink>) => void;
  deleteDynamicLink: (id: string) => void;
  archiveDynamicLink: (id: string) => void;
  unarchiveDynamicLink: (id: string) => void;
  addDynamicAttribute: (attr: Omit<DynamicAttribute, 'id'>) => void;
  deleteDynamicAttribute: (id: string) => void;
  restoreFromTrash: (id: string) => void;
  permanentDeleteFromTrash: (id: string) => void;
  emptyTrash: () => void;
  updateStudentOrder: (order: string[]) => void;
  addEventMedia: (historyId: string, media: { type: 'image' | 'video'; uri: string }) => void;
  removeEventMedia: (historyId: string, mediaIndex: number) => void;
  exportAllData: () => string;
  importAllData: (jsonStr: string) => boolean;
  getStudentDisplayName: (id: string) => string;
  getStudentTableDisplayName: (id: string) => string;
  getTeacherName: (id: string) => string;
  getTeacherStats: (teacherId: string) => { eventsCount: number; dates: string[]; learnedWith: string[] };
  getStudentHistory: (studentId: string) => EventHistoryEntry[];
  getTeacherHistory: (teacherId: string) => EventHistoryEntry[];
  generateLinkForStudent: (link: DynamicLink, student: Student) => string;
  generateLinkRawForStudent: (link: DynamicLink, student: Student) => string;
  getLastTeacherForStudent: (studentId: string, eventId?: string) => string;
  addStudentToExistingEvents: (studentId: string, eventIds: string[]) => void;
  updateEventHistory: (id: string, data: Partial<EventHistoryEntry>) => void;
  addDonor: (data: Omit<Donor, 'id' | 'createdAt'>) => void;
  updateDonor: (id: string, data: Partial<Donor>) => void;
  deleteDonor: (id: string) => void;
  addDonation: (data: Omit<Donation, 'id' | 'createdAt'>) => void;
  updateDonation: (id: string, data: Partial<Donation>) => void;
  deleteDonation: (id: string) => void;
  addPocket: (data: Omit<Pocket, 'id' | 'createdAt'>) => void;
  updatePocket: (id: string, data: Partial<Pocket>) => void;
  deletePocket: (id: string) => void;
  addExpense: (data: Omit<Expense, 'id' | 'createdAt'>) => void;
  updateExpense: (id: string, data: Partial<Expense>) => void;
  deleteExpense: (id: string) => void;
  getDonorTotal: (donorId: string) => number;
  getDonorTotalByCurrency: (donorId: string) => Record<CurrencyCode, number>;
  getPocketSummary: (pocketId: string) => { donations: number; expenses: number; balance: number };
  getPocketMonthlyLog: (pocketId: string) => { month: string; startBalance: number; income: number; outcome: number; endBalance: number }[];
  getCurrencySymbol: (pocketId: string) => string;
  addHistoryExpense: (historyId: string, pocketId: string, amount: number, reason: string) => void;
  removeHistoryExpense: (historyId: string, expenseId: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [students, setStudents] = useState<Student[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [events, setEvents] = useState<AppEvent[]>([]);
  const [eventHistory, setEventHistory] = useState<EventHistoryEntry[]>([]);
  const [dynamicLinks, setDynamicLinks] = useState<DynamicLink[]>([]);
  const [dynamicAttributes, setDynamicAttributes] = useState<DynamicAttribute[]>([]);
  const [trash, setTrash] = useState<TrashItem[]>([]);
  const [studentOrder, setStudentOrder] = useState<string[]>([]);
  const [donors, setDonors] = useState<Donor[]>([]);
  const [donations, setDonations] = useState<Donation[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [pockets, setPockets] = useState<Pocket[]>([]);
  const [language, setLanguageState] = useState<'en' | 'he'>('en');
  const [loaded, setLoaded] = useState(false);

  const isRTL = language === 'he';

  const t = useCallback((key: string): string => {
    return translations[language]?.[key] || translations['en']?.[key] || key;
  }, [language]);

  useEffect(() => { loadData(); }, []);

  useEffect(() => {
    if (loaded) saveData();
  }, [students, teachers, events, eventHistory, dynamicLinks, dynamicAttributes, trash, studentOrder, language, donors, donations, expenses, pockets]);

  const loadData = async () => {
    try {
      const [s, te, e, eh, dl, da, tr, so, l, dn, don, exp, pk] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.STUDENTS),
        AsyncStorage.getItem(STORAGE_KEYS.TEACHERS),
        AsyncStorage.getItem(STORAGE_KEYS.EVENTS),
        AsyncStorage.getItem(STORAGE_KEYS.EVENT_HISTORY),
        AsyncStorage.getItem(STORAGE_KEYS.DYNAMIC_LINKS),
        AsyncStorage.getItem(STORAGE_KEYS.DYNAMIC_ATTRIBUTES),
        AsyncStorage.getItem(STORAGE_KEYS.TRASH),
        AsyncStorage.getItem(STORAGE_KEYS.STUDENT_ORDER),
        AsyncStorage.getItem(STORAGE_KEYS.LANGUAGE),
        AsyncStorage.getItem(STORAGE_KEYS.DONORS),
        AsyncStorage.getItem(STORAGE_KEYS.DONATIONS),
        AsyncStorage.getItem(STORAGE_KEYS.EXPENSES),
        AsyncStorage.getItem(STORAGE_KEYS.POCKETS),
      ]);
      if (s) setStudents(JSON.parse(s));
      if (te) setTeachers(JSON.parse(te));
      if (e) setEvents(JSON.parse(e));
      if (eh) setEventHistory(JSON.parse(eh));
      if (dl) setDynamicLinks(JSON.parse(dl));
      if (da) setDynamicAttributes(JSON.parse(da));
      if (tr) setTrash(JSON.parse(tr));
      if (so) setStudentOrder(JSON.parse(so));
      if (l) setLanguageState(l as 'en' | 'he');
      if (dn) setDonors(JSON.parse(dn));
      if (don) {
        const parsed = JSON.parse(don);
        setDonations(parsed.map((d: any) => ({ ...d, currency: d.currency || 'USD' })));
      }
      if (exp) setExpenses(JSON.parse(exp));
      if (pk) {
        const parsed = JSON.parse(pk);
        setPockets(parsed.map((p: any) => ({ ...p, currency: p.currency || 'USD' })));
      }
      setLoaded(true);
    } catch (err) { setLoaded(true); }
  };

  const saveData = async () => {
    try {
      await Promise.all([
        AsyncStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(students)),
        AsyncStorage.setItem(STORAGE_KEYS.TEACHERS, JSON.stringify(teachers)),
        AsyncStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(events)),
        AsyncStorage.setItem(STORAGE_KEYS.EVENT_HISTORY, JSON.stringify(eventHistory)),
        AsyncStorage.setItem(STORAGE_KEYS.DYNAMIC_LINKS, JSON.stringify(dynamicLinks)),
        AsyncStorage.setItem(STORAGE_KEYS.DYNAMIC_ATTRIBUTES, JSON.stringify(dynamicAttributes)),
        AsyncStorage.setItem(STORAGE_KEYS.TRASH, JSON.stringify(trash)),
        AsyncStorage.setItem(STORAGE_KEYS.STUDENT_ORDER, JSON.stringify(studentOrder)),
        AsyncStorage.setItem(STORAGE_KEYS.LANGUAGE, language),
        AsyncStorage.setItem(STORAGE_KEYS.DONORS, JSON.stringify(donors)),
        AsyncStorage.setItem(STORAGE_KEYS.DONATIONS, JSON.stringify(donations)),
        AsyncStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(expenses)),
        AsyncStorage.setItem(STORAGE_KEYS.POCKETS, JSON.stringify(pockets)),
      ]);
    } catch {}
  };

  const setLanguage = (lang: 'en' | 'he') => {
    setLanguageState(lang);
    const shouldBeRTL = lang === 'he';
    if (I18nManager.isRTL !== shouldBeRTL) {
      I18nManager.forceRTL(shouldBeRTL);
      I18nManager.allowRTL(shouldBeRTL);
    }
  };

  const getStudentDisplayName = (id: string): string => {
    const s = students.find(st => st.id === id);
    if (!s) {
      const trashItem = trash.find(t2 => t2.type === 'student' && t2.data.id === id);
      if (trashItem) return (trashItem.data as Student).displayName;
      return 'Unknown';
    }
    return s.displayName;
  };

  const getStudentTableDisplayName = (id: string): string => {
    const s = students.find(st => st.id === id);
    if (!s) {
      const trashItem = trash.find(t2 => t2.type === 'student' && t2.data.id === id);
      if (trashItem) {
        const ts = trashItem.data as Student;
        return ts.tableDisplayName || ts.displayName;
      }
      return 'Unknown';
    }
    return s.tableDisplayName || s.displayName;
  };

  const getTeacherName = (id: string): string => {
    const t2 = teachers.find(tc => tc.id === id);
    if (!t2) {
      const trashItem = trash.find(t3 => t3.type === 'teacher' && t3.data.id === id);
      if (trashItem) return (trashItem.data as Teacher).name;
      return 'Unknown';
    }
    return t2.name;
  };

  const getTeacherStats = (teacherId: string) => {
    const entries = eventHistory.filter(eh =>
      eh.groups.some(g => g.teacherId === teacherId) || eh.managerId === teacherId
    );
    const dates = entries.map(e => e.date);
    const learnedWithSet = new Set<string>();
    entries.forEach(e => {
      e.groups.forEach(g => {
        if (g.teacherId === teacherId) {
          g.studentIds.forEach(sid => learnedWithSet.add(getStudentDisplayName(sid)));
        }
      });
      if (e.managerId === teacherId) {
        e.attendance.forEach(a => {
          if (a.attended) learnedWithSet.add(getStudentDisplayName(a.studentId));
        });
      }
    });
    return { eventsCount: entries.length, dates, learnedWith: Array.from(learnedWithSet) };
  };

  const getStudentHistory = (studentId: string): EventHistoryEntry[] => {
    return eventHistory
      .filter(eh => eh.attendance.some(a => a.studentId === studentId))
      .sort((a, b) => new Date(b.confirmedAt).getTime() - new Date(a.confirmedAt).getTime());
  };

  const getTeacherHistory = (teacherId: string): EventHistoryEntry[] => {
    return eventHistory
      .filter(eh => eh.groups.some(g => g.teacherId === teacherId) || eh.managerId === teacherId)
      .sort((a, b) => new Date(b.confirmedAt).getTime() - new Date(a.confirmedAt).getTime());
  };

  const getLastTeacherForStudent = (studentId: string, eventId?: string): string => {
    // Find the last historical event (optionally filtered by eventId) where student was in a group
    let history = eventHistory
      .filter(eh => eh.attendance.some(a => a.studentId === studentId))
      .sort((a, b) => new Date(b.confirmedAt).getTime() - new Date(a.confirmedAt).getTime());
    if (eventId) {
      history = history.filter(eh => eh.eventId === eventId);
    }
    for (const eh of history) {
      // Check if student is in a group
      for (const g of eh.groups) {
        if (g.studentIds.includes(studentId) && g.teacherId) {
          return getTeacherName(g.teacherId);
        }
      }
      // If not in a group, use manager
      if (eh.managerId) {
        return getTeacherName(eh.managerId);
      }
    }
    return '';
  };

  const generateLinkForStudent = (link: DynamicLink, student: Student): string => {
    let url = link.urlTemplate;
    const qIdx = url.indexOf('?');
    let basePart = qIdx >= 0 ? url.substring(0, qIdx) : url;
    let queryPart = qIdx >= 0 ? url.substring(qIdx + 1) : '';
    const lastTeacher = getLastTeacherForStudent(student.id, link.eventId);
    const replaceTokens = (str: string): string => {
      str = str.replace(/\{firstName\}/g, encodeURIComponent(student.firstName));
      str = str.replace(/\{lastName\}/g, encodeURIComponent(student.lastName));
      str = str.replace(/\{nickname\}/g, encodeURIComponent(student.nickname || ''));
      str = str.replace(/\{displayName\}/g, encodeURIComponent(student.displayName));
      str = str.replace(/\{phoneNumber\}/g, encodeURIComponent(student.phoneNumber));
      str = str.replace(/\{lastTeacher\}/g, encodeURIComponent(lastTeacher));
      if (student.dynamicAttributes) {
        Object.entries(student.dynamicAttributes).forEach(([key, val]) => {
          str = str.replace(new RegExp(`\\{${key}\\}`, 'g'), encodeURIComponent(val));
        });
      }
      if (student.personalAttributes) {
        Object.entries(student.personalAttributes).forEach(([key, val]) => {
          str = str.replace(new RegExp(`\\{${key}\\}`, 'g'), encodeURIComponent(val));
        });
      }
      return str;
    };
    basePart = replaceTokens(basePart);
    if (queryPart) {
      const pairs = queryPart.split('&');
      const encodedPairs = pairs.map(pair => {
        const eqIdx = pair.indexOf('=');
        if (eqIdx >= 0) {
          const key = pair.substring(0, eqIdx);
          const val = pair.substring(eqIdx + 1);
          return `${replaceTokens(key)}=${replaceTokens(val)}`;
        }
        return replaceTokens(pair);
      });
      queryPart = encodedPairs.join('&');
    }
    return queryPart ? `${basePart}?${queryPart}` : basePart;
  };

  // Returns the raw (non-encoded) URL for display/editing
  const generateLinkRawForStudent = (link: DynamicLink, student: Student): string => {
    let url = link.urlTemplate;
    const lastTeacher = getLastTeacherForStudent(student.id, link.eventId);
    url = url.replace(/\{firstName\}/g, student.firstName);
    url = url.replace(/\{lastName\}/g, student.lastName);
    url = url.replace(/\{nickname\}/g, student.nickname || '');
    url = url.replace(/\{displayName\}/g, student.displayName);
    url = url.replace(/\{phoneNumber\}/g, student.phoneNumber);
    url = url.replace(/\{lastTeacher\}/g, lastTeacher);
    if (student.dynamicAttributes) {
      Object.entries(student.dynamicAttributes).forEach(([key, val]) => {
        url = url.replace(new RegExp(`\\{${key}\\}`, 'g'), val);
      });
    }
    if (student.personalAttributes) {
      Object.entries(student.personalAttributes).forEach(([key, val]) => {
        url = url.replace(new RegExp(`\\{${key}\\}`, 'g'), val);
      });
    }
    return url;
  };

  const addStudent = (data: Omit<Student, 'id' | 'createdAt' | 'archived'>): Student => {
    const newStudent: Student = { ...data, id: generateId(), archived: false, createdAt: new Date().toISOString() };
    setStudents(prev => [...prev, newStudent]);
    setStudentOrder(prev => [...prev, newStudent.id]);
    return newStudent;
  };
  const updateStudent = (id: string, data: Partial<Student>) => { setStudents(prev => prev.map(s => s.id === id ? { ...s, ...data } : s)); };
  const archiveStudent = (id: string) => { setStudents(prev => prev.map(s => s.id === id ? { ...s, archived: true } : s)); };
  const unarchiveStudent = (id: string) => { setStudents(prev => prev.map(s => s.id === id ? { ...s, archived: false } : s)); };
  const trashStudent = (id: string) => {
    const student = students.find(s => s.id === id);
    if (student) {
      setTrash(prev => [...prev, { id: generateId(), type: 'student', data: student, deletedAt: new Date().toISOString() }]);
      setStudents(prev => prev.filter(s => s.id !== id));
      setStudentOrder(prev => prev.filter(sid => sid !== id));
    }
  };
  const addTeacher = (data: Omit<Teacher, 'id' | 'createdAt' | 'archived'>): Teacher => {
    const newTeacher: Teacher = { ...data, id: generateId(), archived: false, createdAt: new Date().toISOString() };
    setTeachers(prev => [...prev, newTeacher]);
    return newTeacher;
  };
  const updateTeacher = (id: string, data: Partial<Teacher>) => { setTeachers(prev => prev.map(t2 => t2.id === id ? { ...t2, ...data } : t2)); };
  const archiveTeacher = (id: string) => { setTeachers(prev => prev.map(t2 => t2.id === id ? { ...t2, archived: true } : t2)); };
  const unarchiveTeacher = (id: string) => { setTeachers(prev => prev.map(t2 => t2.id === id ? { ...t2, archived: false } : t2)); };
  const trashTeacher = (id: string) => {
    const teacher = teachers.find(t2 => t2.id === id);
    if (teacher) {
      setTrash(prev => [...prev, { id: generateId(), type: 'teacher', data: teacher, deletedAt: new Date().toISOString() }]);
      setTeachers(prev => prev.filter(t2 => t2.id !== id));
    }
  };
  const addEvent = (data: Omit<AppEvent, 'id' | 'createdAt'>) => { setEvents(prev => [...prev, { ...data, id: generateId(), createdAt: new Date().toISOString() }]); };
  const updateEvent = (id: string, data: Partial<AppEvent>) => { setEvents(prev => prev.map(e => e.id === id ? { ...e, ...data } : e)); };
  const trashEvent = (id: string) => {
    const event = events.find(e => e.id === id);
    if (event) {
      setTrash(prev => [...prev, { id: generateId(), type: 'event', data: event, deletedAt: new Date().toISOString() }]);
      setEvents(prev => prev.filter(e => e.id !== id));
    }
  };
  const confirmEventAttendance = (eventId: string, attendance: EventAttendance[], groups: EventGroup[], teacherRatings?: Record<string, number>, media?: { type: 'image' | 'video'; uri: string }[], teacherConfirmations?: TeacherConfirmation[]) => {
    const event = events.find(e => e.id === eventId);
    if (!event) return;
    const historyEntry: EventHistoryEntry = {
      id: generateId(), eventId, eventName: event.name, date: event.date, time: event.time,
      location: event.location, attendance, groups, managerId: event.managerId,
      teacherRatings, teacherConfirmations, media, confirmedAt: new Date().toISOString(),
    };
    setEventHistory(prev => [...prev, historyEntry]);
  };
  const addDynamicLink = (data: Omit<DynamicLink, 'id' | 'createdAt'>) => { setDynamicLinks(prev => [...prev, { ...data, id: generateId(), createdAt: new Date().toISOString() }]); };
  const updateDynamicLink = (id: string, data: Partial<DynamicLink>) => { setDynamicLinks(prev => prev.map(l => l.id === id ? { ...l, ...data } : l)); };
  const deleteDynamicLink = (id: string) => { setDynamicLinks(prev => prev.filter(l => l.id !== id)); };
  const archiveDynamicLink = (id: string) => { setDynamicLinks(prev => prev.map(l => l.id === id ? { ...l, archived: true } : l)); };
  const unarchiveDynamicLink = (id: string) => { setDynamicLinks(prev => prev.map(l => l.id === id ? { ...l, archived: false } : l)); };
  const addDynamicAttribute = (attr: Omit<DynamicAttribute, 'id'>) => { setDynamicAttributes(prev => [...prev, { ...attr, id: generateId() }]); };
  const deleteDynamicAttribute = (id: string) => { setDynamicAttributes(prev => prev.filter(a => a.id !== id)); };
  const restoreFromTrash = (id: string) => {
    const item = trash.find(t2 => t2.id === id);
    if (!item) return;
    if (item.type === 'student') { setStudents(prev => [...prev, item.data as Student]); setStudentOrder(prev => [...prev, (item.data as Student).id]); }
    else if (item.type === 'teacher') { setTeachers(prev => [...prev, item.data as Teacher]); }
    else if (item.type === 'event') { setEvents(prev => [...prev, item.data as AppEvent]); }
    setTrash(prev => prev.filter(t2 => t2.id !== id));
  };
  const permanentDeleteFromTrash = (id: string) => { setTrash(prev => prev.filter(t2 => t2.id !== id)); };
  const emptyTrash = () => { setTrash([]); };
  const updateStudentOrder = (order: string[]) => { setStudentOrder(order); };
  const addEventMedia = (historyId: string, media: { type: 'image' | 'video'; uri: string }) => {
    setEventHistory(prev => prev.map(eh => eh.id === historyId ? { ...eh, media: [...(eh.media || []), media] } : eh));
  };
  const removeEventMedia = (historyId: string, mediaIndex: number) => {
    setEventHistory(prev => prev.map(eh => eh.id === historyId ? { ...eh, media: (eh.media || []).filter((_, i) => i !== mediaIndex) } : eh));
  };
  const addStudentToExistingEvents = (studentId: string, eventIds: string[]) => {
    setEvents(prev => prev.map(e => eventIds.includes(e.id) ? { ...e, studentIds: [...new Set([...e.studentIds, studentId])] } : e));
  };
  const updateEventHistory = (id: string, data: Partial<EventHistoryEntry>) => {
    setEventHistory(prev => prev.map(eh => eh.id === id ? { ...eh, ...data } : eh));
  };

  // History expenses - linked to both history entry and expenses list
  const addHistoryExpense = (historyId: string, pocketId: string, amount: number, reason: string) => {
    const expId = generateId();
    const now = new Date().toISOString();
    const entry = eventHistory.find(eh => eh.id === historyId);
    const date = entry ? entry.date : now.split('T')[0];
    // Add to expenses
    setExpenses(prev => [...prev, { id: expId, pocketId, amount, reason, date, historyEventId: historyId, createdAt: now }]);
    // Link to history
    setEventHistory(prev => prev.map(eh => eh.id === historyId ? {
      ...eh, expenses: [...(eh.expenses || []), { expenseId: expId, pocketId, amount }]
    } : eh));
  };

  const removeHistoryExpense = (historyId: string, expenseId: string) => {
    setExpenses(prev => prev.filter(e => e.id !== expenseId));
    setEventHistory(prev => prev.map(eh => eh.id === historyId ? {
      ...eh, expenses: (eh.expenses || []).filter(e => e.expenseId !== expenseId)
    } : eh));
  };

  // Donors
  const addDonor = (data: Omit<Donor, 'id' | 'createdAt'>) => { setDonors(prev => [...prev, { ...data, id: generateId(), createdAt: new Date().toISOString() }]); };
  const updateDonor = (id: string, data: Partial<Donor>) => { setDonors(prev => prev.map(d => d.id === id ? { ...d, ...data } : d)); };
  const deleteDonor = (id: string) => { setDonors(prev => prev.filter(d => d.id !== id)); setDonations(prev => prev.filter(d => d.donorId !== id)); };
  const addDonation = (data: Omit<Donation, 'id' | 'createdAt'>) => { setDonations(prev => [...prev, { ...data, id: generateId(), createdAt: new Date().toISOString() }]); };
  const updateDonation = (id: string, data: Partial<Donation>) => { setDonations(prev => prev.map(d => d.id === id ? { ...d, ...data } : d)); };
  const deleteDonation = (id: string) => { setDonations(prev => prev.filter(d => d.id !== id)); };
  const addPocket = (data: Omit<Pocket, 'id' | 'createdAt'>) => { setPockets(prev => [...prev, { ...data, id: generateId(), createdAt: new Date().toISOString() }]); };
  const updatePocket = (id: string, data: Partial<Pocket>) => { setPockets(prev => prev.map(p => p.id === id ? { ...p, ...data } : p)); };
  const deletePocket = (id: string) => { setPockets(prev => prev.filter(p => p.id !== id)); setDonations(prev => prev.filter(d => d.pocketId !== id)); setExpenses(prev => prev.filter(e => e.pocketId !== id)); };
  const addExpense = (data: Omit<Expense, 'id' | 'createdAt'>) => { setExpenses(prev => [...prev, { ...data, id: generateId(), createdAt: new Date().toISOString() }]); };
  const updateExpense = (id: string, data: Partial<Expense>) => { setExpenses(prev => prev.map(e => e.id === id ? { ...e, ...data } : e)); };
  const deleteExpense = (id: string) => {
    // Also remove from any history entry
    const exp = expenses.find(e => e.id === id);
    if (exp && exp.historyEventId) {
      setEventHistory(prev => prev.map(eh => eh.id === exp.historyEventId ? {
        ...eh, expenses: (eh.expenses || []).filter(e => e.expenseId !== id)
      } : eh));
    }
    setExpenses(prev => prev.filter(e => e.id !== id));
  };
  const getDonorTotal = (donorId: string): number => donations.filter(d => d.donorId === donorId).reduce((s, d) => s + d.amount, 0);
  const getDonorTotalByCurrency = (donorId: string): Record<CurrencyCode, number> => {
    const totals: Record<CurrencyCode, number> = { USD: 0, ILS: 0, EUR: 0 };
    donations.filter(d => d.donorId === donorId).forEach(d => {
      totals[d.currency || 'USD'] += d.amount;
    });
    return totals;
  };
  const getPocketSummary = (pocketId: string) => {
    const totalDonations = donations.filter(d => d.pocketId === pocketId).reduce((s, d) => s + d.amount, 0);
    const totalExpenses = expenses.filter(e => e.pocketId === pocketId).reduce((s, e) => s + e.amount, 0);
    const pocket = pockets.find(p => p.id === pocketId);
    const startAmt = pocket ? pocket.startingAmount : 0;
    return { donations: totalDonations, expenses: totalExpenses, balance: startAmt + totalDonations - totalExpenses };
  };

  const getPocketMonthlyLog = (pocketId: string): { month: string; startBalance: number; income: number; outcome: number; endBalance: number }[] => {
    const pocket = pockets.find(p => p.id === pocketId);
    if (!pocket) return [];

    // Gather all transactions for this pocket
    const pocketDonations = donations.filter(d => d.pocketId === pocketId).map(d => ({ date: d.date, amount: d.amount, type: 'income' as const }));
    const pocketExpenses = expenses.filter(e => e.pocketId === pocketId).map(e => ({ date: e.date, amount: e.amount, type: 'expense' as const }));
    const allTx = [...pocketDonations, ...pocketExpenses].sort((a, b) => a.date.localeCompare(b.date));

    if (allTx.length === 0) return [];

    // Get months range
    const firstDate = new Date(allTx[0].date);
    const now = new Date();
    const months: string[] = [];
    const d = new Date(firstDate.getFullYear(), firstDate.getMonth(), 1);
    while (d <= now) {
      months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
      d.setMonth(d.getMonth() + 1);
    }

    let runningBalance = pocket.startingAmount;
    const result: { month: string; startBalance: number; income: number; outcome: number; endBalance: number }[] = [];

    for (const m of months) {
      const [year, mon] = m.split('-').map(Number);
      const startBalance = runningBalance;
      let income = 0;
      let outcome = 0;
      allTx.filter(tx => {
        const td = new Date(tx.date);
        return td.getFullYear() === year && (td.getMonth() + 1) === mon;
      }).forEach(tx => {
        if (tx.type === 'income') income += tx.amount;
        else outcome += tx.amount;
      });
      const endBalance = startBalance + income - outcome;
      result.push({ month: m, startBalance, income, outcome, endBalance });
      runningBalance = endBalance;
    }
    return result;
  };

  const getCurrencySymbol = (pocketId: string): string => {
    const pocket = pockets.find(p => p.id === pocketId);
    return pocket ? (CURRENCY_SYMBOLS[pocket.currency] || '$') : '$';
  };

  const exportAllData = (): string => {
    try {
      return JSON.stringify({
        students, teachers, events, eventHistory, dynamicLinks, dynamicAttributes,
        trash, studentOrder, donors, donations, expenses, pockets,
        exportedAt: new Date().toISOString(), version: '2.0',
      }, null, 2);
    } catch (e) { return ''; }
  };

  const importAllData = (jsonStr: string): boolean => {
    try {
      const data = JSON.parse(jsonStr);
      if (data.students) setStudents(data.students);
      if (data.teachers) setTeachers(data.teachers);
      if (data.events) setEvents(data.events);
      if (data.eventHistory) setEventHistory(data.eventHistory);
      if (data.dynamicLinks) setDynamicLinks(data.dynamicLinks);
      if (data.dynamicAttributes) setDynamicAttributes(data.dynamicAttributes);
      if (data.trash) setTrash(data.trash);
      if (data.studentOrder) setStudentOrder(data.studentOrder);
      if (data.donors) setDonors(data.donors);
      if (data.donations) setDonations((data.donations || []).map((d: any) => ({ ...d, currency: d.currency || 'USD' })));
      if (data.expenses) setExpenses(data.expenses);
      if (data.pockets) setPockets((data.pockets || []).map((p: any) => ({ ...p, currency: p.currency || 'USD' })));
      return true;
    } catch { return false; }
  };

  return (
    <AppContext.Provider value={{
      students, teachers, events, eventHistory, dynamicLinks, dynamicAttributes,
      trash, studentOrder, donors, donations, expenses, pockets,
      language, loaded, t, isRTL, setLanguage,
      addStudent, updateStudent, archiveStudent, unarchiveStudent, trashStudent,
      addTeacher, updateTeacher, archiveTeacher, unarchiveTeacher, trashTeacher,
      addEvent, updateEvent, trashEvent, confirmEventAttendance,
      addDynamicLink, updateDynamicLink, deleteDynamicLink, archiveDynamicLink, unarchiveDynamicLink,
      addDynamicAttribute, deleteDynamicAttribute,
      restoreFromTrash, permanentDeleteFromTrash, emptyTrash,
      updateStudentOrder, addEventMedia, removeEventMedia,
      exportAllData, importAllData,
      getStudentDisplayName, getStudentTableDisplayName, getTeacherName, getTeacherStats,
      getStudentHistory, getTeacherHistory,
      generateLinkForStudent, generateLinkRawForStudent, getLastTeacherForStudent,
      addStudentToExistingEvents, updateEventHistory,
      addDonor, updateDonor, deleteDonor,
      addDonation, updateDonation, deleteDonation,
      addPocket, updatePocket, deletePocket,
      addExpense, updateExpense, deleteExpense,
      getDonorTotal, getDonorTotalByCurrency, getPocketSummary, getPocketMonthlyLog, getCurrencySymbol,
      addHistoryExpense, removeHistoryExpense,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
