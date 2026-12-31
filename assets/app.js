"use strict";
/* 사주레이더: 만세력 계산은 브라우저 안에서만 수행합니다. */
const STEMS=["갑","을","병","정","무","기","경","신","임","계"];
const STEM_HANJA=["甲","乙","丙","丁","戊","己","庚","辛","壬","癸"];
const BRANCHES=["자","축","인","묘","진","사","오","미","신","유","술","해"];
const BRANCH_HANJA=["子","丑","寅","卯","辰","巳","午","未","申","酉","戌","亥"];
const ANIMALS=["쥐","소","호랑이","토끼","용","뱀","말","양","원숭이","닭","개","돼지"];
const ELEMENTS=["목","화","토","금","수"];
const ELEMENT_HANJA=["木","火","土","金","水"];
const BRANCH_ELEMENT=[4,2,0,0,2,1,1,2,3,3,2,4]; // 자수 축토 인목 묘목 진토 사화 오화 미토 신금 유금 술토 해수
const BRANCH_MAIN_STEM=[9,5,0,1,4,2,3,5,6,7,4,8]; // 지장간 정기
const STEM_DESC=[
"곧게 뻗는 큰 나무처럼 목표가 분명하고 추진력이 강한 편입니다.",
"유연한 풀과 꽃처럼 상황에 맞춰 부드럽게 적응하는 편입니다.",
"태양처럼 밝고 표현이 솔직해 주변을 이끄는 힘이 있습니다.",
"촛불처럼 섬세하고 따뜻해 가까운 사람을 챙기는 편입니다.",
"넓은 산처럼 묵직하고 믿음직해 중심을 잡는 편입니다.",
"기름진 흙처럼 포용력이 있고 실속을 챙기는 편입니다.",
"단단한 쇠처럼 결단력이 있고 원칙을 중시하는 편입니다.",
"보석처럼 예민하고 완성도를 따지는 편입니다.",
"큰 강처럼 흐름을 읽고 지혜롭게 움직이는 편입니다.",
"이슬비처럼 조용히 스며들어 주변을 돕는 편입니다."];

