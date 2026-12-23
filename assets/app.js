
(function(){
  var q=document.getElementById('q'); if(!q) return;
  var cards=[].slice.call(document.querySelectorAll('[data-title]'));
  var empty=document.getElementById('empty');
  function f(){
    var v=q.value.trim().toLowerCase(); var n=0;
    cards.forEach(function(c){
      var hit=!v||c.getAttribute('data-title').indexOf(v)>-1||c.getAttribute('data-tags').indexOf(v)>-1;
      c.classList.toggle('hidden',!hit); if(hit)n++;
    });
    if(empty) empty.classList.toggle('hidden',n>0);
  }
  q.addEventListener('input',f);
})();
