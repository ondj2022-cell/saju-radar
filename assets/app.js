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

/* ---------- 심화 풀이 (전부 무료, 브라우저 안에서만 계산) ---------- */
const GOD_GROUP={비견:"비겁",겁재:"비겁",식신:"식상",상관:"식상",편재:"재성",정재:"재성",편관:"관성",정관:"관성",편인:"인성",정인:"인성"};
const GOD_INFO={
 비견:{theme:"자립과 동료",summary:"내 기준을 세우고 비슷한 사람들과 힘을 합치는 기운이 강해집니다.",good:"독립적인 결정, 동료와의 협업, 체력 관리에 힘이 붙습니다.",caution:"고집이 세지거나 경쟁심 때문에 지출이 늘 수 있으니 비교 소비를 조심하세요."},
 겁재:{theme:"경쟁과 승부",summary:"승부욕과 추진력이 커지지만 돈과 관계에서 부딪힘이 생기기 쉬운 기운입니다.",good:"과감한 도전과 협상에서는 밀리지 않는 힘이 됩니다.",caution:"동업·보증·공동 지출은 조건을 문서로 남기고, 충동적인 베팅은 피하세요."},
 식신:{theme:"표현과 여유",summary:"먹고 즐기고 표현하는 기운이 살아나 생활의 만족도가 오르기 쉬운 흐름입니다.",good:"콘텐츠·요리·취미처럼 결과물이 눈에 보이는 일에서 성과가 나옵니다.",caution:"편안함에 젖어 마감이 밀릴 수 있으니 작은 루틴을 유지하세요."},
 상관:{theme:"재능과 변화",summary:"기존 틀을 깨고 내 방식을 드러내고 싶은 욕구가 강해지는 기운입니다.",good:"기획·발표·창작처럼 개성이 무기인 자리에서 돋보입니다.",caution:"말이 앞서 구설이 생길 수 있으니 중요한 말은 한 번 적어 보고 전하세요."},
 편재:{theme:"기회와 확장",summary:"돈의 흐름이 커지고 새로운 수입 기회가 눈에 들어오기 쉬운 기운입니다.",good:"부업·거래·투자 공부처럼 판을 넓히는 시도가 어울립니다.",caution:"들어오는 만큼 나가기도 쉬우니 수익의 일부는 먼저 떼어 두세요."},
 정재:{theme:"안정과 축적",summary:"꾸준히 모으고 지키는 힘이 강해져 살림과 자산이 정돈되는 흐름입니다.",good:"저축·계약·장기 계획처럼 차곡차곡 쌓는 일에 유리합니다.",caution:"아끼는 데만 집중하면 필요한 투자와 즐거움을 놓칠 수 있습니다."},
 편관:{theme:"책임과 압박",summary:"책임이 무거워지고 평가받는 자리가 늘어나는, 단련의 기운입니다.",good:"어려운 과제를 맡으면 실력과 신뢰가 함께 오릅니다.",caution:"과로와 스트레스 관리가 핵심입니다. 무리한 일정은 미리 조정하세요."},
 정관:{theme:"신뢰와 자리",summary:"규칙과 약속을 지키는 모습이 인정받아 자리가 안정되는 흐름입니다.",good:"승진·합격·계약처럼 공식적인 인정과 인연이 따르기 쉽습니다.",caution:"체면 때문에 속마음을 숨기면 피로가 쌓이니 쉴 곳을 마련하세요."},
 편인:{theme:"탐구와 전환",summary:"남다른 관점으로 파고드는 힘이 강해져 방향 전환의 실마리가 보이는 기운입니다.",good:"자격·기술·전문 분야 공부에서 깊이가 생깁니다.",caution:"생각이 많아 실행이 늦어질 수 있으니 마감일을 먼저 정하세요."},
 정인:{theme:"배움과 귀인",summary:"배우고 도움받는 기운이 강해져 문서·자격·어른의 조언이 힘이 됩니다.",good:"공부·시험·멘토와의 만남에서 좋은 결과가 기대됩니다.",caution:"의존이 길어지면 결정이 늦어지니 마지막 선택은 스스로 하세요."}};
const GROUP_INFO={
 비겁:{label:"비겁(비견·겁재)",trait:"자립심과 추진력",jobs:"프리랜서, 창업, 영업, 스포츠·체력 기반 직종처럼 내 힘으로 판을 여는 일"},
 식상:{label:"식상(식신·상관)",trait:"표현력과 아이디어",jobs:"콘텐츠 제작, 디자인, 요리·서비스, 강연·교육처럼 표현이 결과물이 되는 일"},
 재성:{label:"재성(편재·정재)",trait:"현실 감각과 관리 능력",jobs:"유통·판매, 재무·회계, 부동산, 운영 관리처럼 돈과 자원의 흐름을 다루는 일"},
 관성:{label:"관성(편관·정관)",trait:"책임감과 조직 적응력",jobs:"공직·대기업, 법무·행정, 의료·안전 분야처럼 규칙과 신뢰가 중요한 일"},
 인성:{label:"인성(편인·정인)",trait:"학습력과 분석력",jobs:"연구, 교육, 자격 전문직, 기획·전략처럼 지식이 자산이 되는 일"}};
