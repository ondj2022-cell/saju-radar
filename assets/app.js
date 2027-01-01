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


/* ---------- 재미 요소: 행운 뽑기 · 사주 캐릭터 · 올해 키워드 · 띠별 순위 ---------- */
const CHARACTERS=[
 {emoji:"🌳",name:"큰나무 대장",title:"갑목(甲木)",trait:"곧게 뻗는 추진력으로 앞장서는 타입",strength:"목표가 분명하고 시작이 빠름",caution:"한 번 정하면 꺾기 어려우니 중간 점검을 챙기기",color:"#dcfce7",dark:"#14532d"},
 {emoji:"🌸",name:"꽃길 산책자",title:"을목(乙木)",trait:"부드럽게 스며들어 분위기를 살리는 타입",strength:"눈치가 빠르고 적응이 유연함",caution:"남에게 맞추다 내 속도를 잃지 않기",color:"#fce7f3",dark:"#831843"},
 {emoji:"☀️",name:"태양 방송국",title:"병화(丙火)",trait:"밝게 드러내고 주변을 끌어당기는 타입",strength:"표현이 솔직하고 존재감이 큼",caution:"열기가 과하면 말이 앞서니 한 박자 쉬기",color:"#fef3c7",dark:"#92400e"},
 {emoji:"🕯️",name:"촛불 지킴이",title:"정화(丁火)",trait:"가까운 사람을 섬세하게 챙기는 타입",strength:"따뜻하고 디테일에 강함",caution:"혼자 속앓이하지 말고 마음을 꺼내 보이기",color:"#ffedd5",dark:"#9a3412"},
 {emoji:"⛰️",name:"산처럼 든든이",title:"무토(戊土)",trait:"묵직하게 중심을 잡아주는 타입",strength:"믿음직하고 큰 그림을 봄",caution:"움직이기까지 오래 걸리니 작은 시작부터",color:"#fef9c3",dark:"#713f12"},
 {emoji:"🌾",name:"알뜰 농부",title:"기토(己土)",trait:"포용하면서 실속을 챙기는 타입",strength:"꾸준하고 사람을 품는 힘이 있음",caution:"걱정을 쌓아두지 말고 나눠서 처리하기",color:"#ecfccb",dark:"#365314"},
 {emoji:"⚔️",name:"결단 검사",title:"경금(庚金)",trait:"원칙대로 단호하게 정리하는 타입",strength:"결단력과 추진력이 강함",caution:"직설이 상처가 되지 않게 포장 한 겹",color:"#e5e7eb",dark:"#374151"},
 {emoji:"💎",name:"보석 장인",title:"신금(辛金)",trait:"예민한 감각으로 완성도를 따지는 타입",strength:"섬세하고 미적 감각이 좋음",caution:"완벽주의에 지치지 않게 80점에서 내보내기",color:"#e0e7ff",dark:"#3730a3"},
 {emoji:"🌊",name:"큰강 항해사",title:"임수(壬水)",trait:"흐름을 읽고 크게 움직이는 타입",strength:"지혜롭고 판을 넓게 봄",caution:"흐름에 맡기다 마감을 놓치지 않기",color:"#dbeafe",dark:"#1e3a8a"},
 {emoji:"🌧️",name:"이슬비 요정",title:"계수(癸水)",trait:"조용히 스며들어 주변을 돕는 타입",strength:"공감력과 관찰력이 뛰어남",caution:"내 필요를 뒤로 미루지 말고 말하기",color:"#cffafe",dark:"#155e75"}];
function characterFor(stem){const i=((stem%10)+10)%10;return {...CHARACTERS[i],index:i,img:"assets/img/char-"+i+".svg"};}
function elementImg(i,cls){return `<img class="${cls||"element-icon"}" src="assets/img/element-${i}.svg" alt="${ELEMENTS[i]}(${ELEMENT_HANJA[i]})" loading="lazy" decoding="async">`;}
const LUCKY_CARDS=[
 ["작은 시작이 큰 문을 여는 날","미뤄둔 일 하나만 10분 해보세요."],
 ["귀인이 스쳐 지나가는 날","고마운 사람에게 먼저 안부를 건네보세요."],
 ["정리하면 돈이 보이는 날","지갑과 구독 목록을 한 번 점검해보세요."],
 ["말 한마디가 행운이 되는 날","칭찬은 구체적으로, 부탁은 짧게 해보세요."],
 ["몸이 먼저 아는 날","가벼운 산책으로 머리를 비워보세요."],
 ["기다림이 답이 되는 날","급한 결정은 내일 아침으로 미뤄보세요."],
 ["새로운 맛이 기분을 바꾸는 날","안 가본 가게나 메뉴에 도전해보세요."],
 ["기록이 행운을 부르는 날","오늘 좋았던 일 세 가지를 적어보세요."],
 ["웃음이 복을 부르는 날","재밌는 영상 하나를 친구와 나눠보세요."],
 ["천천히 가도 도착하는 날","속도보다 방향을 먼저 확인해보세요."],
 ["숨은 기회가 보이는 날","안 읽은 메일과 알림을 정리해보세요."],
 ["내 편이 늘어나는 날","도움을 청하는 것도 실력이에요."],
 ["집중이 빛나는 날","휴대폰을 멀리 두고 한 가지만 해보세요."],
 ["가벼운 지출이 기분 전환이 되는 날","작은 선물 하나로 나를 챙겨보세요."],
 ["배움이 행운이 되는 날","궁금했던 것 하나를 검색해 끝까지 읽어보세요."],
 ["마음 정리가 필요한 날","서랍 하나만 비워도 머리가 맑아져요."],
 ["용기 내면 열리는 날","망설이던 연락을 오늘 해보세요."],
 ["휴식이 재충전이 되는 날","일찍 자는 것도 오늘의 성과예요."],
 ["숫자가 힌트가 되는 날","행운의 숫자를 작은 선택에 써보세요."],
 ["색깔이 기분을 올리는 날","행운의 색상을 옷이나 소품에 얹어보세요."],
 ["방향을 바꾸면 보이는 날","늘 가던 길 말고 다른 길로 가보세요."],
 ["감사하면 커지는 날","당연했던 것 하나에 감사해보세요."],
 ["마무리가 빛나는 날","끝맺지 못한 일 하나를 닫아보세요."],
 ["오늘은 내 페이스가 정답인 날","남과 비교하지 말고 어제의 나와 비교해보세요."]];
const LUCKY_COLORS=["초록","빨강","노랑","흰색","검정","파랑","보라","분홍","주황","하늘색"];
const LUCKY_DIRS=["동쪽","남쪽","서쪽","북쪽","동남쪽","서북쪽","남서쪽","북동쪽"];
function luckyCardFor(dateStr,drawIndex,seedExtra){
  const n=drawIndex||0, extra=seedExtra||"";
  const base=dateStr+"|lucky|"+extra+"|"+n;
  const idx=seededScore(base,0,LUCKY_CARDS.length-1);
  return {phrase:LUCKY_CARDS[idx][0],tip:LUCKY_CARDS[idx][1],
    number:seededScore(base+"num",1,45),
    color:LUCKY_COLORS[seededScore(base+"col",0,LUCKY_COLORS.length-1)],
    dir:LUCKY_DIRS[seededScore(base+"dir",0,LUCKY_DIRS.length-1)],
    grade:["🍀 행운","✨ 반짝 행운","🌟 대박 기운","💫 소소한 행운"][seededScore(base+"grade",0,3)]};
}
const YEAR_KEYWORDS=[
 ["도약","쌓아둔 준비가 밖으로 드러나는 해예요. 기회를 미루지 말고 손을 들어보세요."],
 ["정리","버릴 것을 버려야 새것이 들어와요. 관계·물건·일정을 가볍게 해보세요."],
 ["확장","활동 반경을 넓히기 좋은 해예요. 새 모임과 새 시장을 두드려보세요."],
 ["내실","겉보다 속을 다지는 해예요. 자격·저축·건강 같은 기본기가 자산이 돼요."],
 ["만남","사람이 기회를 데려오는 해예요. 소개와 모임을 가볍게 여기지 마세요."],
 ["전환","방향을 바꾸기 좋은 해예요. 오래 붙든 방식 하나를 바꿔보세요."],
 ["결실","노력의 수확이 눈에 보이는 해예요. 성과는 기록하고 나눠보세요."],
 ["학습","배운 것이 돈과 기회가 되는 해예요. 한 분야를 깊게 파보세요."],
 ["회복","몸과 마음을 돌보는 해예요. 쉬는 것도 계획에 넣어보세요."],
 ["도전","안 해본 일에 손대기 좋은 해예요. 작게 시작해 크게 배우세요."],
 ["신뢰","약속을 지키는 모습이 평판이 되는 해예요. 꾸준함이 무기예요."],
 ["재물","돈의 흐름을 설계하기 좋은 해예요. 수입원 하나를 더 만들어보세요."],
 ["표현","내 생각을 밖으로 꺼내는 해예요. 글·영상·발표로 나를 알려보세요."],
 ["집중","한 가지를 깊게 파는 해예요. 벌인 일을 줄이면 속도가 붙어요."],
 ["여유","속도를 늦추면 보이는 게 많아요. 일정에 빈칸을 만들어보세요."],
 ["용기","망설이던 결정을 내리기 좋은 해예요. 완벽한 때보다 지금이 나아요."],
 ["연결","끊겼던 인연과 기회가 이어지는 해예요. 먼저 연락해보세요."],
 ["성장","실력이 눈에 띄게 느는 해예요. 피드백을 두려워하지 마세요."],
 ["안정","생활의 바닥을 단단히 하는 해예요. 고정지출부터 점검해보세요."],
 ["발견","숨은 재능을 찾는 해예요. 취미 하나를 진지하게 해보세요."],
 ["협력","혼자보다 함께가 빠른 해예요. 역할만 분명히 나누세요."],
 ["마무리","끝맺음이 다음 시작을 여는 해예요. 미뤄둔 일을 닫아보세요."],
 ["새출발","새 판을 짜기 좋은 해예요. 첫 단추를 오늘 채워보세요."],
 ["균형","일과 쉼의 저울을 맞추는 해예요. 한쪽으로 기울지 않게 보세요."]];
function yearKeywordFor(year,drawIndex,seedExtra){
  const n=drawIndex||0, extra=seedExtra||"";
  const base=year+"|yearkw|"+extra+"|"+n;
  const idx=seededScore(base,0,YEAR_KEYWORDS.length-1);
  return {keyword:YEAR_KEYWORDS[idx][0],text:YEAR_KEYWORDS[idx][1],year};
}
function zodiacRanking(dateStr){
  const [y,m,d]=dateStr.split("-").map(Number);
  const idx=dayIndex(y,m,d); const tp=pillar(idx%10,idx%12);
  const rows=BRANCHES.map((b,i)=>{
    const rel=branchRelation(i,tp.branch);
    const score=Math.max(35,Math.min(98,70+rel.score+seededScore(dateStr+"zodiac"+i,-8,8)));
    const text=rel.score>=12?"귀인의 도움이나 좋은 소식이 기대되는 날입니다.":rel.score<0?"일정과 문서 점검에 여유를 두는 편이 좋습니다.":"평소 리듬을 지키면 무난하게 흘러가는 날입니다.";
    return {branch:i,branchName:b,animal:ANIMALS[i],score,rel,text};
  });
  rows.sort((a,b)=>b.score-a.score||b.rel.score-a.rel.score||a.branch-b.branch);
  rows.forEach((r,i)=>{r.rank=i+1;});
  return {todayPillar:tp,rows};
}

/* ---------- UI ---------- */
function $(id){return document.getElementById(id);}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}

