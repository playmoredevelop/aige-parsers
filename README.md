# @playmore/aige-parsers

Scene file parser, schema and Pinia stores for AIGE scenes (`.scene`).

## Features

- Parse and serialize `.scene` files (`version: 1` format)
- Describe scene object types and their fields with schema metadata
- Extensible scene object type registry with custom factories
- Pinia stores for independent scene instances, including object data and editor config

## Installation

```bash
npm install @playmore/aige-parsers
```

`pinia` and `vue` are installed as dependencies.

## Usage

### Scene file

```ts
import { SceneFile } from '@playmore/aige-parsers/scene'

const file = new SceneFile('level.scene')
const scene = file.load(sceneText)
const saved = file.save(scene)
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

const saved = store.save_text()
dispose_scene_store('level-1')
```

Each scene instance has its own store state. The same scene file can be loaded into multiple independent stores with different instance ids.

The store exposes `scene` (scene data), `objects` (scene object tree) and `editor_config` (editor layout and settings), plus methods to read and update them.

### Custom scene object types

```ts
import { register_scene_factory, register_scene_type } from '@playmore/aige-parsers/scene'

register_scene_type({
  key: 'Enemy',
  label: 'Enemy',
  description: 'Enemy object',
  parent: 'SceneObject',
  fields: {
    health: {
      key: 'health',
      label: 'Health',
      description: 'Enemy health points',
      kind: 'number',
      default: 100
    }
  }
})

register_scene_factory('Enemy', () => new Enemy())
```

## License

MIT
