import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const FAVORITES_KEY = 'smarttools-favorites';
const RECENTS_KEY = 'smarttools-recents';
const MAX_RECENTS = 20;

const ToolsContext = createContext(null);

function save(key, value) {
  AsyncStorage.setItem(key, JSON.stringify(value)).catch((error) =>
    console.log('Storage save error:', error)
  );
}

function parseList(raw) {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function ToolsProvider({ children }) {
  const [favorites, setFavorites] = useState([]);
  const [recents, setRecents] = useState([]);

  useEffect(() => {
    async function load() {
      try {
        const [f, r] = await Promise.all([
          AsyncStorage.getItem(FAVORITES_KEY),
          AsyncStorage.getItem(RECENTS_KEY),
        ]);
        if (f) setFavorites(parseList(f));
        if (r) setRecents(parseList(r));
      } catch (error) {
        console.log('Storage load error:', error);
      }
    }
    load();
  }, []);

  const toggleFavorite = (name) => {
    setFavorites((prev) => {
      const next = prev.includes(name) ? prev.filter((n) => n !== name) : [name, ...prev];
      save(FAVORITES_KEY, next);
      return next;
    });
  };

  const addRecent = (name) => {
    setRecents((prev) => {
      const next = [name, ...prev.filter((n) => n !== name)].slice(0, MAX_RECENTS);
      save(RECENTS_KEY, next);
      return next;
    });
  };

  const clearRecents = () => {
    setRecents([]);
    save(RECENTS_KEY, []);
  };

  return (
    <ToolsContext.Provider
      value={{ favorites, recents, toggleFavorite, addRecent, clearRecents }}
    >
      {children}
    </ToolsContext.Provider>
  );
}

export function useTools() {
  const context = useContext(ToolsContext);
  if (!context) throw new Error('useTools must be used inside ToolsProvider');
  return context;
}
