const Desk = (() => {
    const page = document.body.dataset.page;
    const $ = id => document.getElementById(id);
    const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({
        '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
    })[c]);
    const icon = name => `<i aria-hidden="true" class="bi bi-${name}"></i>`;
    const categories = ['News','World','Politics','Business','Technology','Sports','Entertainment','Health & Lifestyle'];
    const brands = ['Beyond News','Beyond Politics','Beyond Entertainment','Beyond Sports','Beyond Business','Beyond Knowledge'];
    const options = items => items.map(v => `<option>${esc(v)}</option>`).join('');
    const date = v => v ? new Date(v).toLocaleString('en-IN',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}) : '—';
    function day(v) {
        if (!v) return '';
        const d = new Date(v);
        return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
    }
    const side = document.querySelector('.sidebar');
    const main = document.querySelector('.main');
    const preview = document.body.hasAttribute('data-preview');
    const links = [
        ['dashboard','grid','Dashboard'],['articles','newspaper','Articles'],
        ['article-editor','pencil-square','New article'],['videos','play-btn','Videos'],
        ['media','images','Media library'],['categories','collection','Categories'],
        ['users','people','Users'],['settings','sliders','Settings']
    ];
    const saved = localStorage.getItem('desk-theme') || 'dark';
    document.documentElement.dataset.theme = saved;
    side.innerHTML = `<a class="wordmark" href="dashboard.html"><img src="../images/logo.png" alt="Beyond Networks"></a>
        <small>NEWSROOM</small>${links.filter(([url])=>!preview||url!=='users').map(([url,i,name]) =>
        `<a href="${url}.html" ${page===url?'aria-current="page"':''}>${icon(i)} ${name}</a>`).join('')}
        <button id="signout">${icon('box-arrow-left')} ${preview?'Reset demo':'Sign out'}</button>`;
    main.insertAdjacentHTML('afterbegin',`<div class="desk-head">
        <button id="navBtn" aria-expanded="false" aria-label="Toggle navigation">${icon('list')}</button>
        <form action="articles.html" role="search">${icon('search')}<input type="search" name="q" placeholder="Search articles" aria-label="Search articles"></form>
        ${preview?'<small class="demo">Demo</small>':''}
        <button id="themeBtn" aria-label="Switch theme"></button>
        <a href="dashboard.html#alerts" aria-label="Notifications">${icon('bell')}</a>
        <span id="roleLabel"></span></div>`);
    const toggle = () => {
        const open = document.body.classList.toggle('nav-open');
        $('navBtn').setAttribute('aria-expanded',String(open));
    };
    $('navBtn').onclick = toggle;
    document.addEventListener('keydown',e=>{if(e.key==='Escape' && document.body.classList.contains('nav-open')) toggle()});
    document.addEventListener('click',e=>{
        if(matchMedia('(max-width:940px)').matches && !side.contains(e.target) && !e.target.closest('#navBtn') && document.body.classList.contains('nav-open')) toggle();
    });
    function theme(value) {
        document.documentElement.dataset.theme = value;
        document.documentElement.dataset.bsTheme = value;
        localStorage.setItem('desk-theme',value);
        $('themeBtn').innerHTML=icon(value==='dark'?'sun':'moon-stars');
    }
    theme(saved);
    $('themeBtn').onclick = ()=>theme(document.documentElement.dataset.theme==='dark'?'light':'dark');
    $('signout').onclick = () => logout();
    document.body.insertAdjacentHTML('beforeend','<dialog id="sheet"></dialog><div role="status" id="notice" hidden></div>');
    let timer;
    function toast(text) {
        $('notice').textContent=text;
        $('notice').hidden=false;
        clearTimeout(timer);
        timer=setTimeout(()=>$('notice').hidden=true,5000);
    }
    function modal(title,html,wide=false) {
        const d=$('sheet');
        d.classList.toggle('wide',wide);
        d.innerHTML=`<div class="between"><h2>${esc(title)}</h2><button type="button" aria-label="Close">${icon('x-lg')}</button></div>${html}`;
        d.querySelector('button').onclick=()=>d.close();
        d.showModal();
        return d;
    }
    const ready = (async()=>{
        const session=await requireAuth();
        if(!session) throw Error('Please sign in.');
        const role=await getCurrentUserRole();
        $('roleLabel').textContent=role || 'Viewer';
        return {role,uid:session.user.id,edit:['admin','editor','reporter'].includes(role),publish:['admin','editor'].includes(role)};
    })();
    function fail(e){toast(e.message || 'Unable to load newsroom.')}
    const metadataFields=['tags','language','image_alt','image_caption'];
    async function supportsMetadata(){
        const {error}=await supabaseClient.from('articles').select(metadataFields.join(',')).range(0,0);
        if(error && !['42703','PGRST204'].includes(error.code))throw error;
        return !error;
    }
    return {metadataFields,supportsMetadata,page,$,esc,icon,options,categories,brands,day,date,toast,modal,theme,ready,preview,fail};
})();
