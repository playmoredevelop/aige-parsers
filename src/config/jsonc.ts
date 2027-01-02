import { applyEdits, format, modify, parse, printParseErrorCode, type JSONPath, type ParseError } from 'jsonc-parser'

export const PROJECT_CONFIG_FILENAME = 'aige.config.jsonc'

export interface ConfigParseError {
  message: string
  offset: number
  length: number
}

export interface ParsedJsonc {
  value: unknown
  errors: Array<ConfigParseError>
}

export interface SetJsoncValueOptions {
  createMissing?: boolean
  tabSize?: number
}

/** Парсит JSONC (комментарии и висячие запятые допустимы) */
export function parse_jsonc(text: string): ParsedJsonc {
  const errors: ParseError[] = []
  const value = parse(text, errors, {
    allowTrailingComma: true,
    disallowComments: false
  })
  return {
    value,
    errors: errors.map(error => ({
      message: printParseErrorCode(error.error),
      offset: error.offset,
      length: error.length
    }))
  }
}

/** Форматирует JSONC-текст с отступами в 2 пробела */
export function format_jsonc_text(text: string, tab_size = 2): string {
  return `${format(text, undefined, { insertSpaces: true, tabSize: tab_size, eol: '\n' })}\n`
}

/** Сериализует значение в JSONC-текст с отступами */
export function serialize_jsonc(value: unknown, tab_size = 2): string {
  return `${JSON.stringify(value, null, tab_size)}\n`
}

/** Точечно заменяет значение по пути в JSONC-тексте, сохраняя комментарии и форматирование */
export function set_jsonc_value(text: string, path: JSONPath, value: unknown, options: SetJsoncValueOptions = {}): string {
  const edits = modify(text, path, value, {
    formattingOptions: {
      insertSpaces: true,
      tabSize: options.tabSize ?? 2,
      eol: '\n'
    }
  })
  return applyEdits(text, edits)
}
