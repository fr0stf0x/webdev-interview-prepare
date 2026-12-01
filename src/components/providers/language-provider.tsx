"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

export type Lang = "vi" | "en";

interface LanguageContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  toggle: () => void;
}

const STORAGE_KEY = "study-site-lang";

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("vi");

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sync one-time read from localStorage, not derivable at render time
    if (stored === "vi" || stored === "en") setLangState(stored);
  }, []);

  const setLang = useCallback((value: Lang) => {
    setLangState(value);
    window.localStorage.setItem(STORAGE_KEY, value);
  }, []);

  const toggle = useCallback(() => {
    setLangState((prev) => {
      const next = prev === "vi" ? "en" : "vi";
      window.localStorage.setItem(STORAGE_KEY, next);
      return next;
    });
  }, []);

  return <LanguageContext.Provider value={{ lang, setLang, toggle }}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage phải dùng trong LanguageProvider");
  return ctx;
}
