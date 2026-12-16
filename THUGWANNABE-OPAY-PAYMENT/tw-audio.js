/* THUGWANNABE — audible original ambient soundscape */
(function(){
  let ctx=null, master=null, started=false;
  const button=document.createElement('button');
  button.type='button'; button.className='tw-sound-toggle';
  button.setAttribute('aria-label','Turn sound on'); button.setAttribute('aria-pressed','false');
  button.innerHTML='<span class="tw-sound-dot"></span><span class="tw-sound-label">SOUND OFF</span>';
  const style=document.createElement('style');
  style.textContent='.tw-sound-toggle{position:fixed;right:22px;bottom:22px;z-index:100000;display:flex;align-items:center;gap:10px;padding:12px 15px;background:rgba(12,12,12,.92);color:#fff;border:1px solid rgba(255,255,255,.5);font:9px Arial,sans-serif;letter-spacing:.2em;cursor:pointer;min-height:44px}.tw-sound-dot{width:7px;height:7px;border-radius:50%;background:#777}.tw-sound-toggle[aria-pressed=true] .tw-sound-dot{background:#fff;box-shadow:0 0 10px #fff}.tw-sound-toggle:focus-visible{outline:2px solid #fff;outline-offset:3px}@media(max-width:600px){.tw-sound-toggle{right:12px;bottom:12px;padding:12px 14px;font-size:9px}}';
  document.head.appendChild(style);
  function build(){
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)return false;
    ctx=new AC();
    master=ctx.createGain(); master.gain.value=0; master.connect(ctx.destination);
    const filter=ctx.createBiquadFilter(); filter.type='lowpass'; filter.frequency.value=1800; filter.Q.value=.35; filter.connect(master);
    // Warm low bed plus audible mid-range harmonics for phone speakers.
    [55,65.4,82.4,110,130.8,164.8,196,220].forEach((freq,i)=>{
      const osc=ctx.createOscillator(), gain=ctx.createGain(), pan=ctx.createStereoPanner();
      osc.type=i<3?'triangle':'sine'; osc.frequency.value=freq; osc.detune.value=i%2? -3:3;
      gain.gain.value=[.13,.11,.09,.075,.065,.055,.045,.035][i];
      pan.pan.value=((i%4)-1.5)*.28;
      osc.connect(gain); gain.connect(pan); pan.connect(filter); osc.start();
    });
    const shimmer=ctx.createOscillator(), shimmerGain=ctx.createGain();
    shimmer.type='sine'; shimmer.frequency.value=329.6; shimmerGain.gain.value=.025;
    shimmer.connect(shimmerGain); shimmerGain.connect(filter); shimmer.start();
    const lfo=ctx.createOscillator(), lfoGain=ctx.createGain();
    lfo.frequency.value=.045; lfoGain.gain.value=260; lfo.connect(lfoGain); lfoGain.connect(filter.frequency); lfo.start();
    return true;
  }
  function paint(){
    button.setAttribute('aria-pressed',String(started));
    button.setAttribute('aria-label',started?'Turn sound off':'Turn sound on');
    button.querySelector('.tw-sound-label').textContent=started?'SOUND ON':'SOUND OFF';
  }
  async function start(){
    try{
      if(!ctx&&!build())return false;
      await ctx.resume();
      if(ctx.state!=='running')return false;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(.42,ctx.currentTime,.35);
      started=true; paint(); return true;
    }catch(e){started=false;paint();return false}
  }
  function stop(){
    if(ctx&&master){master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setTargetAtTime(0,ctx.currentTime,.12)}
    started=false;paint();
  }
  button.addEventListener('click',()=>{if(started)stop();else start()});
  (document.body||document.documentElement).appendChild(button);
  window.TWAudio={start,stop,toggle:()=>started?stop():start(),isPlaying:()=>started};
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&started&&ctx&&ctx.state==='suspended'){ctx.resume().catch(()=>{started=false;paint()})}});
})();