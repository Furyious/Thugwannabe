/* THUGWANNABE entrance soundscape — original synthesized ambient score */
(function(){
  const KEY='tw-sound-enabled';
  let ctx=null, master=null, nodes=[], started=false;
  const button=document.createElement('button');
  button.type='button'; button.className='tw-sound-toggle';
  button.setAttribute('aria-label','Turn sound on'); button.setAttribute('aria-pressed','false');
  button.innerHTML='<span class="tw-sound-dot"></span><span class="tw-sound-label">SOUND OFF</span>';
  const style=document.createElement('style');
  style.textContent='.tw-sound-toggle{position:fixed;right:22px;bottom:22px;z-index:100000;display:flex;align-items:center;gap:10px;padding:12px 15px;background:rgba(12,12,12,.88);color:#fff;border:1px solid rgba(255,255,255,.35);font:9px Arial,sans-serif;letter-spacing:.2em;cursor:pointer;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);min-height:42px}.tw-sound-dot{width:6px;height:6px;border-radius:50%;background:#777;box-shadow:0 0 0 3px rgba(255,255,255,.08)}.tw-sound-toggle[aria-pressed=true] .tw-sound-dot{background:#fff;box-shadow:0 0 8px rgba(255,255,255,.7)}.tw-sound-toggle:hover{background:#222}.tw-sound-toggle:focus-visible{outline:2px solid currentColor;outline-offset:3px}@media(max-width:600px){.tw-sound-toggle{right:12px;bottom:12px;padding:11px 13px;font-size:8px}}';
  document.head.appendChild(style);
  function build(){
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)return false;
    ctx=new AC(); master=ctx.createGain(); master.gain.value=0; master.connect(ctx.destination);
    const filter=ctx.createBiquadFilter(); filter.type='lowpass'; filter.frequency.value=850; filter.Q.value=.45; filter.connect(master);
    const notes=[55,65.41,82.41,98,110,82.41,73.42,65.41];
    notes.forEach((freq,i)=>{
      const osc=ctx.createOscillator(), gain=ctx.createGain(), pan=ctx.createStereoPanner();
      osc.type=i%3===0?'triangle':'sine'; osc.frequency.value=freq; osc.detune.value=(i%2? -4:4);
      gain.gain.value=i<4?.12:.045; pan.pan.value=(i%4-1.5)*.35;
      osc.connect(gain);gain.connect(pan);pan.connect(filter);osc.start();nodes.push(osc,gain,pan);
    });
    const shimmer=ctx.createOscillator(), shimmerGain=ctx.createGain();
    shimmer.type='sine';shimmer.frequency.value=220;shimmerGain.gain.value=.018;shimmer.connect(shimmerGain);shimmerGain.connect(filter);shimmer.start();nodes.push(shimmer,shimmerGain,filter);
    const lfo=ctx.createOscillator(), lfoGain=ctx.createGain();lfo.frequency.value=.035;lfoGain.gain.value=150;lfo.connect(lfoGain);lfoGain.connect(filter.frequency);lfo.start();nodes.push(lfo,lfoGain);
    return true;
  }
  async function start(){
    try{
      if(!ctx&&!build())return false;
      await ctx.resume();
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(.22,ctx.currentTime,.9);
      started=true; sessionStorage.setItem(KEY,'1');paint();return true;
    }catch(e){paint();return false}
  }
  function stop(){
    if(ctx&&master){master.gain.cancelScheduledValues(ctx.currentTime);master.gain.setTargetAtTime(0,ctx.currentTime,.18)}
    started=false;try{sessionStorage.setItem(KEY,'0')}catch(e){}paint();
  }
  function paint(){
    button.setAttribute('aria-pressed',String(started));
    button.setAttribute('aria-label',started?'Turn sound off':'Turn sound on');
    button.querySelector('.tw-sound-label').textContent=started?'SOUND ON':'SOUND OFF';
  }
  button.addEventListener('click',()=>started?stop():start());
  document.addEventListener('DOMContentLoaded',()=>{});
  (document.body||document.documentElement).appendChild(button);
  window.TWAudio={start,stop,toggle:()=>started?stop():start(),isPlaying:()=>started};
  try{if(sessionStorage.getItem(KEY)==='1')start()}catch(e){}
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&started&&ctx&&ctx.state==='suspended')ctx.resume()});
})();