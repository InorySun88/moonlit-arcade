// Synchronous scene-construction fixtures intentionally exercise more than the
// entry district. Load their builders before invoking the pure construction path.
import {readPainter} from './dist/district-painters.js'
await Promise.all(Array.from({length:13},(_,id)=>readPainter(id)))
