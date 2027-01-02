# @playmore/aige-parsers

Scene file parser, JSONC project config schema/runtime, flat scene document types and Pinia stores for AIGE.

## Features

- Parse and serialize `.scene` files in flat `version: 2` format (`objects` map + `hierarchy`)
- Describe scene data, flat object data and scene hierarchy with TypeScript types
- Preserve optional `class` / `classPath` scene binding and custom root/object fields
- Parse and normalize `aige.config.jsonc` with a schema/defaults/validation layer, JSONC helpers, a Node file reader and a Pinia config store (`@playmore/aige-parsers/config`, `/config/store`, `/config/node`)\n- Pinia stores for independent scene instances, including objects, hierarchy and editor config

## Installation

```bash
npm install @playmore/aige-parsers
```

`pinia`, `vue` and `@willbooster/jsonc` are installed as dependencies.

## Usage

### Scene file

```ts
import { SceneFile } from '@playmore/aige-parsers/scene'

const file = new SceneFile('level.scene')
const scene = file.load(sceneText)
const saved = file.save(scene)
```

`.scene` format (`version: 2`):

```json
{
  "version": 2,
  "name": "level",
  "class": "LevelScene",
  "classPath": "src/scenes/LevelScene.ts",
  "objects": {
    "ground": {
      "class": "SceneRect",
      "name": "Ground",
      "x": 0,
      "y": 180,
      "visible": true,
      "color": "#5a7d3a"
    }
  },
  "hierarchy": {
    "roots": ["ground"],
    "nodes": {
      "ground": { "children": [] }
    }
  }
}
```

### Pinia scene store

```ts
import { createPinia, setActivePinia } from 'pinia'
import { dispose_scene_store, use_scene_store } from '@playmore/aige-parsers'

setActivePinia(createPinia())

const store = use_scene_store('level-1')
store.load_text(sceneText)

const ground = store.get_object('ground')
store.update_object('ground', { x: 120 })
store.update_hierarchy({ roots: [...store.get_hierarchy().roots], nodes: { ...store.get_hierarchy().nodes } })

const saved = store.save_text()
dispose_scene_store('level-1')
```

Each scene instance has its own store state. The same scene file can be loaded into multiple independent stores with different instance ids.

The store exposes `scene` (scene data), `objects` (flat object map by id), `hierarchy` (roots and children by id) and `editor_config` (editor layout, swatches and `viewportCamera`), plus methods to read and update them.

### Project config (`aige.config.jsonc`)

```ts
import { get_config_value, resolve_project_config } from '@playmore/aige-parsers/config'
import { read_project_config } from '@playmore/aige-parsers/config/node'
import { use_project_config_store } from '@playmore/aige-parsers/config/store'

const config = await read_project_config('/path/to/game')
const grid = get_config_value(config, 'editor.viewport.grid')
const defaults = resolve_project_config({})

const store = use_project_config_store()
store.apply_source(config)
store.set('editor.viewport.grid.step', 64)
```

The schema and defaults live only in `project_config_schema` (`src/config/schema.ts`). `@playmore/aige-parsers/config` is browser/Node-safe; `/config/node` reads the file with `node:fs`; `/config/store` exposes the reactive Pinia state for the editor and future config form.

## License

MIT
