const $=id=>document.getElementById(id),W=$('week'),D=$('day'),L=$('log'),cfg=window.settings;
const press=[
['Dumbbell lateral raise','233','12–20',90,'Lead with elbows, slight bend, no swing. Lift to comfortable shoulder height.'],
['Machine shoulder press','122','8–12',120,'Back supported and elbows slightly forward.'],
['Machine chest press','233','8–12',150,'Handles at chest level, lower under control.'],
['Pec deck','122','10–15',90,'Soft elbows, comfortable stretch. Cable fly also works.'],
['Cable pressdown','122','10–15',90,'Upper arms steady, extend smoothly.'],
['Leg extension','122','12–15',90,'Align pivot, light load and comfortable arc.'],
['Seated leg curl','122','10–15',90,'Keep hips down. Lying curl is fine.'],
['Cable pull-through','122','10–15',90,'Hinge at hips with soft knees. Hip extension machine also works.'],
['Calf raise','122','12–20',75,'Use machine or support, no bouncing.']];
const pull=[
['Seated dumbbell curl','233','8–12',100,'Turn palms up, elbows by sides. No torso swing.'],
['Chest-supported row','122','8–12',120,'Pull towards lower ribs. Seated cable row also works.'],
['Lat pulldown','122','8–12',120,'Elbows towards sides, bar in front.'],
['Reverse pec deck','122','12–20',90,'Sweep arms out without shrugging.'],
['Dumbbell hammer curl','112','10–15',90,'Thumbs up. Control the descent.'],
['Dumbbell wrist extension','122','15–20',75,'Forearms supported, palms down. Move wrists only.'],
['Floor crunch','233','10–15',90,'Lie on a mat, feet flat. Curl shoulder blades up, pause, then lower slowly. Log 0 kg for bodyweight or the plate held across your chest.']];
const days=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],metrics=['Morning kg','kcal','Protein g','Sleep h','Left knee','Right knee'],tape=['Waist cm','Arm cm','Review'],effort=['3–4','2–3','2','1–2','1–2','1–2'];
function plan(w,d){let a=(d%2?pull:press).map(r=>r.slice());
if(d===2){a[2][0]='Incline dumbbell press';a[2][4]='Set a bench to about 30°. Press from upper chest with wrists over elbows. If the bench is unavailable, use the flat chest press and note the substitution.';[a[1],a[2]]=[a[2],a[1]];a[4]=['Overhead cable extension','122','10–15',90,'Keep elbows steady or substitute pressdowns.']}
if(d===3){a[0]=['Incline dumbbell curl','233','10–15',100,'Bench about 60°. Let arms hang naturally. Use seated curls if shoulders object.'];[a[1],a[2]]=[a[2],a[1]];a[5][0]='Dumbbell wrist curl';a[5][4]='Forearms supported, palms up.'}
return a.map(([name,s,reps,rest,cue],i)=>({name,n:+s[Math.min(2,w-1)],reps,rest,cue,rir:!(d%2)&&i>=5?'3–4':effort[w-1]}))}
let db=Object.create(null),dirty=new Map(),client,uid,timer,busy=false,local=cfg.mode==='local';
const val=k=>db[k]??'',esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function status(t,w=false){$('state').textContent=t;$('state').className=w?'warn':''}
function box(k,label,text=false){return '<label>'+label+'<input data-k="'+k+'" '+(text?'maxlength=1000':'type=number min=0 step=any inputmode=decimal')+'></label>'}
function avg(w){let a=days.map((_,i)=>+val(w+'m'+i+'-0')).filter(v=>v>0);return a.length?(a.reduce((x,y)=>x+y,0)/a.length).toFixed(2)+' kg · '+a.length+' days':'No weights yet'}
// The schedule determines order. Never treat an unperformed target as a training result.
const calendar=[];
for(let w=1;w<=6;w++)for(let d=0;d<4;d++)plan(w,d).forEach((a,i)=>{
 const [lo,hi]=a.reps.split('–').map(Number), legs=d%2===0&&i>=5, hand=/dumbbell/i.test(a.name),floor=a.name==='Floor crunch';
 calendar.push({...a,w,d,i,lo,hi,hand,floor,legs,b:w+'-'+d+'-'+i+'-',when:'W'+w+' '+days[[0,1,3,4][d]],
  reserve:legs?3:[3,3,2,2,2,1][w-1],stepKey:'step-'+a.name.toLowerCase().replaceAll(' ','-')});
});
function session(w,d){return calendar.filter(a=>a.w===w&&a.d===d)}
function match(a){return calendar.filter(t=>t.name===a.name)}
function next(a){let all=match(a);return all[all.indexOf(a)+1]}
function step(a){const x=+val(a.stepKey);return x>=.01&&x<=100?Math.round(x*100)/100:a.hand?1:a.floor?1.25:2.5}
function actual(a){
 let sets=Array.from({length:a.n},(_,j)=>{
 let [k,r,e]=[0,1,2].map(f=>String(val(a.b+j+f)).trim());
 let ok=k!==''&&Number.isFinite(+k)&&+k>=0&&+k<=2000&&Number.isInteger(+r)&&+r>0&&+r<=200&&(e===''||(+e>=0&&+e<=10));
 return {kg:+k,r:+r,rir:e===''?null:+e,ok,any:!!(k||r||e)}
 });
 let flag=val(a.b+'flag');
 if(a.legs&&sets.length>1&&sets[0].ok&&sets.slice(1).every(s=>!s.any)&&flag==='ok')sets=sets.slice(0,1);
 return {a,sets,flag,any:sets.some(s=>s.any)||flag==='pain',full:sets.every(s=>s.ok)}
}
function previous(a){
 const all=match(a);return all.slice(0,all.indexOf(a)).reverse().map(actual).filter(x=>x.any&&x.flag!=='skip')
}
const roundKg=n=>Math.round(n*100)/100;
function advise(a){
 const past=previous(a),last=past[0],inc=step(a),start=Math.round((a.lo+a.hi)/2),fresh=()=>({kg:a.floor?0:null,r:start});
 let goals=Array.from({length:a.n},fresh);
 function result(action,why,tone=''){return {action,why,tone,goals,last}}
 if(!last)return result(a.floor?'Start with bodyweight':'Find your starting weight',a.floor?'Start with bodyweight. Log 0 kg.':'Choose a light load after warming up. Adjust until you finish with about '+a.reserve+' clean reps left.');
 const rows=last.sets,good=rows.filter(s=>s.ok),more=a.n>rows.length;
 const ease=s=>s.r<a.lo||s.rir!==null&&s.rir<last.a.reserve;
 const hold=s=>({kg:s.kg,r:Math.min(s.r,a.hi)});
 const repeat=()=>goals.map((g,j)=>rows[j]?.ok?hold(rows[j]):good.length?{kg:good.at(-1).kg,r:a.lo}:g);
 goals=repeat();
 if(last.flag==='pain'){
 goals=goals.map(()=>({kg:null,r:null}));
 return result('Pause and reassess','Symptoms were worse. Skip while irritated. Once back to baseline, restart lighter with a comfortable range. Seek a physio assessment for recurring pain.','care')}
 if(!last.full&&a.legs)goals=goals.map((g,j)=>rows[j]?.ok?g:{kg:null,r:null});
 if(!last.full)return result('Hold · incomplete log','Only valid sets carry over. Finish the previous entry or exclude it in its settings. No increase.','care');
 const hard=rows.some(ease),missing=rows.some(s=>s.rir===null);
 if(hard){
 let reduced=false;
 goals=goals.map((g,j)=>{
 if(a.legs&&j>=rows.length)return {kg:null,r:null};
 const s=rows[Math.min(j,rows.length-1)];
 if(!ease(s))return g;
 const cut=Math.max(1,last.a.reserve-(s.rir??last.a.reserve));
 if(s.r-cut>=a.lo)return {kg:s.kg,r:Math.floor(s.r-cut)};
 if(s.kg>0){reduced=true;return {kg:s.kg<=inc&&!a.floor?null:roundKg(Math.max(0,s.kg-inc)),r:a.lo}}
 return {kg:0,r:Math.max(1,Math.floor(s.r-cut))}
 });
 return result(reduced?'Reduce weight':'Ease back','Below the rep minimum or too close to failure. Reduce effort on the affected sets. Stop early if needed.','care')}
 if(a.legs&&(last.flag!=='ok'||(more&&past.slice(0,2).filter(x=>x.full&&x.flag==='ok').length<2))){
 if(more)goals=goals.map((g,j)=>j<rows.length?g:{kg:null,r:null});
 return result('Check knee response','Confirm the evening and next morning in the previous workout. Keep to one set until two comfortable sessions. No load increase.','care')}
 if(more)return result('Add a set','Keep previous loads and reps. Start the extra set at the lower end. Increase volume only if recovered.');
 const top=rows.every(s=>s.r>=a.hi),same=rows.every(s=>s.kg===rows[0].kg);
 if(top){
 if(missing)return result('Confirm effort','All sets reached the cap. Add the missing RIR to confirm a weight increase, or repeat at this load.');
 if(!same)return result('Repeat the loads','The weights differed. Use one consistent working weight before increasing all sets.');
 const old=rows[0].kg,up=roundKg(old+inc);
 goals=goals.map(()=>({kg:up,r:a.lo}));
 return result('Increase weight','Every set reached '+a.hi+' with enough reserve. Try +'+inc+' kg'+(a.hand?' per hand':'')+'. If the jump costs form or reserve, stay at the old load.','up')}
 // Add one repetition to the lowest eligible set. Ties favour the first set.
 const candidates=rows.map((s,j)=>({s,j})).filter(({s})=>s.r<a.hi&&(s.rir===null||s.rir>=a.reserve+1)).sort((x,y)=>x.s.r-y.s.r);
 if(!candidates.length)return result('Hold steady','You were at the effort target. Repeat until you have another clean rep in reserve.');
 const {s,j}=candidates[0];goals[j].r++;
 return result('Add one rep','Set '+(j+1)+' has room to progress.'+(s.rir===null?' RIR missing. Only add it if you can keep the target reserve.':' Keep the same weight.'),'up')
}
function target(g){return g.r===null?'Skip':(g.kg===null?'Choose kg':g.kg===0?'Bodyweight':g.kg+' kg')+' × '+g.r}
function record(s){return s?.ok?s.kg+' kg × '+s.r+(s.rir===null?'':' · '+s.rir+' RIR'):'—'}
function exerciseOptions(a){
 return '<details class="opts"><summary>Weight increment & session checks</summary><label>Smallest increase in kg'+(a.hand?' per hand':'')+' · shared for this exercise<input data-k="'+a.stepKey+'" inputmode="decimal" type="number" min="0.01" max="100" step="any" placeholder="'+(a.hand?1:a.floor?1.25:2.5)+'"></label><label>Session response<select data-k="'+a.b+'flag"><option value="">'+(a.legs?'Knee check pending':'Normal')+'</option>'+(a.legs?'<option value="ok">Comfortable through next morning</option>':'')+'<option value="pain">Pain or flare-up</option><option value="skip">Exclude · changed exercise or setup</option></select></label></details>'
}
function card(a){
 const id=a.i;
 let h='<article class="exercise" id="card'+id+'"><h2>'+a.name+'</h2><div class="aim" id="aim'+id+'"></div><p class="cue">'+a.cue+'</p>'+formGuide(a.name)+'<div class="legend"><span>Set</span><span>'+(a.hand?'kg / hand':a.floor?'Added kg':'kg')+'</span><span>Reps</span><span>RIR</span></div>';
 for(let j=0;j<a.n;j++){
 h+='<div class="row"><b>'+(j+1)+'</b>'+['Weight','Reps','RIR'].map((t,k)=>'<input type="number" inputmode="'+(k===1?'numeric':'decimal')+'" min="'+(k===1?1:0)+'" max="'+[2000,200,10][k]+'" step="'+(k===1?1:'any')+'" data-k="'+a.b+j+k+'" aria-label="'+a.name+' set '+(j+1)+' '+t+'">').join('')+'</div>'
 }
 return h+'<div class="forecast" id="future'+id+'" aria-live="polite"></div>'+exerciseOptions(a)+box(a.b+'note','Setup or symptoms',true)+'</article>'
}
function paint(a){
 let v=advise(a),old=v.last,t=actual(a),n=next(a),aim=$('aim'+a.i),future=$('future'+a.i);
 aim.className='aim '+v.tone;
 aim.innerHTML='<div class="call"><strong>'+v.action+'</strong><span>'+a.rest+'s rest · '+a.reserve+' RIR</span></div><div class="compare"><small>Set</small><small>'+(old?old.a.when:'Previous')+'</small><small>Target</small>'+
 v.goals.map((g,j)=>'<b>'+(j+1)+'</b><span>'+record(old?.sets[j])+'</span><strong>'+target(g)+'</strong>').join('')+'</div><div class="why">'+v.why+'</div>';
 let inputs=$('card'+a.i).querySelectorAll('.row input');
 v.goals.forEach((g,j)=>[g.kg,g.r,g.r===null?null:a.reserve].forEach((x,k)=>inputs[j*3+k].placeholder=x??'–'));
 $('card'+a.i).classList.toggle('done',t.full);
 let msg='';
 if(t.flag==='skip')msg='Excluded from future recommendations.';
 else if(t.flag==='pain')msg='Pause this exercise until symptoms settle.';
 else if(t.full&&n){
 let f=advise(n);
 msg='<small>Next · '+n.when+' · '+n.reserve+' RIR</small><br><b>'+f.action+'</b><br>'+f.goals.map(target).join(' &nbsp;/&nbsp; ')+'<div class="why">'+f.why+'</div>'
 }else if(t.full)msg='Final session complete for this exercise.';
 else if(t.any)msg=t.sets.some(s=>s.any&&!s.ok)?'Enter kg and whole reps for each set. Optional RIR must be 0–10.':'Complete the remaining sets for your next target.';
 future.hidden=!msg;future.innerHTML=msg;
}

