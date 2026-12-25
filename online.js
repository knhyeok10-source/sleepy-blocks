// Gives the game its "room": two browsers that opened the same invite link (#code).
// State is encrypted with a key made from the code and passed through public MQTT relays over
// secure WebSocket, so it works across any two networks. All relays are used at once: each message
// carries the full state and a rising number, so duplicates and losses do no harm.
{
const RELAYS=window.RELAYS||['wss://mqtt.eclipseprojects.io:443/mqtt','wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'];
const rand=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>'abcdefghjkmnpqrstuvwxyz23456789'[b%31]).join('');
const id=rand(10),good=/^[a-z0-9]{8}$/;
let me={peer:id,isMe:true,sameTab:true,kind:'viewer',presence:{}},you=null,snap=[me];
let nets=[],key=null,topic='',heard=0,seq=0,begun=0,full=0,host=false,code='',due=0,say=()=>{};
const last=new Map(),fns=[],fire=()=>{snap=you?[me,you]:[me];queueMicrotask(()=>fns.forEach(f=>f({peers:snap})))};
const up=()=>nets.some(c=>c.connected);
const room={peers:()=>snap,onPeers(f){fns.push(f);fire()},connected:up,
  async presence(p){me={...me,presence:{...me.presence,...p}};fire();due||=setTimeout(send,you?170:20)}};
window.claude={use:async n=>n==='room'?room:null};

const sha=async t=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)));
async function send(bye){clearTimeout(due);due=0;if(!key||!up())return;
  const iv=crypto.getRandomValues(new Uint8Array(12)),t=topic,m={i:id,q:++seq,w:you?.peer||null,p:me.presence};if(bye===true)m.bye=1;
  const e=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(m)))),o=new Uint8Array(12+e.length);
  o.set(iv);o.set(e,12);for(const c of nets)if(c.connected)c.publish(t,o,{qos:0})}
async function hear(b){if(b.length<30||b.length>6000)return;let d;
  try{d=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},key,b.slice(12))))}catch{return}
  if(typeof d?.i!=='string'||d.i===id||!Number.isFinite(d.q)||!d.p||typeof d.p!=='object'||d.q<=(last.get(d.i)||0))return;
  last.set(d.i,d.q);
  if(d.bye){if(you?.peer===d.i)gone();return}
  if(you?you.peer!==d.i:d.w&&d.w!==id){if(!you)full=Date.now();return}
  const first=!you;heard=Date.now();you={peer:d.i,isMe:false,sameTab:false,kind:'viewer',presence:d.p};fire();if(first)send();status()}
function gone(){you=null;fire();status()}
function status(){const n=Date.now();say(you?'연결됐습니다. 이름 옆 버튼을 눌러 시작하세요.':
  !up()?(n-begun<12000?'중계 서버에 접속하는 중입니다.':'중계 서버에 접속하지 못했습니다. 와이파이를 끄고 휴대폰 데이터로 해 보거나 다른 네트워크에서 열어 주세요. 계속 다시 시도합니다.'):
  n-full<4000?'이미 다른 사람이 들어와 있습니다. 자리가 나면 연결됩니다.':
  host?'친구를 기다리는 중입니다. 이 화면을 열어 두세요.':'접속했습니다. 친구의 화면을 찾는 중입니다. 친구가 게임을 열어 두었는지 확인해 주세요.')}
async function open(){nets.forEach(c=>c.end(true));nets=[];you=null;begun=Date.now();
  if(!window.mqtt||!crypto.subtle)return say('이 브라우저에서는 온라인 대전을 쓸 수 없습니다.');
  const k=await sha('sleepy-key:'+code);topic='sleepy-blocks/'+Array.from((await sha('sleepy-topic:'+code)).slice(0,12),b=>b.toString(16).padStart(2,'0')).join('');
  key=await crypto.subtle.importKey('raw',k,'AES-GCM',false,['encrypt','decrypt']);
  nets=RELAYS.map(u=>{const c=mqtt.connect(u,{clientId:'sb_'+rand(14),reconnectPeriod:3000,connectTimeout:9000,keepalive:30,queueQoSZero:false});
    c.on('connect',()=>c.subscribe(topic,()=>{send();status()}));c.on('message',(_,b)=>hear(new Uint8Array(b)));c.on('error',()=>{});c.on('close',status);return c});status()}
setInterval(()=>{if(!key)return;send();if(you&&Date.now()-heard>7000)gone();status()},1000);
addEventListener('pagehide',()=>send(true));

addEventListener('DOMContentLoaded',()=>{
  const $=i=>document.getElementById(i);say=t=>{$('link').textContent=t};
  const url=()=>location.href.split('#')[0]+'#'+code;
  const show=()=>{$('make').hidden=true;$('share').hidden=!host;$('url').value=url();$('send').hidden=!navigator.share};
  const keep=()=>{try{sessionStorage.setItem('sleepy-host',code)}catch{}};
  $('make').onclick=()=>{host=true;code=rand(8);keep();history.replaceState(null,'','#'+code);show();open()};
  $('copy').onclick=async()=>{let ok=true;try{await navigator.clipboard.writeText(url())}catch{$('url').select();ok=document.execCommand('copy')}
    $('copy').textContent=ok?'복사했습니다':'직접 복사해 주세요';setTimeout(()=>$('copy').textContent='링크 복사',2000)};
  $('send').onclick=()=>navigator.share({title:document.title,text:'한 판 붙자!',url:url()}).catch(()=>{});
  const enter=()=>{const h=location.hash.slice(1);if(!good.test(h)||h===code)return;code=h;
    try{host=sessionStorage.getItem('sleepy-host')===code}catch{}
    show();open();$('toNet').click()};
  addEventListener('hashchange',enter);enter()});
}
