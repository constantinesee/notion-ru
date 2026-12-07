# Правила перевода интерфейса Notion на русский

Задача: перевести строки интерфейса (JSON `идентификатор → английский текст`) на естественный,
грамотный русский язык, каким пишут интерфейсы Яндекса, Microsoft, Apple. Идентификатор (ключ)
подсказывает, где строка используется: `...button`, `...tooltip`, `...title`, `...placeholder`,
`...caption`, `...keywords` и т. д.

## Стиль

- Кнопки, пункты меню, действия — инфинитив: «Удалить», «Добавить страницу», «Преобразовать в».
- Заголовки и названия — с прописной только первое слово: «Настройки страницы», а не «Настройки Страницы».
- К пользователю на «вы» со строчной: «Вы уверены…», «ваша страница».
- Кратко. Интерфейсная строка не должна быть заметно длиннее английской; для кнопок и вкладок
  выбирайте самый короткий естественный вариант.
- Кавычки «ёлочки», многоточие одним символом `…`, тире `—`, буква «ё» там, где она нужна.
- Не калькировать: «Something went wrong» → «Что-то пошло не так», «Learn more» → «Подробнее»,
  «Got it» → «Понятно», «Dismiss» → «Закрыть», «Are you sure…?» → «Вы уверены…?».
- Не переводить: названия продуктов и брендов (Notion, Notion AI, Notion Mail, Notion Calendar,
  Notion Agent, Slack, Google Drive, GitHub, Jira…), названия клавиш (Ctrl, Shift, Enter, Esc, Tab),
  URL, адреса почты, фрагменты кода, названия функций формул (`prop()`, `dateAdd` …), эмодзи.
- Строки, состоящие только из переменных, знаков или брендов, оставлять как есть.

## Техническая разметка — менять нельзя

- Переменные в фигурных скобках `{name}`, `{count}`, `{br}` оставлять буква в букву. Их можно
  переставлять по смыслу, но нельзя переводить, удалять или добавлять новые.
- Теги `<b>…</b>`, `<link>…</link>`, `<a>…</a>`, `<helpLink>…</helpLink>` сохранять с теми же именами
  и в том же количестве; переводится только текст внутри.
- `select`: ключи вариантов (`true`, `false`, `other`, `male`, названия режимов…) не менять,
  переводить только текст внутри скобок:
  `{isOwner, select, true {You own this} other {View only}}` →
  `{isOwner, select, true {Вы владелец} other {Только просмотр}}`
- `plural`: для русского обязательно дать формы `one`, `few`, `many`, `other` (и сохранить `=0`, `=1`,
  если они есть). `#` — это само число, его оставлять:
  `{count, plural, one {# page} other {# pages}}` →
  `{count, plural, one {# страница} few {# страницы} many {# страниц} other {# страницы}}`
  Вся фраза вокруг числа должна согласовываться: `one {Выбрана # страница} few {Выбрано # страницы}
  many {Выбрано # страниц} other {Выбрано # страницы}`.
- Одинарный апостроф `'` перед `{` или `}` в ICU экранирует — не добавляйте апострофы рядом со скобками.
- Переносы строк `\n` сохранять.

## Строки-ключевые слова для поиска

Если ключ заканчивается на `keywords`, `fuzzySearchKeywords`, `searchKeywords`, `aliases` (значение —
набор слов через пробел или запятую для поиска по меню), **сохраните английские слова и допишите
русские** в том же формате: `"record video camera screen"` → `"record video camera screen запись
видео камера экран"`.

## Глоссарий (строго придерживаться)