function render(){let w=+W.value,d=D.selectedIndex,p=w+'-'+d+'-',h='';
if(d===4){h='<article><h2 id="avg">'+avg(w)+'</h2>Previous · '+(w>1?avg(w-1):'—')+'<p>Morning weight before eating. Measure waist at navel and relaxed arm weekly. Rate knees 0–10 each morning. Log evening flares in session notes.</p>'+tape.map((t,i)=>box(w+'t'+i,t,i===2)).join('')+'</article>'+days.map((t,i)=>'<article><h2>'+t+'</h2><div class="grid">'+metrics.map((m,j)=>box(w+'m'+i+'-'+j,m)).join('')+'</div></article>').join('')}
else{h='<article>'+box(p+'date','Date and session notes',true)+'</article>';
const current=session(w,d);
h+=current.map(card).join('')}
L.innerHTML=h;L.querySelectorAll('[data-k]').forEach(x=>x.value=val(x.dataset.k));if(d!==4)session(w,d).forEach(paint)}
function change(k,v){db[k]=v;dirty.set(k,v);status('Unsaved…',true);clearTimeout(timer);timer=setTimeout(()=>save(),450)}
L.oninput=e=>{const x=e.target,k=x.dataset.k;if(!k)return;change(k,x.value);
const c=x.closest('.exercise');if(c)paint(session(+W.value,D.selectedIndex)[+c.id.slice(4)]);if($('avg'))$('avg').textContent=avg(+W.value)};
for(let i=1;i<=6;i++)W.add(new Option('Week '+i,i));
W.onchange=D.onchange=render;
async function save(){if(busy)return false;busy=true;try{
while(dirty.size){let batch=[...dirty].slice(0,200);
if(local)localStorage.setItem('summer6',JSON.stringify(db));
else{let {error}=await client.from('training').upsert(batch.map(([field,value])=>({owner:uid,field,value})),{onConflict:'owner,field'});if(error)throw error}
for(let [k,v] of batch)if(dirty.get(k)===v)dirty.delete(k)}
status(local?'Saved on device':'Saved to cloud');return true
}catch{status('Not saved · retry Sync',true);return false}finally{busy=false}}
async function sync(){if(busy||!await save())return;busy=true;try{
let fresh=Object.create(null);
if(local)Object.assign(fresh,JSON.parse(localStorage.getItem('summer6')||'{}'));
else{for(let from=0;;from+=500){let {data,error}=await client.from('training').select('field,value').eq('owner',uid).order('field').range(from,from+499);if(error)throw error;for(let r of data)fresh[r.field]=r.value;if(data.length<500)break}}
if(!dirty.size){db=fresh;render();$('gate').hidden=true;$('app').hidden=false;status(local?'Device only':'Synced')}
}catch{status('Sync failed · retry',true);$('error').textContent='Cannot load diary. Check database setup and reload.'}finally{busy=false;if(dirty.size)save()}}
$('sync').onclick=sync;window.addEventListener('online',()=>save());window.addEventListener('beforeunload',e=>{if(dirty.size){e.preventDefault();e.returnValue=true}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&dirty.size)save()});
$('out').onclick=async()=>{if(await save()){await client.auth.signOut({scope:'local'});location.replace(location.pathname)}};
async function start(){
if(local){$('out').hidden=true;return sync()}
if(!cfg.key.startsWith('sb_publishable_')||cfg.key.includes('REPLACE')||!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(cfg.url))throw Error('Complete config.js using the setup guide.');
if(cfg.mode==='password'&&(location.hostname.endsWith('.github.io')||location.protocol!=='https:'))throw Error('Use GitHub mode on GitHub Pages. Password mode needs a separate HTTPS host.');
client=supabase.createClient(cfg.url,cfg.key,{auth:{flowType:'pkce',storage:sessionStorage,detectSessionInUrl:false}});
let code=new URLSearchParams(location.search).get('code');
if(code){history.replaceState({},'',location.pathname);let {error}=await client.auth.exchangeCodeForSession(code);if(error)throw Error('Login expired. Reload to retry.')}
let {data:{session}}=await client.auth.getSession();
if(session){uid=session.user.id;client.auth.onAuthStateChange((ev,s)=>{if(ev==='SIGNED_OUT'||(s&&s.user.id!==uid)){L.replaceChildren();$('app').hidden=true;$('gate').hidden=false;$('error').textContent='Session ended. Reload to sign in.'}});return sync()}
$('error').textContent='';$(cfg.mode).hidden=false;
$('github').onclick=async()=>{let {error}=await client.auth.signInWithOAuth({provider:'github',options:{redirectTo:location.origin+location.pathname}});if(error)$('error').textContent='Check GitHub provider settings.'};
$('password').onsubmit=async e=>{e.preventDefault();let {error}=await client.auth.signInWithPassword({email:$('email').value.trim(),password:$('pass').value});$('pass').value='';if(error)$('error').textContent='Sign-in failed. Check credentials and connection.';else location.reload()}}
start().catch(e=>$('error').textContent=e.message);
function sheet(){
let rows=[['Week','Day','Exercise','Set','Target reps','Target RIR','Rest s','kg','Reps','RIR','Notes','Session',...metrics,...tape,'Cue','Target kg','Decision','Step kg','Response']];
for(let w=1;w<=6;w++)days.forEach((day,i)=>{let d=[0,1,3,4].indexOf(i),p=w+'-'+d+'-';rows.push([w,day,'Daily check',...Array(9).fill(''),...metrics.map((_,j)=>val(w+'m'+i+'-'+j)),...tape.map((_,j)=>i===6?val(w+'t'+j):''),'','','','','']);if(d>=0)session(w,d).forEach((a,k)=>{let v=advise(a),b=p+k+'-';for(let j=0;j<a.n;j++)rows.push([w,day,a.name,j+1,v.goals[j].r??"Skip",a.reserve,a.rest,...[0,1,2].map(f=>val(b+j+f)),val(b+'note'),val(p+'date'),...Array(9).fill(''),a.cue,v.goals[j].kg??'',v.action,val(a.stepKey),val(b+'flag')])})});
return rows}
function csv(){return sheet().map(r=>r.map(x=>'"'+String(x).replace(/^(?=\s*[=+@-])/,"'").replaceAll('"','""')+'"').join(',')).join('\r\n')}
$('export').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff',csv()],{type:'text/csv'}));a.download='SummerTraining.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};
function parse(t){let rows=[],r=[],s='',quoted=false;for(let i=0;i<t.length;i++){let c=t[i];if(c==='"'){if(quoted&&t[i+1]==='"'){s+='"';i++}else quoted=!quoted}else if(!quoted&&c===','){r.push(s);s=''}else if(!quoted&&c==='\n'){r.push(s);rows.push(r);r=[];s=''}else s+=c}return rows}
function read(t){let rows=parse(t.replace(/^\ufeff/,'').replace(/\r/g,'').trimEnd()+'\n'),ref=sheet(),a=new Map(),idx=-1;
if(rows.length!==ref.length||rows[0][0]!=='Week')throw Error();
function add(k,v){if(v)a.set(k,v.slice(0,1000))}
rows.slice(1).forEach((r,l)=>{let x=ref[l+1];if(r.length!==26||+r[0]!==x[0]||r[1]!==x[1]||r[3]!==String(x[3]))throw Error();
let w=r[0],i=days.indexOf(r[1]),d=[0,1,3,4].indexOf(i),p=w+'-'+d+'-';
if(!r[3]){idx=-1;metrics.forEach((_,j)=>add(w+'m'+i+'-'+j,r[12+j]));if(i===6)tape.forEach((_,j)=>add(w+'t'+j,r[18+j]));return}
if(r[3]==='1')idx++;let b=p+idx+'-';add(p+'date',r[11]);add(session(+w,d)[idx].stepKey,r[24]);add(b+'flag',r[25]);if(r[2]!==x[2]&&/Floor crunch|dumbbell chest press/.test(x[2])||r[2]!==x[2]&&r[2].toLowerCase().includes('curl')&&x[2].includes('umbbell')||r[2]!==x[2]&&/lateral|wrist/i.test(r[2])){if(r.slice(7,11).some(Boolean))add(b+'note',((a.get(b+'note')||r[10])+' '+r[2]+' #'+r[3]+' '+r[7]+' kg × '+r[8]+' RIR '+r[9]).trim());return}
add(b+'note',r[10]);[0,1,2].forEach(f=>add(b+(r[3]-1)+f,r[7+f]))});return a}
$('restore').onchange=async e=>{let file=e.target.files[0];e.target.value='';if(!file)return;if(Object.values(db).some(Boolean))return alert('Import requires an empty diary.');
try{let a=read(await file.text());if(a.size&&confirm('Import '+a.size+' filled fields? Previous equipment loads for replaced movements go into notes.')){for(let [k,v] of a)change(k,v);render();await save()}else if(!a.size)alert('No filled entries found.')}catch{alert('Use the original unsorted diary CSV with all rows intact.')}};

