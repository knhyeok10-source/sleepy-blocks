// Gives the game its "room": two browsers joined directly over WebRTC by an invite link (#code).
// PeerJS's public broker only introduces the two sides; game state then travels between them.
{
const PRE='sleepy-blocks-',rand=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>'abcdefghjkmnpqrstuvwxyz23456789'[b%31]).join('');
const id=rand(10),good=/^[a-z0-9]{8}$/;
let me={peer:id,isMe:true,sameTab:true,kind:'viewer',presence:{}},you=null,snap=[me];
let peer=null,conn=null,heard=0,host=false,code='',timer=0,say=()=>{};
const fns=[],fire=()=>{snap=you?[me,you]:[me];queueMicrotask(()=>fns.forEach(f=>f({peers:snap})))};
const send=()=>{if(conn?.open)try{conn.send(JSON.stringify({i:id,p:me.presence}))}catch{}};
const room={peers:()=>snap,onPeers(f){fns.push(f);fire()},connected:()=>navigator.onLine,
  async presence(p){me={...me,presence:{...me.presence,...p}};send();fire()}};
window.claude={use:async n=>n==='room'?room:null};

function drop(c){if(c!==conn)return;conn=null;you=null;fire();try{c.close()}catch{}
  say(host?'친구를 기다리는 중입니다.':'친구에게 다시 연결하는 중입니다.');if(!host)later(join)}
function later(f,ms=2500){clearTimeout(timer);timer=setTimeout(f,ms)}
function wire(c){conn=c;heard=Date.now();
  c.on('open',()=>{if(c===conn){heard=Date.now();send()}});
  c.on('data',s=>{if(c!==conn||typeof s!=='string'||s.length>5000)return;let d;try{d=JSON.parse(s)}catch{return}
    if(d?.full)return say('이미 다른 사람이 들어와 있습니다. 자리가 나면 연결됩니다.');
    if(typeof d?.i!=='string'||d.i===id||!d.p||typeof d.p!=='object')return;
    heard=Date.now();if(!you)say('연결됐습니다. 이름 옆 버튼을 눌러 시작하세요.');
    you={peer:d.i.slice(0,20),isMe:false,sameTab:false,kind:'viewer',presence:d.p};fire()});
  c.on('close',()=>drop(c));c.on('error',()=>drop(c))}
function join(){if(conn?.open||!peer||peer.destroyed)return;if(peer.disconnected){peer.reconnect();return later(join)}
  if(!peer.open)return later(join);if(conn){const c=conn;conn=null;c.close()}
  wire(peer.connect(PRE+code,{reliable:true,serialization:'raw'}));later(join,8000)}
function open(){peer?.destroy();
  if(!window.Peer||!window.RTCPeerConnection)return say('이 브라우저에서는 온라인 대전을 쓸 수 없습니다.');
  say('연결하는 중입니다.');
  const p=peer=host?new Peer(PRE+code,window.PEER_OPTS):new Peer(window.PEER_OPTS);
  p.on('open',()=>{if(p!==peer)return;if(host){if(!you)say('친구를 기다리는 중입니다.')}else join()});
  p.on('connection',c=>{if(p!==peer||!host)return c.close();
    if(conn?.open&&Date.now()-heard<4000){c.on('open',()=>{c.send('{"full":1}');setTimeout(()=>c.close(),500)});return}
    const old=conn;wire(c);old?.close()});
  p.on('disconnected',()=>{if(p===peer&&!p.destroyed)setTimeout(()=>{if(p===peer&&!p.destroyed&&p.disconnected)p.reconnect()},2000)});
  p.on('error',e=>{if(p!==peer)return;
    if(e.type==='peer-unavailable'){say('친구가 아직 게임을 열어 두지 않았습니다. 기다리는 중입니다.');if(conn&&!conn.open)conn=null;return later(join)}
    if(!you)say(e.type==='unavailable-id'?'이전 연결을 정리하는 중입니다.':'연결에 문제가 있어 다시 시도합니다.');
    if(p.destroyed)later(open,4000)})}
setInterval(()=>{send();if(conn?.open&&Date.now()-heard>8000)drop(conn)},1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&peer?.disconnected&&!peer.destroyed)peer.reconnect()});

addEventListener('DOMContentLoaded',()=>{
  const $=i=>document.getElementById(i);say=t=>{$('link').textContent=t};
  const url=()=>location.href.split('#')[0]+'#'+code;
  const show=()=>{$('make').hidden=true;$('share').hidden=!host;$('url').value=url();$('send').hidden=!navigator.share};
  const keep=()=>{try{sessionStorage.setItem('sleepy-host',code)}catch{}};
  $('make').onclick=()=>{host=true;code=rand(8);keep();history.replaceState(null,'','#'+code);show();open()};
  $('copy').onclick=async()=>{let ok=true;try{await navigator.clipboard.writeText(url())}catch{$('url').select();ok=document.execCommand('copy')}
    $('copy').textContent=ok?'복사했습니다':'직접 복사해 주세요';setTimeout(()=>$('copy').textContent='링크 복사',2000)};
  $('send').onclick=()=>navigator.share({title:'졸린 블록',text:'한 판 붙자!',url:url()}).catch(()=>{});
  const enter=()=>{const h=location.hash.slice(1);if(!good.test(h)||h===code)return;code=h;
    try{host=sessionStorage.getItem('sleepy-host')===code}catch{}
    show();open();$('toNet').click()};
  addEventListener('hashchange',enter);enter()});
}
