/* Standard Gamepad API to original Jaguar actions. Pure, testable mapping. */
(function(root){
 'use strict';
 const J={up:20,down:21,left:22,right:23,A:29,B:25,C:13,option:9,pause:28,map:5};
 function axis(v,deadzone=.2){v=Number(v)||0;return Math.abs(v)<=deadzone?0:Math.sign(v)*Math.min(1,(Math.abs(v)-deadzone)/(1-deadzone));}
 function map(pad,menu,species){
  if(!pad||pad.connected===false)return {bits:0,turn:0,forward:0,strafe:0,next:false,previous:false,active:false};
  const b=i=>!!(pad.buttons?.[i]?.pressed||pad.buttons?.[i]?.value>.5);
  const ax=i=>axis(pad.axes?.[i]);
  let bits=0;const set=k=>{bits|=1<<J[k];};
  if(b(12)||(menu&&ax(1)<-.2))set('up');if(b(13)||(menu&&ax(1)>.2))set('down');
  if(b(14)||(menu&&ax(0)<-.2))set('left');if(b(15)||(menu&&ax(0)>.2))set('right');
  if(b(0)||b(7))set('A');if(b(2)||b(6))set('B');if(b(1))set('C');
  if(b(8))set('option');if(b(9))set('pause');if(b(10))set('map');
  if(menu){if(b(0))set('B');if(b(4))set('left');if(b(5))set('right');if(b(3))set('option');}
  return {bits:bits>>>0,turn:menu?0:ax(2),forward:menu?0:-ax(1),strafe:menu?0:ax(0),next:!menu&&(b(5)||b(3)),previous:!menu&&b(4),active:true};
 }
 const api={axis,map,J};if(typeof module==='object'&&module.exports)module.exports=api;else root.AVPGamepad=api;
})(typeof window==='object'?window:globalThis);
