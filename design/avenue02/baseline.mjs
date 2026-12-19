// Node 22.15+/24: mask ONLY the new room dressing while preserving current
// navigation, geometry and all other shared edits. No working-tree mutation.
import {registerHooks} from 'node:module'
registerHooks({load(url,ctx,next){if(url.endsWith('/dist/avenue-room-detail-points.js'))return {format:'module',source:'export const placements=[]',shortCircuit:true};return next(url,ctx)}})