function sunLongitude(date){
  const JD=date.getTime()/86400000+2440587.5;
  const T=(JD-2451545.0)/36525;
  const L0=280.46646+T*(36000.76983+0.0003032*T);
  const M=(357.52911+T*(35999.05029-0.0001537*T))*Math.PI/180;
  const C=(1.914602-T*(0.004817+0.000014*T))*Math.sin(M)
         +(0.019993-0.000101*T)*Math.sin(2*M)+0.000289*Math.sin(3*M);
  const omega=(125.04-1934.136*T)*Math.PI/180;
  const apparent=L0+C-0.00569-0.00478*Math.sin(omega);
  return ((apparent%360)+360)%360;
}
function monthBranchFromLongitude(lon){
  // 입춘 315°=인월, 이후 30°마다 다음 지지
  const order=Math.floor((((lon-315)%360)+360)%360/30); // 0=인
  return (2+order)%12;
}
function dayIndex(y,m,d){
  const ref=Date.UTC(2024,0,1); // 2024-01-01 갑자일
  const cur=Date.UTC(y,m-1,d);
  return (((cur-ref)/86400000)%60+60)%60;
}
function pillar(stem,branch){return{stem,branch,name:STEMS[stem]+BRANCHES[branch],hanja:STEM_HANJA[stem]+BRANCH_HANJA[branch]};}
/* y,m,d: 양력, hour: 0-23 또는 null(모름). KST 기준 시각으로 취급 */
function calcSaju(y,m,d,hour){
  const hh=(hour===null||hour===undefined)?12:hour;
  const dt=new Date(Date.UTC(y,m-1,d,hh-9,0)); // KST -> UTC
  const lon=sunLongitude(dt);
  // 연주: 입춘 전(1월, 또는 2월 입춘 전)이면 전해
  let effYear=y;
  if(m===1||(m===2&&lon<315&&lon>270)) effYear=y-1;
  const yearIdx=(((effYear-1984)%60)+60)%60; // 1984 갑자년
  const year=pillar(yearIdx%10,yearIdx%12);
  // 월주
  const mBranch=monthBranchFromLongitude(lon);
  const mOrder=(mBranch-2+12)%12;
  const mStemStart=((year.stem%5)*2+2)%10;
  const month=pillar((mStemStart+mOrder)%10,mBranch);
  // 일주: 23시 이후는 다음 날
  let dy=y,dm=m,dd=d;
  if(hour!==null&&hour!==undefined&&hour>=23){
    const nd=new Date(Date.UTC(y,m-1,d+1)); dy=nd.getUTCFullYear(); dm=nd.getUTCMonth()+1; dd=nd.getUTCDate();
  }
  const dIdx=dayIndex(dy,dm,dd);
  const day=pillar(dIdx%10,dIdx%12);
  // 시주
  let time=null;
  if(hour!==null&&hour!==undefined){
    const tBranch=Math.floor(((hour+1)%24)/2);
    const tStem=((day.stem%5)*2+tBranch)%10;
    time=pillar(tStem,tBranch);
  }
  return{year,month,day,time,longitude:lon};
}
function stemElement(s){return Math.floor(s/2);}
function tenGod(dayStem,otherStem){
  const me=stemElement(dayStem), other=stemElement(otherStem);
  const samePolarity=(dayStem%2)===(otherStem%2);
  if(me===other) return samePolarity?"비견":"겁재";
  if((me+1)%5===other) return samePolarity?"식신":"상관";
  if((me+2)%5===other) return samePolarity?"편재":"정재";
  if((other+2)%5===me) return samePolarity?"편관":"정관";
  return samePolarity?"편인":"정인"; // other generates me
}
function elementCounts(saju){
  const counts=[0,0,0,0,0];
  [saju.year,saju.month,saju.day,saju.time].filter(Boolean).forEach(p=>{
    counts[stemElement(p.stem)]++; counts[BRANCH_ELEMENT[p.branch]]++;
  });
  return counts;
}
function hashSeed(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function seededScore(seed,min,max){return min+(hashSeed(seed)%(max-min+1));}

const CATEGORIES=[
 {key:"love",label:"연애운",good:"마음이 통하는 대화가 늘기 좋은 날입니다. 먼저 가볍게 안부를 건네보세요.",mid:"무리한 표현보다 상대의 속도를 맞추는 편이 좋습니다.",low:"감정 소모가 큰 약속은 미루고 혼자 정리하는 시간을 가지세요."},
 {key:"money",label:"재물운",good:"작은 수입이나 절약 포인트가 보입니다. 미뤄둔 정산을 챙겨보세요.",mid:"계획한 지출만 지키면 무난합니다. 충동구매는 한 번 더 생각하세요.",low:"큰 지출과 보증·투자는 오늘 결정하지 않는 편이 안전합니다."},
 {key:"work",label:"직업운",good:"추진력이 붙는 날입니다. 중요한 일은 오전에 먼저 처리하세요.",mid:"협업에서 역할만 분명히 하면 순조롭게 흘러갑니다.",low:"실수를 줄이는 데 집중하고, 새로운 제안은 검토 시간을 두세요."},
 {key:"health",label:"건강운",good:"몸이 가볍게 느껴지는 날입니다. 가벼운 운동으로 흐름을 이어가세요.",mid:"수면과 식사 시간을 일정하게 지키는 것이 도움이 됩니다.",low:"무리한 일정은 줄이고 휴식을 먼저 챙기세요. 증상이 있으면 진료를 받으세요."}];
function fortuneFor(saju,dateStr){
  const [y,m,d]=dateStr.split("-").map(Number);
  const todayIdx=dayIndex(y,m,d);
  const todayStem=todayIdx%10, todayBranch=todayIdx%12;
  const god=tenGod(saju.day.stem,todayStem);
  const base={비견:72,겁재:64,식신:84,상관:70,편재:82,정재:80,편관:62,정관:78,편인:74,정인:83}[god]||70;
  const cats=CATEGORIES.map(c=>{
    const score=Math.max(35,Math.min(98,base+seededScore(dateStr+saju.day.name+c.key,-14,14)));
    return{...c,score,text:score>=75?c.good:(score>=58?c.mid:c.low)};
  });
  const total=Math.round(cats.reduce((a,c)=>a+c.score,0)/cats.length);
  const colors=["초록","빨강","노랑","흰색","검정","파랑","보라"];
  const dirs=["동쪽","남쪽","서쪽","북쪽","동남쪽","서북쪽"];
  return{total,cats,god,todayPillar:pillar(todayStem,todayBranch),
    luckyNumber:seededScore(dateStr+saju.day.name+"num",1,45),
    luckyColor:colors[seededScore(dateStr+saju.day.name+"col",0,colors.length-1)],
    luckyDir:dirs[seededScore(dateStr+saju.day.name+"dir",0,dirs.length-1)]};
}
function branchRelation(a,b){
  if(a===b) return{label:"같은 기운",score:8};
  if((a-b+12)%12===6) return{label:"충(부딪힘)",score:-12};
  const yukhap=[[0,1],[2,11],[3,10],[4,9],[5,8],[6,7]];
  if(yukhap.some(p=>(p[0]===a&&p[1]===b)||(p[0]===b&&p[1]===a))) return{label:"육합(잘 맞음)",score:14};
  const samhap=[[8,0,4],[2,6,10],[5,9,1],[11,3,7]];
  if(samhap.some(g=>g.includes(a)&&g.includes(b))) return{label:"삼합(협력)",score:12};
  return{label:"무난함",score:2};
}
function compatibility(a,b){
  const ea=stemElement(a.day.stem), eb=stemElement(b.day.stem);
  let score=62; const notes=[];
  if(ea===eb){score+=8;notes.push("일간 오행이 같아 가치관이 닮은 편입니다.");}
  else if((ea+1)%5===eb||(eb+1)%5===ea){score+=13;notes.push("한쪽이 다른 쪽을 북돋는 상생 관계입니다.");}
  else if((ea+2)%5===eb||(eb+2)%5===ea){score-=6;notes.push("서로 주도권을 다투기 쉬워 역할 분담이 중요합니다.");}
  const rel=branchRelation(a.day.branch,b.day.branch);
  score+=rel.score; notes.push("일지 관계는 "+rel.label+"입니다.");
  const yearRel=branchRelation(a.year.branch,b.year.branch);
  score+=Math.round(yearRel.score/2); notes.push("띠 궁합은 "+yearRel.label+"입니다.");
  score=Math.max(35,Math.min(98,score));
  const verdict=score>=85?"서로에게 힘이 되는 궁합입니다.":score>=70?"맞춰가며 오래 가기 좋은 궁합입니다.":score>=55?"다름을 인정하면 균형을 잡을 수 있는 궁합입니다.":"충돌이 잦을 수 있어 대화 방식부터 맞춰보세요.";
  return{score,notes,verdict};
}
const DREAMS=[
["돼지","재물과 풍요를 상징하는 경우가 많아, 뜻밖의 수입이나 좋은 소식을 기대하게 하는 꿈으로 풀이합니다."],
["뱀","변화와 재물, 때로는 긴장감을 뜻합니다. 큰 뱀일수록 인생의 전환점으로 보는 풀이가 많습니다."],
["물","감정과 재물의 흐름을 뜻합니다. 맑은 물은 순조로운 흐름, 탁한 물은 정리가 필요한 일을 상징합니다."],
["이빨","이빨이 빠지는 꿈은 불안이나 상실감, 주변 사람에 대한 걱정을 반영하는 경우가 많습니다."],
["돈","돈을 줍는 꿈은 기회와 인정을, 잃는 꿈은 지출 관리에 대한 불안을 상징합니다."],
["용","출세와 큰 성취를 상징하는 길몽으로 보는 경우가 많습니다."],
["호랑이","권위와 용기, 강한 상대를 뜻합니다. 호랑이를 피했다면 부담스러운 일을 상징할 수 있습니다."],
["죽음","끝이 아니라 변화와 새 출발을 상징하는 경우가 많습니다."],
["결혼","새로운 약속이나 관계의 변화를 뜻합니다. 상대가 낯설면 인생의 전환점을 상징하기도 합니다."],
["아기","새로운 시작, 돌봐야 할 일이나 아이디어를 상징합니다."],
["집","자신의 마음 상태와 생활 기반을 뜻합니다. 집이 무너지면 불안감을 반영할 수 있습니다."],
["불","열정과 재물, 감정의 폭발을 뜻합니다. 불이 번지면 일이 커지는 흐름으로 풀이합니다."],
["비","정화와 감정의 해소를 뜻합니다. 비를 맞고 개운하면 고민이 풀리는 신호로 봅니다."],
["눈","순수함과 새로운 시작을 뜻합니다. 눈길이 미끄러우면 진행이 더딜 수 있음을 상징합니다."],
["바다","넓은 가능성과 감정의 깊이를 뜻합니다. 잔잔한 바다는 안정, 거친 바다는 변동을 상징합니다."],
["산","목표와 극복해야 할 과제를 뜻합니다. 정상에 오르면 성취를 상징합니다."],
["길","인생의 방향을 뜻합니다. 길이 막히면 선택의 기로에 서 있음을 상징합니다."],
["자동차","삶의 속도와 통제감을 뜻합니다. 브레이크가 안 들으면 과속 중인 일상을 반영할 수 있습니다."],
["비행기","도약과 이동, 큰 변화를 뜻합니다. 추락하는 꿈은 불안감을 상징하는 경우가 많습니다."],
["학교","평가받는 상황이나 과거의 기억을 뜻합니다. 시험 꿈은 준비 부족에 대한 불안인 경우가 많습니다."],
["시험","평가와 경쟁에 대한 긴장을 반영합니다. 실제 준비 상태를 점검하라는 신호로 보기도 합니다."],
["똥","재물운과 연결해 풀이하는 경우가 많은 대표적인 길몽 소재입니다."],
["피","생명력과 감정의 강도를 뜻합니다. 피를 보면 건강과 휴식을 챙기라는 신호로 보기도 합니다."],
["머리카락","자존감과 이미지를 뜻합니다. 머리가 빠지는 꿈은 스트레스 반영인 경우가 많습니다."],
["신발","새로운 출발과 사회적 위치를 뜻합니다. 신발을 잃으면 방향 감각의 혼란을 상징합니다."],
["옷","사회적 이미지와 역할을 뜻합니다. 새 옷은 새 역할, 찢어진 옷은 체면 걱정을 상징합니다."],
["음식","욕구와 만족을 뜻합니다. 맛있게 먹으면 성취감, 상한 음식은 컨디션 관리를 상징합니다."],
["꽃","기쁨과 인연을 뜻합니다. 꽃이 피면 좋은 소식, 지면 아쉬운 마무리를 상징합니다."],
["나무","성장과 건강을 뜻합니다. 큰 나무는 든든한 기반, 마른 나무는 회복이 필요함을 상징합니다."],
["고양이","독립심과 직감을 뜻합니다. 고양이가 다가오면 새로운 인연으로 풀이하기도 합니다."],
["개","충성심과 가까운 관계를 뜻합니다. 개가 짖으면 주변 갈등을 상징할 수 있습니다."],
["새","소식과 자유를 뜻합니다. 새가 날아오르면 반가운 소식을 상징하는 경우가 많습니다."],
["물고기","재물과 풍요를 뜻합니다. 큰 물고기를 잡으면 좋은 기회를 상징합니다."],
["거울","자기 인식과 평가를 뜻합니다. 거울이 깨지면 이미지 변화에 대한 불안을 상징합니다."],
["열쇠","해결책과 기회를 뜻합니다. 열쇠를 찾으면 막힌 일이 풀리는 신호로 봅니다."],
["도둑","소중한 것을 잃을까 하는 불안을 뜻합니다. 실제로는 보안 점검의 계기로 삼으세요."]];
function searchDream(q){
  q=(q||"").trim(); if(!q) return[];
  return DREAMS.filter(([k])=>k.includes(q)||q.includes(k));
}

function solarTermDistanceDays(y,m,d,hour){
  // 다음/이전 절입(황경 315+30k)까지의 일수
  const base=new Date(Date.UTC(y,m-1,d,(hour||12)-9,0)).getTime();
  function sector(t){return Math.floor((((sunLongitude(new Date(t))-315)%360)+360)%360/30);}
  const cur=sector(base);
  let lo=base,hi=base+40*86400000;
  while(hi-lo>60000){const mid=(lo+hi)/2; if(sector(mid)===cur) lo=mid; else hi=mid;}
  const nextDays=(hi-base)/86400000;
  lo=base-40*86400000; hi=base;
  while(hi-lo>60000){const mid=(lo+hi)/2; if(sector(mid)===cur) hi=mid; else lo=mid;}
  const prevDays=(base-hi)/86400000;
  return{nextDays,prevDays};
}
function daeun(saju,y,m,d,hour,gender){
  if(!gender) return null;
  const yangYear=saju.year.stem%2===0;
  const forward=(yangYear&&gender==="male")||(!yangYear&&gender==="female");
  const dist=solarTermDistanceDays(y,m,d,hour);
  const startAge=Math.max(1,Math.round((forward?dist.nextDays:dist.prevDays)/3));
  const monthIdx=(()=>{for(let i=0;i<60;i++) if(i%10===saju.month.stem&&i%12===saju.month.branch) return i; return 0;})();
  const list=[];
  for(let i=1;i<=8;i++){
    const idx=((monthIdx+(forward?i:-i))%60+60)%60;
    list.push({age:startAge+(i-1)*10,pillar:pillar(idx%10,idx%12),god:tenGod(saju.day.stem,idx%10)});
  }
  return{forward,startAge,list};
}
function periodFortune(saju){
  const now=new Date();
  const cur=calcSaju(now.getFullYear(),now.getMonth()+1,now.getDate(),12);
  function one(label,p,seed){
    const god=tenGod(saju.day.stem,p.stem);
    const score=seededScore(seed+saju.day.name+p.name,55,95);
    return{label,pillar:p,god,score};
  }
  return{year:one("올해 운세",cur.year,"year"+now.getFullYear()),
         month:one("이번 달 운세",cur.month,"month"+now.getFullYear()+"-"+(now.getMonth()+1))};
}

/* ---------- UI ---------- */
function $(id){return document.getElementById(id);}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function todayStr(){const n=new Date();return n.getFullYear()+"-"+String(n.getMonth()+1).padStart(2,"0")+"-"+String(n.getDate()).padStart(2,"0");}
function pillarCard(label,p,dayStem){
  if(!p) return `<div class="pillar"><h3>${label}</h3><div class="hanja">?</div><div class="hangul">시간 모름</div><div class="ten">시주 제외</div></div>`;
  const stemTen=label==="일주"?"일간(나)":tenGod(dayStem,p.stem);
  const branchTen=tenGod(dayStem,BRANCH_MAIN_STEM[p.branch]);
  return `<div class="pillar"><h3>${label}</h3><div class="hanja">${p.hanja}</div><div class="hangul">${p.name} · ${ELEMENTS[stemElement(p.stem)]}${ELEMENTS[BRANCH_ELEMENT[p.branch]]}</div><div class="ten">${stemTen} / ${branchTen}</div></div>`;
}
function renderSaju(){
  const dateVal=$("birthDate").value; if(!dateVal) return;
  const [y,m,d]=dateVal.split("-").map(Number);
  const unknown=$("timeUnknown").checked;
  const hour=unknown?null:Number(($("birthTime").value||"12:00").split(":")[0]);
  const saju=calcSaju(y,m,d,hour);
  const counts=elementCounts(saju);
  const max=Math.max(...counts,1);
  const strong=ELEMENTS[counts.indexOf(Math.max(...counts))];
  const weakIdx=counts.indexOf(Math.min(...counts));
  const fortune=fortuneFor(saju,todayStr());
  const bars=ELEMENTS.map((e,i)=>`<div class="bar-row"><span>${e}(${ELEMENT_HANJA[i]})</span><span class="bar"><i style="width:${counts[i]/max*100}%"></i></span><span>${counts[i]}</span></div>`).join("");
  const cats=fortune.cats.map(c=>`<article class="mini"><h3>${c.label}</h3><div class="score">${c.score}점</div><p>${c.text}</p></article>`).join("");
  $("sajuResult").innerHTML=`
  <h3>${esc(dateVal)}${unknown?" (시간 모름)":" "+esc($("birthTime").value)} · ${ANIMALS[saju.year.branch]}띠</h3>
  <div class="pillars">${pillarCard("연주",saju.year,saju.day.stem)}${pillarCard("월주",saju.month,saju.day.stem)}${pillarCard("일주",saju.day,saju.day.stem)}${pillarCard("시주",saju.time,saju.day.stem)}</div>
  <p><b>일간 ${STEMS[saju.day.stem]}${ELEMENTS[stemElement(saju.day.stem)]}</b> — ${STEM_DESC[saju.day.stem]}</p>
  <h3>오행 분포</h3>${bars}
  <p class="muted">가장 많은 기운은 ${strong}, 상대적으로 적은 기운은 ${ELEMENTS[weakIdx]}입니다. 부족한 기운은 생활 습관과 환경으로 보완하면 균형이 좋아진다고 봅니다.</p>
  <h3>오늘의 운세 ${fortune.total}점</h3>
  <p>오늘 일진은 ${fortune.todayPillar.name}(${fortune.todayPillar.hanja})일, 내 일간 기준 십신은 ${fortune.god}입니다.</p>
  <div class="lucky"><span>행운의 숫자 ${fortune.luckyNumber}</span><span>행운의 색상 ${fortune.luckyColor}</span><span>행운의 방향 ${fortune.luckyDir}</span></div>
  <div class="grid">${cats}</div>
  ${(()=>{const pf=periodFortune(saju);const du=daeun(saju,y,m,d,hour,$("gender")?$("gender").value:"");
    return `<h3>올해·이번 달 흐름</h3><div class="grid">
    <article class="mini"><h3>${pf.year.label} · ${pf.year.pillar.name}년</h3><div class="score">${pf.year.score}점</div><p>세운 십신은 ${pf.year.god}입니다. 한 해의 큰 방향을 잡을 때 참고하세요.</p></article>
    <article class="mini"><h3>${pf.month.label} · ${pf.month.pillar.name}월</h3><div class="score">${pf.month.score}점</div><p>월운 십신은 ${pf.month.god}입니다. 이번 달 일정 조정에 참고하세요.</p></article></div>
    <h3>대운</h3>${du?`<p class="muted">${du.forward?"순행":"역행"} · ${du.startAge}세부터 10년마다 바뀝니다.</p><div class="grid">${du.list.map(x=>`<article class="mini"><h3>${x.age}세~</h3><div class="score">${x.pillar.name}</div><p>${x.pillar.hanja} · ${x.god}</p></article>`).join("")}</div>`:`<p class="muted">성별을 선택하면 대운 흐름도 계산해드립니다.</p>`}`;})()}
  <p style="margin-top:14px"><button class="btn" type="button" id="shareBtn">결과 공유하기</button></p>`;
  $("shareBtn").addEventListener("click",async()=>{
    const text=`내 사주팔자: ${saju.year.name}년 ${saju.month.name}월 ${saju.day.name}일${saju.time?" "+saju.time.name+"시":""} · 오늘 운세 ${fortune.total}점 (사주레이더)`;
    try{
      if(navigator.share){await navigator.share({title:"사주레이더",text,url:location.href});}
      else{await navigator.clipboard.writeText(text+" "+location.href);$("shareBtn").textContent="복사됐어요";}
    }catch(e){/* 사용자가 취소한 경우 */}
  });
}
function renderToday(){
  const t=todayStr(); const [y,m,d]=t.split("-").map(Number);
  const idx=dayIndex(y,m,d); const tp=pillar(idx%10,idx%12);
  if($("todayLine")) $("todayLine").textContent=`오늘 ${t} · ${tp.name}(${tp.hanja})일`;
  if($("todayFortune")){
    const el=ELEMENTS[stemElement(tp.stem)];
    $("todayFortune").innerHTML=`<p>오늘 일진은 <b>${tp.name}(${tp.hanja})일</b>로, ${el}의 기운이 앞에 서는 날입니다.</p>
    <p class="muted">내 사주를 입력하면 일간 기준으로 오늘의 연애·재물·직업·건강 운세 점수와 행운의 숫자·색상·방향을 계산해드립니다. 매일 자정에 일진이 바뀌어 내용도 새로워집니다.</p>
    <p><a class="btn primary" href="#sajuCard">내 오늘 운세 보기</a></p>`;
  }
  if($("zodiacGrid")){
    $("zodiacGrid").innerHTML=BRANCHES.map((b,i)=>{
      const rel=branchRelation(i,tp.branch);
      const score=Math.max(35,Math.min(98,70+rel.score+seededScore(t+"zodiac"+i,-8,8)));
      const text=rel.score>=12?"귀인의 도움이나 좋은 소식이 기대되는 날입니다.":rel.score<0?"일정과 문서 점검에 여유를 두는 편이 좋습니다.":"평소 리듬을 지키면 무난하게 흘러가는 날입니다.";
      return `<article class="mini"><h3>${ANIMALS[i]}띠 (${b})</h3><div class="score">${score}점</div><p>${text}</p><p class="muted small">오늘 일진과의 관계: ${rel.label}</p></article>`;
    }).join("");
  }
}
function renderCompat(){
  const a=$("compatA").value,b=$("compatB").value; if(!a||!b) return;
  const pa=a.split("-").map(Number), pb=b.split("-").map(Number);
  const sa=calcSaju(pa[0],pa[1],pa[2],12), sb=calcSaju(pb[0],pb[1],pb[2],12);
  const r=compatibility(sa,sb);
  $("compatResult").innerHTML=`<h3>궁합 ${r.score}점</h3><p><b>${r.verdict}</b></p>
  <p>${ANIMALS[sa.year.branch]}띠 ${sa.day.name}일주 × ${ANIMALS[sb.year.branch]}띠 ${sb.day.name}일주</p>
  <ul>${r.notes.map(n=>`<li>${n}</li>`).join("")}</ul>
  <p class="muted">태어난 시간까지 넣은 정밀 궁합과 시기별 흐름은 심화 풀이(준비 중)에서 다룰 예정입니다.</p>`;
}
function renderDream(q){
  const found=searchDream(q);
  $("dreamResult").innerHTML=found.length
    ?found.map(([k,v])=>`<article class="mini" style="margin-top:10px"><h3>${esc(k)} 꿈</h3><p>${v}</p></article>`).join("")
    :`<p class="muted">‘${esc(q)}’에 대한 풀이가 아직 없습니다. 아래 키워드 중에서 골라보세요.</p>`;
}
function init(){
  const saved=localStorage.getItem("sajuRadar.theme");
  if(saved) document.documentElement.dataset.theme=saved;
  else if(window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches) document.documentElement.dataset.theme="dark";
  const themeBtn=$("themeBtn");
  if(themeBtn) themeBtn.addEventListener("click",()=>{
    const next=document.documentElement.dataset.theme==="dark"?"light":"dark";
    document.documentElement.dataset.theme=next; localStorage.setItem("sajuRadar.theme",next);
  });
  renderToday();
  const form=$("sajuForm");
  if(form) form.addEventListener("submit",e=>{e.preventDefault();renderSaju();});
  const cf=$("compatForm");
  if(cf) cf.addEventListener("submit",e=>{e.preventDefault();renderCompat();});
  const dq=$("dreamQ");
  if(dq){
    $("dreamChips").innerHTML=DREAMS.slice(0,18).map(([k])=>`<button type="button" class="chip" data-dream="${k}">${k}</button>`).join("");
    document.querySelectorAll("[data-dream]").forEach(btn=>btn.addEventListener("click",()=>{dq.value=btn.dataset.dream;renderDream(btn.dataset.dream);}));
    dq.addEventListener("input",()=>renderDream(dq.value));
  }
  document.querySelectorAll("[data-soon]").forEach(btn=>btn.addEventListener("click",()=>{btn.textContent="준비 중이에요";}));
}
if(typeof document!=="undefined") document.addEventListener("DOMContentLoaded",init);
if(typeof module!=="undefined"&&module.exports){
  module.exports={calcSaju,tenGod,elementCounts,fortuneFor,compatibility,searchDream,DREAMS,sunLongitude,dayIndex,daeun,periodFortune,solarTermDistanceDays};
}
