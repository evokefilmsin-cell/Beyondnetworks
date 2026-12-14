const reader=document.getElementById('reader');
const id=new URLSearchParams(location.search).get('id');
const template=fetch('../article.html').then(r=>r.text());
let phone=innerWidth<600;
function resize(){
    const width=phone?390:1300;
    const scale=Math.min(1,innerWidth/width);
    reader.style.width=width+'px';
    reader.style.height=(innerHeight-110)/scale+'px';
    reader.style.transform='scale('+scale+')';
    reader.style.marginBottom=-(innerHeight-110)*(1/scale-1)+'px';
    reader.style.marginLeft=Math.max(0,(innerWidth-width)/2)+'px';
}
document.querySelector('#phone').onclick=()=>{phone=true;resize()};
document.querySelector('#computer').onclick=()=>{phone=false;resize()};
document.querySelector('#switch').onclick=()=>reader.contentDocument.body.classList.toggle('light-mode');
window.addEventListener('resize',resize);
resize();
async function render(s){
    const doc=new DOMParser().parseFromString(await template,'text/html');
    doc.querySelectorAll('script,aside,main ~ *,main > section').forEach(el=>el.remove());
    const base=doc.createElement('base');base.href=new URL('../',location.href);doc.head.prepend(base);
    const el=id=>doc.getElementById(id);
    el('articleCategory').textContent=s.category;
    el('articleTitle').textContent=s.title||'Untitled';
    el('articleAuthor').textContent=s.author||'Beyond News Digital';
    el('articleDate').textContent=s.publish_date?new Date(s.publish_date).toLocaleDateString():s.when||'Draft';
    el('articleContent').innerHTML=DOMPurify.sanitize(s.content||'',{USE_PROFILES:{html:true}});
    el('articleReadTime').textContent=Math.max(1,Math.ceil((el('articleContent').textContent.match(/\S+/g)||[]).length/220))+' min read';
    if(s.featured_image){
        el('articleImage').src=s.featured_image;
        el('articleImage').alt=s.image_alt||'';
        el('articleImage').closest('figure').hidden=false;
        el('imageCaption').hidden=!s.image_caption;
        el('imageCaption').textContent=s.image_caption||'';
    }
    doc.querySelectorAll('a').forEach(a=>a.removeAttribute('href'));
    doc.body.classList.add('mobile-news-enabled');
    doc.querySelector('.topbar').classList.add('shared-header');
    doc.querySelector('.article-main').style.marginInline='auto';
    doc.querySelector('.article-page').style.gridTemplateColumns='minmax(0,1fr)';
    reader.srcdoc='<!doctype html>'+doc.documentElement.outerHTML;
    document.querySelector('#seo').textContent=s.seo_title||s.title;
    document.querySelector('#description').textContent=s.meta_description||s.summary;
}
if(id)requireAuth().then(async session=>{
    if(!session)return;
    const {data,error}=await supabaseClient.from('articles').select('*').eq('id',id).single();
    if(error||!data)document.querySelector('#reader').replaceWith('Story unavailable.');
    else render(data);
});
else window.addEventListener('message',e=>{
    if(e.source===parent&&e.origin===location.origin&&e.data?.article)render(e.data.article);
});
