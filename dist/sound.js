// A low fifth, filtered air, a distant bell and boot heels on stone. No network audio.
export function ambience(music){
  let ctx,master,bed,air,wind,stream,on=false,index=0,flow=0,rest,restAt,asleep=false,pending,epoch=0
  // Only one-shots belong here. Never stop the continuous bed, wind or music.
  const tails=new Map(),ended=e=>tails.delete(e.currentTarget)
  function tail(source,end){
    tails.set(source,end)
    source.onended=ended
  }
  function expireTails(){
    const now=ctx.currentTime
    for(const [source,end] of tails)if(end>now){
      // Wall time can advance through an OS interruption while audio time is
      // frozen. Disconnect before resume, including nodes scheduled to start later.
      source.disconnect()
      source.stop(now)
    }
    tails.clear()
  }
  function expireIfDue(){
    if(restAt!==undefined&&Date.now()>=restAt)expireTails()
  }
  function chime(hz,duration,volume,delay=0,output=master,attack=minAttack(duration)){
    const tone=ctx.createOscillator(), gain=ctx.createGain(),t=ctx.currentTime+delay
    tone.frequency.value=hz
    gain.gain.setValueAtTime(.00001,t)
    gain.gain.exponentialRampToValueAtTime(volume,t+attack)
    gain.gain.exponentialRampToValueAtTime(.00001,t+duration)
    tone.connect(gain).connect(output)
    tone.start(t);tone.stop(t+duration);tail(tone,t+duration)
  }
  const bedLevel=()=>music.paused||music.muted||!music.volume||music.error?1:0
  const minAttack=d=>d<1?.002:.21
  function start(){
    ctx=new AudioContext()
    master=ctx.createGain();master.gain.value=0
    master.connect(ctx.destination)
    // Fade the castle drone and bells under the score, leaving actions and steps audible.
    bed=ctx.createGain()
    bed.connect(master)
    const mix=()=>bed.gain.setTargetAtTime(bedLevel(),ctx.currentTime,.16)
    music.addEventListener('playing',mix)
    music.addEventListener('pause',mix)
    music.addEventListener('volumechange',mix)
    music.addEventListener('error',mix)
    mix()
    for(const hz of [73.42,110,146.74,147.09]){
      const hum=ctx.createOscillator(),gain=ctx.createGain()
      hum.frequency.value=hz;gain.gain.value=.041
      hum.connect(gain).connect(bed);hum.start()
    }
    air=ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate)
    const d=air.getChannelData(0)
    for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
    wind=ctx.createBufferSource()
    const low=ctx.createBiquadFilter()
    wind.buffer=air;wind.loop=true;low.type='lowpass';low.frequency.value=320
    wind.connect(low).connect(bed);wind.start()
    setInterval(()=>{if(on&&ctx.state==='running'){
      const note=[293.66,440,523.25,329.63,220][index++%5]
      chime(note,8,.038,0,bed);chime(note*2.008,5,.01,.04,bed)
    }},6700)
  }
  // Start immediately when idle (resume must retain the initiating gesture).
  // All later context changes follow in call order, even after a rejection.
  function serial(run){
    const job=pending?pending.then(run,run):run()
    pending=job
    const done=()=>{if(pending===job)pending=undefined}
    job.then(done,done)
    return job
  }
  function cancelRest(){
    clearTimeout(rest);rest=restAt=undefined;epoch++
  }
  function scheduleRest(){
    const generation=epoch
    restAt=Date.now()+9000
    rest=setTimeout(()=>{
      if(generation!==epoch||on)return
      expireTails()
      // The timeout may already have fired when a newer toggle commits.
      serial(async()=>{
        if(generation!==epoch||on)return
        rest=undefined
        try{await ctx.suspend();asleep=ctx.state==='suspended'}catch{}
      })
    },9000)
  }
  return {
    get enabled(){return on},
    // A gesture can be interrupted or paused. Rejoin it at the current movie frame.
    clip(bytes){
      let buffer,source,started
      ctx.decodeAudioData(bytes.slice(0)).then(data=>{buffer=data},()=>{})
      function stop(){
        if(source){source.stop();source.disconnect();tails.delete(source);source=null}
      }
      function sync(t){
        if(!on||asleep)return stop()
        if(!buffer||t>=buffer.duration)return
        if(source&&Math.abs(ctx.currentTime-started-t)<.12)return
        stop()
        source=ctx.createBufferSource();source.buffer=buffer;source.connect(master)
        started=ctx.currentTime-t
        source.start(0,t);tail(source,started+buffer.duration)
      }
      return {sync,stop}
    },
    toggle(){
      return serial(async()=>{
        if(!ctx)start()
        // Only commit a successful resume. A rejected wake leaves silence's
        // existing deadline intact, rather than leaking a running silent graph.
        // A delayed timer may lose to the wake, or the wake itself may be pending
        // when the grace period ends. Do not unmute stranded one-shots in either case.
        expireIfDue()
        if(restAt!==undefined&&ctx.state!=='running'){
          // An interruption can freeze the *mute fade* as well. Keep the muted
          // graph silent between the audio thread restarting and resume() settling.
          const t=ctx.currentTime
          master.gain.cancelScheduledValues(t)
          master.gain.setValueAtTime(0,t)
        }
        await ctx.resume()
        expireIfDue()
        cancelRest()
        if(asleep){
          // Fades wait while the context sleeps. Finish any that music asked for meanwhile.
          asleep=false
          bed.gain.cancelScheduledValues(0)
          bed.gain.value=bedLevel()
        }
        on=!on;master.gain.setTargetAtTime(on?.68:0,ctx.currentTime,.16)
        if(on)chime(440,5,.043)
        // Silence still keeps the audio thread busy. Let the longest bell (8 s) end, then sleep.
        else scheduleRest()
        return on
      })
    },
    water(level){
      if(!on)level=0
      if(flow===level||level&&Math.abs(flow-level)<.015)return
      if(!stream){
        const rush=ctx.createBiquadFilter()
        rush.type='bandpass';rush.frequency.value=1260;rush.Q.value=.53
        stream=ctx.createGain();stream.gain.value=0
        wind.connect(rush).connect(stream).connect(master)
      }
      flow=level
      stream.gain.setTargetAtTime(flow*.23,ctx.currentTime,.24)
    },
    effect(kind){
      if(!on)return
      if(kind==='westHorn'||kind==='eastHorn'){
        const root=kind==='westHorn'?110:146.83
        for(const [i,n] of [1,1.5,2].entries()){
          for(let j=1;j<=5;j++)chime(root*n*j,i===2?2.7:.87,.137/j,i*.27)
          chime(932+i*89,.15,.048,.54+i*.36)
        }
        return
      }
      if(kind==='gatePursuit'){
        // Muffled footsteps recede behind the closed gate. Its unseen speaker
        // still has subtitled lines with the game's sound switched off.
        for(const [i,hz] of [95,80,86,72].entries())chime(hz,.16,.13-i*.022,i*.24)
        return
      }
      if(kind==='gateSigh'){
        const t=ctx.currentTime,breath=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
        breath.buffer=air;filter.type='bandpass';filter.frequency.setValueAtTime(950,t)
        filter.frequency.exponentialRampToValueAtTime(430,t+.52)
        gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.082,t+.12)
        gain.gain.exponentialRampToValueAtTime(.0001,t+.58)
        breath.connect(filter).connect(gain).connect(master);breath.start(t,0,.60);tail(breath,t+.60)
        return
      }
      if(kind==='sheathe'){
        chime(235,.09,.21);chime(1811,.162,.108);chime(2654,.66,.067,.009)
        chime(523.25,1.135,.048,.039)
        return
      }
      if(kind==='deflect'||kind==='guard'){
        const hz=kind==='guard'?587:748
        chime(hz,.69,.126);chime(hz*1.483,.38,.083,.022);chime(hz*.25,.126,.16)
        return
      }
      if(kind==='seal'||kind==='boon'){
        const notes=kind==='seal'?[146.83,110,73.42,880]:[523.25,783.99,1046.5]
        notes.forEach((n,i)=>chime(n,1.28,.086,i*.069))
        return
      }
      if(['win','lose','heal','cut','vanish'].includes(kind)){
        const melody={win:[293.66,440,554.37,659.26,880],lose:[246.94,196,146.83,123.47],heal:[523.25,659.26,987.77],cut:[73.42,110,587.33],vanish:[392,293.66,146.83]}[kind]
        melody.forEach((n,i)=>{chime(n,kind==='heal'?.92:1.52,.089,i*.087);chime(n*2.003,.91,.021,.021+i*.087)})
      }
      if(kind==='toll'){
        // Simultaneous inharmonic partials of a heavy, cracked bronze bell.
        for(const [hz,span,gain] of [[78,2.1,.26],[157,1.9,.16],[163,1.6,.095],[236,1.25,.105],[341,1.44,.09],[612,.72,.052],[1189,.45,.038],[2351,.13,.047]])
          chime(hz,span,gain,0,master,.005)
        return
      }
      if(kind==='collapse'){
        // A deep footfall, a rolling crack and the delayed chips of the stone ring.
        chime(54,.93,.32)
        for(const [delay,hz,end,span,volume] of [[0,640,58,1.18,.66],[.027,3900,212,.39,.26],
          [.11,1240,450,.17,.15],[.19,2900,510,.15,.09],[.34,890,335,.29,.11],[.56,1830,590,.18,.063]]){
          const t=ctx.currentTime+delay,crack=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
          crack.buffer=air;filter.type='bandpass';filter.Q.value=.54
          filter.frequency.setValueAtTime(hz,t);filter.frequency.exponentialRampToValueAtTime(end,t+span*.57)
          gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(volume,t+.007)
          gain.gain.exponentialRampToValueAtTime(.0001,t+span)
          crack.connect(filter).connect(gain).connect(master)
          crack.start(t,Math.random()*3,span);tail(crack,t+span)
        }
        return
      }
      const slide=kind==='slide',rift=kind==='rift',heavy=kind==='sweep',arrow=kind==='release'
      if(arrow){chime(468,.34,.106);chime(936,.162,.055,.016)}
      if(rift){chime(69,.319,.239);chime(1364,.442,.071)}
      const slice=kind==='swish'||slide||heavy||arrow,crit=kind==='critical'||rift,cut=kind==='cut'
      if(!slice&&!crit&&kind!=='hit'&&!cut)return
      const t=ctx.currentTime,source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain()
      const span=rift?.223:slide?.514:heavy?.377:arrow?.17:crit?.47:slice?.24:cut?.59:.211
      source.buffer=air;filter.type='bandpass';filter.Q.value=slide?5.93:rift?1.44:slice?1:.51
      filter.frequency.setValueAtTime(slide?4377:rift?7347:slice?170:3400,t)
      filter.frequency.exponentialRampToValueAtTime(slide?1726:heavy?860:slice?4200:61,t+span)
      gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(slide?.204:heavy?.375:slice?.186:.324,t+(slide?.235:slice?.082:.005))
      gain.gain.exponentialRampToValueAtTime(.0001,t+span)
      source.connect(filter).connect(gain).connect(master);source.start(t,Math.random()*4,span);tail(source,t+span)
      if(!slice&&!rift){chime(crit?63:108,.46,.36);chime(crit?880:1396.91,.417,.057)}
    },
    step(){
      if(!on)return
      chime(94+Math.random()*24,.18,.23)
      chime(520+Math.random()*68,.076,.078,.011)
      const source=ctx.createBufferSource(),gain=ctx.createGain(),t=ctx.currentTime
      source.buffer=air;gain.gain.setValueAtTime(.071,t);gain.gain.exponentialRampToValueAtTime(.00001,t+.21)
      source.connect(gain).connect(master);source.start(t,Math.random()*4,.23);tail(source,t+.23)
    },
    pause(yes){
      if(ctx)serial(async()=>{if(on)try{await (yes?ctx.suspend():ctx.resume())}catch{}})
    }
  }
}
