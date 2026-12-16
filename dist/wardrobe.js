// Each portrait supplies a face tile, the fall and parting of the hair,
// a fitted bodice, hem, footwear, stance and proportions. Trials share an identity.
const looks={
  // Moonlit arcade
  moonfox:  [9,'curls',3,'obi','train','wrap','vixen','regal'],
  ember:    [10,'braids',4,'stay','flame','greave','charge','strong'],
  thread:   [11,'braids',1,'lace','ruffle','wine','poise','slim'],
  tide:     [15,'updo',0,'shell','tail',null,'cast','regal'],
  frost:    [1,'ponytail',1,'obi','veil','snow','guard','tall'],
  raven:    [8,'bob',4,'obi','split','onyx','strike','lithe'],
  moth:     [12,'updo',5,'silk','petals','snow','float','slim'],
  bull:     [2,'curls',3,'fur','plates','greave','brace','strong'],
  gear:     [10,'updo',4,'plate','ruffle','onyx','strike','lithe'],
  grove:    [13,'long',1,'leaf','petals','vine','cast','tall'],
  drake:    [7,'curls',4,'scale','split','onyx','charge','regal'],
  briar:    [0,'curls',4,'rose','rose','rose','blade','regal'],

  // Drawbridge
  rider:    [1,'bob',0,'plate','plates','greave','sentinel','tall'],
  knight:   [11,'ponytail',5,'plate','plates','greave','guard','strong'],
  wolf:     [16,'long',4,'fur','pelt','wrap','pounce','lithe'],
  cat:      [8,'twins',1,'obi','pleat','snow','pounce','slim'],
  kestrel:  [2,'curls',4,'feather','split','talon','soar','strong'],
  tabby:    [6,'curls',1,'scale','pelt','greave','charge','strong'],
  garnet:   [10,'ponytail',4,'stay','flame','wrap','brace','strong'],
  telson:   [7,'braids',5,'harness','shell',null,'guard','regal'],
  bridle:   [15,'long',0,'star','train','onyx','stride','tall'],
  lapis:    [8,'bob',2,'plate','plates','wrap','soar','lithe'],
  aegis:    [2,'updo',3,'scale','train','greave','sentinel','regal'],
  rook:     [3,'ponytail',5,'feather','flame','onyx','fan','tall'],

  // Cathedral
  bishop:    [11,'ponytail',3,'gala','cascade','onyx','poise','regal'],
  shrine:    [4,'long',2,'shrine','hakama','snow','fan','slim'],
  bone:      [5,'curls',5,'lace','split','onyx','stride','tall'],
  harpy:     [2,'ponytail',4,'feather','veil','talon','soar','strong'],
  damask:    [10,'curls',5,'rose','train','greave','blade','tall'],
  amnesty:   [13,'updo',3,'plate','veil','snow','guard','regal'],
  chorister: [17,'ponytail',0,'obi','pleat','onyx','fan','lithe'],
  vesper:    [2,'curls',1,'fur','train','wrap','stride','regal'],
  chime:     [12,'bob',0,'star','split','silk','float','slim'],
  automata:  [10,'updo',4,'plate','ruffle','greave','soar','lithe'],
  reliquary: [5,'long',3,'gala','veil','snow','poise','tall'],
  lunette:   [11,'updo',5,'silk','petals','wrap','float','regal'],

  // Library
  oracle:     [7,'curls',5,'star','sepal','silk','cast','regal'],
  dream:      [7,'long',3,'lace','split','onyx','soar','regal'],
  gorgon:     [13,'updo',3,'scale','train','scale','guard','regal'],
  seal:       [17,'updo',1,'harness','flame','wrap','cast','strong'],
  parchment:  [6,'curls',4,'dancer','veil','wrap','spin','slim'],
  herbarium:  [12,'curls',3,'leaf','bloom',null,'cast','regal'],
  origami:    [4,'long',0,'shrine','hakama','snow','poise','tall'],
  kaolin:     [15,'ponytail',5,'china','pleat','snow','strike','slim'],
  mycelia:    [12,'bob',2,'gala','ruffle','silk','poise','lithe'],
  cinder:     [17,'bob',1,'silk','split','wrap','soar','tall'],
  folio:      [3,'updo',4,'lace','shell',null,'strike','regal'],
  palimpsest: [11,'long',3,'star','train','silk','sentinel','regal'],

  // Theatre
  dancer:     [2,'curls',3,'silk','sepal','wrap','spin','tall'],
  maid:       [4,'updo',0,'maid','bell','onyx','guard','slim'],
  china:      [15,'updo',5,'china','split','snow','strike','lithe'],
  imp:        [3,'ponytail',4,'scale','flame','onyx','soar','regal'],
  kagura:     [9,'long',3,'obi','train','snow','fan','tall'],
  stella:     [7,'bob',1,'star','petals','silk','float','regal'],
  claret:     [10,'curls',3,'rose','split','onyx','blade','regal'],
  sirocco:    [6,'long',5,'dancer','whirl',null,'spin','lithe'],
  nocturne:   [7,'bob',4,'silk','veil','wrap','stride','slim'],
  sakura:     [8,'ponytail',0,'obi','pleat','onyx','strike','slim'],
  seamstress: [1,'twins',1,'gala','bell','wine','poise','tall'],
  brimstone:  [14,'curls',3,'leaf','petals','greave','float','lithe'],

  // Cistern
  coral:     [0,'ponytail',0,'shell','cascade','scale','guard','regal'],
  lotus:     [13,'long',0,'silk','bloom',null,'cast','regal'],
  kelpie:    [15,'ponytail',5,'harness','split','onyx','charge','lithe'],
  python:    [13,'long',3,'scale','coil',null,'sentinel','tall'],
  nerissa:   [5,'updo',1,'shell','tail',null,'stride','lithe'],
  hoarfrost: [1,'long',0,'obi','veil','snow','blade','tall'],
  prism:     [15,'ponytail',3,'star','petals','silk','float','slim'],
  sluice:    [10,'ponytail',4,'plate','plates','wine','charge','strong'],
  calyx:     [11,'long',0,'gala','pleat','snow','soar','slim'],
  ruby:      [0,'ponytail',1,'stay','ruffle','onyx','blade','regal'],
  rime:      [16,'bob',4,'fur','pelt','greave','pounce','strong'],
  tempest:   [1,'bob',5,'star','split','scale','sentinel','lithe'],

  // Conservatory
  rose:      [12,'curls',4,'leaf','bloom',null,'poise','regal'],
  butterfly: [14,'long',3,'stay','petals','greave','soar','regal'],
  mantis:    [13,'ponytail',4,'leaf','shell',null,'pounce','lithe'],
  spore:     [12,'curls',1,'gala','petals','snow','cast','slim'],
  myrtle:    [13,'ponytail',5,'leaf','bloom',null,'strike','strong'],
  hyacinth:  [7,'braids',0,'lace','train','onyx','stride','regal'],
  amber:     [2,'bob',1,'harness','pleat','greave','soar','lithe'],
  viper:     [13,'long',5,'plate','train','scale','sentinel','tall'],
  basilisk:  [13,'braids',1,'scale','coil',null,'guard','regal'],
  nymphaea:  [15,'updo',3,'shell','bloom',null,'cast','slim'],
  forsythia: [17,'braids',0,'china','veil','wrap','cast','tall'],
  laurel:    [2,'braids',4,'silk','petals','vine','spin','slim'],

  // Clock tower
  horologe:   [10,'bob',4,'stay','cascade','greave','soar','regal'],
  volt:       [1,'bob',5,'star','pleat','wrap','guard','slim'],
  sand:       [6,'curls',3,'dancer','whirl',null,'cast','regal'],
  beetle:     [15,'updo',2,'plate','plates','onyx','float','lithe'],
  pendulum:   [7,'bob',0,'gala','train','silk','poise','tall'],
  minuet:     [2,'updo',4,'maid','bell','wrap','spin','lithe'],
  escapement: [1,'ponytail',3,'plate','train','greave','stride','tall'],
  foundry:    [10,'curls',1,'harness','pelt','greave','brace','strong'],
  pincer:     [13,'updo',5,'leaf','shell',null,'strike','slim'],
  solstice:   [17,'long',4,'shrine','hakama','snow','cast','lithe'],
  auger:      [3,'curls',1,'scale','split','onyx','soar','tall'],
  midnight:   [5,'bob',4,'plate','plates','onyx','guard','regal'],

  // Citadel
  queen:    [3,'braids',1,'lace','cascade','greave','blade','regal'],
  oni:      [10,'curls',3,'plate','flame','greave','brace','strong'],
  ash:      [2,'long',5,'silk','veil','wrap','spin','tall'],
  weaver:   [3,'updo',1,'obi','shell',null,'cast','lithe'],
  bison:    [6,'curls',4,'fur','plates','greave','brace','strong'],
  breaker:  [0,'bob',4,'shell','veil','wrap','charge','lithe'],
  umbra:    [7,'long',3,'star','split','silk','guard','regal'],
  wyrm:     [3,'ponytail',5,'scale','train','greave','strike','tall'],
  solar:    [10,'curls',0,'plate','flame','wine','guard','strong'],
  regent:   [14,'long',4,'harness','pelt','wrap','pounce','lithe'],
  edict:    [17,'braids',1,'china','split','onyx','cast','regal'],
  horizon:  [7,'updo',5,'star','train','onyx','cast','tall']
}
export function wardrobe(key,trial=-1){
  if(key==='moonfox'&&trial===3)return {key,tile:9,hair:'waves',fringe:3,cut:'obi',hem:'cascade',boots:'wrap',stance:'stride',build:'regal'}
  const [tile,hair,fringe,cut,hem,boots,stance,build]=looks[key||'bishop']
  return {key,tile,hair,fringe,cut,hem,boots,stance,build}
}
