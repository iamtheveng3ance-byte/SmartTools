import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { Alert } from 'react-native';

// Quizzes ka data alag key mein hai, Campus ka data is se nahi badalta.
const KEY = 'smarttools.quizzes.v1';
const ATTEMPTS_KEY = 'smarttools.quizAttempts.v1';
const QuizContext = createContext(null);

export const makeId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

export function QuizProvider({ children }) {
  const [quizzes, setQuizzes] = useState([]);
  const [attempts, setAttempts] = useState([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(KEY);
        if (raw) setQuizzes(JSON.parse(raw));
        const rawAttempts = await AsyncStorage.getItem(ATTEMPTS_KEY);
        if (rawAttempts) setAttempts(JSON.parse(rawAttempts));
        setLoaded(true);
      } catch {
        // Load fail ho to save band rahe, taake purana data mit na jaye
        Alert.alert('Quizzes load nahi huin', 'App dobara kholein.');
      }
    })();
  }, []);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(KEY, JSON.stringify(quizzes)).catch(() =>
      Alert.alert('Save nahi hua', 'Phone ki storage check karein.')
    );
  }, [quizzes, loaded]);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(ATTEMPTS_KEY, JSON.stringify(attempts)).catch(() =>
      Alert.alert('Save nahi hua', 'Phone ki storage check karein.')
    );
  }, [attempts, loaded]);

  const change = (id, fn) =>
    setQuizzes((list) => list.map((q) => (q.id === id ? fn(q) : q)));

  const value = {
    quizzes,
    loaded,
    addQuiz(subjectId, title) {
      const id = makeId();
      setQuizzes((list) => [{ id, subjectId, title, questions: [], createdAt: Date.now() }, ...list]);
      return id;
    },
    renameQuiz(id, title) {
      change(id, (q) => ({ ...q, title }));
    },
    deleteQuiz(id) {
      setQuizzes((list) => list.filter((q) => q.id !== id));
      setAttempts((list) => list.filter((a) => a.quizId !== id));
    },
    attempts,
    attemptFor(quizId, studentId) {
      return attempts.find((a) => a.quizId === quizId && a.studentId === studentId) || null;
    },
    // Sawalon ki copy saath save hoti hai, taake baad mein quiz badle to purana record na badle
    submitAttempt(quiz, studentId, answers) {
      const attempt = {
        id: makeId(), quizId: quiz.id, studentId,
        questions: quiz.questions, answers, manual: {}, submittedAt: Date.now(),
      };
      setAttempts((list) => [
        ...list.filter((a) => !(a.quizId === quiz.id && a.studentId === studentId)),
        attempt,
      ]);
    },
    saveMarks(attemptId, manual) {
      setAttempts((list) => list.map((a) => (a.id === attemptId ? { ...a, manual } : a)));
    },
    deleteAttempt(attemptId) {
      setAttempts((list) => list.filter((a) => a.id !== attemptId));
    },
    saveQuestion(quizId, question) {
      change(quizId, (q) => {
        const exists = q.questions.some((x) => x.id === question.id);
        return {
          ...q,
          questions: exists
            ? q.questions.map((x) => (x.id === question.id ? question : x))
            : [...q.questions, question],
        };
      });
    },
    deleteQuestion(quizId, questionId) {
      change(quizId, (q) => ({ ...q, questions: q.questions.filter((x) => x.id !== questionId) }));
    },
  };

  return <QuizContext.Provider value={value}>{children}</QuizContext.Provider>;
}

export const useQuizzes = () => useContext(QuizContext);

export const totalMarks = (quiz) =>
  quiz.questions.reduce((sum, q) => sum + (Number(q.marks) || 0), 0);

export const isAuto = (q) => q.type === 'mcq' || q.type === 'tf';

export const isBlank = (answer) =>
  answer === undefined || answer === null || String(answer).trim() === '';

// null matlab: abhi teacher ne marking nahi ki
export function marksFor(attempt, q) {
  if (isAuto(q)) return attempt.answers[q.id] === q.correct ? q.marks : 0;
  if (attempt.manual[q.id] !== undefined) return attempt.manual[q.id];
  return isBlank(attempt.answers[q.id]) ? 0 : null;
}

export function scoreOf(attempt) {
  let score = 0;
  let pending = 0;
  attempt.questions.forEach((q) => {
    const m = marksFor(attempt, q);
    if (m === null) pending += 1;
    else score += m;
  });
  return { score: Math.round(score * 100) / 100, total: totalMarks(attempt), pending };
}