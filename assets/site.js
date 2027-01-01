(function(){
  var btn=document.querySelector('[data-theme-toggle]');
  function label(){if(btn){btn.textContent=document.documentElement.dataset.theme==='dark'?'Light':'Dark';}}
  label();
  if(btn){btn.addEventListener('click',function(){
    var next=document.documentElement.dataset.theme==='dark'?'light':'dark';
    document.documentElement.dataset.theme=next;
    try{localStorage.setItem('auralyn-theme',next);}catch(e){}
    label();
  });}
  var players=document.querySelectorAll('audio');
  players.forEach(function(p){
    p.addEventListener('play',function(){
      players.forEach(function(o){if(o!==p){o.pause();}});
    });
  });
})();
