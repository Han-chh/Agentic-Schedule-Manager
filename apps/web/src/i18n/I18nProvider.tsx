import { useEffect, useMemo, useState, type ReactNode } from "react";
import { I18nContext, type I18nContextValue, type InterpolationValues } from "./context";
import { defaultLocale, isLocale, localeStorageKey, messages, type Locale } from "./locales";

function resolveBrowserLocale(): Locale {
  if (typeof window === "undefined") {
    return defaultLocale;
  }

  const storedLocale = window.localStorage.getItem(localeStorageKey);
  if (storedLocale && isLocale(storedLocale)) {
    return storedLocale;
  }

  return window.navigator.language.toLowerCase().startsWith("zh") ? "zh" : defaultLocale;
}

function interpolate(template: string, values?: InterpolationValues) {
  if (!values) {
    return template;
  }

  return Object.entries(values).reduce(
    (result, [key, value]) => result.replaceAll(`{${key}}`, String(value)),
    template
  );
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(resolveBrowserLocale);

  useEffect(() => {
    window.localStorage.setItem(localeStorageKey, locale);
    document.documentElement.lang = locale === "zh" ? "zh-CN" : "en";
  }, [locale]);

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      setLocale: setLocaleState,
      toggleLocale: () => setLocaleState((current) => (current === "zh" ? "en" : "zh")),
      t: (key, values) => interpolate(messages[locale][key], values),
      formatDate: (date, options) =>
        new Intl.DateTimeFormat(locale === "zh" ? "zh-CN" : "en-US", options).format(date)
    }),
    [locale]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
