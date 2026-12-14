// 東京塾物語 • 一期は4月始まりの48週。金額単位は万円。
const town=[
 ['練馬','桜台北',14,67,82,0],['高田馬場','戸山台',26,88,100,2],['池袋','千早学園',31,98,91,1],
 ['吉祥寺','武蔵野南',23,82,109,2],['荻窪','清泉女子',18,74,97,0],['新宿','新都心',38,114,108,1],
 ['下北沢','松原',20,76,101,0],['渋谷','青山創英',39,107,118,2],['目黒','白金学院',28,80,121,1]
].map(([name,hs,rent,size,budget,major],id)=>({id,name,hs:hs+'高',rent,size,budget,major}))
const lines=[[0,1],[1,2],[3,4],[4,5],[6,7],[7,8],[0,4],[1,5],[2,5],[3,6],[4,6],[5,7],[5,8]]
const distance=town.map(a=>town.map(b=>a===b?0:lines.some(l=>l.includes(a.id)&&l.includes(b.id))?1:9))
for(let k=0;k<9;k++)for(let i=0;i<9;i++)for(let j=0;j<9;j++)distance[i][j]=Math.min(distance[i][j],distance[i][k]+distance[k][j])
const hues=['#0d7264','#c84c40','#6854b1','#20659b'],majors=['探究','一般選抜','総合型'],formats=['ゼミ','マンツーマン','映像＋演習'],traits=['指導力','通いやすさ','学費','志望校実績']
const mediaNames=['学校前で配布','動画広告','受験検索','紹介特典']
const surnames='原 田島 佐伯 小野 高木 新田 木下 大沢 渡辺 村上 安藤 松浦 中島 池田 陳 石田 関口 杉本 柳 斎藤 吉田 伊藤 坂口 柳田 石原 森 荒木 島崎 石井 矢野 佐々木 島田 小林 藤原 高橋 奥山 金子 森田 坂本 長谷川'.split(' ')
const givens='智 優 翔 直人 玲 蓮 圭太 翠 春樹 菫 凛 桃花 美希 和奏 大輔 怜 千尋 花 仁 明 渚 陽向 徹 遥 悠 美空 大介 杏 華 小春 紗季 桜 結衣 真央 凪 望 遼 海斗 美月 光'.split(' ')
const universities=['早稲田','慶應','明治','青山学院','立教','上智','中央','法政','東京科学','一橋','東京','都立']
const sum=(list,fn=x=>x)=>list.reduce((s,x,i)=>s+fn(x,i),0),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),round=Math.round
let g
function rng(){g.r=(Math.imul(1664525,g.r)+1013904223)>>>0;return g.r/4294967296}
const roll=n=>Math.floor(rng()*n),pick=a=>a[roll(a.length)],randName=()=>pick(surnames)+' '+pick(givens)
const school=id=>g.sites.find(b=>b.id===id),mine=()=>g.sites.filter(b=>!b.owner),direct=()=>mine().filter(b=>!b.fc)
const home=i=>g.firms[i],our=()=>home(0),pt=(i)=>town[i].name,brand=b=>home(b.owner).name,syllabus=b=>g.courses[b.course]
const current=(w=g.w)=>({year:2027+Math.floor((w+12)/48),m:(Math.floor(w/4)+3)%12+1,k:w%4+1})
function teacher(key=false){
 let skill=55+roll(41),sales=48+roll(46)
 return {id:g.uid++,name:key?'創業者':randName(),skill:key?78:skill,sales:key?73:sales,spec:key?g.focus:roll(3),salary:key?24:round(skill*.45+sales*.21-12),founder:key,stress:0}
}
function applicant(i,grade){
 const u=roll(universities.length),a=town[i]
 return {id:g.uid++,name:randName(),i,grade,spec:rng()<.51?a.major:roll(3),want:roll(4),u,
 goal:([84,85,72,73,73,78,71,70,87,88,93,76])[u]+roll(5)-2,
 score:40+roll(34),budget:(.82+rng()*.55)*a.budget/100*[0,3.3,4.8,7.9][grade],early:false,age:0,trust:74}
}
function makeCompany(name,style,cash){
 return {name,style,cash,prestige:18,alumni:town.map(()=>0),awards:0,active:true}
}
function newWorld(seed,hard=false){
 g={over:false,v:1,r:seed>>>0,seed,hard,w:0,uid:1,focus:0,found:false,schoolsWon:town.map(()=>-1),race:town.map(()=>[0,0,0,0]),hq:0,staff:[],sites:[],wage:0,events:[],year:[],calls:[],draft:[],tenders:[],offers:[],records:[],debt:0,bridge:false,arrears:0,news:[],actions:[],opps:[],history:[],book:{},booked:{},run:null,projects:[],recruits:[],fees:[],star:[],contracts:[],flags:{},auto:false,
 firms:[makeCompany('あおば塾',0,hard?460:650),makeCompany('烈志館',1,640),makeCompany('ミライ映像',2,510),makeCompany('ことば私塾',3,570)],
 courses:[['自分のゼミ',0,0,0,0],['難関大選抜',1,0,3,1],['定期テスト映像',0,2,1,2],['推薦個人指導',2,1,3,1]].map(([name,spec,form,grade,tool],id)=>({id,name,spec,form,grade,tool,grads:0,wins:0}))}
 for(let [owner,i] of [[1,1],[1,5],[2,2],[2,4],[3,7],[3,8]]){
  let b=createSite(owner,i,owner,teacher(),owner!==3)
  b.fee=[0,4.4,3.1,5.9][owner]
  b.team[0].spec=syllabus(b).spec;b.team[0].skill=72+roll(20)
  b.team.push(teacher());b.ad=[3,5,6];b.team[1].spec=syllabus(b).spec
  const n=Math.min(capacity(b),20+roll(15))
  for(let j=0;j<n;j++)enrol(b,applicant(i,1+roll(3)))
  home(owner).alumni[i]=4
 }
 return g
}
function building(i,large=false){
 const rent=round(town[i].rent*(large?1.65:1))
 return {rent,capacity:large?78:34,deposit:rent*4+(large?156:76)}
}
function createSite(owner,i,course,t,large=false){
 const lot=building(i,large),b={id:g.uid++,i,owner,course,large,...lot,fee:listPrice(g.courses[course]),team:[t],ad:[2,4,6],media:[0,1,2],kids:[],age:0,flow:[],boost:0,manage:false,svc:1,start:g.w,arrivals:0,quit:0,pass:0,leads:0,denied:0,fc:null}
 g.sites.push(b);return b
}
function found(i,spec,form,name){
 if(g.found||!vacant(i,0))return
 g.focus=spec;Object.assign(g.courses[0],{spec,form,name:majors[spec]+formats[form]})
 our().name=name||our().name;our().prestige=12
 const b=createSite(0,i,0,teacher(true));g.found=true
 post('setup',-b.deposit,b)
 for(let j=0;j<6;j++){const p=applicant(i,[1,1,2,2,3,3][j]);p.spec=spec;enrol(b,p)}
 b.arrivals=0
 for(let j=0;j<4;j++)g.recruits.push(teacher())
 prepareWeek();return b
}
function listPrice(p){return [4.1,6.2,3.2][p.form]}
function workload(p){return [1,2.08,.63][p.form]*(p.tool===2?.87:1)}
function material(p){return [.34,.52,.43][p.form]+[0,.09,.21,.23][p.tool]}
function capacity(b,p=syllabus(b)){return Math.min(b.capacity,Math.floor(b.team.length*28/workload(p)))}
function level(b,p=syllabus(b)){
 const base=sum(b.team,t=>t.skill+(t.spec===p.spec?7:0)-t.stress*.32)/b.team.length
 return clamp((p.tool===1?base*.54+38:base)+[0,7,-8][p.form]+(p.tool===3?5:0)-Math.max(0,b.kids.length/capacity(b,p)-.75)*45,15,99)
}
function tuition(b,p){return round(b.fee*[0,.73,1,1.52][p.grade]*100)/100}
function enrol(b,p){
 p.bill=tuition(b,p);p.early=p.spec===2&&p.grade===3;p.age=0
 b.kids.push(p);b.arrivals++
}
function rentOffice(){return [0,18,42][g.hq]}
function central(){return rentOffice()+sum(g.staff,v=>[32,28,35][v])+Math.max(0,direct().length-[1,5,12][g.hq])*7}
function estimate(b,course=syllabus(b)){
 const n=b.kids.length,rev=sum(b.kids,p=>p.bill),pay=sum(b.team,t=>t.salary),ad=sum(b.ad)
 const supplyScale=b.fc||b.owner?1:1-Math.min(.36,(direct().length-1)*.085)
 const supplies=n*material(course)*supplyScale
 const fixed=pay+ad+b.rent+(!b.owner&&g.hq?3:7)+(course.form===2?7:0)+(b.manage&&!b.fc&&!g.staff.includes(0)?5:0)
 const royalty=b.fc?rev*b.fc.rate:0
 return {rev,pay,ad,supplies,fixed,royalty,net:rev-fixed-supplies-royalty,need:Math.ceil(fixed/Math.max(.1,b.fee*(1-(b.fc?.rate||0))-material(course)))}
}
function forecast(){return schoolContracts()+sum(mine(),b=>b.fc?estimate(b).royalty-6:estimate(b).net)-central()-g.debt*.007}
const categories={fees:'月謝',contract:'高校の受託授業',seminar:'季節講習',royalty:'FC使用料',books:'教材・配信費',lecture:'講習原価',salary:'人件費',rent:'校舎賃料',ads:'広告費',ops:'校舎運営費',office:'本社・事務費',support:'FC支援費',rd:'教材開発費',recruit:'採用・研修費',setup:'出店・撤退費',interest:'支払利息',sale:'事業譲渡損益',loan:'借入・元本返済'}
const ledgerNet=o=>sum(Object.keys(o),k=>k==='loan'?0:o[k])
const receipts=o=>(o.fees||0)+(o.contract||0)+(o.seminar||0)+(o.royalty||0)
function post(k,n,b=null){
 our().cash+=n;g.book[k]=(g.book[k]||0)+n
 if(b){const a=g.booked[b.id]??={};a[k]=(a[k]||0)+n}
}
function alertNews(t,kind='市況'){g.news.unshift({w:g.w,t,kind});g.news.length=Math.min(120,g.news.length)}
function vacant(i,owner){return g.sites.filter(b=>b.i===i).length<2&&!g.sites.some(b=>b.owner===owner&&b.i===i)}
function matches(p,b){const c=syllabus(b);return (c.spec===p.spec?1:0)+(c.grade===p.grade?.65:c.grade?-.18:0)}
function canReach(p,b){return distance[p.i][b.i]<=1&&b.kids.length<capacity(b)}
function appeal(b,p){
 const d=distance[p.i][b.i],co=syllabus(b),company=home(b.owner),a=p.grade-1
 const pace=sum(b.team,t=>t.sales)/b.team.length
 const ratio=tuition(b,p)/p.budget
 const merit=company.alumni[p.i]+Math.min(6,co.wins*.3)
 const media=[[1.35,.96,.68],[1.32,1.14,.84],[.55,1,1.52],[.72,.85,1]][b.media[a]][a]
 const ads=Math.sqrt(b.ad[a])*media*(b.media[a]===3?Math.min(2,.42+merit*.17):1)
 const network=!b.owner?Math.min(.85,.14*(mine().length-1))+(g.hq?.2:0):0
 return 1.1+network+(g.schoolsWon[p.i]===b.owner?.42:0)+matches(p,b)*1.5+(level(b)-72)*(p.want===0?.06:.027)+(pace-70)*.018
  +(company.prestige-20)*.013+Math.min(1.7,merit*(p.want===3?.17:.06))+(ads-2)*.39
  -(p.want===1?2.02:1.25)*d-(ratio-1)*(p.want===2?4.1:1.8)-Math.max(0,ratio-1.12)*2.2
  +(b.boost>g.w?.85:0)+(b.owner&&g.hard?.55:0)+(b.fc?-.16:0)
}
function probabilities(p){
 const list=g.sites.filter(b=>canReach(p,b)).map(b=>({b,val:Math.exp(appeal(b,p)+(p.pitch===b.id?2.55:0))})).sort((a,b)=>b.val-a.val)
 const total=sum(list,v=>v.val)+Math.exp(g.hard?2.65:2.36)
 for(const v of list)v.prob=v.val/total
 return list
}
function chance(p){return sum(probabilities(p),v=>!v.b.owner?v.prob:0)}
function demand(i){
 const m=current().m,hot=g.hot?.until>g.w&&g.hot.i===i
 const spend=sum(g.sites,b=>distance[i][b.i]===0?sum(b.ad):distance[i][b.i]===1?.32*sum(b.ad):0)
 const scale=clamp(.84+spend*.009,.84,1.36)*town[i].size/80*[0,.75,.9,1.85,1.72,.94,.72,1.31,.8,.65,.53,.4,.68][m]
 const n=Math.floor((.2+rng()*1.31)*scale*(hot?2.1:1)+rng())
 for(let j=0;j<n;j++){
  const gd=g.w%48>=37?pick([1,1,2,2,2]):g.w%48>=25?pick([1,2,2,2,3]):pick([1,1,2,2,3,3,3])
  g.calls.push(applicant(i,gd))
 }
}
function leads(){
 return g.calls.filter(p=>mine().some(b=>canReach(p,b))).sort((a,b)=>(b.pitch?1000:0)+b.grade*2+b.score-(a.pitch?1000:0)-a.grade*2-a.score)
}
function resolveAdmissions(){
 const log=[]
 for(const p of g.calls){
  const list=probabilities(p),us=list.filter(v=>!v.b.owner)
  for(const v of list)v.b.leads++
  let pick=rng(),dest=null
  for(const v of list){pick-=v.prob;if(pick<=0){dest=v.b;break}}
  if(dest)enrol(dest,p)
  if(us.length||p.pitch)log.push({name:p.name,grade:p.grade,school:p.i,to:dest?dest.owner:-1,at:dest?.i,pitch:!!p.pitch})
 }
 g.last=log;g.calls=[]
}

