'use strict';
(() => {
 const $=id=>document.getElementById(id),canvas=$('game'),ctx=canvas.getContext('2d',{alpha:false});
 const held=new Set(),latched=new Map();let running=false,starting=false,customROM=null,image=null,audio=null,nextAudio=0,audioPtr=0,muted=false;
 const CODE={Digit0:4,Digit1:19,Digit2:7,Digit3:3,Digit4:18,Digit5:6,Digit6:2,Digit7:17,Digit8:5,Digit9:1,Tab:9,KeyC:13,Escape:13,KeyZ:29,Space:29,KeyX:25,Enter:25,KeyP:28,ArrowUp:20,ArrowDown:21,ArrowLeft:22,ArrowRight:23};
 function down(code){held.add(code);latched.set(code,performance.now()+130);}
 function up(code){held.delete(code);}
 function pressed(code){return held.has(code)||(!window.AVPHost?.menu&&(latched.get(code)||0)>performance.now());}
 function clear(){held.clear();latched.clear();}
 let lastNext=false,lastPrevious=false,lastPadIndex=-1;
 const padLatch=new Map();let oldPadBits=0;
 function readPad(front,species){
  let pads=[];try{pads=Array.from(navigator.getGamepads?.()||[]).filter(p=>p&&p.connected);}catch(e){}
  const p=document.hidden||!document.hasFocus()?null:(pads.find(p=>p.index===lastPadIndex)||pads[0]);
  if(p&&p.index!==lastPadIndex){lastNext=lastPrevious=false;lastPadIndex=p.index;}
  const mapped=AVPGamepad.map(p,front,species);
  AVPHost.gamepadCommand={active:mapped.active,forward:mapped.forward,strafe:mapped.strafe,turn:mapped.turn,cycle:(mapped.next&&!lastNext?1:0)-(mapped.previous&&!lastPrevious?1:0)};
  lastNext=mapped.next;lastPrevious=mapped.previous;
  $('pad-status').textContent=p?'Controller connected: '+p.id:'Controller: press a button on your connected pad.';
  $('pad-live').textContent=p?'Axes: '+Array.from(p.axes,x=>x.toFixed(2)).join(', ')+' · Buttons: '+p.buttons.map((b,i)=>b.pressed?i:null).filter(i=>i!==null).join(', '):'No controller input detected.';
  canvas.dataset.controller=p?p.id:'';
  const actionMask=(1<<29)|(1<<25)|(1<<13)|(1<<9)|(1<<28)|(1<<5),now=performance.now();
  if(!p){padLatch.clear();oldPadBits=0;return 0;}
  for(let bit=0;bit<32;bit++)if((actionMask&(1<<bit))&&(mapped.bits&(1<<bit))&&!(oldPadBits&(1<<bit)))padLatch.set(bit,now+130);
  oldPadBits=mapped.bits;let bits=mapped.bits;for(const [bit,until] of padLatch)if(until>now&&!front)bits|=1<<bit;else padLatch.delete(bit);
  return bits>>>0;
 }
 window.AVPHost={state:{playing:0},status:s=>{$('status').textContent=s;},pad(front,species){
  AVPHost.menu=!!front;let bits=0;
  for(const [code,bit] of Object.entries(CODE))if(pressed(code))bits|=1<<bit;
  if(!front){
   if(pressed('KeyW'))bits|=1<<20;if(pressed('KeyS'))bits|=1<<21;
   const left=pressed('KeyA')||pressed('ArrowLeft'),right=pressed('KeyD')||pressed('ArrowRight');
   if(left||right){bits|=1<<(species===4?9:13);if(left)bits|=1<<22;if(right)bits|=1<<23;}
   if(pressed('KeyQ'))bits|=1<<22;if(pressed('KeyE'))bits|=1<<23;
   if(pressed('KeyF'))bits|=1<<25;if(pressed('KeyM'))bits|=1<<5;
  }
  bits|=readPad(front,species);
  if(front&&AVPHost.acceptReleaseRequired){const mask=(1<<29)|(1<<25)|(1<<13);if(!(bits&mask))AVPHost.acceptReleaseRequired=false;bits&=~mask;}
  return (~bits)>>>0;
 },pixels(heap,p,w,h){
  if(canvas.width!==w||canvas.height!==h||!image){canvas.width=w;canvas.height=h;image=ctx.createImageData(w,h);}
  const src=heap.subarray(p>>>2,(p>>>2)+w*h),dst=new Uint32Array(image.data.buffer);
  for(let i=0;i<src.length;i++){const c=src[i];dst[i]=0xff000000|((c&255)<<16)|(c&0xff00)|((c>>>16)&255);}
  ctx.putImageData(image,0,0);
 }};
 window.addEventListener('keydown',e=>{if(e.target.closest?.('input,select,button,summary,a'))return;if(running&&(e.code in CODE||/^Key[WASDQEFM]$/.test(e.code))){e.preventDefault();if(!e.repeat)down(e.code);}});
 window.addEventListener('keyup',e=>{up(e.code);});window.addEventListener('blur',clear);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)clear();});
 canvas.addEventListener('pointerdown',e=>{canvas.focus();if(e.pointerType==='mouse'){down('Space');e.preventDefault();}});
 window.addEventListener('pointerup',()=>up('Space'));
 for(const b of document.querySelectorAll('[data-key]')){b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);down(b.dataset.key);});b.addEventListener('pointerup',()=>up(b.dataset.key));b.addEventListener('pointercancel',()=>up(b.dataset.key));}
 function pulse(code){down(code);setTimeout(()=>up(code),160);}
 $('pause').onclick=()=>pulse('KeyP');$('full').onclick=()=>$('screen').requestFullscreen();
 $('restart').onclick=()=>location.reload();$('sound').onclick=()=>{muted=!muted;if(audio)audio[muted?'suspend':'resume']();$('sound').textContent=muted?'Sound off':'Sound on';};
 $('rom').onchange=async()=>{const f=$('rom').files[0];if(!f)return;customROM=new Uint8Array(await f.arrayBuffer());$('status').textContent=`Selected ${f.name}`;};
 async function unpack(bytes){
  if(bytes[0]!==0x50||bytes[1]!==0x4b)return bytes;
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  let end=bytes.length-22;while(end>=Math.max(0,bytes.length-65557)&&v.getUint32(end,true)!==0x06054b50)end--;
  if(end<0)throw Error('ZIP directory not found.');
  let p=v.getUint32(end+16,true),count=v.getUint16(end+10,true);
  for(let i=0;i<count;i++){
   if(v.getUint32(p,true)!==0x02014b50)throw Error('Invalid ZIP directory.');
   const method=v.getUint16(p+10,true),size=v.getUint32(p+20,true),nl=v.getUint16(p+28,true),xl=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),off=v.getUint32(p+42,true);
   const name=new TextDecoder().decode(bytes.subarray(p+46,p+46+nl));
   if(/\.(j64|jag|rom|bin)$/i.test(name)){
    const start=off+30+v.getUint16(off+26,true)+v.getUint16(off+28,true),raw=bytes.slice(start,start+size);
    if(method===0)return raw;if(method!==8)throw Error('Unsupported ZIP compression.');
    return new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
   }p+=46+nl+xl+cl;
  }throw Error('No Jaguar cartridge image found in the ZIP.');
 }
 function pumpAudio(){
  if(!audio||audio.state!=='running'||!audioPtr||!running)return;
  if(nextAudio<audio.currentTime)nextAudio=audio.currentTime+.025;
  try{while(nextAudio<audio.currentTime+.13){
   const frames=1024;Module._web_audio(audioPtr,frames);
   const block=audio.createBuffer(2,frames,20774),samples=Module.HEAP16;
   let peak=0;const base=audioPtr>>>1;for(let ch=0;ch<2;ch++){const a=block.getChannelData(ch);for(let i=0;i<frames;i++){a[i]=samples[base+i*2+ch]/32768;peak=Math.max(peak,Math.abs(a[i]));}}
   canvas.dataset.audioFrames=String(Number(canvas.dataset.audioFrames||0)+frames);canvas.dataset.audioPeak=String(peak);
   const source=audio.createBufferSource();source.buffer=block;source.connect(audio.destination);source.start(nextAudio);nextAudio+=frames/20774;
  }}catch(e){console.error('Audio output:',e);}
 }
 window.Module={noInitialRun:true,print:s=>console.log(s),printErr:s=>console.error(s),onAbort:message=>{running=false;AVPHost.status('Stopped: '+message);$('launcher').style.display='flex';},onRuntimeInitialized:()=>{}};
 setInterval(()=>{if(!running)readPad(true,0);},250);
 const renderClock=new AVPRenderClock();let renderSamples=0,renderSince=0;
 function draw(now){
  requestAnimationFrame(draw);
  if(!running||document.hidden||!Module._web_present)return;
  const limit=Number($('fps').value);
  if(!renderClock.due(now,limit))return;
  try{if(Module._web_present($('smooth').checked?1:0)){
   renderSamples++;if(!renderSince)renderSince=now;
   if(now-renderSince>=1000){const measured=renderSamples*1000/(now-renderSince);canvas.dataset.renderFps=measured.toFixed(1);$('fps-live').textContent=Math.round(measured)+' FPS · original gameplay speed';renderSamples=0;renderSince=now;}
  }}catch(e){console.error('Render output:',e);}
 }
 requestAnimationFrame(draw);
 $('start').onclick=async()=>{
  if(starting)return;starting=true;$('start').disabled=true;
  try{
   audio=new (window.AudioContext||window.webkitAudioContext)();await audio.resume();
   AVPHost.status('Loading cartridge…');let data=await unpack(customROM||window.AVPEmbeddedROM||new Uint8Array(await (await fetch('AVP.j64')).arrayBuffer()));
   const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),x=>x.toString(16).padStart(2,'0')).join('');
   if(hash!=='b31ca5c2415881ce50d0c076d327297547214a6240f0058b0f225a74f7ce440b')throw Error('This build requires the original 4 MB World Jaguar ROM. The selected file has a different SHA-256.');
   AVPHost.status('Loading JavaScript game engine…');
   await new Promise((resolve,reject)=>{Module.onRuntimeInitialized=resolve;const s=document.createElement('script');s.src=window.AVPEngineURL||'avp.js';s.onerror=()=>reject(Error('Could not load avp.js.'));document.head.appendChild(s);});
   Module.FS.writeFile('/AVP.j64',data);audioPtr=Module._malloc(1024*4);running=true;
   $('launcher').style.display='none';$('pause').disabled=$('sound').disabled=false;canvas.focus();
   setInterval(pumpAudio,20);
   Module.callMain([]);
  }catch(e){console.error(e);AVPHost.status(e.message);starting=false;$('start').disabled=false;}
 };
})();
