// Pieces the routines share. Poses are partial rows of kata.js, shots are camera channels.
export const tuck={rx:-9,rz:16,ry:30,rp:.6,rw:0,lx:10,lz:-16,ly:34,lp:1.15,lw:.2} // both knees up
export const dive={rx:-9,rz:22,ry:24,rp:.4,rw:0,lx:10,lz:-26,ly:31,lp:1.2,lw:.2} // one leg trails
export const split={rx:-10,rz:34,ry:20,rp:-.1,rw:0,lx:11,lz:-40,ly:24,lp:1.3,lw:.3} // a full stride in the air
// shot([t,{w,yaw,pitch,dist,fov,at,roll,up,shift},ease], ...) -> channels. A field that a row leaves out runs on.
export function shot(...rows){
  const cam={}
  for(const [t,values,ease] of rows)for(const k in values)(cam[k]??=[]).push([t,values[k],ease])
  return cam
}
// The same rows, moved in time.
export const later=(d,rows)=>rows.map(([t,...rest])=>[t+d,...rest])
