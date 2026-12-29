// One-shot effects: resonant noise, unstable motor, impacts and tape dropouts.
let ctx, bus, hiss, muted=false
const toggle=document.querySelector('#audio')
toggle.onclick=()=>{
  muted=!muted
  toggle.textContent=muted?'звук: нет':'звук: да'
  if(bus) bus.gain.value=muted?0:.24
  if(!muted) fx('tap')
}
function fx(kind,n=0){
  if(muted || !(window.AudioContext||window.webkitAudioContext)) return
  try {
    if(!ctx){
      ctx=new (window.AudioContext||window.webkitAudioContext)()
      bus=ctx.createGain()
      bus.gain.value=.24
      bus.connect(ctx.createDynamicsCompressor()).connect(ctx.destination)
      hiss=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
      const data=hiss.getChannelData(0)
      for(let i=0;i<data.length;i++) data[i]=Math.random()*2-1
    }
    if(ctx.state!=='running') ctx.resume().catch(()=>{})
    function hit(type,a,b,length,volume,delay=0){
      const t=ctx.currentTime+delay, gain=ctx.createGain()
      const src=type==='dust'?ctx.createBufferSource():ctx.createOscillator()
      let pitch
      if(type==='dust'){
        src.buffer=hiss
        const filter=ctx.createBiquadFilter()
        filter.type='bandpass'
        filter.Q.value=3
        pitch=filter.frequency
        src.connect(filter).connect(gain)
      }else{
        src.type=type
        pitch=src.frequency
        src.connect(gain)
      }
      pitch.setValueAtTime(a,t)
      pitch.exponentialRampToValueAtTime(b,t+length)
      gain.gain.setValueAtTime(0,t)
      gain.gain.linearRampToValueAtTime(volume,t+.008)
      gain.gain.exponentialRampToValueAtTime(.0001,t+length)
      gain.connect(bus)
      src.start(t); src.stop(t+length)
    }
    switch(kind){
      case 'door':
        hit('sine',175,33,1.9,.95)
        hit('dust',2900,140,.55,1)
        for(let i=0;i<13;i++) hit('sawtooth',260+i*16,190,.14,.08,.2+i*.043)
        break
      case 'tap':
        hit('triangle',690-n*23,76,.18,.55)
        hit('dust',3400,780,.09,.6)
        if(n===9||n===16) hit('sine',91,49,1.6,.65,.16)
        break
      case 'ring':
        for(let i=0;i<9;i++) hit('square',432,420,.1,.13,i*.072)
        hit('dust',650,2800,1.8,.54)
        break
      case 'print':
        for(let i=0;i<10;i++) hit('sawtooth',90+i*7,70,.09,.17,i*.052)
        hit('dust',2000,380,.7,.7)
        break
      case 'bad':
        hit('square',187,51,.5,.18)
        hit('dust',510,2750,.76,.9,.09)
        break
      default:
        hit('dust',4400,200,2.9,1)
        for(let i=0;i<3;i++) hit('triangle',128+i*4,42+i,4,.34,i*.06)
        hit('dust',670,3200,1.7,.58,1.2)
    }
  }catch(e){console.warn('audio',e)}
}