function clampScore(v){return Math.max(40,Math.min(96,Math.round(v)));}
function tenGodCounts(saju){
  const counts={비겁:0,식상:0,재성:0,관성:0,인성:0}; const detail={};
  [saju.year,saju.month,saju.time].filter(Boolean).forEach(p=>{
    const g=tenGod(saju.day.stem,p.stem); counts[GOD_GROUP[g]]++; detail[g]=(detail[g]||0)+1;});
  [saju.year,saju.month,saju.day,saju.time].filter(Boolean).forEach(p=>{
    const g=tenGod(saju.day.stem,BRANCH_MAIN_STEM[p.branch]); counts[GOD_GROUP[g]]++; detail[g]=(detail[g]||0)+1;});
  return{counts,detail};
}
function yearPillarOf(effYear){const idx=(((effYear-1984)%60)+60)%60;return pillar(idx%10,idx%12);}
function monthPillarsOf(effYear){
  const yp=yearPillarOf(effYear); const start=((yp.stem%5)*2+2)%10;
  const terms=["입춘","경칩","청명","입하","망종","소서","입추","백로","한로","입동","대설","소한"];
  const approx=["2월 초","3월 초","4월 초","5월 초","6월 초","7월 초","8월 초","9월 초","10월 초","11월 초","12월 초","1월 초"];
  return terms.map((t,i)=>{const branch=(2+i)%12;return{order:i,term:t,approx:approx[i],pillar:pillar((start+i)%10,branch)};});
}
function effectiveYearOf(date){
  const p=calcSaju(date.getFullYear(),date.getMonth()+1,date.getDate(),12);
  // calcSaju 연주에서 역산: 갑자=1984 기준, 현재 날짜와 가장 가까운 해당 연도
  let y=date.getFullYear();
  if(yearPillarOf(y).name!==p.year.name) y-=1;
  return y;
}
const DOHWA_OF={8:9,0:9,4:9,2:3,6:3,10:3,5:6,9:6,1:6,11:0,3:0,7:0}; // 신자진→유 인오술→묘 사유축→오 해묘미→자
function dohwaInfo(saju){
  const targets=new Set([DOHWA_OF[saju.year.branch],DOHWA_OF[saju.day.branch]]);
  const where=[["연지",saju.year],["월지",saju.month],["일지",saju.day],["시지",saju.time]].filter(([,p])=>p&&targets.has(p.branch)).map(([l])=>l);
  return{targets:[...targets],where,has:where.length>0};
}
function timingYears(saju,fromYear,span,predicate){
  const out=[];
  for(let y=fromYear;y<fromYear+span;y++){
    const p=yearPillarOf(y);
    const stemGod=tenGod(saju.day.stem,p.stem);
    const branchGod=tenGod(saju.day.stem,BRANCH_MAIN_STEM[p.branch]);
    const rel=branchRelation(p.branch,saju.day.branch);
    const hit=predicate({year:y,pillar:p,stemGod,branchGod,rel});
    if(hit) out.push({year:y,pillar:p,stemGod,branchGod,rel:rel.label,reason:hit});
  }
  return out;
}
function deepFortune(saju,birth,gender,now){
  now=now||new Date();
  const effYear=effectiveYearOf(now);
  const saeun=yearPillarOf(effYear);
  const saeunGod=tenGod(saju.day.stem,saeun.stem);
  const saeunBranchGod=tenGod(saju.day.stem,BRANCH_MAIN_STEM[saeun.branch]);
  const {counts,detail}=tenGodCounts(saju);
  const elements=elementCounts(saju);
  const weakEl=elements.indexOf(Math.min(...elements));
  const strongEl=elements.indexOf(Math.max(...elements));
  const godBase={비견:68,겁재:60,식신:84,상관:70,편재:82,정재:80,편관:62,정관:78,편인:72,정인:82};
  const months=monthPillarsOf(effYear).map(mp=>{
    const god=tenGod(saju.day.stem,mp.pillar.stem);
    const rel=branchRelation(mp.pillar.branch,saju.day.branch);
    let score=godBase[god]+rel.score;
    if(BRANCH_ELEMENT[mp.pillar.branch]===weakEl) score+=5;
    if(BRANCH_ELEMENT[mp.pillar.branch]===strongEl) score-=3;
    const info=GOD_INFO[god];
    return{term:mp.term,approx:mp.approx,pillar:mp.pillar,god,rel:rel.label,score:clampScore(score),
      theme:info.theme,text:info.summary+" "+(rel.score>=12?"내 일지와 합이 되어 사람과의 흐름이 부드럽게 이어지는 달입니다.":rel.score<0?"내 일지와 부딪히는 달이라 일정과 감정에 여유를 두는 편이 좋습니다.":"큰 충돌 없이 내 페이스를 지키기 좋은 달입니다."),
      focus:info.good,caution:info.caution};
  });
  const bestMonth=months.reduce((a,b)=>b.score>a.score?b:a,months[0]);
  const lowMonth=months.reduce((a,b)=>b.score<a.score?b:a,months[0]);
  const groupScore=g=>counts[g];
  const fieldDefs=[
   {key:"love",label:"연애",base:62+groupScore("재성")*3+groupScore("관성")*3+(dohwaInfo(saju).has?6:0),
    text:()=>`올해 세운은 ${saeun.name}년으로, 내 일간 기준 ${saeunGod}의 기운이 들어옵니다. ${GOD_INFO[saeunGod].summary} 관계에서는 ${branchRelation(saeun.branch,saju.day.branch).score>=12?"올해 지지가 내 배우자궁(일지)과 합을 이루어 마음이 오가기 쉬운 해입니다.":branchRelation(saeun.branch,saju.day.branch).score<0?"올해 지지가 배우자궁과 부딪혀 서운함이 쌓이기 쉬우니, 작은 약속부터 지키는 태도가 중요합니다.":"큰 기복 없이 서로의 일상을 나누며 정이 깊어지기 좋은 해입니다."}`,
    tips:["먼저 안부를 건네는 작은 행동이 흐름을 엽니다.","상대의 속도를 존중하고 결론을 서두르지 마세요."]},
   {key:"money",label:"재물",base:60+groupScore("재성")*4+groupScore("식상")*2-groupScore("비겁")*2+(GOD_GROUP[saeunGod]==="재성"?10:0),
    text:()=>`사주 안 재성은 ${counts.재성}개, 재물을 만들어내는 식상은 ${counts.식상}개로 잡힙니다. ${counts.재성>=2?"돈을 다루는 감각이 타고난 편이라 기회 포착이 빠릅니다.":counts.재성===1?"돈의 통로가 분명한 편이라 한 가지 수입원을 깊게 파는 전략이 맞습니다.":"재성이 약한 편이라 수입보다 지출 구조를 먼저 잡는 것이 재물을 키우는 길입니다."} 올해는 ${GOD_INFO[saeunGod].theme}의 흐름이니 ${GOD_INFO[saeunGod].caution}`,
    tips:["수입이 생기면 일부를 먼저 떼어 저축으로 분리하세요.","큰 계약과 투자는 조건을 문서로 확인한 뒤 결정하세요."]},
   {key:"work",label:"직업",base:60+groupScore("관성")*4+groupScore("인성")*3+(GOD_GROUP[saeunGod]==="관성"?10:GOD_GROUP[saeunGod]==="인성"?7:0),
    text:()=>`관성은 ${counts.관성}개, 인성은 ${counts.인성}개입니다. ${counts.관성>=2?"조직 안에서 책임을 맡을수록 인정받는 구조입니다.":counts.인성>=2?"배우고 자격을 갖추는 만큼 자리가 넓어지는 구조입니다.":"틀에 갇히기보다 내 재능을 드러내는 자리에서 성과가 나기 쉬운 구조입니다."} 올해 세운 ${saeunGod}의 기운은 ${GOD_INFO[saeunGod].good}`,
    tips:["올해 맡은 일은 기록으로 남겨 평가 자료로 쓰세요.","배움에 투자한 시간은 내년 자리로 이어집니다."]},
   {key:"health",label:"건강",base:66+(elements[weakEl]===0?-4:3)+(GOD_GROUP[saeunGod]==="관성"?-5:4),
    text:()=>`오행 중 ${ELEMENTS[weakEl]}(${ELEMENT_HANJA[weakEl]}) 기운이 상대적으로 적고 ${ELEMENTS[strongEl]} 기운이 많습니다. 부족한 기운과 연결된 생활 습관을 챙기면 균형이 좋아진다고 봅니다. 올해는 ${GOD_INFO[saeunGod].theme}의 해라 ${GOD_GROUP[saeunGod]==="관성"?"책임이 늘어 피로가 쌓이기 쉬우니 수면 시간을 먼저 확보하세요.":"활동량을 조금씩 늘리면 컨디션 흐름이 좋아지기 쉽습니다."} 몸에 이상이 느껴지면 운세보다 진료를 먼저 받으세요.`,
    tips:["수면과 식사 시간을 일정하게 유지하세요.","무리한 일정이 이어지면 휴식을 일정에 먼저 넣으세요."]}];
  const fields=fieldDefs.map(f=>({key:f.key,label:f.label,score:clampScore(f.base+(godBase[saeunGod]-70)/2),text:f.text(),tips:f.tips}));
  // 연애 심화
  const dh=dohwaInfo(saju);
  const spouseGod=tenGod(saju.day.stem,BRANCH_MAIN_STEM[saju.day.branch]);
  const spouseText={비겁:"배우자궁에 비겁이 앉아 친구처럼 편한 상대, 혹은 나와 닮은 사람에게 끌리기 쉽습니다. 자존심 대결만 피하면 오래 가는 조합입니다.",
    식상:"배우자궁에 식상이 앉아 표현이 풍부하고 함께 놀 때 즐거운 상대와 인연이 닿기 쉽습니다. 말로 마음을 자주 전할수록 관계가 단단해집니다.",
    재성:"배우자궁에 재성이 앉아 현실적이고 살림 감각이 있는 상대에게 끌리기 쉽습니다. 돈과 생활 방식을 솔직하게 나누는 것이 관계의 열쇠입니다.",
    관성:"배우자궁에 관성이 앉아 책임감 있고 반듯한 상대에게 끌리기 쉽습니다. 서로의 규칙과 약속을 존중할 때 안정감이 커집니다.",
    인성:"배우자궁에 인성이 앉아 따뜻하게 챙겨주는 상대, 배울 점이 있는 사람과 인연이 닿기 쉽습니다. 받기만 하지 않고 표현으로 돌려주는 균형이 중요합니다."}[GOD_GROUP[spouseGod]];
  const loveGroups=gender==="male"?["재성"]:gender==="female"?["관성"]:["재성","관성"];
  const loveTiming=timingYears(saju,effYear,5,t=>{
    if(loveGroups.includes(GOD_GROUP[t.stemGod])) return `세운 천간이 ${t.stemGod}이라 인연의 기운이 앞에 서는 해입니다.`;
    if(t.rel.score>=12) return "세운 지지가 배우자궁과 합을 이루어 관계가 가까워지기 쉬운 해입니다.";
    if(dh.targets.includes(t.pillar.branch)) return "도화의 지지가 들어오는 해라 이성에게 눈에 띄기 쉬운 흐름입니다.";
    return null;}).slice(0,3);
  const saeunRel=branchRelation(saeun.branch,saju.day.branch);
  const reunionScore=clampScore(58+(saeunRel.score>=12?16:saeunRel.score<0?-8:4)+(dh.has?6:0)+(counts.식상>=2?5:0));
  const reunion={score:reunionScore,
    text:`올해 세운 지지와 배우자궁의 관계는 ${saeunRel.label}입니다. ${saeunRel.score>=12?"연락의 문이 비교적 열려 있는 흐름이라, 가벼운 안부로 시작하면 대화가 이어질 수 있습니다.":saeunRel.score<0?"지금은 감정이 부딪히기 쉬운 흐름이라, 서두른 연락보다 시간을 두고 마음을 정리한 뒤 접근하는 편이 낫습니다.":"흐름이 크게 막히지도 열리지도 않은 상태라, 연락의 내용과 타이밍이 결과를 좌우합니다."} ${dh.has?"사주에 도화가 있어 상대의 기억에 남는 매력이 있는 편입니다.":""} 다만 재회는 운세만으로 정해지지 않습니다. 상대의 현재 상황과 의사를 존중하고, 같은 이유로 헤어지지 않을 변화가 준비됐을 때 연락하는 것이 가장 중요합니다.`};
  // 재물 심화
  const moneyTiming=timingYears(saju,effYear,6,t=>{
    if(GOD_GROUP[t.stemGod]==="재성") return `세운이 ${t.stemGod}이라 수입 기회가 커지는 해입니다.`;
    if(t.stemGod==="식신") return "식신이 들어와 내 재능이 수입으로 이어지기 쉬운 해입니다.";
    if(GOD_GROUP[t.branchGod]==="재성") return `세운 지지 속 재성이 움직여 돈의 흐름이 활발해지는 해입니다.`;
    return null;}).slice(0,3);
  const moneyDeep={counts:{재성:counts.재성,식상:counts.식상,비겁:counts.비겁},
    text:`재성 ${counts.재성}개 · 식상 ${counts.식상}개 · 비겁 ${counts.비겁}개로 봅니다. ${counts.식상>=2&&counts.재성>=1?"식상이 재성을 생해주는 구조라, 내 기술과 표현이 곧 수입으로 연결되기 쉽습니다.":counts.재성>=2?"재성이 강해 돈의 흐름을 읽는 감각이 좋지만, 그만큼 지출 통로도 많으니 자동 저축으로 먼저 분리하세요.":counts.비겁>=3?"비겁이 강해 사람 때문에 돈이 새기 쉬운 구조입니다. 동업과 보증, 빌려주는 돈은 특히 신중하세요.":"재물의 통로가 단순한 편이라 한 가지 수입원을 꾸준히 키우는 방식이 잘 맞습니다."}`,
    timing:moneyTiming};
  // 직업 심화
  const sortedGroups=Object.keys(counts).sort((a,b)=>counts[b]-counts[a]);
  const topGroup=sortedGroups[0];
  const workDeep={counts:{관성:counts.관성,인성:counts.인성},topGroup,
    text:`가장 강한 십신 무리는 ${GROUP_INFO[topGroup].label}(${counts[topGroup]}개)로, ${GROUP_INFO[topGroup].trait}이 무기입니다. 관성 ${counts.관성}개 · 인성 ${counts.인성}개 기준으로 보면 ${counts.관성>=2?"조직과 규칙 안에서 신뢰를 쌓아 올라가는 길이 잘 맞고,":counts.관성===0?"상사의 틀보다 자율성이 보장되는 환경에서 실력이 나오고,":"조직 생활도 가능하지만 내 영역이 분명할 때 더 빛나고,"} ${counts.인성>=2?"자격·학위·전문 지식이 커리어의 지렛대가 됩니다.":counts.인성===0?"이론보다 현장 경험으로 배우는 속도가 빠릅니다.":"필요한 공부를 골라 채우면 승진과 이직의 문이 넓어집니다."}`,
    jobs:GROUP_INFO[topGroup].jobs,
    secondJobs:counts[sortedGroups[1]]>0?GROUP_INFO[sortedGroups[1]].jobs:null};
  // 대운 상세
  let daeunDetail=null;
  if(birth&&gender){
    const du=daeun(saju,birth.y,birth.m,birth.d,birth.hour,gender);
    if(du) daeunDetail={forward:du.forward,startAge:du.startAge,list:du.list.map(x=>{
      const info=GOD_INFO[x.god]; const rel=branchRelation(x.pillar.branch,saju.day.branch);
      return{age:x.age,endAge:x.age+9,pillar:x.pillar,god:x.god,theme:info.theme,rel:rel.label,
        score:clampScore(godBase[x.god]+rel.score),
        text:`${x.god} 대운으로 ${info.theme}의 10년입니다. ${info.summary}`,
        good:info.good,caution:info.caution};})};
  }
  return{effYear,saeun,saeunGod,saeunBranchGod,saeunInfo:GOD_INFO[saeunGod],months,bestMonth,lowMonth,fields,
    counts,detail,weakEl,strongEl,
    love:{dohwa:dh,spouseGod,spouseBranch:saju.day.branch,spouseText,timing:loveTiming,reunion},
    money:moneyDeep,work:workDeep,daeunDetail};
}


