import { createContext, useContext, useEffect, useLayoutEffect, useState, type ReactNode } from 'react'

type TextValue = string | undefined | false | null
type Translate = <T extends TextValue>(value: T) => string | T
type Locale = { lang: 'en' | 'th'; text: Translate }

const english: Locale = { lang: 'en', text: (value) => value }
const LanguageContext = createContext({ locale: english, toggle: () => {}, failed: false })
const key = 'gw-language'

function initialLanguage() {
  try {
    return localStorage.getItem(key) === 'th' ? 'th' : 'en'
  } catch {
    return 'en'
  }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, choose] = useState(initialLanguage)
  const [locale, setLocale] = useState<Locale | null>(() => (language === 'en' ? english : null))
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (language === 'en') {
      setLocale(english)
      return
    }
    let active = true
    import('./th/translate')
      .then(({ translateThai }) => {
        if (active)
          setLocale({
            lang: 'th',
            text: (value) => (typeof value === 'string' ? translateThai(value) : value),
          })
      })
      .catch(() => {
        if (active) {
          setFailed(true)
          choose('en')
        }
      })
    return () => {
      active = false
    }
  }, [language])

  useLayoutEffect(() => {
    if (!locale) return
    document.documentElement.lang = locale.lang
    if (failed) return
    try {
      localStorage.setItem(key, locale.lang)
    } catch {
      /* Keep the selection for this visit. */
    }
  }, [locale, failed])

  // Keep the same app mounted while switching so an active practice or game survives.
  if (!locale) return null
  function toggle() {
    setFailed(false)
    choose(language === 'en' ? 'th' : 'en')
  }
  return (
    <LanguageContext.Provider value={{ locale, toggle, failed }}>{children}</LanguageContext.Provider>
  )
}

export function LanguageButton() {
  const { locale, toggle, failed } = useContext(LanguageContext)
  const thai = locale.lang === 'th'
  const label = thai ? 'Switch to English' : 'เปลี่ยนเป็นภาษาไทย'
  return (
    <>
      <button
        className="language-button"
        lang={thai ? 'en' : 'th'}
        onClick={toggle}
        aria-label={label}
        title={label}
      >
        {thai ? 'EN' : 'ไทย'}
      </button>
      {failed && (
        <span role="alert" lang="th" className="language-error">
          โหลดภาษาไทยไม่ได้ โปรดลองอีกครั้ง
        </span>
      )}
    </>
  )
}

export function useText() {
  return useContext(LanguageContext).locale.text
}
