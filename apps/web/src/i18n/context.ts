import { createContext } from "react";
import type { Locale, TranslationKey } from "./locales";

export type InterpolationValues = Record<string, string | number>;

export type I18nContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
  t: (key: TranslationKey, values?: InterpolationValues) => string;
  formatDate: (date: Date, options: Intl.DateTimeFormatOptions) => string;
};

export const I18nContext = createContext<I18nContextValue | null>(null);