| English | Русский |
|---|---|
| page / subpage | страница / подстраница |
| workspace | рабочее пространство |
| teamspace | командное пространство |
| database | база данных |
| data source | источник данных |
| view (of database) | представление |
| property | свойство |
| block | блок |
| template | шаблон |
| sidebar | боковая панель |
| Home | Главная |
| Inbox | Входящие |
| Library | Библиотека |
| Meetings | Встречи |
| Chat | Чат |
| Trash | Корзина |
| Favorites / Favourites | Избранное |
| Recents | Недавние |
| Private | Личное |
| Shared | Общие |
| Share (button) | Поделиться |
| Publish / Unpublish | Опубликовать / Снять с публикации |
| Settings | Настройки |
| member | участник |
| guest | гость |
| owner | владелец |
| admin | администратор |
| group | группа |
| permission / access | разрешение / доступ |
| Full access | Полный доступ |
| Can edit / Can comment / Can view | Может редактировать / Может комментировать / Может просматривать |
| comment / discussion | комментарий / обсуждение |
| Resolve (comment) | Закрыть (обсуждение закрыто) |
| mention | упоминание |
| reminder | напоминание |
| update(s) | обновления |
| notification | уведомление |
| Search / Quick Find | Поиск / Быстрый поиск |
| Duplicate | Дублировать |
| Turn into | Преобразовать в |
| Move to | Переместить в |
| Copy link | Копировать ссылку |
| Undo / Redo | Отменить / Повторить |
| Delete / Remove | Удалить / Убрать |
| Rename | Переименовать |
| Lock page / Unlock | Заблокировать страницу / Разблокировать |
| Customize | Настроить |
| Layout | Макет |
| Cover | Обложка |
| Icon | Значок |
| Table | Таблица |
| Board | Доска |
| Timeline | Хронология |
| Calendar | Календарь |
| Gallery | Галерея |
| List | Список |
| Chart | Диаграмма |
| Feed | Лента |
| Form | Форма |
| Dashboard | Дашборд |
| Filter | Фильтр |
| Sort | Сортировка |
| Group (by) | Группировка (по) |
| Sub-items | Подэлементы |
| Dependencies | Зависимости |
| Relation | Связь |
| Rollup | Сводка |
| Formula | Формула |
| Select / Multi-select | Выбор / Множественный выбор |
| Status | Статус |
| Person / People | Человек / Люди |
| Date | Дата |
| Checkbox | Флажок |
| Number | Число |
| Text | Текст |
| Files & media | Файлы и медиа |
| Email / Phone / URL | Эл. почта / Телефон / URL |
| Created time / Created by | Время создания / Автор |
| Last edited time / Last edited by | Время изменения / Кем изменено |
| ID (unique ID) | ID |
| Button | Кнопка |
| Heading 1/2/3 | Заголовок 1/2/3 |
| Toggle (list) / Toggle heading | Раскрывающийся список / Раскрывающийся заголовок |
| To-do list | Список дел |
| Bulleted list / Numbered list | Маркированный список / Нумерованный список |
| Quote | Цитата |
| Callout | Выноска |
| Divider | Разделитель |
| Code (block) | Код |
| Equation | Формула (математическая): «Уравнение» |
| Table of contents | Оглавление |
| Breadcrumb | Навигационная цепочка |
| Synced block | Синхронизированный блок |
| Columns | Колонки |
| Embed | Встраивание (глагол: Встроить) |
| Bookmark | Закладка |
| Link / Backlinks | Ссылка / Обратные ссылки |
| Link to page | Ссылка на страницу |
| Upload | Загрузить |
| Download | Скачать |
| Import / Export | Импорт / Экспорт |
| Version history | История версий |
| Restore | Восстановить |
| Automation | Автоматизация |
| Trigger / Action | Триггер / Действие |
| Connection | Подключение |
| Integration | Интеграция |
| Wiki | Вики |
| Verified / Verification | Проверено / Проверка |
| Side peek / Center peek / Full page | Сбоку / По центру / На всю страницу |
| Sprint | Спринт |
| Task / Project | Задача / Проект |
| AI | ИИ |
| Ask AI | Спросить ИИ |
| agent | агент |
| AI Meeting Notes | ИИ-заметки встреч |
| transcript / transcribe | расшифровка / расшифровывать |
| skill (AI) | навык |
| plan (pricing) | тариф |
| Upgrade | Улучшить тариф |
| Free / Plus / Business / Enterprise (plan names) | не переводить |
| Sign up / Log in / Log out | Зарегистрироваться / Войти / Выйти |
| Account | Аккаунт |
| Profile | Профиль |
| Appearance / Light / Dark | Оформление / Светлая / Тёмная |
| Tab / Window | Вкладка / Окно |
| Desktop app | Приложение для компьютера |
| Offline | Офлайн |
| Sync | Синхронизация |
| Learn more | Подробнее |
| Cancel / Done / Save / Close / Continue / Back / Next | Отмена / Готово / Сохранить / Закрыть / Продолжить / Назад / Далее |
| Loading… | Загрузка… |
| No results | Ничего не найдено |
| Untitled | Без названия |
| New page | Новая страница |