const efforts=()=>1+Number(g.staff.includes(1))
function useTime(t){if(g.actions.length>=efforts()||g.over)return false;g.actions.push(t);return true}
function pitch(id){
 const p=g.calls.find(x=>x.id===id),b=p&&probabilities(p).find(v=>!v.b.owner)?.b
 if(!p||!b||p.pitch||!useTime(p.name+' と面談'))return
 p.pitch=b.id
}
function coach(id){
 const b=school(id)
 if(!b||!b.kids.length||b.coach===g.w||!useTime(pt(b.i)+'で特訓'))return
 b.coach=g.w
}
function appoint(id,index){
 const b=school(id),t=g.recruits.find(t=>t.id===index)
 if(!b||!t||b.fc||b.team.length>=4||our().cash<18)return
 post('recruit',-18,b);b.team.push(t);g.recruits=g.recruits.filter(v=>v!==t)
}
function research(p){
 if(our().cash<costPlan(p)||g.run||!p.name)return
 post('rd',-costPlan(p));g.run={...p,until:g.w+duration(p)}
}
const costPlan=p=>[28,34,68][p.form]+[0,31,54,47][p.tool]
const duration=p=>[3,3,6][p.form]+[0,2,3,2][p.tool]
function applyPlan(b,p){
 if(!b||!p||p.id===b.course||our().cash<12||capacity(b,p)<b.kids.length)return
 post('rd',-12,b.fc?null:b);b.course=p.id
}
function budget(){
 return g.hard?150:250
}
function loan(n){
 if(n>0&&g.debt+n>budget()+100*Math.max(0,direct().length-1)||n<0&&(g.debt+n<0||our().cash<-n))return
 g.debt+=n;post('loan',n)
}
function priceBid(i,rival,large){
 const cost=building(i,large),style=home(rival).style
 return cost.rent+round(rng()*6+(style===2&&large?5:style===1?4:1))
}
function offer(i,rival,large){
 const lot=building(i,large)
 return {id:g.uid++,i,rival,large,...lot,ask:rival?priceBid(i,rival,large):0,deadline:g.w+(rival?2:4)}
}
function headroom(){return 1+2*g.hq+(g.staff.includes(0)?3:0)}
function franchiseOffer(){return mine().some(b=>!b.fc&&b.flow.filter(r=>r.profit>0).length>=4)&&g.hq>0}
function bid(id,rent,base,fc,tid){
 const o=g.offers.find(v=>v.id===id),b=school(base),t=g.recruits.find(t=>t.id===tid)
 if(!o||o.bid||!b||!vacant(o.i,0)||o.rent>rent||!fc&&!t||fc&&!franchiseOffer())return false
 const fee=fc?36:o.deposit+(rent-o.rent)*4+18
 if(our().cash<fee)return false
 if(!fc)g.recruits=g.recruits.filter(v=>v!==t)
 our().cash-=fee
 o.bid={fee,rent,fc,t:fc?o.operator:t,course:b.course,price:b.fee,media:[...b.media],ad:[...b.ad]}
 return true
}
function settleLots(){
 for(const o of [...g.offers]){
  if(o.deadline>g.w)continue
  const d=o.bid,c=home(o.rival)
  const active=o.rival&&c.active&&c.cash>o.deposit&&vacant(o.i,o.rival)
  if(d)our().cash+=d.fee
  if(d&&vacant(o.i,0)&&(!active||d.rent>o.ask)){
   const b=createSite(0,o.i,d.course,d.t,o.large)
   b.fee=d.price;b.rent=d.rent;b.media=d.media;b.ad=d.ad
   if(d.fc){b.fc={cash:360,rate:d.fc};b.manage=true}
   if(!d.fc&&g.hq)b.manage=true
   post('setup',-d.fee,d.fc?null:b)
   alertNews(pt(o.i)+'に'+(d.fc?'加盟校':'直営校')+'を開校。'+d.t.name+'が着任。','開校')
  }else{
   if(d){if(!d.fc)g.recruits.unshift(d.t);alertNews(pt(o.i)+'は落選。確保資金を返還。','入札')}
   if(active){
    const b=createSite(o.rival,o.i,o.rival,teacher(),o.large);b.rent=o.ask
    c.cash-=o.deposit;alertNews(c.name+'が'+pt(o.i)+'に月'+o.ask+'万円で進出。','競合')
   }
  }
  g.offers=g.offers.filter(v=>v!==o)
 }
}
function acquisition(i){
 const f=home(i),sites=g.sites.filter(b=>b.owner===i)
 return round(Math.max(40,f.cash*.4)+sum(sites,b=>120+Math.max(0,estimate(b).net)*11+b.kids.length*3))
}
function acquire(i){
 const c=home(i),cost=acquisition(i)
 if(!i||!c.active||!g.hq||our().cash<cost||!g.sites.some(b=>b.owner===i))return
 post('sale',-cost);c.active=false;g.schoolsWon=g.schoolsWon.map(f=>f===i?0:f);g.race.forEach(r=>{r[0]+=r[i];r[i]=0})
 for(const b of g.sites.filter(b=>b.owner===i)){b.owner=0;b.manage=true;b.flow=[]}
 c.alumni.forEach((n,i)=>our().alumni[i]+=n*.7)
 alertNews(c.name+'を買収。講師と生徒を引き継いだ。','買収')
}
function closeSite(b){
 if(!b||b.owner||(!b.fc&&direct().length<=1))return
 if(!b.fc)post('setup',-b.rent,b)
 our().prestige=Math.max(0,our().prestige-4);g.sites=g.sites.filter(v=>v!==b);if(g.event?.[4]===b.id)g.event=null
 alertNews(pt(b.i)+'校が閉校。','撤退')
}
function prepareWeek(){
 g.actions=[]
 if(g.w%4===0){
  g.recruits=Array.from({length:4},()=>teacher())
  if(g.w>0){const i=roll(9);g.hot={i,until:g.w+3}
   alertNews(town[i].hs+'で進路説明会。3週間、入塾希望者が増える。','募集')}
 }
 if(g.w%2===0){
  const available=town.filter(a=>g.sites.filter(b=>b.i===a.id).length<2&&!g.offers.some(o=>o.i===a.id))
  for(let k=0;k<(g.w===0?4:2)&&available.length;k++){
   const a=available.splice(roll(available.length),1)[0]
   const large=rng()<.36
   const candidates=[1,2,3].filter(i=>vacant(a.id,i)&&home(i).active&&home(i).cash>building(a.id,large).deposit+120)
   const interested=candidates.filter(i=>i===1?a.size>=85:i===2?a.rent<25:a.budget>=102)
   const rival=rng()<(g.hard?.72:.46)?pick(interested.length?interested:candidates)||0:0
   const o=offer(a.id,rival,large);o.operator=teacher();o.operator.salary=25;g.offers.push(o)
   if(rival&&mine().some(b=>b.i===a.id))alertNews(home(rival).name+'が'+a.name+'で物件を交渉中。','競合')
  }
 }
 if(g.run&&g.run.until<=g.w){
  const p={...g.run,id:g.courses.length,grads:0,wins:0}
  g.courses.push(p);g.run=null;alertNews('「'+p.name+'」完成。教務から導入できる。','開発')
 }
 town.forEach(a=>demand(a.id))
 if(!g.w&&leads().length<3)for(let j=1;j<=3;j++)g.calls.push(applicant(mine()[0].i,j))
 const b=pick(direct())
 if(g.w>=2&&g.w>=(g.nextStory||2)){
  g.event=pick([
   ['地元紙の特集枠',pt(b.i)+'の塾特集。写真付きで掲載すると4週にわたり全学年の募集に有利。',24,0],
   ['卒業生が応援に',pt(b.i)+'の全講師に休みを。代講を頼むと疲労を40軽減。',13,1],
   ['教材会社から提案','入試の分析データを購入。開発中の教材を最大3週早く仕上げる。',18,2],
   ['高校で出張授業',town[b.i].hs+'の探究週間。校内の評判に合格者5人分の効果。',12,3],
   ['奨学金の推薦枠',pt(b.i)+'校の全生徒の信頼が20上がる。',19,4]
  ].filter(a=>a[3]!==2||g.run))
  g.event.push(b.id);g.nextStory=g.w+3+roll(5)
 }else g.event=null
}
function story(){
 const a=g.event,b=a&&school(a[4])
 if(!b||our().cash<a[2]||!useTime(a[0]))return
 post('ops',-a[2],b)
 if(!a[3])b.boost=g.w+4
 if(a[3]===1)b.team.forEach(t=>t.stress=Math.max(0,t.stress-40))
 if(a[3]===2&&g.run)g.run.until=Math.max(g.w+1,g.run.until-3)
 if(a[3]===3)our().alumni[b.i]+=5
 if(a[3]===4)b.kids.forEach(p=>p.trust=Math.min(100,p.trust+20))
 g.event=null
}
function automate(b){
 const x=estimate(b),c=home(b.owner),ratio=b.kids.length/capacity(b)
 if(b.owner&&g.w%4===0){
  if(b.age>=8&&b.team.length>1&&x.net<0&&b.kids.length<=capacity({...b,team:b.team.slice(1)}))b.team.sort((a,b)=>b.skill-a.skill).pop()
  b.fee=clamp([0,4.4,3.2,5.9][b.owner]+(ratio>.85?.5:ratio<.48?-.4:0),2.7,7)
  b.ad=ratio>.91?[0,0,0]:[[],[1,4,10],[6,6,2],[2,4,7]][b.owner]
  if(ratio>.85&&x.net>41&&capacity(b)<b.capacity&&b.team.length<4)b.team.push(teacher())
 }
 if(!b.owner&&(b.manage||g.staff.includes(0)&&!b.local)){
  if(!b.keepAds)b.ad=ratio>.9?[0,0,0]:ratio>.7?[3,3,1]:g.w%48>30?[6,9,0]:[3,5,7]
  b.svc=ratio>.9?0:g.w%48<30?1:2
  if(b.fc&&ratio>.88&&x.net>45&&capacity(b)<b.capacity&&b.team.length<4)b.team.push(teacher())
 }
}
function examOdds(p){return clamp(1/(1+Math.exp((p.goal-p.score)/5)),.035,.97)}
function simulateSchool(b){
 const c=home(b.owner),p=syllabus(b),x=estimate(b),w=g.w%48,capacityUsed=b.kids.length/capacity(b),q=level(b),intensive=b.coach===g.w
 let extra=0
 const fee=[0,1.3,2.8][b.svc],count=b.kids.length
 const rush=[11,15,31,35,43].includes(w)
 for(const s of b.kids){
  s.age++
  const attend=fee>0&&rng()<(rush?.86:.23)*(s.grade===3?1.3:.83)*(b.svc===2?.56:1)*(s.trust/82)
  if(attend)extra+=fee
  const effect=(q-40)/56+.18*matches(s,b)
  s.score=clamp(s.score+Math.max(0,effect)*(.18+rng()*.44)*(1-(s.score-55)/78)+(attend?fee*.14:0)+(intensive?.74:0),15,99)
  s.trust=clamp(s.trust+(q-70)*.09+matches(s,b)*.6-1-(s.bill/s.budget-1)*3.3+(intensive?4:0)+rng()*4-2,0,100)
 }
 b.team.forEach(t=>{
  t.stress=clamp(t.stress+9*(capacityUsed-.7)+(intensive?-3:0)+extra/Math.max(3,b.team.length*4)-(p.tool===2?1:0)-(g.staff.includes(2)&&!b.owner?1.5:0),0,100)
  if(t.stress<50&&rng()<.16)t.skill=Math.min(96,t.skill+.3)
 })
 const profit=x.net/4+extra*.53
 if(b.owner)c.cash+=profit
 else if(b.fc){
  b.fc.cash+=profit;post('royalty',x.royalty/4);post('support',-1.5)
 }else{
  post('fees',x.rev/4,b);post('seminar',extra,b);post('lecture',-extra*.47,b);post('rent',-b.rent/4,b)
  post('salary',-x.pay/4,b);post('ads',-x.ad/4,b);post('books',-x.supplies/4,b)
  post('ops',-(x.fixed-x.pay-b.rent-x.ad)/4,b)
 }
 b.flow.push({profit,n:count,extra,q});if(b.flow.length>24)b.flow.shift()
 b.age++
 if(!b.owner&&b.age%12===0&&count){const shift=q>80?2:q<54?-4:0;c.prestige=clamp(c.prestige+shift,0,100);if(shift<0)alertNews(pt(b.i)+'校で授業に苦情。評判 −4。','教務')}
 b.kids=b.kids.filter(s=>{
  if(s.grade===3&&((s.early&&w===31)||w===47)){
   const win=rng()<examOdds(s)
   p.grads++;c.awards+=+win;p.wins+=+win;b.pass+=+win
   c.alumni[s.i]+=win?1:0;if(win)g.race[s.i][b.owner]++
   c.prestige=clamp(c.prestige+(win?1.18:-.54),0,100)
   if(!b.owner)g.results.push({...s,win,station:b.i,fc:!!b.fc})
   return false
  }
  if(w===47){
   s.grade++;s.early=s.grade===3&&s.spec===2
   const next=tuition(b,s)
   s.budget*=s.grade===2?1.45:1.65
   if(rng()<clamp(.09+(65-s.trust)*.006+(next/s.budget-1)*.21,.03,.86)){b.quit++;return false}
   s.bill=next
  }
  if(rng()<.001+Math.max(0,60-s.trust)*.00055){b.quit++;return false}
  return true
 })
 if(b.owner&&b.age>22&&sum(b.flow.slice(-12),r=>r.profit)<-70&&g.sites.filter(v=>v.owner===b.owner).length>1){
  alertNews(brand(b)+'が'+pt(b.i)+'から撤退。','競合');g.sites=g.sites.filter(v=>v!==b)
 }else if(b.fc&&b.fc.cash<0){alertNews(pt(b.i)+'の加盟者が資金難で離脱。','FC');g.sites=g.sites.filter(v=>v!==b);our().prestige=Math.max(0,our().prestige-6)}
}
function advance(){
 if(!g.found||g.over)return
 g.results=[]
 for(const b of g.sites){b.arrivals=0;b.quit=0;b.leads=0;automate(b)}
 resolveAdmissions()
 g.recent=our().cash
 for(const b of [...g.sites])simulateSchool(b)
 post('contract',schoolContracts()/4);post('office',-central()/4);post('interest',-g.debt*.007/4)
 if(g.debt){const n=Math.min(g.debt,Math.ceil(g.debt/250)*2);post('loan',-n);g.debt-=n}
 if(g.results.length){
  g.year.unshift({w:g.w,rows:g.results});g.year.length=Math.min(8,g.year.length)
  alertNews('第一志望に'+g.results.filter(p=>p.win).length+'人合格 ／ '+g.results.length+'人卒業。','合格発表')
 }
 for(const f of g.firms)f.alumni=f.alumni.map(n=>n*.995)
 if(g.w%48===47)awardSchools()
 if(g.w%4===3)for(const c of g.firms.slice(1))if(c.active&&c.cash<0){c.cash+=155;c.prestige=Math.max(0,c.prestige-12);alertNews(c.name+'が緊急増資。評判が低下。','競合')}
 g.records.push({w:g.w,all:g.book,by:g.booked,profit:ledgerNet(g.book),revenue:receipts(g.book),cash:our().cash,n:sum(mine(),b=>b.kids.length),joined:sum(mine(),b=>b.arrivals),quit:sum(mine(),b=>b.quit)})
 g.book={};g.booked={};g.w++
 settleLots()
 g.arrears=our().cash<0?g.arrears+1:0
 if(g.arrears>4)g.over=true
 if(!g.over)prepareWeek()
}

function schoolContracts(){return g.schoolsWon.filter(i=>i===0).length*6}
function awardSchools(){
 g.schoolsWon=g.race.map(row=>{
  const top=Math.max(...row)
  return top>=2&&row.indexOf(top)===row.lastIndexOf(top)?row.indexOf(top):-1
 })
 g.race=town.map(()=>[0,0,0,0])
 const wins=town.filter(a=>g.schoolsWon[a.id]===0)
 g.april=wins.length?wins.map(a=>a.hs).join('・')+'で進路授業を受託。翌年度は月'+schoolContracts()+'万円の収入。':'今年の高校受託はなし。各高校で第一志望合格者数の単独首位を狙おう。'
 alertNews(g.april,'高校受託')
}
