import { createContext, useContext, useState } from "react";
import { getProfile, saveProfile } from "../utils/auth";
import { LANGS, dict, table } from "../data/translations";

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    const saved = getProfile().language;
    return LANGS.includes(saved) ? saved : "English";
  });

  const setLanguage = (lang) => {
    const valid = LANGS.includes(lang) ? lang : "English";
    setLanguageState(valid);
    saveProfile({ language: valid });
  };

  // t("myOrders") → selected language ka text, nahi mila to English
  const t = (key) => dict[language]?.[key] ?? table[key]?.[0] ?? key;

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, languages: LANGS }}>
      {children}
    </LanguageContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export const useLanguage = () => useContext(LanguageContext);
