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
function render(){let w=+W.value,d=D.selectedIndex,p=w+'-'+d+'-',h='';
if(d===4){h='<article><h2 id="avg">'+avg(w)+'</h2>Previous · '+(w>1?avg(w-1):'—')+'<p>Morning weight before eating. Measure waist at navel and relaxed arm weekly. Rate knees 0–10 each morning. Log evening flares in session notes.</p>'+tape.map((t,i)=>box(w+'t'+i,t,i===2)).join('')+'</article>'+days.map((t,i)=>'<article><h2>'+t+'</h2><div class="grid">'+metrics.map((m,j)=>box(w+'m'+i+'-'+j,m)).join('')+'</div></article>').join('')}
else{h='<article>'+box(p+'date','Date and session notes',true)+'</article>';
plan(w,d).forEach(({name,n,reps,rest,cue,rir},i)=>{let b=p+i+'-',prev=(w-1)+'-'+d+'-'+i+'-',last=[0,1,2].filter(j=>val(prev+j+'1')).map(j=>val(prev+j+'0')+' × '+val(prev+j+'1')).join(' / ');
h+='<article><small>'+n+' × '+reps+' · '+rest+' s rest · '+rir+' RIR</small><h2>'+name+'</h2>'+cue+(last?'<p>Last week · '+esc(last)+'</p>':'');
for(let j=0;j<n;j++)h+='<div class="row">'+(j+1)+[name.includes('umbbell')?'kg / hand':name==='Floor crunch'?'Added kg':'kg','Reps','RIR'].map((t,k)=>box(b+j+k,t)).join('')+'</div>';
h+=box(b+'note','Setup or symptoms',true)+'</article>'})}
L.innerHTML=h;L.querySelectorAll('input').forEach(x=>x.value=val(x.dataset.k));mark()}
function mark(){L.querySelectorAll('article').forEach(a=>{let r=[...a.querySelectorAll('.row input')];a.classList.toggle('done',r.length>0&&r.every(x=>x.value!==''))})}
function change(k,v){db[k]=v;dirty.set(k,v);status('Unsaved…',true);clearTimeout(timer);timer=setTimeout(()=>save(),450)}
L.oninput=e=>{change(e.target.dataset.k,e.target.value);mark();if($('avg'))$('avg').textContent=avg(+W.value)};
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
let rows=[['Week','Day','Exercise','Set','Target reps','Target RIR','Rest s','kg','Reps','RIR','Notes','Session',...metrics,...tape,'Cue']];
for(let w=1;w<=6;w++)days.forEach((day,i)=>{let d=[0,1,3,4].indexOf(i),p=w+'-'+d+'-';rows.push([w,day,'Daily check',...Array(9).fill(''),...metrics.map((_,j)=>val(w+'m'+i+'-'+j)),...tape.map((_,j)=>i===6?val(w+'t'+j):''),'']);if(d>=0)plan(w,d).forEach((a,k)=>{let b=p+k+'-';for(let j=0;j<a.n;j++)rows.push([w,day,a.name,j+1,a.reps,a.rir,a.rest,...[0,1,2].map(f=>val(b+j+f)),val(b+'note'),val(p+'date'),...Array(9).fill(''),a.cue])})});
return rows}
function csv(){return sheet().map(r=>r.map(x=>'"'+String(x).replace(/^(?=\s*[=+@-])/,"'").replaceAll('"','""')+'"').join(',')).join('\r\n')}
$('export').onclick=()=>{let a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff',csv()],{type:'text/csv'}));a.download='SummerTraining.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};
function parse(t){let rows=[],r=[],s='',quoted=false;for(let i=0;i<t.length;i++){let c=t[i];if(c==='"'){if(quoted&&t[i+1]==='"'){s+='"';i++}else quoted=!quoted}else if(!quoted&&c===','){r.push(s);s=''}else if(!quoted&&c==='\n'){r.push(s);rows.push(r);r=[];s=''}else s+=c}return rows}
function read(t){let rows=parse(t.replace(/^\ufeff/,'').replace(/\r/g,'').trimEnd()+'\n'),ref=sheet(),a=new Map(),idx=-1;
if(rows.length!==ref.length||rows[0][0]!=='Week')throw Error();
function add(k,v){if(v)a.set(k,v.slice(0,1000))}
rows.slice(1).forEach((r,l)=>{let x=ref[l+1];if(r.length!==22||+r[0]!==x[0]||r[1]!==x[1]||r[3]!==String(x[3]))throw Error();
let w=r[0],i=days.indexOf(r[1]),d=[0,1,3,4].indexOf(i),p=w+'-'+d+'-';
if(!r[3]){idx=-1;metrics.forEach((_,j)=>add(w+'m'+i+'-'+j,r[12+j]));if(i===6)tape.forEach((_,j)=>add(w+'t'+j,r[18+j]));return}
if(r[3]==='1')idx++;let b=p+idx+'-';add(p+'date',r[11]);if(r[2]!==x[2]&&/Floor crunch|dumbbell chest press/.test(x[2])||r[2]!==x[2]&&r[2].toLowerCase().includes('curl')&&x[2].includes('umbbell')||r[2]!==x[2]&&/lateral|wrist/i.test(r[2])){if(r.slice(7,11).some(Boolean))add(b+'note',((a.get(b+'note')||r[10])+' '+r[2]+' #'+r[3]+' '+r[7]+' kg × '+r[8]+' RIR '+r[9]).trim());return}
add(b+'note',r[10]);[0,1,2].forEach(f=>add(b+(r[3]-1)+f,r[7+f]))});return a}
$('restore').onchange=async e=>{let file=e.target.files[0];e.target.value='';if(!file)return;if(Object.values(db).some(Boolean))return alert('Import requires an empty diary.');
try{let a=read(await file.text());if(a.size&&confirm('Import '+a.size+' filled fields? Previous equipment loads for replaced movements go into notes.')){for(let [k,v] of a)change(k,v);render();await save()}else if(!a.size)alert('No filled entries found.')}catch{alert('Use the original unsorted diary CSV with all rows intact.')}};
