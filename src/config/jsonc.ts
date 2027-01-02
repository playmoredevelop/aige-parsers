import { JsoncParseError, parse, parseDocument, stringify } from '@willbooster/jsonc'

export const PROJECT_CONFIG_FILENAME = 'aige.config.jsonc'

export interface ConfigParseError {
  message: string
  offset: number
  line: number
  column: number
}

export interface ParsedJsonc {
  value: unknown
  errors: Array<ConfigParseError>
}

/** Парсит JSONC (комментарии и висячие запятые допустимы) */
export function parse_jsonc(text: string): ParsedJsonc {
  try {
    return { value: parse(text), errors: [] }
  } catch (error) {
    if (error instanceof JsoncParseError) {
      return {
        value: undefined,
        errors: [{ message: error.message, offset: error.offset, line: error.line, column: error.column }]
      }
    }
    return {
      value: undefined,
      errors: [{ message: error instanceof Error ? error.message : String(error), offset: 0, line: 0, column: 0 }]
    }
  }
}

/** Сериализует значение в JSONC-текст с отступами */
export function serialize_jsonc(value: unknown, tab_size = 2): string {
  return `${stringify(value, { indent: tab_size })}\n`
}

/** Точечно заменяет значение по пути в JSONC-тексте, сохраняя комментарии и форматирование */
export function set_jsonc_value(text: string, path: Array<string | number>, value: unknown): string {
  const document = parseDocument(text)
  document.setIn(path, value)
  return document.toString()
}
