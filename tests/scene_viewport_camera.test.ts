import { describe, expect, test } from 'bun:test'
import { createPinia, setActivePinia } from 'pinia'
import { parse_scene, serialize_scene } from '../src/scene/parser.js'
import { use_scene_store } from '../src/scene/store.js'

function make_scene(extra: Record<string, unknown> = {}) {
  return JSON.stringify({
    version: 2,
    name: 'level',
    objects: {},
    hierarchy: { roots: [], nodes: {} },
    ...extra
  })
}

describe('viewportCamera в файле сцены', () => {
  test('читается, сериализуется и переносится в editor_config стора', () => {
    const parsed = parse_scene(make_scene({
      viewportCamera: { x: 120.5, y: -40, zoom: 1.75 }
    }), 'level.scene')
    expect(parsed.viewportCamera).toEqual({ x: 120.5, y: -40, zoom: 1.75 })
    expect(serialize_scene(parsed)).toContain('"viewportCamera"')

    setActivePinia(createPinia())
    const store = use_scene_store('viewport-camera-test')
    store.load_scene(parsed)
    expect(store.get_editor_config().viewportCamera).toEqual({ x: 120.5, y: -40, zoom: 1.75 })

    store.update_editor_config({ viewportCamera: { x: -32, y: 64, zoom: 0.5 } })
    const saved = parse_scene(store.save_text(), 'level.scene')
    expect(saved.viewportCamera).toEqual({ x: -32, y: 64, zoom: 0.5 })
  })

  test('некорректная камера игнорируется', () => {
    expect(parse_scene(make_scene({ viewportCamera: { x: 10, y: 20 } }), 'bad.scene').viewportCamera).toBeUndefined()
    expect(parse_scene(make_scene({ viewportCamera: { x: 10, y: 20, zoom: 0 } }), 'bad.scene').viewportCamera).toBeUndefined()
    expect(parse_scene(make_scene({ viewportCamera: { x: '10', y: 20, zoom: 1 } }), 'bad.scene').viewportCamera).toBeUndefined()
  })
})
