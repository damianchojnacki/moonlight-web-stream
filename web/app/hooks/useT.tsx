import React, { createContext, useContext } from "react"
import { getTranslations, getCurrentLanguage, type Language, type Translations } from "../../i18n.js"
import { useSettings } from "./useSettings.js"

const I18nContext = createContext<Translations | null>(null)

export function I18nProvider({ children }: { children: React.ReactNode }) {
    const { settings } = useSettings()
    const lang = (settings.language as Language) || getCurrentLanguage()
    const t = getTranslations(lang)
    return <I18nContext.Provider value={t}>{children}</I18nContext.Provider>
}

export function useT(): Translations {
    const ctx = useContext(I18nContext)
    if (!ctx) throw new Error("useT must be used within I18nProvider")
    return ctx
}