/* 쿠팡 파트너스 추천 박스 (cp-partners-2027-01-01): 운세 결과 아래 표시, 효능 단정 문구 없음 */
function cpBoxHtml(){
  const cfg=(typeof window!=="undefined"&&window.SITE_CONFIG)||{};
  const tag=cfg.COUPANG_LPTAG||"AF9746612";
  const items=[
    ["🍀","행운 소품","새해 분위기를 내는 작은 소품","행운 소품"],
    ["📓","새해 다이어리","한 해 계획과 일정을 적어두기","2027 다이어리"],
    ["🪴","풍수 인테리어 소품","집 안 분위기를 바꾸는 인테리어 소품","풍수 인테리어 소품"],
    ["🎁","새해 선물","가족·지인에게 건네는 새해 선물","새해 선물"]
  ];
  const rows=items.map(([emoji,title,desc,q])=>{
    const url="https://www.coupang.com/np/search?q="+encodeURIComponent(q)+"&lptag="+encodeURIComponent(tag);
    return `<a class="cp-item" href="${url}" target="_blank" rel="noopener sponsored"><span class="cp-emoji" aria-hidden="true">${emoji}</span><span class="cp-main"><b>${title}</b><small>${desc}</small></span><span class="cp-go">쿠팡에서 보기 ↗</span></a>`;
  }).join("");
  return `<aside class="coupang cp-box cp-result" aria-label="광고 · 새해 분위기 소품 추천"><div class="cp-head"><span class="cp-badge">광고</span><h2>새해 분위기 소품·선물</h2></div><p>새해 다이어리, 분위기 소품, 선물처럼 새해에 챙기기 좋은 것들을 쿠팡에서 확인해보세요.</p><div class="cp-grid">${rows}</div><p class="partners-disclosure cp-disclosure">이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.</p></aside>`;
}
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
/* ---------- 목차별 요약/심화풀이 (처음엔 전부 접힘) ---------- */
function paras(list){return list.filter(Boolean).map(p=>`<p>${p}</p>`).join("");}
function bullets(list){return `<ul>${list.filter(Boolean).map(x=>`<li>${x}</li>`).join("")}</ul>`;}
function seasonOf(branch){
  if([2,3,4].includes(branch)) return {name:"봄",text:"봄의 기운이 실린 월주라, 새 일을 시작하고 사람을 넓히는 데서 힘이 나기 쉽습니다. 다만 속도가 붙을수록 마무리를 챙기는 습관이 성패를 가릅니다."};
  if([5,6,7].includes(branch)) return {name:"여름",text:"여름의 기운이 실린 월주라, 표현하고 드러내는 일에서 존재감이 살아나기 쉽습니다. 열기가 강한 만큼 감정과 체력의 과열을 식히는 휴식이 중요합니다."};
  if([8,9,10].includes(branch)) return {name:"가을",text:"가을의 기운이 실린 월주라, 정리하고 결실을 맺는 감각이 좋은 편입니다. 기준이 분명한 대신 스스로에게도 엄격해질 수 있어 여유를 의식적으로 남겨두는 편이 좋습니다."};
  return {name:"겨울",text:"겨울의 기운이 실린 월주라, 안으로 파고들어 배우고 준비하는 힘이 강한 편입니다. 조용히 쌓은 실력이 어느 순간 크게 드러나는 흐름을 타기 쉽습니다."};
}
function elementBalanceText(counts){
  const strongIdx=counts.indexOf(Math.max(...counts));
  const weakIdx=counts.indexOf(Math.min(...counts));
  const zero=counts.map((c,i)=>c===0?ELEMENTS[i]:null).filter(Boolean);
  return {strongIdx,weakIdx,zero,
    text:`오행 개수는 목 ${counts[0]} · 화 ${counts[1]} · 토 ${counts[2]} · 금 ${counts[3]} · 수 ${counts[4]}입니다. 가장 많은 ${ELEMENTS[strongIdx]}(${ELEMENT_TRAIT[strongIdx]}) 기운이 평소 행동의 기본값이 되기 쉽고, 상대적으로 적은 ${ELEMENTS[weakIdx]} 기운은 의식해서 채울 때 균형이 좋아집니다.${zero.length?` 특히 ${zero.join("·")} 기운이 비어 있어, 그 영역의 생활 습관을 작게라도 만드는 것이 보완법으로 자주 거론됩니다.`:" 비어 있는 오행이 없어 상황에 따라 기운을 바꿔 쓰기 비교적 수월한 구성입니다."}`};
}

/* ---------- 이름 풀이 (성명학 간이 방식, 독자 작성) ----------
   사주팔자는 생년월일시로 정해지고 이름은 원래 사주에 들어가지 않습니다.
   이름 풀이는 성명학이라는 별도 분야로, 여기서는 한글 초성의 발음오행과
   자모 획수를 합산하는 간이 방식으로 재미 삼아 봅니다. */