/* 음력(한국 단기력) -> 양력 변환. 브라우저 내장 달력(Intl dangi) 사용, 서버 전송 없음 */
let _dangiFmt=null;
function lunarToSolar(y,m,d,leap){
  try{
    if(!_dangiFmt) _dangiFmt=new Intl.DateTimeFormat("ko-KR-u-ca-dangi",{year:"numeric",month:"numeric",day:"numeric"});
    const start=new Date(y,0,1);
    for(let i=0;i<430;i++){
      const dt=new Date(start.getTime()+i*86400000);
      const parts={}; _dangiFmt.formatToParts(dt).forEach(p=>{parts[p.type]=p.value;});
      const ly=Number(parts.relatedYear||parts.year);
      const raw=String(parts.month||"");
      const isLeap=raw.indexOf("윤")===0;
      const lm=Number(raw.replace("윤",""));
      if(ly===y&&lm===m&&Number(parts.day)===d&&isLeap===!!leap){
        return{y:dt.getFullYear(),m:dt.getMonth()+1,d:dt.getDate()};
      }
    }
  }catch(e){/* 미지원 브라우저 */}
  return null;
}
/* 오늘 일진 십신별 구체 행동 제안 (독자 작성) */
const GOD_ACTION={
 비견:{do:"동료·친구와 의견을 나누고 공동 작업을 시작하기 좋은 날입니다.",avoid:"자존심 싸움으로 번질 말은 한 번 접어두세요."},
 겁재:{do:"경쟁이 있는 일은 규칙과 몫을 먼저 문서로 정해두세요.",avoid:"충동적인 지출과 보증, 남의 부탁을 덥석 받는 일은 피하세요."},
 식신:{do:"맛있는 식사와 취미처럼 몸이 즐거운 일에 시간을 쓰면 흐름이 살아납니다.",avoid:"과식과 늦은 야식은 컨디션을 떨어뜨릴 수 있습니다."},
 상관:{do:"아이디어를 글로 정리해 발표·제안하면 주목받기 좋은 날입니다.",avoid:"윗사람과의 말다툼은 이겨도 남는 게 적습니다."},
 편재:{do:"미뤄둔 정산, 중고 거래, 부수입 기회를 챙겨보기 좋은 날입니다.",avoid:"한 번에 크게 거는 투자 결정은 오늘 확정하지 마세요."},
 정재:{do:"가계부와 고정지출을 점검하고 저축 자동이체를 확인하세요.",avoid:"계획에 없는 할부 구매는 다음 달로 미루세요."},
 편관:{do:"미뤄둔 어려운 일을 정면으로 처리하면 의외로 빨리 끝납니다.",avoid:"과로와 무리한 운동은 몸에 무리가 갈 수 있습니다."},
 정관:{do:"공식 문서, 신청, 면접처럼 절차가 있는 일을 진행하기 좋습니다.",avoid:"규칙을 건너뛰는 지름길은 나중에 발목을 잡을 수 있습니다."},
 편인:{do:"혼자 공부하거나 자료를 파고들면 깊이 있는 성과가 나옵니다.",avoid:"생각만 길어져 실행이 늦어지지 않게 마감 시간을 정하세요."},
 정인:{do:"어른·선배의 조언을 구하고 자격·공부 계획을 세우기 좋은 날입니다.",avoid:"남의 말에 기대어 내 결정을 미루지는 마세요."}};
