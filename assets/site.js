(function(){
"use strict";
// Central base URL runtime rewrite. The value lives in site-config.js.
// Canonical plus social URL tags follow it immediately at runtime.
// Share links carrying a {url} placeholder receive the page URL too.
function applyBaseUrl(){
  var base=window.AURALYN_BASE_URL;
  if(!base){return;}
  base=String(base).replace(/\/+$/,"");
  var path=window.location.pathname||"/";
  try{
    var basePath=new URL(base).pathname.replace(/\/+$/,"");
    if(basePath&&path.indexOf(basePath+"/")===0){path=path.slice(basePath.length);}
    else if(basePath&&path===basePath){path="/";}
  }catch(e){}
  path=path.replace(/index\.html$/,"");
  if(path.charAt(0)!=="/"){path="/"+path;}
  var absolute=base+path;
  window.AURALYN_URL=absolute;
  var canonical=document.querySelector('link[rel="canonical"]');
  if(canonical){canonical.setAttribute("href",absolute);}
  [["property","og:url"],["name","twitter:url"]].forEach(function(pair){
    var meta=document.querySelector('meta['+pair[0]+'="'+pair[1]+'"]');
    if(!meta){
      meta=document.createElement("meta");
      meta.setAttribute(pair[0],pair[1]);
      document.head.appendChild(meta);
    }
    meta.setAttribute("content",absolute);
  });
  document.querySelectorAll("a[data-share], a[href*='{url}'], a[href*='%7Burl%7D']").forEach(function(link){
    var href=link.getAttribute("href")||"";
    href=href.split("{url}").join(encodeURIComponent(absolute));
    href=href.split("%7Burl%7D").join(encodeURIComponent(absolute));
    href=href.split("{title}").join(encodeURIComponent(document.title));
    link.setAttribute("href",href);
  });
  document.querySelectorAll("[data-share-url]").forEach(function(el){
    el.setAttribute("data-share-url",absolute);
  });
}
applyBaseUrl();
document.addEventListener("DOMContentLoaded",applyBaseUrl);
var root=document.documentElement;
var saved=null;
try{saved=localStorage.getItem("auralyn-theme");}catch(e){}
if(saved==="light"||saved==="dark"){root.setAttribute("data-theme",saved);}
function syncToggle(){
  var t=document.getElementById("theme-toggle");
  if(!t){return;}
  var light=root.getAttribute("data-theme")==="light";
  t.textContent=light?"Dark stage":"Light stage";
  t.setAttribute("aria-pressed",light?"true":"false");
}
document.addEventListener("DOMContentLoaded",function(){
  syncToggle();
  var t=document.getElementById("theme-toggle");
  if(t){t.addEventListener("click",function(){
    var next=root.getAttribute("data-theme")==="light"?"dark":"light";
    root.setAttribute("data-theme",next);
    try{localStorage.setItem("auralyn-theme",next);}catch(e){}
    syncToggle();
  });}
  var players=document.querySelectorAll("audio[data-single]");
  players.forEach(function(p){
    p.addEventListener("play",function(){
      players.forEach(function(other){if(other!==p){other.pause();}});
    });
  });
  var form=document.getElementById("studio-form");
  if(form){
    var consent=document.getElementById("consent");
    var speak=document.getElementById("speak-btn");
    var stop=document.getElementById("stop-btn");
    var status=document.getElementById("studio-status");
    var text=document.getElementById("script-text");
    var lang=document.getElementById("script-lang");
    function gate(){speak.disabled=!consent.checked;}
    consent.addEventListener("change",gate);gate();
    form.addEventListener("submit",function(ev){
      ev.preventDefault();
      if(!consent.checked){status.textContent="Please confirm the consent statement first.";return;}
      var value=text.value.trim();
      if(!value){status.textContent="Write a short script first.";return;}
      if(!("speechSynthesis" in window)){status.textContent="Speech preview is not available in this browser.";return;}
      window.speechSynthesis.cancel();
      var utter=new SpeechSynthesisUtterance(value);
      utter.lang=lang.value;
      utter.onend=function(){status.textContent="Preview finished.";};
      utter.onerror=function(){status.textContent="The preview could not play in this browser.";};
      status.textContent="Playing a browser preview. Clone rendering stays pending owner approval.";
      window.speechSynthesis.speak(utter);
    });
    stop.addEventListener("click",function(){
      if("speechSynthesis" in window){window.speechSynthesis.cancel();}
      status.textContent="Preview stopped.";
    });
  }
});
})();
