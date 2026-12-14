Desk.ready.then(async ({role,edit,publish,uid})=>{
    const {page,$,esc,icon,options,categories,brands,date,day,toast,modal,theme}=Desk;
    const surface=$('surface');
    const params=new URLSearchParams(location.search);
    const add=edit?'<a class="primary" href="article-editor.html">＋ New article</a>':'';
    const heading=(name,tools='')=>`<header class="between page-title"><h1>${name}</h1><div class="actions">${tools}</div></header>`;
    if(page==='settings'){
        surface.innerHTML=heading('Settings')+`<section class="panel"><h2>Personal preferences</h2>
        <p>These preferences apply to this browser.</p>
        <label>Appearance<select id="appearance"><option value="dark">Dark</option><option value="light">Light</option></select></label>
        <label>Default article language<select id="lang">${options(['English','Telugu'])}</select></label>
        <p>Scheduling uses ${esc(Intl.DateTimeFormat().resolvedOptions().timeZone)}.</p></section>`;
        $('appearance').value=document.documentElement.dataset.theme;
        $('appearance').onchange=e=>theme(e.target.value);
        $('lang').value=localStorage.getItem('desk-lang')||'English';
        $('lang').onchange=e=>localStorage.setItem('desk-lang',e.target.value);
        return;
    }
    surface.textContent='Loading newsroom…';
    const metadata=await Desk.supportsMetadata();
    const records=[];
    for(let start=0;;start+=500){
        const {data,error}=await supabaseClient.from('articles')
            .select('id,title,slug,author,brand,category,featured_image,status,updated_at,publish_date,is_video,is_featured,is_breaking,is_trending'+(metadata?',language':''))
            .order('updated_at',{ascending:false}).order('id').range(start,start+499);
        if(error)throw error;
        records.push(...data);
        if(data.length<500)break;
    }
    const all=records.filter(s=>!s.is_video);
    const active=all.filter(s=>s.status!=='Trash');
    const videos=records.filter(s=>s.is_video);
    const thumb=s=>`<img class="thumb" loading="lazy" src="${esc(s.featured_image||'../images/logo.png')}" alt="">`;
    surface.addEventListener('error',e=>{
        if(e.target.matches('.thumb')&&!e.target.src.endsWith('/images/logo.png'))e.target.src='../images/logo.png';
    },true);
    const editUrl=s=>`article-editor.html?id=${encodeURIComponent(s.id)}`;
    const view=s=>`article-preview.html?id=${encodeURIComponent(s.id)}`;
    const badge=s=>`<span class="badge-state ${esc(s.status)}">${esc(s.status)}</span>`;
    const editable=s=>publish||(role==='reporter'&&s.created_by===uid&&s.status==='Draft');
    const row=s=>`<a class="story" href="${edit&&s.status!=="Trash"?editUrl(s):view(s)}">${thumb(s)}<div><strong>${esc(s.title)}</strong><small>${esc(s.category)} · ${date(s.updated_at)}</small></div>${badge(s)}</a>`;
    if(page==='categories'){
        surface.innerHTML=heading('Categories',add)+'<div class="metrics">'+categories.map(c=>{
            const group=active.filter(s=>s.category===c);
            return `<a class="panel" href="articles.html?category=${encodeURIComponent(c)}"><h2>${esc(c)}</h2><b>${group.length}</b><small>Articles · ${group.filter(s=>s.status==='Published').length} published</small></a>`;
        }).join('')+'</div>';
        return;
    }
    if(page==='dashboard'){
        const scheduled=active.filter(s=>s.status==='Scheduled').sort((a,b)=>Date.parse(a.publish_date)-Date.parse(b.publish_date));
        const draft=active.filter(s=>s.status==='Draft');
        const recent=active.filter(s=>s.status==='Published');
        const alerts=[...scheduled.filter(s=>Date.parse(s.publish_date)<Date.now()).map(s=>'Check overdue schedule · '+s.title),
            ...draft.map(s=>'Draft awaiting review · '+s.title),...recent.filter(s=>!s.featured_image).map(s=>'Missing cover · '+s.title)];
        const metrics=[['Articles',active.length,'newspaper',''],['Published',recent.length,'check-circle','?status=Published'],['Drafts',draft.length,'pencil','?status=Draft'],['Scheduled',scheduled.length,'calendar3','?status=Scheduled'],['Videos',videos.length,'play-btn','videos.html']];
        const today=day(new Date());
        surface.innerHTML=heading('Dashboard', (publish||role==='video_editor'?'<a class="tool" href="video-editor.html">New video</a>':'')+add)+
        `<div class="metrics">${metrics.map(([label,count,i,url])=>`<a class="panel" href="${url==='videos.html'?url:'articles.html'+url}">${icon(i)} ${label}<b>${count}</b></a>`).join('')}</div>
        <div class="columns"><section class="panel"><div class="between"><h2>Recent articles</h2><a href="articles.html">View all</a></div>
        <small>${recent.filter(s=>day(s.publish_date)===today).length} published today</small>
        ${active.slice(0,8).map(row).join('')||'No articles yet.'}</section>
        <aside class="rail"><section class="panel"><div class="between"><h2>Publishing calendar</h2><div class="actions"><button id="prev" aria-label="Previous month">‹</button><button id="next" aria-label="Next month">›</button></div></div>
        <div id="calendar"></div><div id="agenda"></div></section>
        <section class="panel"><div class="between"><h2>Publishing queue</h2><a href="articles.html?status=Scheduled">${scheduled.length} scheduled</a></div>
        ${[...scheduled,...draft].slice(0,4).map(row).join('')||'Nothing in queue.'}</section>
        <section class="panel"><h2>Recent activity</h2>${records.slice(0,3).map(s=>`<small>${date(s.updated_at)} · ${esc(s.status)}</small><p>${esc(s.title)}</p>`).join('')}</section>
        ${videos.length?`<a class="panel" href="videos.html"><h2>Latest video</h2>${thumb(videos[0])} ${esc(videos[0].title)}</a>`:''}</aside></div>`;
        function notifications(){modal('Notifications',alerts.map(v=>`<p>${esc(v)}</p>`).join('')||'All caught up.')}
        const bell=document.querySelector('[href="dashboard.html#alerts"]');
        bell.onclick=e=>{ e.preventDefault();notifications() };
        if(alerts.length)bell.classList.add('unread');
        if(location.hash==='#alerts')notifications();
        const month=new Date();month.setDate(1);
        function draw(){
            const y=month.getFullYear(),m=month.getMonth();
            const byDay=d=>[...scheduled,...recent].filter(s=>day(s.publish_date)===d);
            let html='<h3>'+month.toLocaleDateString('en',{month:'long',year:'numeric'})+'</h3><div class="days">'+[...'SMTWTFS'].map(c=>'<small>'+c+'</small>').join('')+'<span></span>'.repeat(month.getDay());
            for(let n=1;n<=new Date(y,m+1,0).getDate();n++){
                const d=day(new Date(y,m,n));
                html+=`<button data-day="${d}" class="${today===d?'today':''} ${byDay(d).length?'marked':''}">${n}</button>`;
            }
            $('calendar').innerHTML=html+'</div>';
            $('agenda').replaceChildren();
            $('calendar').onclick=e=>{
                const d=e.target.dataset.day;if(!d)return;
                $('agenda').innerHTML='<small>'+d+'</small>'+(byDay(d).map(row).join('')||'No stories.');
            };
        }
        $('prev').onclick=()=>{month.setMonth(month.getMonth()-1);draw()};
        $('next').onclick=()=>{month.setMonth(month.getMonth()+1);draw()};
        draw();return;
    }
    const filter=(id,label,list)=>`<select id="${id}" aria-label="${label}"><option value="">${label}</option>${options(list)}</select>`;
    surface.innerHTML=heading('Articles',add)+`<section class="panel">
    <div class="filters"><input id="find" type="search" placeholder="Search headlines" aria-label="Search headlines">
    ${filter('status','All statuses',['Published','Draft','Scheduled','Trash'])}
    ${filter('category','All categories',categories)}${filter('brand','All brands',brands)}
    ${filter('author','All authors',[...new Set(all.map(s=>s.author).filter(Boolean))])}
    ${filter('language','All languages',['English','Telugu'])}
    <label>Updated on<input id="updated" type="date"></label><button id="clear">Reset</button></div>
    <div class="between"><label><input id="selectAll" type="checkbox"> <span id="count"></span></label><div class="actions" id="bulk"></div></div>
    <div id="list"></div><div class="between" id="pager"></div></section>`;
    $('language').hidden=!metadata;
    $('find').value=params.get('q')||'';
    for(const key of ['category','status'])$(key).value=params.get(key)||'';
    let offset=0;
    const size=15;
    const flags={is_breaking:'Breaking',is_featured:'Featured',is_trending:'Trending'};
    const action=(key,label)=>`<button data-action="${key}">${label}</button>`;
    const selected=()=>[...$('list').querySelectorAll('input:checked')].map(e=>e.value);
    function render(){
        const trash=$('status').value==='Trash';
        const items=(trash?all:all.filter(s=>s.status!=="Trash")).filter(s=>s.title?.toLowerCase().includes($('find').value.trim().toLowerCase())&&
            ['category','status','brand','author','language'].every(k=>!$(k).value||$(k).value===(s[k]||(k==='language'?'English':'')))&&
            (!$('updated').value||day(s.updated_at)===$('updated').value));
        $('count').textContent=items.length+' results';
        $('selectAll').checked=false;
        $('bulk').hidden=true;
        $('selectAll').indeterminate=false;
        $('bulk').innerHTML=role==='admin'?action(trash?'restore':'trash',trash?'Restore selected':'Trash selected'):'';
        if(publish&&!trash)$('bulk').innerHTML+=action('feature','Feature selected')+action('unfeature','Unfeature selected');
        $('list').innerHTML=items.slice(offset,offset+size).map(s=>`<article data-id="${esc(s.id)}" class="record">
        <input type="checkbox" value="${esc(s.id)}" aria-label="Select ${esc(s.title)}">
        ${row(s)}<div class="actions">
        <a class="tool" href="${view(s)}">Preview</a>
        ${editable(s)&&!trash?`<a class="tool" href="${editUrl(s)}">Edit</a>`:''}
        ${edit&&!trash?`<a class="tool" href="article-editor.html?copy=${encodeURIComponent(s.id)}">Duplicate</a>`:''}
        ${s.status==='Published'?action('link','Copy link'):''}
        ${publish&&!trash?Object.entries(flags).map(([k,v])=>`<button aria-pressed="${!!s[k]}" data-action="${k}">${v}</button>`).join(''):''}
        ${role==='admin'?action(trash?'restore':'trash',trash?'Restore':'Trash'):''}
        </div></article>`).join('')||'<p>No matching articles.</p>';
        $('pager').innerHTML=(offset?action('prev','Previous'):'<span></span>')+(offset+size<items.length?action('next','Next'):'');
    }
    document.querySelector('.filters').oninput=()=>{offset=0;render()};
    $('clear').onclick=()=>location.assign('articles.html');
    function selection(){
        const n=selected().length;
        $('bulk').hidden=!n;
        $('selectAll').checked=n>0&&n===$('list').querySelectorAll('input').length;
        $('selectAll').indeterminate=n>0&&!$('selectAll').checked;
    }
    $('list').onchange=selection;
    $('selectAll').onchange=e=>{
        $('list').querySelectorAll('input').forEach(c=>c.checked=e.target.checked);
        selection();
    };
    surface.onclick=async e=>{
        const op=e.target.dataset.action;
        if(!op)return;
        if(['prev','next'].includes(op)){offset+=op==='next'?size:-size;render();return}
        const id=e.target.closest('[data-id]')?.dataset.id;
        const ids=id?[id]:selected();
        const s=all.find(v=>String(v.id)===id);
        if(!ids.length)return toast('Select at least one article.');
        try{
            if(op==='link'){
                const link=new URL('../article.html',location.href);
                link.searchParams.set('slug',s.slug);
                if(Desk.preview)return toast('Public links are disabled in demo mode.');
                await navigator.clipboard.writeText(link.href);return toast('Link copied');
            }
            const patch={updated_at:new Date().toISOString()};
            if(['trash','restore'].includes(op)){
                if(role!=='admin'||!confirm(op==='trash'?`Move ${ids.length} to Trash? Published stories will leave the site.`:`Restore ${ids.length} as drafts?`))return;
                Object.assign(patch,{status:op==='trash'?'Trash':'Draft',publish_date:null});
            }else if(publish&&op in flags)patch[op]=!s[op];
            else if(publish&&['feature','unfeature'].includes(op))patch.is_featured=op==='feature';
            else return;
            const {error,data}=await supabaseClient.from('articles').update(patch).in('id',ids).select('id');
            if(error)throw error;
            if(data.length!==ids.length)throw Error('Some changes were denied. Reload to check.');
            all.filter(v=>ids.includes(String(v.id))).forEach(v=>Object.assign(v,patch));
            offset=0;render();toast('Changes saved');
        }catch(err){Desk.fail(err)}
    };
    render();
}).catch(e=>{Desk.$('surface').textContent=e.message;Desk.fail(e)});
