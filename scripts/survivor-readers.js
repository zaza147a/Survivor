// Use top-level windows. The protected site denies framing, including same-origin frames.
function survivorOpenReader(kind){
 const updates=kind==="updates";
 const url=new URL(updates?"./wiki.html#updates":"./wiki.html",location.href);
 const reader=window.open(url.href,updates?"survivorUpdates":"survivorWiki",
  "popup=yes,width=1100,height=820,resizable=yes,scrollbars=yes");
 if(!reader){
  window.alert("瀏覽器阻擋了新視窗，請允許本站開啟彈出式視窗後再試。");
  return false;
 }
 reader.focus();
 return true;
}
function survivorBindReaders(){
 for(const link of document.querySelectorAll('a[href="./wiki.html"],a[href="./wiki.html#updates"]')){
  link.target="_blank";
  link.rel="noopener";
  link.onclick=e=>{
   if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
   e.preventDefault();
   if(link.hash==="#updates")document.getElementById("news-btn").click();
   else survivorOpenReader("wiki");
  };
 }
}
