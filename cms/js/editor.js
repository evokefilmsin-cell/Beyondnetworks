Desk.ready.then(async ({edit,publish,uid,role})=>{
    const {$,esc,options,categories,brands,day,date,modal,toast}=Desk;
    if(!edit)return location.replace('dashboard.html');
    const params=new URLSearchParams(location.search);
    const copy=params.get('copy');
    const id=params.get('id');
    const fields=['title','summary','author','tags','slug','language','brand','category','seo_title','meta_description','canonical_url','social_title','social_description','image_alt','image_caption'];
    const flags=['is_featured','is_breaking','is_trending','is_editor_pick','is_opinion'];
    const form=$('story');
    form.onsubmit=e=>e.preventDefault();
    form.inert=true;
    const metadata=await Desk.supportsMetadata();
    if(!metadata){
        Desk.metadataFields.forEach(k=>$(k).disabled=true);
        $('language').closest('label').before('Language, tags, alt text and captions will be available after the database update.');
    }
    $('category').innerHTML=options(categories);
    $('brand').innerHTML=options(brands);
    $('placement').hidden=$('publishBtn').hidden=!publish;
    const editor=await ClassicEditor.create($('editor'),{toolbar:{shouldNotGroupWhenFull:true,items:['heading','bold','italic','link','bulletedList','numberedList','insertTable','blockQuote','undo','redo']}});
    let original={},dirty=false,busy=false,loading=false,timer,manualSlug=!!id;
    const key='beyond-editor:'+uid+':'+(id||copy&&'copy-'+copy||'new');
    if(id||copy){
        const {data,error}=await supabaseClient.from('articles').select('*').eq('id',id||copy).single();
        if(error||!data||data.is_video||data.status==='Trash')throw Error('This story cannot be edited here.');
        if(id&&!publish&&(data.status!=='Draft'||data.created_by!==uid))throw Error('You can edit only your own drafts.');
        original=data;
        if(copy&&!id){
            original={...data,title:'Copy of '+data.title,slug:'',canonical_url:'',status:'Draft',publish_date:null};
            flags.forEach(k=>original[k]=false);
        }
    }
    $('mode').textContent=id?'Edit · '+original.status:copy?'Duplicate article':'New article';
    if(original.status==='Published')$('publishBtn').textContent='Update live';
    const segmenter=new Intl.Segmenter(undefined,{granularity:'grapheme'});
    const titleLength=()=>Array.from(segmenter.segment($('title').value)).length;
    const slugify=t=>t.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{N}\p{M}]+/gu,'-').replace(/^-|-$/g,'');
    function cover(src){
        $('photo').hidden=!src;
        if(src)$('cover').src=src;
        else $('cover').removeAttribute('src');
    }
    function snapshot(){
        const s={content:editor.getData(),featured_image:$('cover').getAttribute('src')||'',when:$('when').value};
        fields.forEach(k=>s[k]=$(k).value.trim());
        flags.forEach(k=>s[k]=$(k).checked);
        return s;
    }
    function refresh(){
        const n=titleLength();
        $('counter').textContent=n+' / 150';
        $('title').setCustomValidity(n>150?'Please shorten the headline to 150 characters.':'');
        $('counter').classList.toggle('bad',n>150);
        const count=editor.getData().replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').trim().match(/\S+/g)?.length||0;
        $('words').textContent=count+' words · '+Math.max(1,Math.ceil(count/220))+' min read';
        const checks=[['SEO title, 1–60 characters',$('seo_title').value.trim()&&$('seo_title').value.length<=60],
            ['Description, 1–160 characters',$('meta_description').value.trim()&&$('meta_description').value.length<=160],
            [metadata?'Image and alternative text':'Image',!$('photo').hidden&&(!metadata||$('image_alt').value.trim())],['URL slug',$('slug').value.trim()]];
        $('checks').innerHTML=checks.map(([v,ok])=>`<small class="${ok?'good':''}">${ok?'✓':'○'} ${v}</small>`).join('');
    }
    function populate(s){
        loading=true;
        fields.forEach(k=>$(k).value=s[k]||'');
        $('language').value=s.language||(s.title&&/[\u0C00-\u0C7F]/.test(s.title)?'Telugu':s.title?'English':localStorage.getItem('desk-lang')||'English');
        $('category').value=s.category||'News';
        $('brand').value=s.brand||'Beyond News';
        if(!s.slug)$('slug').value=slugify(s.title||'');
        flags.forEach(k=>$(k).checked=!!s[k]);
        editor.setData(s.content||'');
        cover(s.featured_image);
        const t=new Date(s.publish_date);
        $('when').value=s.when??(s.publish_date?day(t)+'T'+t.toTimeString().slice(0,5):'');
        loading=false;refresh();
    }
    // Keep recovery snapshots in this browser only, scoped to the signed-in account.
    const db=await new Promise((resolve,reject)=>{
        const req=indexedDB.open('beyond-writing',1);
        req.onupgradeneeded=()=>req.result.createObjectStore('stories');
        req.onsuccess=()=>resolve(req.result);
        req.onerror=()=>reject(req.error);
    });
    function store(value,name=key){
        return new Promise((resolve,reject)=>{
            const tx=db.transaction('stories',value?'readwrite':'readonly');
            const bucket=tx.objectStore('stories');
            const req=value?bucket.put(value,name):bucket.get(name);
            tx.oncomplete=()=>resolve(req.result);
            tx.onabort=()=>reject(tx.error);
        });
    }
    const sessionId=crypto.randomUUID();
    let history=await store()||[];
    async function checkpoint(){
        if(!dirty||busy)return;
        const entry={at:Date.now(),story:snapshot(),pending:true};
        if(history[0]?.pending&&entry.at-history[0].at<30000 && history[0].session===sessionId) history.shift();
        entry.session=sessionId;
        history=[entry,...history].slice(0,10);
        try{await store(history);$('saveState').textContent='Saved on device · '+date(entry.at)}
        catch{$('saveState').textContent='Autosave failed. Save a draft now.'}
    }
    function change(){
        if(loading||busy)return;
        dirty=true;refresh();$('saveState').textContent='Unsaved changes';
        clearTimeout(timer);timer=setTimeout(checkpoint,1000);
    }
    populate(original);
    $('saveState').textContent='Ready · autosave on this device';
    form.inert=false;
    function revisions(){
        const d=modal('Device history','<p>Up to 10 checkpoints in this browser. Restore into the editor, then save explicitly.</p>'+history.map((h,i)=>`<button class="revision" data-rev="${i}">${date(h.at)} · ${esc(h.story.title||'Untitled')}</button>`).join(''));
        d.querySelectorAll('[data-rev]').forEach(button=>button.onclick=()=>{
            populate(history[button.dataset.rev].story);manualSlug=true;change();d.close();
        });
    }
    $('historyBtn').onclick=revisions;
    if(history[0]?.pending)revisions();
    $('slug').oninput=()=>manualSlug=true;
    $('title').oninput=()=>{if(!manualSlug)$('slug').value=slugify($('title').value)};
    form.addEventListener('input',change);
    editor.model.document.on('change:data',()=>{if(!loading)queueMicrotask(change)});
    window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)checkpoint()});
    $('remove').onclick=()=>{cover('');change()};
    $('upload').onclick=()=>$('file').click();
    $('file').onchange=()=>{
        const file=$('file').files[0];
        if(!file)return;
        if(file.size>10000000||!['image/jpeg','image/png','image/webp'].includes(file.type))return toast('Use JPG, PNG or WebP under 10 MB.');
        const reader=new FileReader();
        reader.onload=()=>{cover(reader.result);change()};
        reader.readAsDataURL(file);
    };
    const bucket=supabaseClient.storage.from('news-images');
    $('library').onclick=async()=>{
        const d=modal('Media library','<input type="search" id="mediaQuery" placeholder="Search images"><div class="library" id="libraryGrid">Loading…</div>');
        const {data,error}=await bucket.list('',{limit:1000,sortBy:{column:'created_at',order:'desc'}});
        if(error)return toast(error.message);
        const draw=()=>{
            const items=data.filter(x=>x.name.toLowerCase().includes($('mediaQuery').value.toLowerCase())&&/\.(jpg|jpeg|webp|gif|png)$/i.test(x.name));
            $('libraryGrid').replaceChildren();
            if(!items.length)$('libraryGrid').textContent='No matching images.';
            for(const item of items){
                const src=bucket.getPublicUrl(item.name).data.publicUrl;
                const btn=document.createElement('button');
                btn.innerHTML=`<img loading="lazy" src="${esc(src)}" alt="${esc(item.name)}">`;
                btn.onclick=()=>{cover(src);change();d.close()};
                $('libraryGrid').append(btn);
            }
        };
        $('mediaQuery').oninput=draw;draw();
    };
    $('crop').onclick=async()=>{
        const img=new Image();img.crossOrigin='anonymous';img.src=$('cover').src;
        try{await img.decode()}catch{return toast('Upload the original to enable cropping.')}
        const d=modal('Crop cover','<canvas id="canvas" width="1280" height="720"></canvas>'+['Zoom','Horizontal','Vertical'].map((label,i)=>`<label>${label}<input type="range" id="slider${i}" value="${i?50:0}"></label>`).join('')+'<button class="primary" id="applyCrop">Use crop</button>');
        const canvas=$('canvas');
        function draw(){
            const scale=Math.max(1280/img.width,720/img.height)*(1+$('slider0').value/50);
            const w=img.width*scale,h=img.height*scale;
            canvas.getContext('2d').drawImage(img,(1280-w)*$('slider1').value/100,(720-h)*$('slider2').value/100,w,h);
        }
        d.querySelectorAll('input').forEach(input=>input.oninput=draw);
        draw();$('applyCrop').onclick=()=>{cover(canvas.toDataURL('image/jpeg',.91));change();d.close()};
    };
    $('preview').onclick=()=>{
        const d=modal('Article preview','<iframe title="Article preview" id="previewFrame"></iframe>',true);
        const frame=$('previewFrame');
        frame.onload=()=>frame.contentWindow.postMessage({article:snapshot()},location.origin);
        frame.src='article-preview.html';
    };
    async function save(status){
        if(busy||!form.reportValidity())return;
        if(!publish&&status!=='Draft')return;
        const story=snapshot();
        if(!story.title||!story.slug||/[\s/?#]/.test(story.slug))return toast('Enter a headline and a valid URL slug.');
        if(status!=='Draft'&&!editor.ui.getEditableElement().innerText.trim())return toast('Add article text first.');
        if(status==='Scheduled'&&!(Date.parse(story.when)>Date.now()))return toast('Choose a future date and time.');
        if(status==='Published'&&!confirm('Publish “'+story.title+'” on the public site?'))return;
        if(original.status==='Published'&&status!=='Published'&&!confirm('This will remove the existing story from the live site. Continue?'))return;
        if(id&&story.slug!==original.slug&&!confirm('Change the URL? Existing links may stop working.'))return;
        if(!story.category||!story.brand)return toast('Select a category and brand.');
        if(!publish)flags.forEach(k=>story[k]=false);
        story.status=status;
        story.publish_date=status==='Draft'?null:status==='Scheduled'?new Date(story.when).toISOString():
            original.status==='Published'?original.publish_date:new Date().toISOString();
        delete story.when;
        if(!metadata)Desk.metadataFields.forEach(k=>delete story[k]);
        story.updated_at=new Date().toISOString();
        busy=true;form.inert=true;$('saveState').textContent='Saving…';
        try{
            if(story.featured_image.startsWith('data:')){
                const blob=await (await fetch(story.featured_image)).blob();
                const filename=crypto.randomUUID()+'.'+blob.type.split('/')[1];
                const {error}=await bucket.upload(filename,blob);
                if(error)throw error;
                story.featured_image=bucket.getPublicUrl(filename).data.publicUrl;
            }
            const table=supabaseClient.from('articles');
            let request;
            if(id){
                request=table.update(story).eq('id',id);
                if(original.updated_at)request=request.eq('updated_at',original.updated_at);
            }else request=table.insert([{...story,is_video:false,created_by:uid}]);
            const {error,data}=await request.select('id');
            if(error)throw error;
            if(!data?.length)throw Error('Story changed or save denied. Reload before retrying.');
            dirty=false;
            clearTimeout(timer);
            const revisions=[{at:Date.now(),story},...(id?[{at:Date.parse(original.updated_at)||Date.now(),story:original}]:[]),...history].slice(0,10);
            try{
                await store(revisions,'beyond-editor:'+uid+':'+data[0].id);
                if(!id)await store(history.filter(h=>h.session!==sessionId).map(h=>({...h,pending:false})));
            }catch{alert('Article saved. Device history could not be updated.')}
            location.assign('articles.html');
        }catch(e){busy=false;form.inert=false;$('saveState').textContent='Save failed';toast(e.message);checkpoint()}
    }
    $('draftBtn').onclick=()=>save('Draft');
    $('publishBtn').onclick=()=>save('Published');
    $('schedule').onclick=()=>save('Scheduled');
}).catch(e=>{Desk.$('saveState').textContent='Editor unavailable';Desk.fail(e)});
