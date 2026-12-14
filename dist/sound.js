// A low fifth, filtered air, a distant bell and boot heels on stone. No network audio.
export function ambience(){
  let ctx,master,air,on=false,index=0
  function chime(hz,duration,volume,delay=0){
    const tone=ctx.createOscillator(), gain=ctx.createGain(),t=ctx.currentTime+delay
    tone.frequency.value=hz
    gain.gain.setValueAtTime(.00001,t)
    gain.gain.exponentialRampToValueAtTime(volume,t+minAttack(duration))
    gain.gain.exponentialRampToValueAtTime(.00001,t+duration)
    tone.connect(gain).connect(master)
    tone.start(t);tone.stop(t+duration)
  }
  const minAttack=d=>d<1?.002:.21
  function start(){
    ctx=new AudioContext()
    master=ctx.createGain();master.gain.value=0
    master.connect(ctx.destination)
    for(const hz of [73.42,110,146.74,147.09]){
      const hum=ctx.createOscillator(),gain=ctx.createGain()
      hum.frequency.value=hz;gain.gain.value=.041
      hum.connect(gain).connect(master);hum.start()
    }
    air=ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate)
    const d=air.getChannelData(0)
    for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
    const wind=ctx.createBufferSource(),low=ctx.createBiquadFilter()
    wind.buffer=air;wind.loop=true;low.type='lowpass';low.frequency.value=320
    wind.connect(low).connect(master);wind.start()
    setInterval(()=>{if(on&&ctx.state==='running'){
      const note=[293.66,440,523.25,329.63,220][index++%5]
      chime(note,8,.038);chime(note*2.008,5,.01,.04)
    }},6700)
  }
  return {
    async toggle(){
      if(!ctx)start()
      await ctx.resume()
      on=!on;master.gain.setTargetAtTime(on?.68:0,ctx.currentTime,.16)
      if(on)chime(440,5,.043)
      return on
    },
    step(){
      if(!on)return
      chime(94+Math.random()*24,.18,.23)
      chime(520+Math.random()*68,.076,.078,.011)
      const source=ctx.createBufferSource(),gain=ctx.createGain(),t=ctx.currentTime
      source.buffer=air;gain.gain.setValueAtTime(.071,t);gain.gain.exponentialRampToValueAtTime(.00001,t+.21)
      source.connect(gain).connect(master);source.start(t,Math.random()*4,.23)
    },
    pause(yes){ if(ctx&&on)yes?ctx.suspend():ctx.resume() }
  }
}
