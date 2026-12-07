import test from 'node:test';
import assert from 'node:assert/strict';
import {mountInspectBubble} from '../src/inspect-bubble.js';

function fixture(phoneMode){
 const doc={body:{dataset:{phoneMode}},createElement};
 function createElement(tag){
  const attrs={},listeners={},children=[];
  return {tag,children,attrs,listeners,ownerDocument:doc,isConnected:true,
   append(...nodes){children.push(...nodes);},
   setAttribute(name,value){attrs[name]=value;},
   addEventListener(name,fn){listeners[name]=fn;},
   focus(){doc.activeElement=this;},scrollIntoView(){this.revealed=true;}
  };
 }
 const stage=createElement('div');
 return {stage,doc};
}

test('inspection renders one titled, polite stage bubble and closes back to its trigger',()=>{
 const {stage,doc}=fixture('on');
 const opener=doc.activeElement=doc.createElement('button');
 const bubble=mountInspectBubble(stage);
 const [frame]=stage.children, [title,message,dismiss]=frame.children;
 assert.equal(frame.hidden,true);
 assert.equal(message.attrs.role,'status');
 assert.equal(bubble.show('   '),false);
 assert.equal(bubble.show('  <看板>\nあいています。  ',{title:'木の看板'}),true);
 assert.equal(frame.hidden,false);
 assert.equal(title.textContent,'木の看板');
 assert.equal(message.textContent,'<看板>\nあいています。');
 assert.equal(stage.revealed,true);
 dismiss.focus();
 dismiss.listeners.click();
 assert.equal(frame.hidden,true);
 assert.equal(doc.activeElement,opener);
 assert.equal(bubble.close(),false);
});

test('restoring another result stays in one bubble without scrolling on desktop',()=>{
 const {stage}=fixture('off');
 const bubble=mountInspectBubble(stage);
 bubble.show('ラジオが鳴った。');
 bubble.show('放送が聞こえる。',{title:'ラジオ'});
 assert.equal(stage.children.length,1);
 const [frame]=stage.children;
 assert.equal(frame.children[1].textContent,'放送が聞こえる。');
 assert.equal(stage.revealed,undefined);
 assert.equal(bubble.close(),true);
 assert.equal(frame.hidden,true);
});
