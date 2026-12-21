(function(){
  var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root=document.documentElement;
  requestAnimationFrame(function(){root.classList.add('vd-ready');});
  var ring=document.querySelector('[data-vd-ring]');
  var facts=document.querySelector('.vd-factors');
  function countUp(el,to,ms){
    if(reduce){el.textContent=to;return;}
    var t0=null;
    function step(t){if(!t0)t0=t;var p=Math.min((t-t0)/ms,1);var e=1-Math.pow(1-p,3);el.textContent=Math.round(to*e);if(p<1)requestAnimationFrame(step);}
    el.textContent='0';setTimeout(function(){requestAnimationFrame(step);},250);
  }
  function runRing(){
    ring.classList.add('vd-go');
    var b=ring.querySelector('[data-count]');countUp(b,parseInt(b.getAttribute('data-count'),10),1900);
    setTimeout(function(){ring.classList.add('vd-done');},2100);
    if(facts)facts.classList.add('vd-go-f');
  }
  if(ring){
    if('IntersectionObserver' in window){
      var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){io.disconnect();runRing();}});},{threshold:.45});
      io.observe(ring);
    }else{runRing();}
  }
})();