// Side, front and overhead projections. Both frames use the same equipment scale.
function formGuide(name){
 const ink='#15384a',limb='#466679',teal='#008471',pad='#91a8af',gold='#dc7726';
 const guides={
 'Dumbbell lateral raise':['Front','Start beside thighs','Lift out to sides'],
 'Machine shoulder press':['Front','Handles by shoulders','Press overhead'],
 'Machine chest press':['Side','Handles at chest','Press forward'],
 'Pec deck':['Top','Arms open','Bring hands together'],
 'Cable pressdown':['Side','Elbows tucked','Straighten arms'],
 'Leg extension':['Side','Pad on lower shins','Lift shins forward'],
 'Seated leg curl':['Side','Pad behind ankles','Curl heels down'],
 'Cable pull-through':['Side','Hips back, rope low','Stand through hips'],
 'Calf raise':['Side','Heels down','Heels up'],
 'Seated dumbbell curl':['Side','Palms forward','Curl palms up'],
 'Chest-supported row':['Side','Reach forward','Pull towards ribs'],
 'Lat pulldown':['Front','Arms overhead','Bar to upper chest'],
 'Reverse pec deck':['Top','Reach forward','Open arms wide'],
 'Dumbbell hammer curl':['Side','Palms face in','Curl thumbs up'],
 'Dumbbell wrist extension':['Palm down','Knuckles lowered','Lift knuckles'],
 'Floor crunch':['Side','Shoulders resting','Curl shoulders up'],
 'Incline dumbbell press':['Side','Weights at upper chest','Press upwards'],
 'Overhead cable extension':['Side','Hands behind head','Extend overhead'],
 'Incline dumbbell curl':['Side','Arms hanging','Curl without swinging'],
 'Dumbbell wrist curl':['Palm up','Hand lowered','Curl palm up']
 };
 const labels=guides[name];if(!labels)return '';
 function pose(end){
 let s='';
 const stroke=(points,w,c)=>{s+='<polyline points="'+points.map(p=>p.join(',')).join(' ')+'" fill="none" stroke="'+c+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round"/>'};
 const line=(a,b,w=6,c=pad)=>stroke([a,b],w,c);
 const dot=([x,y],r,c)=>{s+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'};
 const move=(a,x,y)=>[a[0]+x,a[1]+y];
 function head(h,front=false){dot(h,9,ink);if(!front)dot(move(h,8,1),2.7,ink)}
 function body(hip,sh,h){line(sh,h,7,ink);line(hip,sh,19,ink);line(hip,move(hip,0,-4),19,limb);head(h)}
 function arm(sh,e,f){stroke([sh,e,f],8,teal);dot(e,2.1,'#a7f1d3');dot(f,4.4,teal)}
 function dbell(f,horizontal=false){
 if(horizontal){line(move(f,-8,0),move(f,8,0),3,ink);for(const k of [-8,8])line(move(f,k,-5),move(f,k,5),4,ink)}
 else{dot(f,6.5,ink);dot(f,2.7,gold)}}
 function legs(h,k,f){stroke([h,k,f],11,limb);line(f,move(f,12,1),7,ink)}
 function seat(h,sh,back=true){line(move(h,-10,8),move(h,24,8),7);line(move(h,4,9),[h[0]+4,137],4);if(back)line(move(h,-12,4),move(sh,-12,-4),7)}
 function wire(a,b){line(a,b,2,limb);dot(a,4.5,pad);dot(a,2,ink)}
 function handle(f){dot(f,4.5,gold);dot(f,1.8,ink)}
 const is=x=>name===x;
 if(is('Pec deck')||is('Reverse pec deck')){
 const open=is('Pec deck')?!end:end;
 line([80,50],[80,116],32,'#d3e0df');
 line([80,is('Pec deck')?104:70],[80,is('Pec deck')?113:62],34,pad);
 line([62,88],[98,88],19,ink);dot([80,83],13,'#f4f8f6');dot([80,83],11,limb);dot([80,72],3,ink);
 for(let k of [-1,1]){
 const f=open?[80+k*69,73]:[80+k*8,36];
 arm([80+k*19,88],open?[80+k*46,85]:[80+k*21,61],f);handle(f)}
 }else if(name.includes('wrist')){
 const y=end?48:98;
 line([12,94],[94,94],14);line([30,102],[30,134]);line([13,73],[95,73],19,limb);
 line([94,73],[128,y],14,teal);dot([94,73],4,'#b8e4d9');dot([128,y],12,ink);dot([128,y],5,gold);
 }else if(is('Floor crunch')){
 line([10,121],[150,121],6);
 let sh=end?[44,87]:[39,108],h=end?[28,80]:[21,108];
 legs([86,108],[110,75],[132,114]);body([86,108],sh,h);
 stroke([sh,move(sh,19,end?6:-3),move(sh,5,-9)],7,teal);
 }else if(is('Incline dumbbell press')){
 line([12,74],[80,113],8);line([80,113],[105,113],8);line([75,115],[75,138]);
 legs([80,104],[113,99],[121,134]);body([80,104],[43,82],[27,72]);
 let f=end?[49,26]:[56,67];arm([43,82],end?[44,53]:[56,94],f);dbell(f);
 }else if(is('Dumbbell lateral raise')||is('Machine shoulder press')||is('Lat pulldown')){
 const lateral=is('Dumbbell lateral raise'),pull=is('Lat pulldown'),y=lateral?42:68;
 if(!lateral){line([58,113],[102,113],7);line([80,113],[80,138],4);if(!pull)line([80,63],[80,108],36,pad)}
 for(let k of [-1,1]){
 let foot=[80+k*14,136];stroke([[80+k*7,y+36],[80+k*13,lateral?107:112],foot],10,limb);line(foot,move(foot,6*k,0),7,ink)}
 line([80,y],[80,y+35],26,ink);line([65,y],[95,y],12,ink);line([80,y],[80,y-14],8,ink);head([80,y-17],true);
 const top=pull?!end:end;
 if(pull){let bar=top?15:76;wire([80,5],[80,bar]);line([34,bar],[126,bar],4,limb)}
 for(let k of [-1,1]){
 const sh=[80+k*15,y],e=lateral?(end?[80+k*42,y]:[80+k*21,y+26]):top?[80+k*28,42]:pull?[80+k*26,96]:[80+k*42,81];
 const f=lateral?(end?[80+k*66,y+5]:[80+k*19,y+52]):top?[80+k*(pull?38:23),15]:pull?[80+k*38,76]:[80+k*42,54];
 if(!lateral&&!pull)line([80+k*16,99],f,3,pad);
 arm(sh,e,f);if(lateral)dbell(f,true);else handle(f)}
 }else if(is('Leg extension')||is('Seated leg curl')){
 const ext=is('Leg extension'),out=ext?end:!end,h=[42,91],sh=[35,47],k=[83,91],f=out?[124,98]:[81,132];
 seat(h,sh);body(h,sh,[34,29]);line(h,k,13,limb);line(k,f,10,teal);dot(k,3,'#a7f1d3');
 line(f,move(f,out?4:13,out?-11:1),7,ink);arm(sh,[46,70],[59,88]);
 dot(out?(ext?[118,88]:[117,106]):(ext?[91,124]:[71,124]),7,pad);
 if(!ext)line([66,81],[79,81],7,pad)
 }else if(is('Calf raise')){
 line([32,141],[130,141],3,pad);
 const dy=end?-11:0;
 line([115,57],[115,140],4);legs([70,80+dy],[72,108+dy],[70,136+dy]);body([70,80+dy],[71,42+dy],[71,25+dy]);
 arm([71,42+dy],[91,61+dy],[115,61+dy]);line([70,136+dy],[88,137],7,teal);line([71,109+dy],[70,136+dy],8,teal);
 }else if(is('Cable pull-through')){
 let h=end?[87,79]:[60,91],sh=end?[87,40]:[94,68],f=end?[99,88]:[52,106];
 wire([9,128],f);legs(h,[92,107],[85,136]);body(h,sh,end?[88,22]:[108,58]);arm(sh,end?[95,64]:[74,88],f);handle(f)
 }else if(is('Cable pressdown')||is('Overhead cable extension')){
 const over=is('Overhead cable extension'),h=[74,88],sh=over?[80,52]:[80,46];
 const e=over?[77,28]:[80,72],f=over?(end?[85,6]:[55,42]):(end?[87,98]:[106,65]);
 wire(over?[12,134]:[138,8],f);legs(h,[79,113],[73,136]);body(h,sh,over?[89,37]:[84,29]);arm(sh,e,f);handle(f)
 }else{
 const row=is('Chest-supported row'),chest=is('Machine chest press'),stand=is('Dumbbell hammer curl'),incl=is('Incline dumbbell curl');
 const h=stand?[74,79]:[65,93],sh=stand?[74,40]:incl?[44,57]:row?[73,51]:[62,51];
 if(!stand)seat(h,sh,!row);if(row)line([88,56],[83,82],9);
 legs(h,stand?[78,107]:[102,94],stand?[72,136]:[107,135]);
 body(h,sh,move(sh,incl?-9:1,incl?-15:-18));
 if(row||chest){
 const reach=row?!end:end;
 let f=move(sh,reach?52:16,row?18:6),e=move(sh,reach?26:-11,row?(reach?10:25):(reach?6:15));
 line(f,[138,119],4,pad);arm(sh,e,f);handle(f)
 }else{
 let e=move(sh,0,26),f=move(e,end?16:5,end?-21:26);
 arm(sh,e,f);dbell(f,!stand)
 }}
 return '<svg viewBox="0 0 160 150" aria-hidden="true" focusable="false">'+s+'</svg>'
 }
 return '<details class="formGuide"><summary>Movement guide</summary><div class="frames">'+[0,1].map(n=>'<figure><small>'+(n?'Finish':'Start')+'</small>'+pose(n)+'<figcaption>'+labels[n+1]+'</figcaption></figure>').join('')+'</div><p>'+labels[0]+(labels[0].startsWith('Palm')?' grip':' view')+' · Return slowly to the start.</p></details>'
}
