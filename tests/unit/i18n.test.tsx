import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, beforeEach } from "vitest";
import { I18nProvider, localeStorageKey, useI18n } from "../../apps/web/src/i18n";

function LocaleHarness() {
  const { locale, t, toggleLocale } = useI18n();

  return (
    <div>
      <p>{locale}</p>
      <p>{t("app.brand.name")}</p>
      <button onClick={toggleLocale}>{t("nav.switchLanguage")}</button>
    </div>
  );
}

describe("frontend localization", () => {
  beforeEach(() => {
    window.localStorage.clear();
    Object.defineProperty(window.navigator, "language", {
      configurable: true,
      value: "en-US"
    });
  });

  it("renders English by default", () => {
    render(
      <I18nProvider>
        <LocaleHarness />
      </I18nProvider>
    );

    expect(screen.getByText("en")).toBeInTheDocument();
    expect(screen.getByText("Agentic Schedule Manager")).toBeInTheDocument();
  });

  it("toggles to Chinese and persists the locale", async () => {
    const user = userEvent.setup();
    render(
      <I18nProvider>
        <LocaleHarness />
      </I18nProvider>
    );

    await user.click(screen.getByRole("button", { name: "Switch language" }));

    expect(screen.getByText("zh")).toBeInTheDocument();
    expect(screen.getByText("日程管理器")).toBeInTheDocument();
    expect(window.localStorage.getItem(localeStorageKey)).toBe("zh");
  });
});