const ELEMENT_TRAIT=["성장·추진","열정·표현","안정·신뢰","결단·정리","지혜·유연"];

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
function timingList(items,emptyText){
  if(!items.length) return `<p class="muted">${emptyText}</p>`;
  return `<ul>${items.map(t=>`<li><b>${t.year}년 ${t.pillar.name}(${t.pillar.hanja})</b> — ${t.reason}</li>`).join("")}</ul>`;
}
function renderDeep(saju,birth,gender){
  const box=$("deepResult"); if(!box) return;
  const d=deepFortune(saju,birth,gender);
  const monthCards=d.months.map(mo=>`<article class="mini"><h3>${mo.term}월운 · ${mo.pillar.name}</h3><div class="score">${mo.score}점</div><p class="muted small">${mo.approx} 무렵부터 · 십신 ${mo.god} · ${mo.theme}</p><p>${mo.text}</p><p><b>힘쓰면 좋은 일</b> ${mo.focus}</p><p class="muted"><b>조심할 점</b> ${mo.caution}</p></article>`).join("");
  const fieldCards=d.fields.map(f=>`<article class="mini"><h3>${f.label}운 심화</h3><div class="score">${f.score}점</div><p>${f.text}</p><ul>${f.tips.map(t=>`<li>${t}</li>`).join("")}</ul></article>`).join("");
  const dh=d.love.dohwa;
  box.innerHTML=`
  <p class="deep-free">전부 무료입니다. 잠금도 결제도 없이, 입력한 생년월일로 이 브라우저 안에서 바로 계산했습니다.</p>
  <h3>${d.effYear}년 신년운세 · ${d.saeun.name}(${d.saeun.hanja})년</h3>
  <p>올해 세운의 십신은 <b>${d.saeunGod}</b>(${d.saeunInfo.theme}), 지지 속 기운은 ${d.saeunBranchGod}입니다. ${d.saeunInfo.summary} ${d.saeunInfo.good} 다만 ${d.saeunInfo.caution}</p>
  <p class="muted">연운은 입춘을 기준으로 바뀌므로, 1월~입춘 전에는 전해 세운으로 풀이합니다. 가장 흐름이 좋은 달은 <b>${d.bestMonth.term}월운(${d.bestMonth.pillar.name}, ${d.bestMonth.score}점)</b>, 여유를 둘 달은 <b>${d.lowMonth.term}월운(${d.lowMonth.pillar.name}, ${d.lowMonth.score}점)</b>입니다.</p>
  <h3>월별 흐름 12개월</h3><div class="grid deep-months">${monthCards}</div>
  <h3>분야별 상세 풀이</h3><div class="grid">${fieldCards}</div>
  <h3>연애운 심화 · 도화와 배우자궁</h3>
  <p><b>도화</b> — ${dh.has?`사주의 ${dh.where.join("·")}에 도화(${dh.targets.map(b=>BRANCHES[b]).join("·")})가 있어 이성에게 눈에 띄고 인연이 닿기 쉬운 편입니다. 매력이 강할수록 관계의 경계와 약속을 분명히 하면 좋은 인연이 오래 갑니다.`:`사주 안에 도화가 드러나 있지 않아, 화려한 첫인상보다 함께 시간을 보내며 정이 쌓이는 인연이 잘 맞습니다. 도화가 없다고 연애운이 약한 것은 아니며, 아래 연애 시기 흐름을 함께 보세요.`}</p>
  <p><b>배우자궁(일지 ${BRANCHES[d.love.spouseBranch]})</b> — 십신은 ${d.love.spouseGod}입니다. ${d.love.spouseText}</p>
  <h4>연애 시기 흐름 (앞으로 5년)</h4>
  ${timingList(d.love.timing,"앞으로 5년 안에 인연 기운이 특별히 강하게 잡히는 해는 없습니다. 일상 속 만남을 꾸준히 넓히는 쪽이 좋습니다.")}
  <h4>재회운</h4><div class="score">${d.love.reunion.score}점</div><p>${d.love.reunion.text}</p>
  <h3>재물운 심화 · 돈이 들어오는 시기</h3>
  <p>${d.money.text}</p>
  <h4>돈 흐름이 활발해지는 해 (앞으로 6년)</h4>
  ${timingList(d.money.timing,"앞으로 6년 안에 재성 기운이 강하게 들어오는 해는 잡히지 않습니다. 지출 구조를 다듬고 수입원을 하나씩 늘리는 준비 기간으로 쓰세요.")}
  <p class="muted">재물 풀이는 흐름을 읽는 참고용입니다. 투자와 대출 같은 결정은 실제 재무 상태와 전문가 조언을 근거로 하세요.</p>
  <h3>직업운 심화 · 맞는 직업군</h3>
  <p>${d.work.text}</p>
  <p><b>잘 맞는 직업군</b> — ${d.work.jobs}${d.work.secondJobs?`<br><b>함께 살리면 좋은 방향</b> — ${d.work.secondJobs}`:""}</p>
  <h3>대운 상세 풀이</h3>
  ${d.daeunDetail?`<p class="muted">${d.daeunDetail.forward?"순행":"역행"} 대운 · ${d.daeunDetail.startAge}세부터 10년마다 바뀝니다. 각 대운의 십신과 오행 흐름으로 풀었습니다.</p>
  <div class="grid">${d.daeunDetail.list.map(x=>`<article class="mini"><h3>${x.age}~${x.endAge}세 · ${x.pillar.name} 대운</h3><div class="score">${x.score}점</div><p class="muted small">${x.pillar.hanja} · ${x.god} · ${x.theme} · 일지와의 관계 ${x.rel}</p><p>${x.text}</p><p><b>힘쓰면 좋은 일</b> ${x.good}</p><p class="muted"><b>조심할 점</b> ${x.caution}</p></article>`).join("")}</div>`
  :`<p class="muted">성별을 선택하고 다시 사주를 보면 대운별 상세 풀이까지 계산해드립니다. 대운 방향(순행·역행)이 성별과 연간의 음양으로 정해지기 때문입니다.</p><p><a class="btn" href="#sajuCard">성별 선택하러 가기</a></p>`}
  <p class="muted" style="margin-top:16px">심화 풀이는 전통 명리 이론을 바탕으로 한 참고용 콘텐츠입니다. 연애·재물·직업·건강의 중요한 결정은 본인의 판단과 현실의 정보, 필요한 경우 전문가 상담을 근거로 하세요.</p>`;
}
let lastResult=null;
function renderSaju(){
  const dateVal=$("birthDate").value; if(!dateVal) return;
  let [y,m,d]=dateVal.split("-").map(Number);
  const cal=$("calendar")?$("calendar").value:"solar";
  const leap=$("leapMonth")?$("leapMonth").checked:false;
  let solarNote="";
  if(cal==="lunar"){
    const conv=lunarToSolar(y,m,d,leap);
    if(!conv){$("sajuResult").innerHTML=`<p class="muted">음력 ${y}년 ${leap?"윤":""}${m}월 ${d}일을 양력으로 바꾸지 못했습니다. 날짜와 윤달 여부를 확인해주세요. 이 브라우저가 음력 변환을 지원하지 않을 수도 있습니다.</p>`;return;}
    solarNote=` (음력 ${y}.${leap?"윤":""}${m}.${d} → 양력 ${conv.y}.${conv.m}.${conv.d})`;
    y=conv.y;m=conv.m;d=conv.d;
  }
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
  const bestCat=[...fortune.cats].sort((a,b)=>b.score-a.score)[0];
  const action=GOD_ACTION[fortune.god]||{do:"",avoid:""};
  const keyword=`${STEMS[saju.day.stem]}${ELEMENTS[stemElement(saju.day.stem)]} 일간(${ELEMENT_TRAIT[stemElement(saju.day.stem)]}) · ${strong} 기운이 강한 사주`;
  lastResult={saju,fortune,keyword,dateVal,unknown,cal,leap,gender:$("gender")?$("gender").value:"",time:$("birthTime").value};
  $("sajuResult").innerHTML=`
  <div class="summary-card">
    <p class="summary-key">${esc(keyword)}</p>
    <p class="summary-score">오늘 운세 <b>${fortune.total}점</b> · 가장 좋은 분야 ${bestCat.label} ${bestCat.score}점</p>
    <p><b>오늘 해보면 좋은 일</b> — ${action.do}</p>
    <p class="muted"><b>오늘 피하면 좋은 일</b> — ${action.avoid}</p>
    <p class="muted small">핵심만 먼저 보여드렸습니다. 사주팔자·오행·분야별 점수는 아래에서, 신년·연애·재물·직업·대운 심화는 맨 아래에서 전부 무료로 볼 수 있습니다.</p>
  </div>
  <h3>${esc(dateVal)}${esc(solarNote)}${unknown?" (시간 모름)":" "+esc($("birthTime").value)} · ${ANIMALS[saju.year.branch]}띠</h3>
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
  <p class="action-row"><button class="btn" type="button" id="shareBtn">결과 공유하기</button>
  <button class="btn" type="button" id="copyBtn">결과 복사</button>
  <button class="btn" type="button" id="imgBtn">결과 이미지 저장</button>
  <button class="btn" type="button" id="saveBtn">이 기기에 내 사주 저장</button>
  <a class="btn primary" href="#deepCard">심화 풀이 바로 보기 (무료)</a></p>
  <p class="muted small">저장은 이 기기 브라우저 안에만 됩니다. 서버로 보내지 않으며, 다음에 들어오면 오늘 운세를 바로 보여드립니다.</p>`;
  $("shareBtn").addEventListener("click",async()=>{
    const text=`내 사주팔자: ${saju.year.name}년 ${saju.month.name}월 ${saju.day.name}일${saju.time?" "+saju.time.name+"시":""} · 오늘 운세 ${fortune.total}점 (사주레이더)`;
    try{
      if(navigator.share){await navigator.share({title:"사주레이더",text,url:location.href});}
      else{await navigator.clipboard.writeText(text+" "+location.href);$("shareBtn").textContent="복사됐어요";}
    }catch(e){/* 사용자가 취소한 경우 */}
  });
  const resultText=`내 사주팔자: ${saju.year.name}년 ${saju.month.name}월 ${saju.day.name}일${saju.time?" "+saju.time.name+"시":""} · ${keyword} · 오늘 운세 ${fortune.total}점 (사주레이더)`;
  $("copyBtn").addEventListener("click",async()=>{
    try{await navigator.clipboard.writeText(resultText+" "+location.href);$("copyBtn").textContent="복사됐어요";}
    catch(e){$("copyBtn").textContent="복사 실패 — 공유 버튼을 써보세요";}
  });
  $("saveBtn").addEventListener("click",()=>{
    try{
      localStorage.setItem("sajuRadar.profile",JSON.stringify({date:dateVal,time:$("birthTime").value,unknown,cal,leap,gender:$("gender")?$("gender").value:""}));
      $("saveBtn").textContent="저장됐어요 (이 기기에만)";
      renderSavedBanner(false);
    }catch(e){$("saveBtn").textContent="저장 실패";}
  });
  $("imgBtn").addEventListener("click",()=>downloadResultImage(saju,fortune,keyword));
  renderDeep(saju,{y,m,d,hour},$("gender")?$("gender").value:"");
}
function downloadResultImage(saju,fortune,keyword){
  const c=document.createElement("canvas");c.width=1080;c.height=1080;
  const x=c.getContext("2d");
  x.fillStyle="#241735";x.fillRect(0,0,1080,1080);
  x.fillStyle="#f1eafd";x.textAlign="center";
  x.font="700 54px sans-serif";x.fillText("🔮 사주레이더",540,140);
  x.font="800 92px sans-serif";
  x.fillText(`${saju.year.hanja} ${saju.month.hanja} ${saju.day.hanja}${saju.time?" "+saju.time.hanja:""}`,540,300);
  x.font="600 44px sans-serif";
  x.fillText(`${saju.year.name}년 ${saju.month.name}월 ${saju.day.name}일${saju.time?" "+saju.time.name+"시":""}`,540,380);
  x.font="500 40px sans-serif";x.fillStyle="#c9b8ee";
  x.fillText(keyword,540,470);
  x.fillStyle="#fbbf24";x.font="800 120px sans-serif";
  x.fillText(`오늘 운세 ${fortune.total}점`,540,640);
  x.fillStyle="#f1eafd";x.font="500 40px sans-serif";
  x.fillText(`행운의 숫자 ${fortune.luckyNumber} · ${fortune.luckyColor} · ${fortune.luckyDir}`,540,740);
  x.fillStyle="#c9b8ee";x.font="400 34px sans-serif";
  x.fillText("전부 무료 · 가입 없이 바로",540,880);
  x.fillText(location.host+location.pathname,540,940);
  const a=document.createElement("a");
  a.download="saju-radar-result.png";a.href=c.toDataURL("image/png");a.click();
}
function renderSavedBanner(auto){
  const box=$("savedProfile"); if(!box) return;
  let p=null; try{p=JSON.parse(localStorage.getItem("sajuRadar.profile")||"null");}catch(e){}
  if(!p||!p.date){box.innerHTML="";return;}
  box.innerHTML=`<p class="saved-banner">이 기기에 저장된 사주가 있습니다 (${esc(p.date)}${p.cal==="lunar"?" 음력":""}). ${auto?"오늘 운세를 바로 계산해 보여드렸습니다.":""} <button class="btn small-btn" type="button" id="clearSaved">저장 삭제</button></p>`;
  $("clearSaved").addEventListener("click",()=>{localStorage.removeItem("sajuRadar.profile");box.innerHTML="";});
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
  <p class="muted">연애 시기와 재회운 같은 시기별 흐름은 아래 심화 풀이에서 무료로 확인할 수 있습니다.</p>`;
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
  const calSel=$("calendar"), leapBox=$("leapMonth"), timeBox=$("birthTime"), unkBox=$("timeUnknown");
  if(calSel&&leapBox) calSel.addEventListener("change",()=>{leapBox.disabled=calSel.value!=="lunar";if(leapBox.disabled)leapBox.checked=false;});
  if(unkBox&&timeBox) unkBox.addEventListener("change",()=>{timeBox.disabled=unkBox.checked;});
  let savedProfile=null; try{savedProfile=JSON.parse(localStorage.getItem("sajuRadar.profile")||"null");}catch(e){}
  if(savedProfile&&savedProfile.date&&$("birthDate")){
    $("birthDate").value=savedProfile.date;
    if(calSel) calSel.value=savedProfile.cal||"solar";
    if(leapBox){leapBox.disabled=(savedProfile.cal!=="lunar");leapBox.checked=!!savedProfile.leap;}
    if(timeBox&&savedProfile.time) timeBox.value=savedProfile.time;
    if(unkBox){unkBox.checked=!!savedProfile.unknown;if(timeBox)timeBox.disabled=unkBox.checked;}
    if($("gender")) $("gender").value=savedProfile.gender||"";
    renderSavedBanner(true);
    renderSaju();
  }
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
}
if(typeof document!=="undefined") document.addEventListener("DOMContentLoaded",init);
if(typeof module!=="undefined"&&module.exports){
  module.exports={lunarToSolar,GOD_ACTION,calcSaju,tenGod,elementCounts,fortuneFor,compatibility,searchDream,DREAMS,sunLongitude,dayIndex,daeun,periodFortune,solarTermDistanceDays,deepFortune,tenGodCounts,dohwaInfo,monthPillarsOf,yearPillarOf};
}
