import { describe, expect, test } from 'bun:test'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createPinia, setActivePinia } from 'pinia'
import {
  create_default_project_config,
  get_config_schema,
  get_config_value,
  parse_jsonc,
  parse_project_config_text,
  resolve_project_config,
  serialize_config_text,
  set_config_value,
  set_jsonc_value,
  snapshot_project_config,
  update_config_value,
  validate_project_config
} from '../src/config/index.js'
import { read_project_config, try_read_project_config } from '../src/config/node.js'
import { use_project_config_store } from '../src/config/store.js'

describe('aige.config.jsonc: parser и defaults', () => {
  test('JSONC поддерживает комментарии и висячие запятые', () => {
    const parsed = parse_jsonc(`{
      // комментарий
      "entry": "src/main.ts",
      /* блок */
      "preview": { "dir": "my-preview", },
    }`)
    expect(parsed.errors).toEqual([])
    expect(parsed.value).toEqual({ entry: 'src/main.ts', preview: { dir: 'my-preview' } })
    const invalid = parse_jsonc('{\n  "entry": }')
    expect(invalid.errors.length).toBeGreaterThan(0)
    expect(invalid.errors[0]).toMatchObject({ line: 2 })
    expect(invalid.errors[0]?.offset).toBeGreaterThan(0)
    expect(invalid.errors[0]?.column).toBeGreaterThan(0)
  })

  test('defaults содержат editor.viewport.grid и preview', () => {
    const config = create_default_project_config()
    expect(config.entry).toBe('src/main.ts')
    expect(config.preview).toMatchObject({ dir: 'preview', host: '127.0.0.1', refWidth: 375, refHeight: 812 })
    expect(config.editor.viewport.grid).toEqual({
      step: 128,
      majorStep: 0,
      lineAlpha: 0.5,
      majorLineAlpha: 0.9,
      background: '',
      lineColor: '',
      levels: { widths: [0.5, 1, 2], scales: [0, 0.5, 3] }
    })
  })

  test('resolve_project_config мержит частичный конфиг и валидирует значения', () => {
    const config = resolve_project_config({
      entry: 'app/main.ts',
      preview: { dir: 'preview-custom', port: 1234, refWidth: 0 },
      editor: { viewport: { grid: { step: 64, lineAlpha: 2, levels: { widths: [1, 2, 3] } } } }
    })
    expect(config.entry).toBe('app/main.ts')
    expect(config.preview).toMatchObject({ dir: 'preview-custom', port: 1234, refWidth: 375 })
    expect(config.editor.viewport.grid.step).toBe(64)
    expect(config.editor.viewport.grid.lineAlpha).toBe(1)
    expect(config.editor.viewport.grid.levels).toEqual({ widths: [1, 2, 3], scales: [0, 0.5, 3] })
  })

  test('validate_project_config возвращает ошибки по путям', () => {
    const issues = validate_project_config({
      minify: 'yes',
      preview: { port: -1, refWidth: 0 },
      editor: { viewport: { grid: { lineAlpha: 2, levels: { widths: [1, 2] } } } }
    })
    const paths = issues.map(issue => issue.path)
    expect(paths).toContain('minify')
    expect(paths).toContain('preview.port')
    expect(paths).toContain('preview.refWidth')
    expect(paths).toContain('editor.viewport.grid.lineAlpha')
    expect(paths).toContain('editor.viewport.grid.levels.widths')
    expect(validate_project_config(create_default_project_config())).toEqual([])
  })

  test('parse/serialize и dot-path доступ', () => {
    const parsed = parse_project_config_text(`{ "editor": { "viewport": { "grid": { "step": 32 } } } }`)
    expect(parsed.errors).toEqual([])
    expect(parsed.config.editor.viewport.grid.step).toBe(32)
    expect(get_config_value(parsed.config, 'editor.viewport.grid.step')).toBe(32)
    expect(get_config_schema('editor.viewport.grid.step')?.kind).toBe('number')
    expect(get_config_schema('unknown.path')).toBeUndefined()

    const updated = set_config_value(parsed.config, 'editor.viewport.grid.majorStep', 64)
    expect(updated.editor.viewport.grid.majorStep).toBe(64)
    expect(parsed.config.editor.viewport.grid.majorStep).toBe(0)
    const result = update_config_value(updated, 'editor.viewport.grid.levels.scales', [0, 0.5])
    expect(result.config).toBeNull()
    expect(result.errors[0]?.path).toBe('editor.viewport.grid.levels.scales')

    const text = serialize_config_text(updated)
    const reparsed = parse_project_config_text(text)
    expect(reparsed.errors).toEqual([])
    expect(reparsed.config).toEqual(snapshot_project_config(updated))
  })

  test('set_jsonc_value сохраняет комментарии и форматирование', () => {
    const source = `{
  // важный комментарий
  "editor": {
    "viewport": {
      "grid": {
        "step": 128
      }
    }
  }
}`
    const next = set_jsonc_value(source, ['editor', 'viewport', 'grid', 'step'], 64)
    expect(next).toContain('// важный комментарий')
    expect(parse_project_config_text(next).config.editor.viewport.grid.step).toBe(64)
  })
})

describe('aige.config.jsonc: node loader и Pinia store', () => {
  test('read_project_config читает файл и возвращает defaults при отсутствии', async () => {
    const root = await mkdtemp(join(tmpdir(), 'aige-parsers-config-'))
    try {
      expect(await try_read_project_config(root)).toBeNull()
      await writeFile(join(root, 'aige.config.jsonc'), `{
        // комментарий
        "entry": "main.ts",
        "editor": { "viewport": { "grid": { "step": 256 } } },
      }`)
      const config = await read_project_config(root)
      expect(config.entry).toBe('main.ts')
      expect(config.editor.viewport.grid.step).toBe(256)
      expect(config.editor.viewport.grid.majorStep).toBe(0)
      expect(await try_read_project_config(root)).not.toBeNull()
    } finally {
      await rm(root, { recursive: true, force: true })
    }
  })

  test('use_project_config_store поддерживает реактивное редактирование и dirty/validation', () => {
    setActivePinia(createPinia())
    const store = use_project_config_store()
    store.apply_source({ editor: { viewport: { grid: { step: 64 } } } }, 1)
    expect(store.get<number>('editor.viewport.grid.step')).toBe(64)
    expect(store.get<number>('editor.viewport.grid.majorStep')).toBe(0)
    expect(store.is_dirty).toBe(false)
    expect(store.field('editor.viewport.grid.step')?.kind).toBe('number')

    expect(store.set('editor.viewport.grid.step', 32)).toBe(true)
    expect(store.get<number>('editor.viewport.grid.step')).toBe(32)
    expect(store.is_dirty).toBe(true)

    expect(store.set('editor.viewport.grid.lineAlpha', 5)).toBe(false)
    expect(store.validate().some(issue => issue.path === 'editor.viewport.grid.lineAlpha')).toBe(true)
    expect(store.get<number>('editor.viewport.grid.lineAlpha')).toBe(0.5)

    expect(store.reset_path('editor.viewport.grid.step')).toBe(true)
    expect(store.get<number>('editor.viewport.grid.step')).toBe(64)
    expect(store.is_dirty).toBe(false)
    expect(store.to_snapshot().editor.viewport.grid.step).toBe(64)
    expect(parse_project_config_text(store.serialize()).errors).toEqual([])
  })
})
