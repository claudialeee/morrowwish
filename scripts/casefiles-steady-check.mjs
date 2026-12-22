// Phone case page: the overview stays shown in full and the page never moves on its own, through idle time,
// a reader's scrolls, taps that change nothing, a fast double tap and a width change. Waits on animation
// frames (a scroll handler runs before the next frame's callbacks), never on wall-clock time.
// Returns the list of violations; [] means steady.
export async function steadyViolations(page,{frames=20}={}){
  const v=[];
  const probe=()=>page.evaluate(()=>{
    const b=document.querySelector('#brief'),ps=b?[...b.querySelectorAll('p')]:[],st=b&&getComputedStyle(b);
    // Shown in full: every paragraph laid out and visible, and the box neither clipped nor faded.
    const shown=ps.length>0&&ps.every(p=>p.getBoundingClientRect().height>0&&getComputedStyle(p).visibility==='visible')
      &&b.scrollHeight<=b.clientHeight+1&&st.opacity==='1'&&st.clipPath==='none'&&st.contentVisibility!=='hidden';
    // The act heading's page offset catches content shifting under a still scroll position.
    return {y:Math.round(scrollY),task:Math.round(document.querySelector('#task .phase').getBoundingClientRect().top+scrollY),shown};
  });
  const settle=()=>page.evaluate(n=>new Promise(r=>{const f=k=>k?requestAnimationFrame(()=>f(k-1)):r();f(n);}),frames);
  let task=null;
  const hold=async(what,y)=>{
    await settle();const s=await probe();
    if(Math.abs(s.y-y)>1)v.push(what+': page moved on its own from '+y+' to '+s.y);
    if(task!==null&&Math.abs(s.task-task)>1)v.push(what+': content shifted by '+(s.task-task)+'px');
    task=s.task;
    if(!s.shown)v.push(what+': case overview folded');
  };
  const scrollAnd=async(what,f)=>hold(what,await page.evaluate(f));
  // Taps at a point already on screen, so the test itself never scrolls before the tap.
  const tap=async(what,sel,double)=>{
    const t=page.locator(sel).first();await t.scrollIntoViewIfNeeded();await settle();
    const y=(await probe()).y,b=await t.boundingBox(),at=[b.x+Math.min(12,b.width/2),Math.max(b.y,0)+Math.min(12,b.height/2)];
    if(double)await page.mouse.dblclick(...at);else await page.mouse.click(...at);
    await hold(what,y);
  };
  if(!(await probe()).shown)v.push('load: case overview not shown in full');
  await hold('idle after load',(await probe()).y);
  await scrollAnd('scroll to the questions',()=>{scrollTo(0,document.querySelector('#ask').getBoundingClientRect().top+scrollY-120);return Math.round(scrollY);});
  await scrollAnd('scroll on 80px',()=>{scrollBy(0,80);return Math.round(scrollY);});
  await tap('tap the clue text','#task .evidence .paper',false);
  await tap('fast double tap on the current act tab','.progress button[aria-current]',true);
  await scrollAnd('scroll back to the top',()=>{scrollTo(0,0);return Math.round(scrollY);});
  // At the top a width change cannot clamp the scroll position, so it must stay 0; reflow moves #task.
  const vp=page.viewportSize();
  task=null;await page.setViewportSize({width:vp.width===320?390:320,height:vp.height});await hold('width change',0);
  task=null;await page.setViewportSize(vp);await hold('width restored',0);
  return v;
}
