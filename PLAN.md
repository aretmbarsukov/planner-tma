# План: Telegram Mini App «Student Planner» (клієнт)

Статус: **чекає на погодження**. Нічого не встановлено і не створено, крім цього файлу.

## Що знайшов у idea-vault-bot
- Бот працює на grammY + SQLite; HTTP-сервер (`src/server.js`) віддає лише `/health` і webhook, **REST API для клієнта немає**.
- У базі є `projects` та `ideas`, але **немає завдань і розкладу**. Тому першу версію роблю на демо-даних; підключення до API — окремий крок.
- Бот не торкаюсь. Існуючий `idea-vault-bot/PLAN.md` не чіпаю.

## Розташування
Окремий пакет `Планер/planner-tma/` поруч із ботом (власний `package.json`, свій білд, деплой як статика).

## Залежності (потрібне погодження)
| Пакет | Навіщо |
|---|---|
| `react`, `react-dom` | UI |
| `framer-motion` | переходи, bottom sheet, натискання (лише transform/opacity) |
| `@twa-dev/sdk` | типізована обгортка `window.Telegram.WebApp` (haptics, theme, viewport) |
| `tailwindcss`, `@tailwindcss/vite` | стилі (v4, без PostCSS-конфігу) |
| `vite`, `@vitejs/plugin-react`, `typescript`, `@types/react`, `@types/react-dom` | збірка та типи (dev) |

Більше нічого: без роутера (вкладки — стан + AnimatePresence), без UI-кіт, без стейт-менеджера.

## Структура
```
planner-tma/
  index.html, vite.config.ts, tsconfig*.json, package.json
  .env.example            # лише якщо з'явиться VITE_API_URL (поки без env)
  src/
    main.tsx, App.tsx, index.css
    tma/                  # обгортки SDK: webApp.ts, theme.ts, haptics.ts, viewport.ts, useTelegram.ts
    data/                 # types.ts, mock.ts (демо-дані для браузера)
    components/           # Button, TaskCard, ScheduleCard, NavBar, BottomSheet, ActionSheet, Toggle
    views/                # TodayView, TasksView, ScheduleView, SettingsView
    test/                 # vitest НЕ додаю без погодження (див. питання)
```

## Ключові рішення
- **Старт:** `WebApp.ready()` + `expand()` лише якщо `initData` непорожній; поза Telegram — no-op і дефолтна тема.
- **Тема:** `themeParams` → CSS-змінні `--tg-theme-*` (з fallback-палітрою для світлої/темної), підписка на `themeChanged`. Контраст ≥ 4.5:1 для тексту; акцентні кнопки беруть `button_text_color`.
- **Haptics:** `useHaptics()` — `impact('light')` на кнопки, `selectionChanged` на тогли/вкладки, `notificationOccurred` на успіх/помилку; поза Telegram — no-op.
- **Анімації:** тільки `transform`/`opacity`; `whileTap={{scale:.97}}`; bottom sheet — drag по осі Y з порогом/швидкістю закриття; `will-change` лише на активних елементах; `useReducedMotion` поважається.
- **Продуктивність:** без `backdrop-filter`, без важких тіней (1px бордер / плоскі фони), списки без анімації `height`.
- **Viewport:** висота з `var(--tg-viewport-stable-height)` (оновлюється з `viewportChanged`), fallback `100dvh`; NavBar/sheet прив'язані до цієї висоти; при фокусі інпуту клавіатура не «стрибає» layout (sheet піднімається `transform`-ом, `safe-area-inset-*` враховано).
- **Фолбек поза Telegram:** демо-дані з `mock.ts`, невеликий бейдж «Demo mode».

## Ризики
- `@twa-dev/sdk` — тонка обгортка; якщо скрипт Telegram не підвантажено, звертання до `WebApp` має бути захищене (роблю через `tma/webApp.ts`).
- Старі Android WebView можуть ігнорувати `dvh` — тому основна висота береться з Telegram-змінної.
- Без реального API дані не зберігаються (локальний стан у пам'яті; за потреби — `localStorage`).

## Перевірка
`npx tsc --noEmit`, `npm run build`, швидкий перегляд у браузері (mobile-viewport, світла/темна теми, емуляція клавіатури).

## Файлів буде багато (>2), тож чекаю на «Погоджую» перед установкою й кодом.
