// Only the named, practice-only opponents belong in the arena picker. Their
// definitions intentionally stay out of enumerable campaign/save catalogues.
export const practiceRaidZones=Object.freeze({
  raid_bellwarden:1,
  raid_vesperlich:3,
  raid_tidemaw:5,
  raid_rimepyre:6
})
export const isPracticeRaid=id=>Object.hasOwn(practiceRaidZones,id)
