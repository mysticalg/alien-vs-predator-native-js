/* Presentation throttle only. Gameplay time is owned by the native game. */
(function(root){
 'use strict';
 class RenderClock{
  constructor(){this.next=0;this.limit=0;}
  due(now,limit){
   limit=Number(limit)||0;
   if(limit!==this.limit){this.limit=limit;this.next=0;}
   if(!limit)return true;
   const step=1000/limit;
   if(this.next&&now+0.05<this.next)return false;
   if(!this.next||now>this.next+250)this.next=now;
   this.next+=step;
   if(this.next<now-step)this.next=now+step;
   return true;
  }
 }
 if(typeof module==='object'&&module.exports)module.exports={RenderClock};else root.AVPRenderClock=RenderClock;
})(typeof window==='object'?window:globalThis);
