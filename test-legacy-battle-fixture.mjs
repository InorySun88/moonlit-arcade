// Test fixtures only. Production must never manufacture an old in-battle save.
// Retain the real campaign's packed rooms, shrine and position; inject only the
// equivalent live v8 fields to exercise the one-time legacy reading path.
export function legacyBattleFixture(prebattle,s){
  if(!s.battle)throw Error('Legacy fixture needs an actual active battle')
  const data=JSON.parse(prebattle)
  delete data.encounterStart
  const {checkpoint,roomExploration,...live}=s
  const {rooms,patterns,...other}=roomExploration
  data.state={...live,checkpoint:data.state.checkpoint,roomExploration:{...data.state.roomExploration,...other}}
  data.receipt=null
  return JSON.stringify(data)
}
