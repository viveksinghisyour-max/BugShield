import { createContext, useContext, useEffect, useState } from "react";

const PreferencesContext = createContext(null);
const TARGET_KEY = "bugshield_target_score";
const PREFS_KEY = "bugshield_prefs";

export function PreferencesProvider({ children }) {
  const [targetScore, setTargetScoreState] = useState(() => {
    try {
      const saved = Number(localStorage.getItem(TARGET_KEY));
      return Number.isFinite(saved) && saved >= 10 && saved <= 100 ? saved : 80;
    } catch {
      return 80;
    }
  });

  const [prefs, setPrefs] = useState(() => {
    try {
      const saved = localStorage.getItem(PREFS_KEY);
      return saved ? JSON.parse(saved) : { criticalAlerts: true, scanNotifications: true };
    } catch {
      return { criticalAlerts: true, scanNotifications: true };
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(TARGET_KEY, String(targetScore));
    } catch {
      // ignore
    }
  }, [targetScore]);

  useEffect(() => {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // ignore
    }
  }, [prefs]);

  const setTargetScore = (val) => {
    const clamped = Math.max(10, Math.min(100, Math.round(Number(val) || 0)));
    setTargetScoreState(clamped);
  };

  const togglePref = (key) => {
    setPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <PreferencesContext.Provider value={{ targetScore, setTargetScore, prefs, togglePref }}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error("usePreferences must be used within PreferencesProvider");
  return ctx;
}

