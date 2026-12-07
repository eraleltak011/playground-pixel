// Original 16-bar clay-town theme arranged for soft mallet and plucked voices.
// The bundled MP3s are authored from this score by scripts/render-stroll-music.py.
const patterns = [
 // Root, lower arpeggio (eighth-note coordinates), melody [step, MIDI, length].
 [48,[60,67,64,67,62,67,64,67],[[0,76,2],[2,79,1.8],[4,81,2],[6,79,1.7]]],
 [45,[60,64,69,64,62,64,69,64],[[0,76,2.7],[3,74,1],[4,72,3.4]]],
 [41,[60,65,69,65,67,69,72,69],[[1,72,1.6],[3,76,1.6],[5,77,2.7]]],
 [43,[59,62,67,62,69,67,65,62],[[0,74,2.5],[3,76,1],[4,79,3.4]]],
 [48,[60,64,67,72,67,64,62,67],[[0,76,2],[2,79,1.8],[4,84,2],[6,83,1.8]]],
 [47,[59,62,67,74,67,62,65,62],[[0,81,2.3],[3,79,1],[4,74,3.4]]],
 [45,[60,64,69,72,67,64,62,64],[[0,76,2.4],[3,72,2],[5,69,2.8]]],
 [41,[60,65,69,72,69,65,60,65],[[0,72,4.2],[6,74,1.8]]],
 [50,[57,62,65,69,65,62,64,65],[[0,77,2.4],[3,76,1],[4,74,3.4]]],
 [43,[59,62,67,71,69,67,62,67],[[0,79,2],[2,77,1.7],[4,74,2.4],[7,71,.8]]],
 [48,[60,64,67,72,67,64,62,64],[[0,72,2],[2,76,1.8],[4,79,2],[6,76,1.8]]],
 [45,[60,64,69,72,69,64,60,64],[[0,81,3.4],[4,76,1.8],[6,72,1.7]]],
 [41,[60,65,69,72,69,65,62,65],[[0,77,2.8],[3,76,.9],[4,74,2.8]]],
 [43,[59,64,67,74,65,62,60,59],[[0,72,1.8],[2,74,2.6],[5,71,2.5]]],
 [48,[60,64,67,72,74,72,67,64],[[0,72,5.4],[6,76,1.7]]],
 [48,[60,67,64,67,62,64,67,59],[[0,79,3.8],[4,76,2.8]]],
];
export const STROLL_STEPS = patterns.length * 8;
export const stepDuration = (tone) => 30 / (tone === 'night' ? 66 : 82);
export function stepNotes(step,tone='day') {
 const index=((step%STROLL_STEPS)+STROLL_STEPS)%STROLL_STEPS;
 const offset=index%8,[root,arp,melody]=patterns[Math.floor(index/8)];
 const night=tone==='night',notes=[];
 if(offset===0||(!night&&offset===4))notes.push({midi:offset?root+7:root,beats:offset?3.6:5.6,vol:night?.083:.095,voice:'bass'});
 if(!night || offset%2===0)notes.push({midi:arp[offset],beats:night?3.8:1.9,vol:night?.055:.071,voice:'pluck'});
 for(const [at,midi,beats] of melody)if(at===offset)
  notes.push({midi:night?midi-12:midi,beats,vol:night?.098:.108,voice:'bell'});
 return notes;
}
export function mountStrollMusic(button){
 if(!button)return {setTone(){}};
 const doc=button.ownerDocument;
 const audio=doc.createElement('audio');
 // Native, bundled MP3 playback stays on the user-gesture path even in mobile
 // webviews where a synthesized AudioContext can be resumed without output.
 audio.loop=true;audio.preload='none';audio.volume=.78;audio.hidden=true;
 audio.setAttribute('playsinline','');audio.setAttribute('webkit-playsinline','');
 audio.setAttribute('aria-hidden','true');audio.id='stroll-music-player';
 button.after(audio);
 let tone='day',loadedTone=null,wanted=false,serial=0,status='off',lastTime=-1;
 function show(state){
  status=state;
  const labels={off:'♪ BGM：オフ',loading:'♪ BGM：読み込み中',playing:'♪ BGM：オン',paused:'♪ BGM：一時停止',blocked:'♪ BGM：もう一度'};
  button.textContent=labels[state];
  button.setAttribute('aria-pressed',String(wanted));
  button.dataset.bgmPlayback=state;
  button.dataset.bgm=state==='playing'&&loadedTone?loadedTone:'off';
  button.title=state==='blocked'?'BGMを再生できませんでした。もう一度押して試せます。':'BGMのオン・オフ';
 }
 function pause(state){
  serial++;audio.pause();show(state);
 }
 function fail(ticket){
  if(ticket!==serial||!wanted||doc.hidden)return;
  wanted=false;
  loadedTone=null; // Retry also reloads after a real network/decoding failure.
  pause('blocked');
 }
 function start(){
  if(!wanted||doc.hidden){if(wanted)show('paused');return;}
  const ticket=++serial;
  if(loadedTone!==tone){
   loadedTone=tone;
   audio.src='./audio/stroll-'+tone+'.mp3';
   delete button.dataset.bgmTime;
  }
  show('loading');lastTime=-1;
  try{
   // Do not await anything before play(): browser activation is synchronous.
   audio.play()?.catch(()=>fail(ticket));
  }catch{fail(ticket);}
 }
 audio.addEventListener('timeupdate',()=>{
  const t=audio.currentTime;
  if(!wanted||doc.hidden||audio.paused||t<.02||Math.abs(t-lastTime)<.005)return;
  lastTime=t;
  button.dataset.bgmTime=t.toFixed(3);
  if(status!=='playing')show('playing');
 });
 audio.addEventListener('waiting',()=>{if(wanted&&!doc.hidden)show('loading');});
 audio.addEventListener('error',()=>{if(audio.error)fail(serial);});
 button.addEventListener('click',()=>{
  wanted=!wanted;
  if(wanted)start();else pause('off');
 });
 doc.addEventListener('visibilitychange',()=>{
  if(!wanted)return;
  if(doc.hidden)pause('paused');else start();
 });
 show('off');
 return {setTone(value){
  const next=value==='night'?'night':'day';
  if(next===tone)return;
  tone=next;
  if(wanted&&!doc.hidden)start();
 }};
}
