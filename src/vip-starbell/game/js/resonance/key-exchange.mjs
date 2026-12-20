const wide=new URL("../../assets/core-art-remaster/story/e03-garden.webp",import.meta.url).href;
const tall=new URL("../../assets/mobile-portrait/story-e03-garden.webp",import.meta.url).href;
export function mountKeyExchange({root,language,isCurrent,commit,onComplete}){
 const t=(zh,en)=>language()==="zh"?zh:en;
 root.classList.add("res-homecoming");
 const scene=document.createElement("picture"),mobile=document.createElement("source"),image=document.createElement("img");scene.className="res-homecoming-art";mobile.media="(orientation:portrait)";mobile.srcset=tall;image.src=wide;image.alt="";scene.append(mobile,image);root.prepend(scene);
 const panel=document.createElement("section");panel.className="res-key-panel res-homecoming-copy";panel.setAttribute("role","dialog");panel.setAttribute("aria-modal","true");
 const title=document.createElement("h2"),hint=document.createElement("p"),button=document.createElement("button");button.type="button";button.dataset.keyHandover="true";panel.append(title,hint,button);root.append(panel);
 let disposed=false,busy=false,error=false;
 function render(){if(disposed)return;title.textContent=t("欢迎回家，暮铃","Welcome home, Luna");hint.textContent=error?t("保存失败，请再试一次。","Unable to save. Try again."):t("这一次，不必等我来开门。这里也是你的家。","This time, you don't have to wait for me to open the door. This is your home, too.");button.textContent=t("把钥匙交给暮铃","Give Luna the key");}
 button.onclick=()=>{if(disposed||busy||!isCurrent())return;busy=true;let r;try{r=commit();}finally{busy=false;}if(r?.ok){onComplete();return;}error=true;render();}; 
 function dispose(){disposed=true;window.removeEventListener("morrowwish-language-change",render);panel.remove();scene.remove();root.classList.remove("res-homecoming");}
 window.addEventListener("morrowwish-language-change",render);render();button.focus();return {render,dispose};
}
