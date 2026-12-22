import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const NOTEBOOKS_KEY = 'smarttools-nb-notebooks';
const NOTES_KEY = 'smarttools-nb-notes';

export const NOTEBOOK_COLORS = ['#4777FF', '#13A88A', '#A16BF5', '#E69B37', '#E36D8D', '#25A6C7'];

const NotebookContext = createContext(null);

const makeId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

function parseList(raw) {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

export function NotebookProvider({ children }) {
  const [notebooks, setNotebooks] = useState([]);
  const [notes, setNotes] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const pairs = await AsyncStorage.multiGet([NOTEBOOKS_KEY, NOTES_KEY]);
        if (pairs[0][1]) setNotebooks(parseList(pairs[0][1]));
        if (pairs[1][1]) setNotes(parseList(pairs[1][1]));
      } catch (error) {
        console.log('Notebook load error:', error);
      } finally {
        setLoaded(true);
      }
    }
    load();
  }, []);

  useEffect(() => {
    if (!loaded) return undefined;
    setSaving(true);
    const timer = setTimeout(async () => {
      try {
        await AsyncStorage.multiSet([
          [NOTEBOOKS_KEY, JSON.stringify(notebooks)],
          [NOTES_KEY, JSON.stringify(notes)],
        ]);
      } catch (error) {
        console.log('Notebook save error:', error);
      }
      setSaving(false);
    }, 300);
    return () => clearTimeout(timer);
  }, [notebooks, notes, loaded]);

  const createNotebook = ({ name, color, description }) => {
    const id = makeId();
    const now = Date.now();
    setNotebooks((prev) => [
      {
        id,
        name: name.trim() || 'Untitled notebook',
        color: color || NOTEBOOK_COLORS[0],
        description: (description || '').trim(),
        createdAt: now,
      },
      ...prev,
    ]);
    return id;
  };

  const updateNotebook = (id, patch) => {
    setNotebooks((prev) => prev.map((n) => (n.id === id ? { ...n, ...patch } : n)));
  };

  const deleteNotebook = (id) => {
    setNotebooks((prev) => prev.filter((n) => n.id !== id));
    setNotes((prev) => prev.filter((n) => n.notebookId !== id));
  };

  const createNote = (notebookId) => {
    const id = makeId();
    const now = Date.now();
    setNotes((prev) => [
      {
        id,
        notebookId,
        title: '',
        body: '',
        pinned: false,
        favorite: false,
        archived: false,
        createdAt: now,
        updatedAt: now,
      },
      ...prev,
    ]);
    return id;
  };

  const updateNote = (id, patch) => {
    setNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: Date.now() } : n))
    );
  };

  const deleteNote = (id) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  return (
    <NotebookContext.Provider
      value={{
        notebooks,
        notes,
        loaded,
        saving,
        createNotebook,
        updateNotebook,
        deleteNotebook,
        createNote,
        updateNote,
        deleteNote,
      }}
    >
      {children}
    </NotebookContext.Provider>
  );
}

export function useNotebooks() {
  const context = useContext(NotebookContext);
  if (!context) throw new Error('useNotebooks must be used inside NotebookProvider');
  return context;
}