# Пакет @playmore/aige-parsers

## Описание пакета

- Публикуемый npm-пакет `@playmore/aige-parsers` с парсерами и моделью данных файлов движка AIGE (сцены `.scene`).
- Отвечает за загрузку и сохранение сцен в единственном плоском формате v2 (`objects` map + `hierarchy`), типы данных объектов и иерархии, а также Pinia-стор (`objects` map + `hierarchy` + конфиг редактора).
- Используется движком (`@playmore/aige-engine`) и редактором (`aige-editor`).
- Поддерживает несколько независимых экземпляров одной сцены.
- Исходники приватные; в npm публикуется только собранный пакет (`dist`) с типами.
- Не содержит UI, рендера и логики редактора.

## Сборка для npm

Пакет собирается в `dist` двумя проходами `tsc`: отдельно JS и отдельно типы.

### Сборка библиотеки (JS без комментариев)

Конфиг: `tsconfig.build.json`
- `declaration: false`
- `removeComments: true`
- `outDir: dist`, `rootDir: src`
- result: `dist/**/*.js` без комментариев

### Сборка d.ts (комментарии сохраняются)

Конфиг: `tsconfig.json`
- `emitDeclarationOnly: true`
- `removeComments: false`
- `composite: true` (нужно для project references)
- result: `dist/**/*.d.ts` с комментариями

## Команды

```bash
# полная публикационная сборка (очистка dist и кэша -> типы -> JS)
bun run --filter '@playmore/aige-parsers' build

# только d.ts
bun run --filter '@playmore/aige-parsers' build:types

# только JS без комментариев
bun run --filter '@playmore/aige-parsers' build:js

# сборка из корня: парсеры, затем aige
bun run build:libs

# проверка результата
rg -n '^\s*(//|/\*|\*)' -g '*.js' packages/aige-parsers/dist    # должно быть пусто
rg -n '^\s*(//|/\*|\*)' -g '*.d.ts' packages/aige-parsers/dist # комментарии есть

# типы и проверка публикации
bun run typecheck
bun run check:publish
```

## Правила
- `src` в npm не публикуется: в пакет попадает только `dist` (`files: ["dist"]`).
- Source maps и declaration maps запрещены.
- Комментарии в `.d.ts` сохраняются штатно; при необходимости скрыть внутренние пометки — `@internal` + `stripInternal: true`.
- Не менять `tsconfig.build.json` на `declaration: true` — иначе JS снова будет собираться с тем же `removeComments`, что и типы.