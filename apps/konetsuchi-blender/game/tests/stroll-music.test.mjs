import test from 'node:test';
import assert from 'node:assert/strict';
import {statSync} from 'node:fs';
import {mountStrollMusic,stepDuration,stepNotes,STROLL_STEPS} from '../src/stroll-music.js';

test('day and night render the original repeating 16-bar theme to bundled audio',()=>{
 assert.equal(STROLL_STEPS,128);
 assert.ok(stepDuration('night')>stepDuration('day'));
 const score=Object.fromEntries(['day','night'].map(tone=>[tone,Array.from({length:STROLL_STEPS},(_,i)=>stepNotes(i,tone))]));
 for(const tone of ['day','night']){
  assert.deepEqual(stepNotes(STROLL_STEPS,tone),score[tone][0]);
  assert.ok(score[tone].flat().length>120);
  assert.ok(statSync(new URL('../public/audio/stroll-'+tone+'.mp3',import.meta.url)).size>100_000);
 }
 assert.equal(score.day[0].find(n=>n.voice==='bell').midi-12,score.night[0].find(n=>n.voice==='bell').midi);
});

function mock(){
 const attrs={},handlers={},docEvents={},audioEvents={};
 let calls=0;
 const audio={
  paused:true,currentTime:0,reject:false,
  play(){calls++;this.paused=false;return this.reject?Promise.reject(new Error('blocked')):Promise.resolve();},
  pause(){this.paused=true;},setAttribute(){},addEventListener(k,f){audioEvents[k]=f;}
 };
 const doc={hidden:false,createElement(tag){assert.equal(tag,'audio');return audio;},addEventListener(k,f){docEvents[k]=f;}};
 const button={ownerDocument:doc,dataset:{},after(el){assert.equal(el,audio);},addEventListener(k,f){handlers[k]=f;},setAttribute(k,v){attrs[k]=v;}};
 const music=mountStrollMusic(button);
 return {button,music,click:handlers.click,attrs,audio,doc,visibility:docEvents.visibilitychange,get calls(){return calls;},tick(time){audio.currentTime=time;audioEvents.timeupdate();}};
}

test('a tap immediately calls play; the button reports actual playback only after media time advances',()=>{
 const m=mock();
 assert.equal(m.button.dataset.bgm,'off');assert.equal(m.calls,0);assert.equal(m.audio.src,undefined);
 m.click();assert.equal(m.calls,1);assert.equal(m.audio.src,'./audio/stroll-day.mp3');
 assert.equal(m.button.dataset.bgmPlayback,'loading');assert.equal(m.button.dataset.bgm,'off');
 m.tick(0);assert.equal(m.button.dataset.bgm,'off');
 m.tick(.33);assert.equal(m.button.dataset.bgm,'day');assert.equal(m.button.dataset.bgmTime,'0.330');
 m.tick(.71);assert.equal(m.button.dataset.bgmTime,'0.710');
 m.music.setTone('day');assert.equal(m.calls,1);
 m.music.setTone('night');assert.equal(m.audio.src,'./audio/stroll-night.mp3');
 assert.equal(m.button.dataset.bgmPlayback,'loading');
 m.tick(.58);assert.equal(m.button.dataset.bgm,'night');
 m.doc.hidden=true;m.visibility();assert.equal(m.button.dataset.bgmPlayback,'paused');assert.ok(m.audio.paused);
 m.doc.hidden=false;m.visibility();m.tick(.92);assert.equal(m.button.dataset.bgm,'night');
 m.click();assert.equal(m.button.dataset.bgmPlayback,'off');assert.ok(m.audio.paused);
});

test('rejected playback does not claim it is on, and a new tap can retry',async()=>{
 const m=mock();
 m.audio.reject=true;m.click();await Promise.resolve();
 assert.equal(m.button.dataset.bgmPlayback,'blocked');
 assert.equal(m.attrs['aria-pressed'],'false');assert.equal(m.button.dataset.bgm,'off');
 m.audio.reject=false;m.click();m.tick(.4);
 assert.equal(m.calls,2);assert.equal(m.button.dataset.bgmPlayback,'playing');
});
