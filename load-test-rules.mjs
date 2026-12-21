import vm from 'node:vm'

// Each suite supplies its dist reader (including alternate checkouts) and gets
// a fresh VM with the same ordered classic scripts as the shipped page.
export function loadTestRules(read){
  const box=vm.createContext({console,structuredClone})
  const scripts=Array.from(read('index.html').matchAll(/<script src="\.\/(rules\/[^"]+)"/g),([,src])=>src)
  for(const src of scripts)vm.runInContext(read(src),box,{filename:src})
  globalThis.SoulGame=box.SoulGame
  return {box,scripts}
}
