// A visual interlude owns no campaign state. The caller commits the destination
// page before play and paints it on return. Reopening a save paints directly.
export function storyActions(start,{enter=()=>{},exit=()=>{},delay=setTimeout,clear=clearTimeout,timeout=15000}={}){
  let current=null
  function end(resume){
    const run=current
    if(!run)return false
    current=null
    clear(run.timer);run.step?.abort()
    exit()
    if(resume)run.resume()
    return true
  }
  function play(steps,resume){
    if(current)return false
    if(!steps?.length){resume();return true}
    const run=current={i:0,resume}
    enter()
    function next(){
      if(current!==run)return
      if(run.i===steps.length){end(true);return}
      const step=run.step=new AbortController()
      const finish=()=>{
        if(current!==run||run.step!==step)return
        run.step=null;clear(run.timer);step.abort();next()
      }
      // A broken driver or a lost WebGL frame must not strand the modal.
      // Healthy drivers signal their real completion; this is only a watchdog.
      // A running render loop is not proof that an actor is moving. Only the
      // clip's own increasing playhead (or metres travelled) renews its lease.
      let furthest=0
      const arm=()=>{clear(run.timer);run.timer=delay(finish,timeout)}
      const progress=value=>{
        if(run.step!==step||step.signal.aborted||!Number.isFinite(value)||value<=furthest)return
        furthest=value;arm()
      }
      arm()
      try{if(start(steps[run.i++],finish,step.signal,progress)===false)finish()}
      catch(error){console.warn('Story action unavailable:',error);finish()}
    }
    next()
    return true
  }
  return {play,skip:()=>end(true),cancel:()=>end(false),get active(){return current!==null}}
}