const CHOSEONG=["ㄱ","ㄲ","ㄴ","ㄷ","ㄸ","ㄹ","ㅁ","ㅂ","ㅃ","ㅅ","ㅆ","ㅇ","ㅈ","ㅉ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];
const JUNGSEONG=["ㅏ","ㅐ","ㅑ","ㅒ","ㅓ","ㅔ","ㅕ","ㅖ","ㅗ","ㅘ","ㅙ","ㅚ","ㅛ","ㅜ","ㅝ","ㅞ","ㅟ","ㅠ","ㅡ","ㅢ","ㅣ"];
const JONGSEONG=["","ㄱ","ㄲ","ㄳ","ㄴ","ㄵ","ㄶ","ㄷ","ㄹ","ㄺ","ㄻ","ㄼ","ㄽ","ㄾ","ㄿ","ㅀ","ㅁ","ㅂ","ㅄ","ㅅ","ㅆ","ㅇ","ㅈ","ㅊ","ㅋ","ㅌ","ㅍ","ㅎ"];
/* 발음오행: 아음(ㄱㅋ)=목, 설음(ㄴㄷㄹㅌ)=화, 순음(ㅁㅂㅍ)=토, 치음(ㅅㅈㅊ)=금, 후음(ㅇㅎ)=수 */
const CHO_ELEMENT=[0,0,1,1,1,1,2,2,2,3,3,4,3,3,3,0,1,2,4];
const CHO_STROKES=[1,2,1,2,4,3,3,4,8,2,4,1,2,4,3,2,3,4,3];
const JUNG_STROKES=[2,3,3,4,2,3,3,4,2,4,5,3,3,2,4,5,3,3,1,2,1];
const JONG_STROKES=[0,1,2,3,1,3,4,2,3,4,6,6,5,6,7,5,3,4,6,2,4,1,2,3,2,3,4,3];
const NAME_ELEMENT_TEXT=[
 {trait:"성장·추진",text:"새싹이 뻗어 오르는 목 기운이라, 이름을 부를 때마다 시작하고 넓히는 이미지가 실린다고 봅니다. 도전과 배움의 장면에서 이름의 결이 살아나기 쉽습니다."},
 {trait:"열정·표현",text:"불꽃처럼 드러나는 화 기운이라, 이름을 부를 때마다 밝고 존재감 있는 인상이 실린다고 봅니다. 발표·홍보·사람 앞에 서는 장면에서 이름의 결이 살아나기 쉽습니다."},
 {trait:"안정·신뢰",text:"흙처럼 품는 토 기운이라, 이름을 부를 때마다 든든하고 믿음직한 인상이 실린다고 봅니다. 약속을 지키고 중심을 잡는 장면에서 이름의 결이 살아나기 쉽습니다."},
 {trait:"결단·정리",text:"쇠처럼 단단한 금 기운이라, 이름을 부를 때마다 또렷하고 야무진 인상이 실린다고 봅니다. 기준을 세우고 정리하는 장면에서 이름의 결이 살아나기 쉽습니다."},
 {trait:"지혜·유연",text:"물처럼 흐르는 수 기운이라, 이름을 부를 때마다 부드럽고 지혜로운 인상이 실린다고 봅니다. 듣고 조율하고 깊이 파고드는 장면에서 이름의 결이 살아나기 쉽습니다."}];
function decomposeHangul(ch){
  const code=ch.charCodeAt(0)-0xAC00;
  if(code<0||code>11171) return null;
  const cho=Math.floor(code/588), jung=Math.floor((code%588)/28), jong=code%28;
  return {char:ch,cho,jung,jong,choChar:CHOSEONG[cho],jungChar:JUNGSEONG[jung],jongChar:JONGSEONG[jong],
    element:CHO_ELEMENT[cho],
    strokes:CHO_STROKES[cho]+JUNG_STROKES[jung]+JONG_STROKES[jong]};
}
function elementRelation(a,b){
  if(a===b) return {label:"같은 기운",score:1,text:"같은 오행이 이어져 결이 한 방향으로 또렷해집니다."};
  if((a+1)%5===b) return {label:"상생",score:2,text:"앞 글자가 뒷 글자를 살려주는 상생 흐름입니다."};
  if((b+1)%5===a) return {label:"역생",score:1,text:"뒷 글자가 앞 글자를 받쳐주는 흐름입니다."};
  if((a+2)%5===b) return {label:"상극",score:-1,text:"앞 글자가 뒷 글자를 누르는 상극 흐름이라, 부를 때 긴장감이 실릴 수 있다고 봅니다."};
  return {label:"역극",score:0,text:"뒷 글자가 앞 글자를 견제하는 흐름이라, 균형을 잡으려는 결이 생긴다고 봅니다."};
}
function nameFortune(rawName,sajuCounts){
  const name=String(rawName||"").replace(/\s+/g,"").trim();
  const syllables=[...name].map(decomposeHangul).filter(Boolean);
  if(!syllables.length) return null;
  const counts=[0,0,0,0,0];
  syllables.forEach(x=>{counts[x.element]++;});
  const totalStrokes=syllables.reduce((a,x)=>a+x.strokes,0);
  const lastDigit=totalStrokes%10;
  const strokeElement=[4,0,0,1,1,2,2,3,3,4][lastDigit]; /* 수리오행: 1·2목 3·4화 5·6토 7·8금 9·0수 */
  const relations=[];
  for(let i=0;i<syllables.length-1;i++){
    relations.push({from:syllables[i].char,to:syllables[i+1].char,...elementRelation(syllables[i].element,syllables[i+1].element)});
  }
  const flowScore=relations.reduce((a,r)=>a+r.score,0);
  const mainElement=counts.indexOf(Math.max(...counts));
  const mainElements=counts.map((c,i)=>c===Math.max(...counts)?i:null).filter(v=>v!==null);
  const missing=counts.map((c,i)=>c===0?i:null).filter(v=>v!==null);
  const withBatchim=syllables.filter(x=>x.jong>0).length;
  const brightVowels=syllables.filter(x=>[0,2,8,12].includes(x.jung)).length; /* ㅏㅑㅗㅛ 양성모음 */
  let sajuLink=null;
  if(sajuCounts){
    const weak=sajuCounts.indexOf(Math.min(...sajuCounts));
    const strong=sajuCounts.indexOf(Math.max(...sajuCounts));
    sajuLink={weak,strong,
      fillsWeak:counts[weak]>0,
      overlapsStrong:counts[strong]>0,
      text:counts[weak]>0
        ?`사주에서 상대적으로 적은 ${ELEMENTS[weak]}(${ELEMENT_TRAIT[weak]}) 기운이 이름의 발음오행에 들어 있어, 이름을 자주 불릴수록 부족한 결을 일상에서 채우는 모양새라고 읽을 수 있습니다.`
        :`사주에서 상대적으로 적은 ${ELEMENTS[weak]}(${ELEMENT_TRAIT[weak]}) 기운은 이름 발음오행에 직접 들어 있지 않습니다. 그 영역은 생활 습관으로 채우는 편이 더 확실합니다.`};
  }
  return {name,syllables,counts,totalStrokes,lastDigit,strokeElement,relations,flowScore,
    mainElement,mainElements,missing,withBatchim,brightVowels,sajuLink};
}
function nameItemHtml(nf){
  if(!nf){
    return {id:"name",icon:"🏷️",img:"icon-name.svg",title:"이름 풀이",score:"이름 입력 시",
      summary:`<p class="toc-lead">이름을 입력하면 이름 풀이가 열립니다.</p><p>사주팔자는 생년월일시로 정해지고, 이름은 원래 사주에 들어가지 않습니다. 이름 풀이는 성명학이라는 별도 분야예요. 위 입력에서 이름을 넣고 다시 사주를 보세요. 이름은 필수가 아니고, 서버로 보내지 않고 이 브라우저 안에서만 처리합니다.</p>`,
      deep:paras([
        `<b>이름은 원래 사주에 들어가나요?</b> 아니요. 사주팔자는 태어난 연·월·일·시 네 기둥으로 정해지고, 이름은 그 안에 들어가지 않습니다. 이름을 보는 분야는 성명학으로 따로 있습니다. 그래서 사주 풀이와 이름 풀이는 서로 다른 지도를 겹쳐 보는 재미로 즐기면 됩니다.`,
        `<b>여기서 보는 방식.</b> 한글 이름의 첫소리(초성)를 발음오행으로 나누고, 자모 획수를 합산해 수리오행을 봅니다. 글자 사이 오행이 서로 살려주는지(상생), 누르는지(상극)도 함께 봅니다. 한자 이름은 한자 획수와 자원오행까지 봐야 해서, 이 간이 방식과는 결과가 달라질 수 있습니다.`,
        `<b>보는 방법.</b> 위 입력 폼의 '이름 (선택)' 칸에 이름을 넣고 다시 '사주 보기'를 누르면 이 목차에 글자별 풀이가 생성됩니다. 이름은 입력하지 않아도 사주 풀이는 전부 볼 수 있고, 입력한 이름은 서버로 전송하지 않으며 이 브라우저 안에서만 처리합니다.`
      ])+`<p><a class="btn primary" href="#sajuCard">이름 입력하러 가기</a></p>`};
  }
  const rows=nf.syllables.map(x=>`<tr><td><b>${esc(x.char)}</b></td><td>${x.choChar}</td><td>${elementImg(x.element,"element-icon small")} ${ELEMENTS[x.element]}(${ELEMENT_HANJA[x.element]})</td><td>${x.strokes}획</td><td>${x.jong?`받침 ${x.jongChar}`:"받침 없음"}</td></tr>`).join("");
  const bars=ELEMENTS.map((e,i)=>`<div class="bar-row"><span>${elementImg(i,"element-icon small")} ${e}</span><span class="bar"><i style="width:${nf.counts[i]/Math.max(...nf.counts,1)*100}%"></i></span><span>${nf.counts[i]}</span></div>`).join("");
  const relText=nf.relations.length
    ? nf.relations.map(r=>`${r.from}(${ELEMENTS[nf.syllables.find(x=>x.char===r.from).element]}) → ${r.to}(${ELEMENTS[nf.syllables.find(x=>x.char===r.to).element]}) ${r.label}`).join(" · ")
    : "한 글자 이름이라 글자 사이 흐름은 없습니다.";
  const surnameNote=nf.syllables.length>=3
    ? `보통 첫 글자를 성, 나머지를 이름으로 보고 읽습니다. 성 ${nf.syllables[0].char}의 ${ELEMENTS[nf.syllables[0].element]} 기운 위에 이름 글자들의 기운이 얹히는 구조입니다. 복성이거나 이름만 입력했다면 그만큼 감안해서 보세요.`
    : nf.syllables.length===2
      ? "두 글자라 성+이름인지 이름만인지에 따라 읽는 법이 달라집니다. 여기서는 두 글자의 흐름 자체를 중심으로 봅니다."
      : "한 글자 이름이라 그 글자의 기운이 이름 전체의 인상을 정합니다.";
  return {id:"name",icon:"🏷️",img:"icon-name.svg",title:"이름 풀이",score:nf.mainElements.map(i=>ELEMENTS[i]).join("·")+" 기운 · "+nf.totalStrokes+"획",
    summary:`<p class="toc-lead">${esc(nf.name)} — ${nf.mainElements.map(i=>ELEMENTS[i]).join("·")} 기운이 앞에 서는 이름</p><p>초성 발음오행은 ${nf.syllables.map(x=>`${x.char}=${ELEMENTS[x.element]}`).join(" · ")}이고, 자모 획수 합은 ${nf.totalStrokes}획(수리오행 ${ELEMENTS[nf.strokeElement]})입니다. 이름은 사주와 별개인 성명학으로 재미 삼아 보세요.</p>`,
    deep:paras([
      `<b>먼저 알아둘 것.</b> 사주팔자는 생년월일시로 정해지고 이름은 원래 사주에 들어가지 않습니다. 이름 풀이는 성명학이라는 별도 분야로, 여기서는 한글 초성의 발음오행(아음 ㄱㅋ=목, 설음 ㄴㄷㄹㅌ=화, 순음 ㅁㅂㅍ=토, 치음 ㅅㅈㅊ=금, 후음 ㅇㅎ=수)과 자모 획수 합산으로 보는 간이 방식입니다. 한자 이름은 한자 획수와 자원오행까지 봐야 해서 결과가 달라질 수 있습니다.`,
      `<b>${esc(nf.name)}의 대표 기운 — ${nf.mainElements.map(i=>ELEMENTS[i]+"("+ELEMENT_HANJA[i]+")").join(" · ")}.</b> ${nf.mainElements.map(i=>NAME_ELEMENT_TEXT[i].text).join(" ")} ${surnameNote}`,
      `<b>글자 사이 흐름.</b> ${relText}. ${nf.relations.length?nf.relations.map(r=>r.text).join(" "):""} ${nf.flowScore>=2?"전체적으로 서로 살려주는 흐름이 강해, 이름을 부를 때 이어지는 리듬이 부드럽다고 읽습니다.":nf.flowScore<0?"누르는 흐름이 섞여 있어, 이름에 긴장감과 또렷함이 실린다고 읽습니다. 나쁘다는 뜻이 아니라 인상이 강하게 남는 쪽입니다.":"살려주는 흐름과 견제하는 흐름이 섞여, 부드러움과 또렷함이 함께 있는 이름으로 읽습니다."}`,
      `<b>획수와 소리의 인상.</b> 자모 획수 합은 ${nf.totalStrokes}획이고 끝자리 ${nf.lastDigit} 기준 수리오행은 ${ELEMENTS[nf.strokeElement]}(${NAME_ELEMENT_TEXT[nf.strokeElement].trait})입니다. 받침 있는 글자가 ${nf.withBatchim}자라 ${nf.withBatchim>=2?"소리가 단단하게 맺히는 인상이 강합니다.":nf.withBatchim===1?"부드럽게 흐르다 한 번 맺히는 리듬입니다.":"받침이 없어 소리가 가볍게 흘러가는 인상이 강합니다."} 밝은 양성모음(ㅏㅑㅗㅛ)이 ${nf.brightVowels}자 들어 있어 ${nf.brightVowels>=2?"발음이 환하게 열리는 편입니다.":"차분하게 가라앉는 발음의 편입니다."}`,
      nf.sajuLink?`<b>사주와의 연결.</b> ${nf.sajuLink.text} ${nf.sajuLink.overlapsStrong?`반대로 사주에서 많은 ${ELEMENTS[nf.sajuLink.strong]} 기운도 이름에 들어 있어, 그 강점은 이름을 불릴 때마다 더 또렷해지는 모양새입니다.`:""} 다만 이는 두 지도를 겹쳐 보는 재미 요소일 뿐, 이름이 사주를 바꾸거나 운명을 정하지는 않습니다.`:"",
      `<b>마무리.</b> ${nf.missing.length?`이름 발음오행에 없는 기운은 ${nf.missing.map(i=>ELEMENTS[i]).join("·")}입니다. 없다고 나쁜 것이 아니라, 그 영역은 이름보다 생활과 선택으로 채우는 몫이 크다는 뜻으로 가볍게 보세요.`:"다섯 오행이 이름 안에 고루 들어 있어, 상황에 따라 결을 바꿔 쓰기 좋은 구성으로 읽습니다."} 이름을 바꿀지 말지 같은 결정은 이 풀이로 정하지 마세요. 오래 불려온 이름에는 그 자체로 쌓인 인연과 기억이 있습니다.`
    ])+`<h4>글자별 보기</h4><div class="name-table-wrap"><table class="name-table"><thead><tr><th>글자</th><th>초성</th><th>발음오행</th><th>획수</th><th>받침</th></tr></thead><tbody>${rows}</tbody></table></div><h4>이름의 오행 분포</h4>${bars}<p class="muted small">이름은 서버로 보내지 않고 이 브라우저 안에서만 처리했습니다. 성명학 간이 풀이로, 재미로만 봐주세요.</p>`};
}

function buildResultItems(saju,birth,gender,fortune,keyword,counts,meta){
  const d=deepFortune(saju,birth,gender);
  const pf=periodFortune(saju);
  const bal=elementBalanceText(counts);
  const dayEl=stemElement(saju.day.stem);
  const season=seasonOf(saju.month.branch);
  const topGroups=Object.keys(d.counts).sort((a,b)=>d.counts[b]-d.counts[a]);
  const topGroup=topGroups[0], secondGroup=topGroups[1];
  const detailText=Object.entries(d.detail).sort((a,b)=>b[1]-a[1]).map(([g,c])=>`${g} ${c}`).join(" · ");
  const fieldByKey={}; d.fields.forEach(f=>{fieldByKey[f.key]=f;});
  const bars=ELEMENTS.map((e,i)=>`<div class="bar-row"><span>${elementImg(i,"element-icon small")} ${e}(${ELEMENT_HANJA[i]})</span><span class="bar"><i style="width:${counts[i]/Math.max(...counts,1)*100}%"></i></span><span>${counts[i]}</span></div>`).join("");
  const pillarsHtml=`<div class="pillars">${pillarCard("연주",saju.year,saju.day.stem)}${pillarCard("월주",saju.month,saju.day.stem)}${pillarCard("일주",saju.day,saju.day.stem)}${pillarCard("시주",saju.time,saju.day.stem)}</div>`;
  const monthGod=tenGod(saju.day.stem,saju.month.stem);
  const yearGod=tenGod(saju.day.stem,saju.year.stem);
  const timeGod=saju.time?tenGod(saju.day.stem,saju.time.stem):null;
  const workTiming=timingYears(saju,d.effYear,6,t=>{
    if(GOD_GROUP[t.stemGod]==="관성") return `세운이 ${t.stemGod}이라 자리와 책임이 커지기 쉬운 해입니다. 이직·승진·공식 평가를 준비하기 좋습니다.`;
    if(GOD_GROUP[t.stemGod]==="인성") return `세운이 ${t.stemGod}이라 자격·공부·문서가 커리어의 지렛대가 되는 해입니다.`;
    if(t.stemGod==="상관") return "상관이 들어와 내 방식과 재능을 드러내기 좋은 해입니다. 포트폴리오를 공개해두면 기회가 닿기 쉽습니다.";
    return null;}).slice(0,3);
  const ageNow=birth?Math.max(0,new Date().getFullYear()-birth.y):null;
  const currentDaeun=(d.daeunDetail&&ageNow!==null)?d.daeunDetail.list.find(x=>ageNow>=x.age&&ageNow<=x.endAge):null;
  const items=[];

  items.push({id:"pillars",icon:"🧭",img:"icon-pillars.svg",title:"내 사주팔자·오행",score:ANIMALS[saju.year.branch]+"띠",
    summary:`<p class="toc-lead">${esc(keyword)}</p>${pillarsHtml}<p>${esc(meta.dateVal)}${esc(meta.solarNote)}${meta.unknown?" (태어난 시간 모름이라 시주는 제외했습니다)":" "+esc(meta.timeVal)} 기준입니다. 일간은 <b>${STEMS[saju.day.stem]}${ELEMENTS[dayEl]}</b>이고, ${bal.text}</p>`,
    deep:pillarsHtml+paras([
      `<b>네 기둥을 읽는 법.</b> 연주 ${saju.year.name}은 타고난 환경과 어린 시절의 배경, 월주 ${saju.month.name}은 사회생활과 일하는 방식, 일주 ${saju.day.name}은 나 자신과 배우자궁, ${saju.time?`시주 ${saju.time.name}은 말년의 흐름과 자녀·결과물을 보는 자리로 해석합니다.`:"시주는 태어난 시간을 몰라 제외했습니다. 시간을 알면 말년 흐름과 결과물 해석이 더해집니다."} 네 기둥 중에서도 일간 ${STEMS[saju.day.stem]}${ELEMENTS[dayEl]}이 모든 십신 해석의 기준점입니다.`,
      `<b>일간 ${STEMS[saju.day.stem]}${ELEMENTS[dayEl]}의 기본 성향.</b> ${STEM_DESC[saju.day.stem]} 여기에 월주 십신 ${monthGod}(${GOD_INFO[monthGod].theme})의 기운이 사회생활의 옷처럼 겹쳐져, 밖에서는 ${GOD_INFO[monthGod].summary} 연주 십신 ${yearGod}은 가족과 출신 배경에서 물려받은 가치관의 색을 보여줍니다.${timeGod?` 시주 십신 ${timeGod}은 나이가 들수록, 그리고 내 결과물을 만들 때 드러나는 모습과 연결해 봅니다.`:""}`,
      `<b>오행 균형.</b> ${bal.text} 오행이 많고 적음 자체가 좋고 나쁨은 아닙니다. 많은 기운은 무기가 되고, 적은 기운은 생활에서 의식적으로 채울 지점을 알려줍니다. 예를 들어 부족한 기운과 연결된 색상·음식·활동·공간을 일상에 조금씩 들이는 식의 보완이 전통적으로 거론됩니다.`,
      `<b>십신 구성.</b> 십신을 무리로 묶으면 비겁 ${d.counts.비겁} · 식상 ${d.counts.식상} · 재성 ${d.counts.재성} · 관성 ${d.counts.관성} · 인성 ${d.counts.인성}입니다(세부: ${detailText}). 가장 강한 무리는 ${GROUP_INFO[topGroup].label}로 ${GROUP_INFO[topGroup].trait}이 두드러지고, 그다음은 ${GROUP_INFO[secondGroup].label}입니다. 아래 성격·연애·재물·직업 풀이는 이 구성을 근거로 풀어낸 것입니다.`,
      `<b>계산 기준.</b> 연주는 입춘, 월주는 절입 시각(태양 황경), 일주는 60갑자 순환, 시주는 2시간 구간으로 계산했습니다. 진태양시 보정은 적용하지 않고 밤 11시 이후 출생은 다음 날 일주로 봅니다. 유파에 따라 경계 시각의 해석이 달라질 수 있으니, 절기나 자정에 가까운 출생이라면 다른 만세력과 대조해보는 것도 좋습니다.`
    ])+`<h4>오행 분포</h4>${bars}`});

  const bestCat=[...fortune.cats].sort((a,b)=>b.score-a.score)[0];
  const lowCat=[...fortune.cats].sort((a,b)=>a.score-b.score)[0];
  const action=GOD_ACTION[fortune.god]||{do:"",avoid:""};
  items.push({id:"today",icon:"☀️",img:"icon-today.svg",title:"오늘의 운세",score:fortune.total+"점",
    summary:`<p class="toc-lead">오늘 ${fortune.total}점 · 가장 좋은 분야 ${bestCat.label} ${bestCat.score}점</p><p><b>해볼 일</b> ${action.do}</p><p class="muted"><b>피할 일</b> ${action.avoid}</p><p class="muted small">행운의 숫자 ${fortune.luckyNumber} · ${fortune.luckyColor} · ${fortune.luckyDir}</p>`,
    deep:paras([
      `<b>오늘의 큰 흐름.</b> 오늘 일진은 ${fortune.todayPillar.name}(${fortune.todayPillar.hanja})일이고, 내 일간 ${STEMS[saju.day.stem]}${ELEMENTS[dayEl]} 기준 십신은 <b>${fortune.god}</b>(${GOD_INFO[fortune.god].theme})입니다. ${GOD_INFO[fortune.god].summary} 오늘 총점은 ${fortune.total}점으로, ${fortune.total>=80?"흐름이 비교적 순탄해 미뤄둔 일을 추진하기 좋은 날":fortune.total>=65?"큰 기복 없이 내 페이스를 지키면 무난한 날":"무리한 확장보다 점검과 휴식에 무게를 두는 편이 나은 날"}로 봅니다.`,
      `<b>분야별 온도차.</b> 가장 점수가 높은 분야는 ${bestCat.label}(${bestCat.score}점)이고, 가장 낮은 분야는 ${lowCat.label}(${lowCat.score}점)입니다. 잘 풀리는 쪽에 먼저 시간을 쓰고, 낮은 쪽은 결정의 속도를 늦추는 식으로 하루를 배분하면 점수의 기복을 생활의 리듬으로 바꿀 수 있습니다. 아래 카드에서 분야별 한 줄 조언을 확인하세요.`,
      `<b>오늘의 행동 제안.</b> ${action.do} 반대로 ${action.avoid} ${GOD_INFO[fortune.god].good} 다만 ${GOD_INFO[fortune.god].caution}`,
      `<b>행운 요소 활용법.</b> 행운의 숫자 ${fortune.luckyNumber}, 색상 ${fortune.luckyColor}, 방향 ${fortune.luckyDir}는 오늘 일진과 내 일간의 관계에서 뽑은 가벼운 참고 요소입니다. 중요한 결정을 여기에 맡기기보다, 옷차림이나 산책 방향처럼 작은 선택에 재미로 얹는 정도가 적당합니다.`
    ])+`<div class="grid">${fortune.cats.map(c=>`<article class="mini"><h3>${c.label}</h3><div class="score">${c.score}점</div><p>${c.text}</p></article>`).join("")}</div><p class="lucky"><span>행운의 숫자 ${fortune.luckyNumber}</span><span>행운의 색상 ${fortune.luckyColor}</span><span>행운의 방향 ${fortune.luckyDir}</span></p>`});

  items.push({id:"personality",icon:"🌿",img:"icon-personality.svg",title:"성격·기질",score:GROUP_INFO[topGroup].trait,
    summary:`<p class="toc-lead">${STEMS[saju.day.stem]}${ELEMENTS[dayEl]} 일간 · ${ELEMENT_TRAIT[dayEl]}</p><p>${STEM_DESC[saju.day.stem]} 가장 강한 십신 무리는 ${GROUP_INFO[topGroup].label}라 ${GROUP_INFO[topGroup].trait}이 두드러집니다.</p>`,
    deep:paras([
      `<b>타고난 기본값 — 일간 ${STEMS[saju.day.stem]}${ELEMENTS[dayEl]}.</b> ${STEM_DESC[saju.day.stem]} 일간은 사주에서 '나'를 뜻하므로, 이 성향은 의식하지 않아도 반복되는 선택 패턴으로 나타나기 쉽습니다. 강점으로 쓰면 ${ELEMENT_TRAIT[dayEl]}의 방향으로 일이 풀리고, 과해지면 같은 특성이 단점으로 뒤집힐 수 있어 스스로의 기본값을 아는 것만으로 조절이 쉬워집니다.`,
      `<b>태어난 계절의 색 — ${season.name} 월주(${saju.month.name}).</b> ${season.text} 월주는 사회생활의 무대와 일하는 방식을 보여주는 자리라, 같은 일간이라도 월주가 다르면 밖으로 드러나는 모습이 달라집니다. 내 월주 십신은 ${monthGod}(${GOD_INFO[monthGod].theme})으로, ${GOD_INFO[monthGod].summary}`,
      `<b>가장 강한 무리 — ${GROUP_INFO[topGroup].label} ${d.counts[topGroup]}개.</b> 십신 무리 중 이 기운이 가장 많아 ${GROUP_INFO[topGroup].trait}이 성격의 전면에 서기 쉽습니다. 그다음으로 강한 ${GROUP_INFO[secondGroup].label}(${d.counts[secondGroup]}개)이 보조 축이 되어, 상황에 따라 두 얼굴을 번갈아 쓰는 모습이 나타날 수 있습니다. 세부 십신은 ${detailText} 순으로 잡힙니다.`,
      `<b>오행으로 보는 기질의 균형.</b> ${bal.text} 스트레스를 받을 때는 많은 기운 쪽으로 더 기울기 쉬우니, 부족한 기운과 연결된 활동을 일부러 일정에 넣는 것이 균형 회복에 도움이 된다고 봅니다.`,
      `<b>사람들과의 관계 방식.</b> 비겁이 ${d.counts.비겁}개, 식상이 ${d.counts.식상}개, 인성이 ${d.counts.인성}개입니다. ${d.counts.비겁>=3?"동료·친구와의 연대가 힘이 되지만 경쟁심도 함께 커지기 쉬워, 몫과 역할을 먼저 정해두면 관계가 오래 갑니다.":d.counts.식상>=3?"표현하고 나누는 데서 에너지가 차오르는 편이라, 생각을 말과 글로 자주 꺼낼수록 컨디션이 좋아집니다.":d.counts.인성>=3?"배우고 챙김받는 관계에서 안정감을 느끼는 편이라, 좋은 스승과 선배를 곁에 두는 것이 큰 자산이 됩니다.":"관계에서 한쪽으로 크게 기울지 않아 상대에 맞춰 온도를 조절하는 편입니다. 다만 속마음을 너무 오래 아끼지 않는 것이 중요합니다."} 성격 풀이는 경향의 지도일 뿐, 실제 모습은 살아온 환경과 선택이 함께 만듭니다.`
    ])});

  const dh=d.love.dohwa;
  items.push({id:"love",icon:"💗",img:"icon-love.svg",title:"연애운",score:fieldByKey.love.score+"점",
    summary:`<p class="toc-lead">올해 연애운 ${fieldByKey.love.score}점 · 재회운 ${d.love.reunion.score}점</p><p>${dh.has?`도화가 ${dh.where.join("·")}에 있어 이성에게 눈에 띄기 쉬운 편입니다.`:"도화가 드러나 있지 않아 함께 시간을 보내며 정이 쌓이는 인연이 잘 맞습니다."} 배우자궁 십신은 ${d.love.spouseGod}입니다.</p>`,
    deep:paras([
      `<b>매력의 결 — 도화.</b> ${dh.has?`사주의 ${dh.where.join("·")}에 도화(${dh.targets.map(b=>BRANCHES[b]).join("·")})가 있어, 처음 만난 자리에서도 인상이 남고 이성에게 눈에 띄기 쉬운 편입니다. 도화가 강할수록 인연의 문은 넓어지지만, 그만큼 관계의 경계와 약속을 분명히 할 때 좋은 인연이 오래 갑니다. 가벼운 만남에 에너지가 새지 않도록, 마음이 가는 사람에게 집중하는 선택이 중요합니다.`:`사주 안에 도화가 드러나 있지 않습니다. 이는 연애운이 약하다는 뜻이 아니라, 화려한 첫인상보다 함께 시간을 보내며 신뢰가 쌓이는 인연이 잘 맞는다는 뜻으로 봅니다. 모임·취미·일처럼 반복해서 얼굴을 보는 자리에서 인연이 싹트기 쉬우니, 생활 반경을 꾸준히 넓히는 것이 방법입니다.`}`,
      `<b>배우자궁(일지 ${BRANCHES[d.love.spouseBranch]})이 말하는 인연의 모습.</b> 십신은 ${d.love.spouseGod}입니다. ${d.love.spouseText} 배우자궁은 결혼 이후의 생활 리듬까지 보여주는 자리라, 연애 초기의 설렘보다 함께 살 때의 합을 가늠하는 기준으로도 읽습니다.`,
      `<b>사주 안 인연 기운의 양.</b> 재성은 ${d.counts.재성}개, 관성은 ${d.counts.관성}개, 식상은 ${d.counts.식상}개입니다. ${gender==="male"?"남성 사주에서는 재성을 이성·배우자 기운으로 주로 봅니다.":gender==="female"?"여성 사주에서는 관성을 이성·배우자 기운으로 주로 봅니다.":"성별을 선택하지 않아 재성과 관성을 함께 봅니다. 성별을 고르면 시기 해석이 더 또렷해집니다."} ${(d.counts.재성+d.counts.관성)>=4?"인연 기운이 넉넉한 편이라 만남의 기회는 자주 오는 대신, 고르는 기준을 세워두는 것이 중요합니다.":(d.counts.재성+d.counts.관성)>=2?"인연 기운이 적당히 자리 잡아, 시기가 맞을 때 관계가 깊어지기 쉬운 구성입니다.":"인연 기운이 옅은 편이라, 운이 들어오는 해에 만남을 적극적으로 만드는 노력이 결과를 바꿉니다."} 식상이 ${d.counts.식상>=2?"강해 표현으로 마음을 전하는 데 능하니, 그 장점을 아끼지 마세요.":"약한 편이라 속마음을 말로 꺼내는 연습이 관계의 온도를 올립니다."}`,
      `<b>올해의 연애 흐름.</b> ${fieldByKey.love.text}`,
      `<b>재회운 ${d.love.reunion.score}점.</b> ${d.love.reunion.text}`
    ])+`<h4>연애 시기 흐름 (앞으로 5년)</h4>${timingList(d.love.timing,"앞으로 5년 안에 인연 기운이 특별히 강하게 잡히는 해는 없습니다. 일상 속 만남을 꾸준히 넓히는 쪽이 좋습니다.")}`+paras([
      `<b>실천 조언.</b> ${fieldByKey.love.tips.join(" ")} 인연의 시기는 문이 열리는 때를 알려줄 뿐, 그 문으로 들어갈지는 결국 두 사람의 선택과 태도가 정합니다.`
    ])});

  items.push({id:"money",icon:"💰",img:"icon-money.svg",title:"재물운",score:fieldByKey.money.score+"점",
    summary:`<p class="toc-lead">올해 재물운 ${fieldByKey.money.score}점</p><p>재성 ${d.money.counts.재성}개 · 식상 ${d.money.counts.식상}개 · 비겁 ${d.money.counts.비겁}개입니다. ${d.money.counts.재성>=2?"돈의 흐름을 읽는 감각이 좋은 편입니다.":d.money.counts.재성===1?"한 가지 수입원을 깊게 파는 전략이 맞습니다.":"수입보다 지출 구조를 먼저 잡는 것이 재물을 키우는 길입니다."}</p>`,
    deep:paras([
      `<b>돈이 들어오는 통로 — 재성과 식상.</b> ${d.money.text} 명리에서는 재성을 돈 자체, 식상을 돈을 만들어내는 재능과 생산 활동으로 봅니다. 두 기운의 조합이 '어떻게 벌고 어떻게 지키는가'의 기본 설계를 보여줍니다.`,
      `<b>돈이 새는 통로 — 비겁 ${d.money.counts.비겁}개.</b> ${d.money.counts.비겁>=3?"비겁이 강해 사람 때문에 돈이 새기 쉬운 구조입니다. 동업·보증·빌려주는 돈·공동 지출은 조건을 문서로 남기고, 거절할 기준을 미리 정해두세요. 반대로 동료와 함께 판을 키우는 일에서는 이 기운이 추진력이 됩니다.":d.money.counts.비겁===2?"비겁이 적당해 협업과 독립의 균형을 잡기 좋은 편입니다. 다만 경쟁심에 지출이 커지는 순간만 조심하면 됩니다.":"비겁이 약해 남과 비교해 쓰는 돈은 적은 편입니다. 대신 혼자 결정하는 큰 지출은 한 번 더 검토하는 습관이 자산을 지킵니다."}`,
      `<b>올해의 재물 흐름.</b> ${fieldByKey.money.text}`,
      `<b>오행 균형과 돈 습관.</b> ${bal.text} 재물 관점에서는 부족한 기운을 채우는 소비(배움·건강·도구)에는 인색하지 않되, 많은 기운 쪽으로 과해지는 소비는 줄이는 식으로 지출의 방향을 잡으면 균형이 좋아진다고 봅니다.`,
      `<b>실천 조언.</b> ${fieldByKey.money.tips.join(" ")} 아래 돈 흐름이 활발해지는 해에는 수입 기회를 넓히되, 그해 번 돈의 일부를 먼저 떼어 안전 자산으로 옮겨두면 흐름이 꺾이는 해에도 흔들리지 않습니다. 재물 풀이는 흐름을 읽는 참고용이며, 투자·대출 결정은 실제 재무 상태와 전문가 조언을 근거로 하세요.`
    ])+`<h4>돈 흐름이 활발해지는 해 (앞으로 6년)</h4>${timingList(d.money.timing,"앞으로 6년 안에 재성 기운이 강하게 들어오는 해는 잡히지 않습니다. 지출 구조를 다듬고 수입원을 하나씩 늘리는 준비 기간으로 쓰세요.")}`});

  items.push({id:"work",icon:"💼",img:"icon-work.svg",title:"직업운",score:fieldByKey.work.score+"점",
    summary:`<p class="toc-lead">올해 직업운 ${fieldByKey.work.score}점</p><p>가장 강한 무리는 ${GROUP_INFO[topGroup].label}로 ${GROUP_INFO[topGroup].trait}이 무기입니다. 잘 맞는 방향은 ${d.work.jobs}입니다.</p>`,
    deep:paras([
      `<b>무기가 되는 기운 — ${GROUP_INFO[topGroup].label}.</b> ${d.work.text}`,
      `<b>잘 맞는 직업군.</b> ${d.work.jobs} 쪽이 사주의 강한 기운과 결이 맞습니다.${d.work.secondJobs?` 여기에 ${GROUP_INFO[secondGroup].label}의 방향인 ${d.work.secondJobs}을(를) 보조 축으로 얹으면, 한 가지 일 안에서도 차별화가 생깁니다.`:""} 직업군은 이름보다 '일하는 방식'이 핵심입니다. 같은 직무라도 자율성이 있는지, 사람을 상대하는지, 결과물이 눈에 보이는지에 따라 맞는 정도가 달라집니다.`,
      `<b>조직과의 거리 — 관성 ${d.counts.관성}개 · 인성 ${d.counts.인성}개.</b> ${d.counts.관성>=2?"관성이 강해 규칙과 평가가 있는 조직에서 신뢰를 쌓아 올라가는 길이 잘 맞습니다. 직함과 공식 인정이 동기부여가 되는 편입니다.":d.counts.관성===0?"관성이 없어 상사의 틀보다 자율성이 보장되는 환경에서 실력이 나옵니다. 프리랜서·창업·전문직처럼 내 이름으로 일하는 구조를 검토할 만합니다.":"관성이 적당해 조직 생활도 가능하지만, 내 영역이 분명할 때 더 빛나는 편입니다."} ${d.counts.인성>=2?"인성이 강해 자격·학위·전문 지식이 커리어의 지렛대가 되니, 배움에 쓰는 시간을 비용이 아닌 투자로 보세요.":d.counts.인성===0?"인성이 약해 이론보다 현장에서 부딪혀 배우는 속도가 빠릅니다. 멘토보다 실전 경험이 스승인 타입입니다.":"인성이 적당해 필요한 공부를 골라 채우면 승진과 이직의 문이 넓어집니다."}`,
      `<b>올해의 직업 흐름.</b> ${fieldByKey.work.text} 올해 월운 ${pf.month.pillar.name}(${pf.month.god})의 흐름까지 겹쳐 보면, 이번 달은 ${GOD_INFO[pf.month.god].theme}의 기운이 앞에 서는 달입니다.`,
      `<b>실천 조언.</b> ${fieldByKey.work.tips.join(" ")} 아래 시기가 좋은 해에는 이직·승진·자격 도전을 배치하고, 그렇지 않은 해에는 실력과 포트폴리오를 쌓는 준비기로 쓰는 식으로 커리어의 속도를 조절해보세요.`
    ])+`<h4>커리어 기회가 커지는 해 (앞으로 6년)</h4>${timingList(workTiming,"앞으로 6년 안에 관성·인성 기운이 강하게 들어오는 해는 잡히지 않습니다. 실력과 기록을 쌓아두면 기회가 왔을 때 바로 잡을 수 있습니다.")}`});

  items.push({id:"health",icon:"🩺",img:"icon-health.svg",title:"건강운",score:fieldByKey.health.score+"점",
    summary:`<p class="toc-lead">올해 건강운 ${fieldByKey.health.score}점</p><p>오행 중 ${ELEMENTS[bal.weakIdx]} 기운이 상대적으로 적고 ${ELEMENTS[bal.strongIdx]} 기운이 많습니다. 수면과 식사 시간을 일정하게 지키는 것이 기본입니다.</p>`,
    deep:paras([
      `<b>오행 균형으로 보는 컨디션의 결.</b> ${bal.text} 전통 명리에서는 오행의 치우침을 몸과 마음의 경향으로 읽어왔습니다. 많은 기운 쪽은 과해지기 쉬운 부분, 적은 기운 쪽은 의식해서 챙길 부분을 알려주는 지도 정도로 받아들이면 적당합니다.`,
      `<b>올해의 건강 흐름.</b> ${fieldByKey.health.text}`,
      `<b>생활 리듬 제안.</b> ${fieldByKey.health.tips.join(" ")} 여기에 더해, ${bal.weakIdx===0?"아침 햇빛을 받으며 걷는 가벼운 활동으로 하루를 여는 습관이 기운을 깨우는 데 도움이 됩니다.":bal.weakIdx===1?"몸을 따뜻하게 유지하고 땀이 나는 운동을 주 2~3회 넣으면 순환의 리듬이 좋아지기 쉽습니다.":bal.weakIdx===2?"식사 시간을 규칙적으로 지키고 과식을 피하는 것만으로 컨디션의 바닥이 단단해집니다.":bal.weakIdx===3?"호흡이 깊어지는 유산소 운동과 정리된 수면 환경이 회복의 질을 올립니다.":"수분 섭취와 충분한 수면, 늦은 밤 화면 시간을 줄이는 습관이 회복력을 지키는 기본입니다."}`,
      `<b>마음 건강.</b> 사주에서 인성은 마음의 안식처, 식상은 감정의 배출구로 봅니다. 인성 ${d.counts.인성}개 · 식상 ${d.counts.식상}개 기준으로, ${d.counts.식상===0?"감정을 안에 쌓아두기 쉬운 편이라, 말하거나 쓰는 배출구를 의식적으로 만드는 것이 중요합니다.":d.counts.인성===0?"쉬는 법을 배우는 것이 과제인 편이라, 아무것도 하지 않는 시간을 일정에 먼저 넣어두세요.":"마음을 다스릴 자원과 배출구가 함께 있어, 루틴만 지키면 회복이 빠른 편입니다."} 우울감이나 불안이 길어지면 운세보다 전문가 상담을 먼저 받으세요.`,
      `<b>꼭 기억할 점.</b> 건강 풀이는 생활 습관을 돌아보는 참고용 콘텐츠이며 질병을 진단하거나 예측하지 않습니다. 몸에 이상이 느껴지면 운세 해석보다 병원 진료를 먼저 받고, 정기 검진 일정을 챙기는 것이 가장 확실한 건강운 관리입니다.`
    ])});

  items.push({id:"newyear",icon:"🎍",img:"icon-newyear.svg",title:"신년운세",score:d.effYear+"년 "+d.saeun.name,
    summary:`<p class="toc-lead">${d.effYear}년 ${d.saeun.name}(${d.saeun.hanja})년 · 십신 ${d.saeunGod}</p><p>${d.saeunInfo.summary} 가장 흐름이 좋은 달은 ${d.bestMonth.term}월운(${d.bestMonth.score}점), 여유를 둘 달은 ${d.lowMonth.term}월운(${d.lowMonth.score}점)입니다.</p>`,
    deep:paras([
      `<b>올해의 큰 기운 — 세운 ${d.saeun.name}(${d.saeun.hanja}).</b> 내 일간 기준 천간 십신은 <b>${d.saeunGod}</b>(${d.saeunInfo.theme}), 지지 속 기운은 ${d.saeunBranchGod}입니다. ${d.saeunInfo.summary} ${d.saeunInfo.good} 다만 ${d.saeunInfo.caution} 연운은 입춘을 기준으로 바뀌므로 1월부터 입춘 전까지는 전해 세운으로 풀이합니다.`,
      `<b>올해와 내 사주의 관계.</b> 세운 지지와 배우자궁(일지)의 관계는 ${branchRelation(d.saeun.branch,saju.day.branch).label}입니다. ${branchRelation(d.saeun.branch,saju.day.branch).score>=12?"합이 되어 사람과의 흐름이 부드럽고, 관계에서 얻는 기회가 많은 해로 봅니다.":branchRelation(d.saeun.branch,saju.day.branch).score<0?"충이 되어 일정과 관계에 변동이 생기기 쉬우니, 큰 결정에는 완충 기간을 두는 편이 좋습니다.":"큰 충돌 없이 내 페이스를 지키기 좋은 해입니다."} 가장 흐름이 좋은 달은 ${d.bestMonth.term}월운(${d.bestMonth.pillar.name}, ${d.bestMonth.score}점)이라 중요한 일정을 배치하기 좋고, ${d.lowMonth.term}월운(${d.lowMonth.pillar.name}, ${d.lowMonth.score}점)에는 무리한 확장을 줄이고 점검에 무게를 두세요. 월별 자세한 흐름은 아래 '올해 월별 흐름' 목차에서 볼 수 있습니다.`
    ])+`<h4>분야별 올해 풀이</h4><div class="grid">${d.fields.map(f=>`<article class="mini"><h3>${f.label}운</h3><div class="score">${f.score}점</div><p>${f.text}</p><ul>${f.tips.map(t=>`<li>${t}</li>`).join("")}</ul></article>`).join("")}</div>`+paras([
      `<b>올해를 쓰는 법.</b> 세운은 1년짜리 날씨와 같아서, 타고난 사주와 대운이라는 지형 위에서 체감을 바꿉니다. 좋은 달에 추진하고 여유 둘 달에 정비하는 식으로 일정의 강약을 조절하면 같은 운도 더 잘 쓸 수 있습니다. 연말에는 올해 세운 ${d.saeunGod}의 주제인 ${d.saeunInfo.theme}에서 무엇을 얻었는지 한 번 정리해두면 다음 해 계획이 또렷해집니다.`
    ])});

  items.push({id:"monthly",icon:"🗓️",img:"icon-monthly.svg",title:"올해 월별 흐름",score:"12개월",
    summary:`<p class="toc-lead">가장 좋은 달 ${d.bestMonth.term}월운 ${d.bestMonth.score}점 · 여유 둘 달 ${d.lowMonth.term}월운 ${d.lowMonth.score}점</p><p>월운은 달력의 1일이 아니라 절기(입춘·경칩 등)를 기준으로 바뀝니다. 심화풀이를 누르면 12개월 각각의 흐름을 볼 수 있습니다.</p>`,
    deep:paras([
      `<b>월별 흐름을 읽는 법.</b> 사주의 달은 절기를 기준으로 나뉩니다. 입춘부터 경칩 전까지가 인월, 경칩부터 청명 전까지가 묘월인 식이라, 달력의 월과 며칠씩 어긋납니다. 아래 카드는 ${d.effYear}년 세운 아래 12개 월운을 내 일간 기준 십신과 일지와의 관계로 점수화한 것입니다. 점수가 높은 달에는 중요한 일정을, 낮은 달에는 점검과 휴식을 배치하는 식으로 쓰면 됩니다.`,
      `<b>올해의 강약 지도.</b> 가장 흐름이 좋은 달은 ${d.bestMonth.term}월운(${d.bestMonth.pillar.name}, ${d.bestMonth.score}점, ${d.bestMonth.theme})이고, 여유를 둘 달은 ${d.lowMonth.term}월운(${d.lowMonth.pillar.name}, ${d.lowMonth.score}점, ${d.lowMonth.theme})입니다. 다만 월운 점수는 그달의 '날씨'일 뿐이라, 준비된 사람에게는 낮은 달도 정비의 기회가 되고 준비 없는 높은 달은 그냥 지나가기도 합니다.`
    ])+`<div class="grid deep-months">${d.months.map(mo=>`<article class="mini"><h3>${mo.term}월운 · ${mo.pillar.name}</h3><div class="score">${mo.score}점</div><p class="muted small">${mo.approx} 무렵부터 · 십신 ${mo.god} · ${mo.theme} · 일지와의 관계 ${mo.rel}</p><p>${mo.text}</p><p><b>힘쓰면 좋은 일</b> ${mo.focus}</p><p class="muted"><b>조심할 점</b> ${mo.caution}</p></article>`).join("")}</div>`+paras([
      `<b>활용 팁.</b> 이사·계약·시험·행사처럼 날짜를 고를 수 있는 일은 점수가 높은 달의 앞부분에, 건강검진·정리·공부처럼 안으로 채우는 일은 점수가 낮은 달에 배치해보세요. 달이 바뀌는 절기 무렵에는 컨디션과 일정에 여유를 두는 것도 전통적으로 권하는 방법입니다.`
    ])});

  if(d.daeunDetail){
    items.push({id:"daeun",icon:"🌊",img:"icon-daeun.svg",title:"대운 해석",score:d.daeunDetail.startAge+"세부터",
      summary:`<p class="toc-lead">${d.daeunDetail.forward?"순행":"역행"} 대운 · ${d.daeunDetail.startAge}세부터 10년마다 교체</p><p>${currentDaeun?`지금은 약 ${ageNow}세로 <b>${currentDaeun.age}~${currentDaeun.endAge}세 ${currentDaeun.pillar.name} 대운</b>(${currentDaeun.god} · ${currentDaeun.theme}) 구간입니다.`:"연령 구간별 대운 흐름을 심화풀이에서 확인할 수 있습니다."}</p>`,
      deep:paras([
        `<b>대운이란.</b> 대운은 태어난 달의 기둥(월주)에서 출발해 10년마다 바뀌는 큰 흐름으로, 인생의 계절에 비유합니다. 타고난 사주가 지형이라면 대운은 그 위를 지나는 기후라, 같은 사람도 대운에 따라 잘 풀리는 영역이 달라집니다. 내 대운은 ${d.daeunDetail.forward?"순행":"역행"}으로 ${d.daeunDetail.startAge}세부터 시작해 10년 단위로 이어집니다. 대운수는 절입까지의 거리를 3으로 나눠 구하므로, 실제 체감 전환은 생일 무렵부터 서서히 온다고 봅니다.`,
        currentDaeun?`<b>지금 지나는 대운.</b> 약 ${ageNow}세인 지금은 ${currentDaeun.age}~${currentDaeun.endAge}세 ${currentDaeun.pillar.name}(${currentDaeun.pillar.hanja}) 대운, 십신 ${currentDaeun.god}(${currentDaeun.theme}) 구간입니다. ${currentDaeun.text} ${currentDaeun.good} 다만 ${currentDaeun.caution} 이 10년의 주제를 알고 일정을 짜면, 세운의 해마다 흔들리는 폭이 줄어듭니다.`:`<b>대운 구간 안내.</b> 아래 카드에서 연령 구간별 대운을 확인할 수 있습니다. 지금 나이에 해당하는 구간을 먼저 읽고, 다음 대운의 주제를 미리 준비하는 식으로 활용하세요.`
      ])+`<div class="grid">${d.daeunDetail.list.map(x=>`<article class="mini"><h3>${x.age}~${x.endAge}세 · ${x.pillar.name} 대운</h3><div class="score">${x.score}점</div><p class="muted small">${x.pillar.hanja} · ${x.god} · ${x.theme} · 일지와의 관계 ${x.rel}${currentDaeun&&x.age===currentDaeun.age?" · <b>지금 구간</b>":""}</p><p>${x.text}</p><p><b>힘쓰면 좋은 일</b> ${x.good}</p><p class="muted"><b>조심할 점</b> ${x.caution}</p></article>`).join("")}</div>`+paras([
        `<b>대운을 쓰는 법.</b> 대운 점수가 높은 구간에는 판을 넓히는 결정(이직·창업·이사·결혼)을, 낮은 구간에는 실력과 자산을 다지는 결정을 배치하는 것이 전통적인 활용법입니다. 다만 대운은 경향의 지도일 뿐 운명을 고정하지 않습니다. 같은 대운에서도 준비한 사람과 그렇지 않은 사람의 결과는 크게 달라집니다.`
      ])});
  }else{
    items.push({id:"daeun",icon:"🌊",img:"icon-daeun.svg",title:"대운 해석",score:"성별 선택 필요",
      summary:`<p class="toc-lead">성별을 선택하면 대운까지 계산해드립니다.</p><p>대운 방향(순행·역행)이 성별과 연간의 음양으로 정해지기 때문입니다. 위 입력에서 성별을 고르고 다시 사주를 보세요.</p>`,
      deep:paras([
        `<b>대운이란.</b> 대운은 태어난 달의 기둥(월주)에서 출발해 10년마다 바뀌는 큰 흐름으로, 인생의 계절에 비유합니다. 타고난 사주가 지형이라면 대운은 그 위를 지나는 기후라, 같은 사람도 대운에 따라 잘 풀리는 영역이 달라집니다.`,
        `<b>왜 성별이 필요한가.</b> 대운이 월주에서 앞으로 나아가는지(순행) 거꾸로 가는지는 연간의 음양과 성별의 조합으로 정합니다. 양간 해에 태어난 남성과 음간 해에 태어난 여성은 순행, 그 반대는 역행입니다. 그래서 성별을 모르면 대운의 방향과 시작 나이를 확정할 수 없습니다.`,
        `<b>보는 방법.</b> 위 입력 폼에서 성별을 선택하고 다시 '사주 보기'를 누르면, 이 목차에 ${"10년 단위 대운 8개 구간"}의 십신·주제·힘쓸 일·조심할 점이 전부 무료로 생성됩니다. 입력값은 서버로 보내지 않고 이 브라우저 안에서만 계산합니다.`
      ])+`<p><a class="btn primary" href="#sajuCard">성별 선택하러 가기</a></p>`});
  }

  items.push(nameItemHtml(nameFortune(meta&&meta.name,counts)));

  items.push({id:"compat",icon:"💞",img:"icon-compat.svg",title:"궁합",score:"두 사람 입력",
    summary:`<p class="toc-lead">내 일주는 ${saju.day.name}, 배우자궁 십신은 ${d.love.spouseGod}입니다.</p><p>아래 궁합 보기에서 두 사람의 생년월일을 넣으면 점수와 관계를 바로 계산해드립니다.</p><p><a class="btn" href="#compatCard">궁합 보러 가기</a></p>`,
    deep:paras([
      `<b>궁합을 읽는 기준.</b> 이 사이트의 궁합은 두 사람의 일간 오행 관계(상생·상극·같음), 배우자궁인 일지끼리의 합·충, 그리고 띠(연지) 관계를 함께 봅니다. 일간은 가치관과 기질의 결, 일지는 함께 살 때의 생활 리듬, 띠는 집안과 배경의 분위기를 보여주는 자리로 해석합니다.`,
      `<b>내 사주에서 보는 인연의 결.</b> 내 일주는 ${saju.day.name}이고 배우자궁 십신은 ${d.love.spouseGod}입니다. ${d.love.spouseText} ${dh.has?"도화가 있어 인상이 남는 편이라, 첫 만남의 호감을 신뢰로 바꾸는 꾸준함이 궁합 점수보다 중요합니다.":"도화가 드러나 있지 않아, 반복해서 만나는 자리에서 정이 쌓이는 인연이 잘 맞습니다."}`,
      `<b>점수가 낮게 나와도.</b> 충이 있는 궁합은 부딪힘이 잦다는 뜻이지 헤어져야 한다는 뜻이 아닙니다. 실제로는 서로 다른 기운이 자극이 되어 성장하는 커플도 많습니다. 점수보다 중요한 것은 갈등이 생겼을 때 대화로 푸는 방식이 맞는가이며, 이는 사주가 아니라 두 사람이 만드는 것입니다.`,
      `<b>궁합을 잘 쓰는 법.</b> 아래 궁합 보기에서 두 사람의 양력 생년월일을 넣어 점수와 관계 설명을 확인하세요. 음력 생일이라면 위 사주 입력에서 변환된 양력 날짜를 확인해 넣으면 됩니다. 결과를 대화의 소재로 삼되, 상대에 대한 판단은 실제 행동과 시간을 근거로 하세요.`
    ])+`<p><a class="btn primary" href="#compatCard">궁합 보러 가기</a></p>`});

  return items;
}
function tocItemHtml(item){
  return `<article class="toc-item" data-toc="${item.id}">
  <div class="toc-head"><h3><span class="toc-title">${item.img?`<img class="toc-icon" src="assets/img/${item.img}" alt="" loading="lazy" decoding="async">`:item.icon} ${item.title}</span><span class="toc-score">${esc(item.score)}</span></h3>
  <div class="toc-controls" role="group" aria-label="${item.title} 보기 방식 선택">
  <button type="button" class="toc-btn" data-mode="summary" aria-expanded="false" aria-controls="toc-panel-${item.id}">요약</button>
  <button type="button" class="toc-btn" data-mode="deep" aria-expanded="false" aria-controls="toc-panel-${item.id}">심화풀이</button>
  </div></div>
  <div class="toc-panel" id="toc-panel-${item.id}" hidden></div></article>`;
}

function renderDeep(saju,birth,gender){
  const box=$("deepResult"); if(!box) return;
  box.innerHTML=`
  <p class="deep-free">심화 풀이가 위 사주 결과 목차에 준비됐습니다. 전부 무료이고 잠금도 결제도 없습니다.</p>
  <p>결과 화면에서 궁금한 제목의 <b>심화풀이</b> 버튼을 누르면 그 항목만 자세히 펼쳐집니다. 짧게 보고 싶으면 <b>요약</b> 버튼을 누르세요. 처음에는 전부 접혀 있어 제목만 보입니다.</p>
  <p><button class="btn primary" type="button" id="deepJumpBtn">결과 목차로 가기</button></p>
  <p class="muted small">입력한 생년월일은 서버로 보내지 않고 이 브라우저 안에서만 계산했습니다.</p>`;
  const btn=$("deepJumpBtn");
  if(btn) btn.addEventListener("click",()=>{
    const target=$("sajuResult");
    if(target) target.scrollIntoView({behavior:"smooth",block:"start"});
  });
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
  const timeVal=$("birthTime").value||"12:00";
  const hour=unknown?null:Number(timeVal.split(":")[0]);
  const gender=$("gender")?$("gender").value:"";
  const nameVal=$("personName")?$("personName").value.trim():"";
  const saju=calcSaju(y,m,d,hour);
  const counts=elementCounts(saju);
  const strong=ELEMENTS[counts.indexOf(Math.max(...counts))];
  const fortune=fortuneFor(saju,todayStr());
  const keyword=`${STEMS[saju.day.stem]}${ELEMENTS[stemElement(saju.day.stem)]} 일간(${ELEMENT_TRAIT[stemElement(saju.day.stem)]}) · ${strong} 기운이 강한 사주`;
  lastResult={saju,fortune,keyword,dateVal,unknown,cal,leap,gender,time:timeVal,name:nameVal};
  const items=buildResultItems(saju,{y,m,d,hour},gender,fortune,keyword,counts,{dateVal,solarNote,unknown,timeVal,name:nameVal});
  const itemById={}; items.forEach(it=>{itemById[it.id]=it;});
  const ch=characterFor(saju.day.stem);
  $("sajuResult").innerHTML=`
  <div class="result-head">
    <div class="char-card" style="--char-bg:${ch.color};--char-dark:${ch.dark}">
      <img class="char-img" src="${ch.img}" alt="${ch.name} 캐릭터 일러스트" width="120" height="120" decoding="async">
      <div><p class="char-name">내 사주 캐릭터 · ${ch.name}</p>
      <p class="char-title">${ch.title} 일간 — ${ch.trait}</p>
      <p class="char-desc"><b>강점</b> ${ch.strength}<br><b>조심할 점</b> ${ch.caution}</p></div>
    </div>
    ${nameVal?`<p class="result-name">${esc(nameVal)}님의 사주</p>`:""}
    <p class="summary-key">${esc(keyword)}</p>
    <p class="element-strip" aria-label="오행 상징">${ELEMENTS.map((e,i)=>elementImg(i,"element-icon")).join("")}</p>
    <p class="muted">${esc(dateVal)}${esc(solarNote)}${unknown?" (시간 모름)":" "+esc(timeVal)} · ${ANIMALS[saju.year.branch]}띠 · 오늘 운세 ${fortune.total}점</p>
    <p class="toc-hint">궁금한 제목에서 <b>요약</b>이나 <b>심화풀이</b>를 눌러보세요. 처음에는 전부 접혀 있고, 같은 버튼을 다시 누르면 접힙니다. 전부 무료입니다.</p>
  </div>
  <div class="toc-list">${items.map(tocItemHtml).join("")}</div>
  ${cpBoxHtml()}
  <p class="action-row"><button class="btn" type="button" id="shareBtn">결과 공유하기</button>
  <button class="btn" type="button" id="copyBtn">결과 복사</button>
  <button class="btn" type="button" id="imgBtn">결과 이미지 저장</button>
  <button class="btn" type="button" id="imgShareBtn">결과 이미지 공유</button>
  <button class="btn" type="button" id="saveBtn">이 기기에 내 사주 저장</button></p>
  <p class="muted small">저장은 이 기기 브라우저 안에만 됩니다. 서버로 보내지 않으며, 다음에 들어오면 결과 목차를 바로 보여드립니다. 운세 풀이는 참고용 콘텐츠입니다.</p>`;
  document.querySelectorAll(".toc-item").forEach(el=>{
    const item=itemById[el.dataset.toc]; if(!item) return;
    const panel=el.querySelector(".toc-panel");
    const buttons=[...el.querySelectorAll(".toc-btn")];
    let currentMode=null;
    buttons.forEach(btn=>{
      btn.addEventListener("click",()=>{
        const mode=btn.dataset.mode;
        if(currentMode===mode){
          currentMode=null;
          panel.hidden=true; panel.innerHTML="";
          buttons.forEach(b=>{b.classList.remove("active");b.setAttribute("aria-expanded","false");});
          return;
        }
        currentMode=mode;
        panel.innerHTML=mode==="summary"?item.summary:item.deep;
        panel.hidden=false;
        buttons.forEach(b=>{
          const on=b.dataset.mode===mode;
          b.classList.toggle("active",on);
          b.setAttribute("aria-expanded",on?"true":"false");
        });
      });
    });
  });
  $("shareBtn").addEventListener("click",async()=>{
    const text=`내 사주 캐릭터는 ${ch.emoji} ${ch.name}(${ch.title})! 내 사주팔자: ${saju.year.name}년 ${saju.month.name}월 ${saju.day.name}일${saju.time?" "+saju.time.name+"시":""} · 오늘 운세 ${fortune.total}점 (사주레이더)`;
    try{
      if(navigator.share){await navigator.share({title:"사주레이더",text,url:location.href});}
      else{await navigator.clipboard.writeText(text+" "+location.href);$("shareBtn").textContent="복사됐어요";}
    }catch(e){/* 사용자가 취소한 경우 */}
  });
  const resultText=`내 사주 캐릭터는 ${ch.emoji} ${ch.name}(${ch.title})! 내 사주팔자: ${saju.year.name}년 ${saju.month.name}월 ${saju.day.name}일${saju.time?" "+saju.time.name+"시":""} · ${keyword} · 오늘 운세 ${fortune.total}점 (사주레이더)`;
  $("copyBtn").addEventListener("click",async()=>{
    try{await navigator.clipboard.writeText(resultText+" "+location.href);$("copyBtn").textContent="복사됐어요";}
    catch(e){$("copyBtn").textContent="복사 실패 — 공유 버튼을 써보세요";}
  });
  $("saveBtn").addEventListener("click",()=>{
    try{
      localStorage.setItem("sajuRadar.profile",JSON.stringify({date:dateVal,time:timeVal,unknown,cal,leap,gender,name:nameVal}));
      $("saveBtn").textContent="저장됐어요 (이 기기에만)";
      renderSavedBanner(false);
    }catch(e){$("saveBtn").textContent="저장 실패";}
  });
  $("imgBtn").addEventListener("click",()=>downloadResultImage(saju,fortune,keyword));
  $("imgShareBtn").addEventListener("click",async()=>{
    const btn=$("imgShareBtn");
    try{
      const blob=await resultImageBlob(saju,fortune,keyword);
      const file=new File([blob],"saju-radar-result.png",{type:"image/png"});
      if(navigator.canShare&&navigator.canShare({files:[file]})){
        await navigator.share({title:"사주레이더",text:resultText,files:[file]});
        btn.textContent="이미지 공유했어요";
      }else{
        downloadResultImage(saju,fortune,keyword);
        btn.textContent="공유 미지원이라 이미지로 저장했어요";
      }
    }catch(e){ if(e&&e.name!=="AbortError") btn.textContent="이미지 공유 실패 — 저장을 써보세요"; }
  });
  renderDeep(saju,{y,m,d,hour},gender);
}

function makeResultCanvas(saju,fortune,keyword){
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
  const ch=characterFor(saju.day.stem);
  x.font="700 44px sans-serif";x.fillStyle="#f1eafd";
  x.fillText(`내 캐릭터 ${ch.emoji} ${ch.name}`,540,540);
  x.fillStyle="#fbbf24";x.font="800 120px sans-serif";
  x.fillText(`오늘 운세 ${fortune.total}점`,540,640);
  x.fillStyle="#f1eafd";x.font="500 40px sans-serif";
  x.fillText(`행운의 숫자 ${fortune.luckyNumber} · ${fortune.luckyColor} · ${fortune.luckyDir}`,540,740);
  x.fillStyle="#c9b8ee";x.font="400 34px sans-serif";
  x.fillText("전부 무료 · 가입 없이 바로",540,880);
  x.fillText(location.host+location.pathname,540,940);
  return c;
}
function downloadResultImage(saju,fortune,keyword){
  const c=makeResultCanvas(saju,fortune,keyword);
  const a=document.createElement("a");
  a.download="saju-radar-result.png";a.href=c.toDataURL("image/png");a.click();
}
function resultImageBlob(saju,fortune,keyword){
  const c=makeResultCanvas(saju,fortune,keyword);
  return new Promise((resolve,reject)=>{
    if(c.toBlob) c.toBlob(b=>b?resolve(b):reject(new Error("blob")),"image/png");
    else reject(new Error("toBlob unsupported"));
  });
}
function renderSavedBanner(auto){
  const box=$("savedProfile"); if(!box) return;
  let p=null; try{p=JSON.parse(localStorage.getItem("sajuRadar.profile")||"null");}catch(e){}
  if(!p||!p.date){box.innerHTML="";return;}
  box.innerHTML=`<p class="saved-banner">이 기기에 저장된 사주가 있습니다 (${p.name?esc(p.name)+" · ":""}${esc(p.date)}${p.cal==="lunar"?" 음력":""}). ${auto?"결과 목차에서 오늘의 운세 요약을 눌러보세요.":""} <button class="btn small-btn" type="button" id="clearSaved">저장 삭제</button></p>`;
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
  if($("todayStrip")){
    const rank0=zodiacRanking(t);
    const el0=ELEMENTS[stemElement(tp.stem)];
    $("todayStrip").innerHTML=`<p class="today-strip-line">오늘 <b>${t}</b> · 일진 <b>${tp.name}(${tp.hanja})일</b> · ${el0}의 기운이 앞에 서는 날</p>
    <p class="today-strip-top">🏆 오늘 띠별 운세 TOP 3 — ${rank0.rows.slice(0,3).map(r=>`<b>${r.rank}위 ${r.animal}띠</b> ${r.score}점`).join(" · ")}</p>
    <p class="muted small">내 사주를 입력하면 오늘 운세 점수와 행운의 숫자·색상·방향까지 무료로 계산해드립니다.</p>`;
  }
  if($("zodiacGrid")){
    const rank=zodiacRanking(t);
    const medals=["🥇","🥈","🥉"];
    $("zodiacGrid").innerHTML=`<ol class="rank-list">${rank.rows.map(r=>`
      <li class="rank-row${r.rank<=3?" rank-top":""}">
        <span class="rank-num">${medals[r.rank-1]||r.rank+"위"}</span>
        <span class="rank-animal">${elementImg(BRANCH_ELEMENT[r.branch],"element-icon small")} <b>${r.animal}띠</b> <span class="muted small">${r.branchName}(${BRANCH_HANJA[r.branch]}) · ${r.rel.label}</span><br><span class="rank-text">${r.text}</span></span>
        <span class="rank-bar-wrap"><span class="rank-bar"><i style="width:${r.score}%"></i></span><b>${r.score}점</b></span>
      </li>`).join("")}</ol>
      <p class="muted small">오늘 일진 ${rank.todayPillar.name}(${rank.todayPillar.hanja})일 기준입니다. 내 띠 순위를 친구와 비교해보세요.</p>`;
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
  <p class="muted">연애 시기와 재회운 같은 시기별 흐름은 위 사주 결과 목차의 연애운 심화풀이에서 무료로 확인할 수 있습니다.</p>`;
}
function renderDream(q){
  const found=searchDream(q);
  $("dreamResult").innerHTML=found.length
    ?found.map(([k,v])=>`<article class="mini" style="margin-top:10px"><h3>${esc(k)} 꿈</h3><p>${v}</p></article>`).join("")
    :`<p class="muted">‘${esc(q)}’에 대한 풀이가 아직 없습니다. 아래 키워드 중에서 골라보세요.</p>`;
}

function flipDraw(flipId,backId,html){
  const flip=$(flipId), back=$(backId); if(!flip||!back) return;
  flip.classList.remove("flipped");
  // 강제 리플로우로 애니메이션 재시작 (다시 뽑기 때도 뒤집히게)
  void flip.offsetWidth;
  back.innerHTML=html;
  requestAnimationFrame(()=>flip.classList.add("flipped"));
}
function initFun(){
  const luckyBtn=$("luckyBtn"), luckyAgain=$("luckyAgain");
  const yearBtn=$("yearBtn"), yearAgain=$("yearAgain");
  let luckyCount=0, yearCount=0;
  function seedExtra(){return lastResult?lastResult.saju.day.name:"guest";}
  function drawLucky(again){
    if(again) luckyCount++; 
    const c=luckyCardFor(todayStr(),luckyCount,seedExtra());
    flipDraw("luckyFlip","luckyBack",`<span class="flip-grade">${c.grade}</span><b class="flip-phrase">${esc(c.phrase)}</b><span>${esc(c.tip)}</span><span class="flip-lucky">숫자 ${c.number} · ${c.color} · ${c.dir}</span>`);
    if(luckyBtn) luckyBtn.textContent="오늘의 행운 카드";
    if(luckyAgain) luckyAgain.hidden=false;
    const note=$("luckyNote");
    if(note) note.textContent=luckyCount===0?"오늘 날짜 기준으로 정해진 카드예요. 다시 뽑기는 재미용이에요.":`다시 뽑기 ${luckyCount}번째 카드예요. 첫 카드가 오늘의 행운이에요.`;
  }
  function drawYear(again){
    if(again) yearCount++;
    const y=new Date().getFullYear();
    const k=yearKeywordFor(y,yearCount,seedExtra());
    flipDraw("yearFlip","yearBack",`<span class="flip-grade">${y}년 키워드</span><b class="flip-keyword">${esc(k.keyword)}</b><span>${esc(k.text)}</span>`);
    if(yearBtn) yearBtn.textContent="올해 키워드 카드";
    if(yearAgain) yearAgain.hidden=false;
    const note=$("yearNote");
    if(note) note.textContent=lastResult?`내 일간 ${STEMS[lastResult.saju.day.stem]}${ELEMENTS[stemElement(lastResult.saju.day.stem)]} 기준으로 뽑았어요.`:"사주를 입력한 뒤 뽑으면 내 일간 기준으로 나와요.";
  }
  if(luckyBtn) luckyBtn.addEventListener("click",()=>drawLucky(false));
  if(luckyAgain) luckyAgain.addEventListener("click",()=>drawLucky(true));
  if(yearBtn) yearBtn.addEventListener("click",()=>drawYear(false));
  if(yearAgain) yearAgain.addEventListener("click",()=>drawYear(true));
  const flipL=$("luckyFlip"), flipY=$("yearFlip");
  if(flipL) flipL.addEventListener("click",()=>drawLucky(luckyCount>0||flipL.classList.contains("flipped")));
  if(flipY) flipY.addEventListener("click",()=>drawYear(yearCount>0||flipY.classList.contains("flipped")));
  const prev=$("characterPreview");
  if(prev){
    prev.innerHTML=`<h3>일간 캐릭터 10종 미리보기</h3><p class="muted small">사주를 입력하면 내 일간 캐릭터가 결과 맨 위에 크게 나와요. 눌러서 어떤 타입인지 구경해보세요.</p>
    <div class="char-grid">${CHARACTERS.map((c,i)=>`<button type="button" class="char-chip" data-char="${i}" style="--char-bg:${c.color};--char-dark:${c.dark}"><img class="char-chip-img" src="assets/img/char-${i}.svg" alt="${c.name} 캐릭터 일러스트" width="84" height="84" loading="lazy" decoding="async"><b>${c.name}</b><span>${c.title}</span></button>`).join("")}</div>
    <div id="charDetail" aria-live="polite"></div>`;
    prev.querySelectorAll("[data-char]").forEach(btn=>btn.addEventListener("click",()=>{
      const c=CHARACTERS[Number(btn.dataset.char)];
      $("charDetail").innerHTML=`<div class="char-card" style="--char-bg:${c.color};--char-dark:${c.dark}"><img class="char-img" src="assets/img/char-${CHARACTERS.indexOf(c)}.svg" alt="${c.name} 캐릭터 일러스트" width="120" height="120" loading="lazy" decoding="async"><div><p class="char-name">${c.name}</p><p class="char-title">${c.title} 일간 — ${c.trait}</p><p class="char-desc"><b>강점</b> ${c.strength}<br><b>조심할 점</b> ${c.caution}</p></div></div>`;
    }));
  }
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
  initFun();
  const ssb=$("siteShareBtn");
  if(ssb) ssb.addEventListener("click",async()=>{
    const st=$("shareStatus");
    const text="무료 사주팔자·오늘의 운세·띠별 순위·궁합·이름 풀이 — 사주레이더";
    try{
      if(navigator.share){await navigator.share({title:"사주레이더",text,url:location.href});if(st)st.textContent="공유했어요";}
      else{await navigator.clipboard.writeText(text+" "+location.href);if(st)st.textContent="링크가 복사됐어요";}
    }catch(e){if(st&&(!e||e.name!=="AbortError"))st.textContent="복사에 실패했어요. 주소창 링크를 복사해 주세요";}
  });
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
    if($("personName")) $("personName").value=savedProfile.name||"";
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
  module.exports={lunarToSolar,GOD_ACTION,calcSaju,tenGod,elementCounts,fortuneFor,compatibility,searchDream,DREAMS,sunLongitude,dayIndex,daeun,periodFortune,solarTermDistanceDays,deepFortune,tenGodCounts,dohwaInfo,monthPillarsOf,yearPillarOf,buildResultItems,tocItemHtml,CHARACTERS,characterFor,luckyCardFor,yearKeywordFor,zodiacRanking,LUCKY_CARDS,YEAR_KEYWORDS,nameFortune,decomposeHangul,nameItemHtml};
}

/* 광고 슬롯: 설정값이 비어 있으면 박스 자체를 제거하고, 채워졌을 때만 실제 광고를 마운트합니다. */
(function () {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  var cfg = window.SITE_CONFIG || {};
  var slots = cfg.ADSENSE_SLOTS || {};
  var els = document.querySelectorAll('.adslot[data-ad-slot]');
  Array.prototype.forEach.call(els, function (el) {
    var slot = slots[el.getAttribute('data-ad-slot')];
    if (!cfg.ADSENSE_CLIENT_ID || !slot) { el.remove(); return; }
    if (!window.__radarAdsenseLoaded) {
      window.__radarAdsenseLoaded = true;
      var s = document.createElement('script');
      s.async = true;
      s.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(cfg.ADSENSE_CLIENT_ID);
      s.crossOrigin = 'anonymous';
      document.head.appendChild(s);
    }
    var ins = document.createElement('ins');
    ins.className = 'adsbygoogle';
    ins.style.display = 'block';
    ins.setAttribute('data-ad-client', cfg.ADSENSE_CLIENT_ID);
    ins.setAttribute('data-ad-slot', slot);
    ins.setAttribute('data-ad-format', 'auto');
    ins.setAttribute('data-full-width-responsive', 'true');
    el.textContent = '';
    el.appendChild(ins);
    el.hidden = false;
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) { /* noop */ }
  });
})();
