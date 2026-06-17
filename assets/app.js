/* Titans FC — shared client logic (no build step) */
(function () {
  var C = window.TITANS || {};
  var configured = C.SUPABASE_URL && C.SUPABASE_URL.indexOf("http") === 0 &&
                   C.SUPABASE_ANON_KEY && C.SUPABASE_ANON_KEY.indexOf("PASTE") !== 0;
  var db = (configured && window.supabase)
    ? window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY) : null;

  var NAV = [
    { label: "Home", href: "index.html" },
    { label: "Matches", href: "matches.html" },
    { label: "Roster", href: "roster.html" },
    { label: "Seasons", href: "seasons.html", drop: true },
    { label: "Greatness Score", href: "greatness.html" },
    { label: "Hall of Fame", href: "hall-of-fame.html" },
    { label: "Watch", href: "watch.html" },
    { label: "Store", href: C.STORE_URL || "#", store: true, external: true }
  ];

  function el(id){ return document.getElementById(id); }
  function currentFile(){ return (location.pathname.split("/").pop() || "index.html"); }
  function fmtDate(d){ if(!d) return ""; var t=new Date(d);
    return t.toLocaleDateString(undefined,{weekday:"short",month:"short",day:"numeric"}); }
  function qparam(k){ return new URLSearchParams(location.search).get(k); }

  async function q(view, opts){
    opts = opts || {};
    if(!db) return null;
    var sel = db.from(view).select("*");
    if(opts.eqCol) sel = sel.eq(opts.eqCol, opts.eqVal);
    if(opts.limit) sel = sel.limit(opts.limit);
    var r = await sel;
    if(r.error){ console.warn(view, r.error.message); return []; }
    return r.data || [];
  }
  function notConfigured(node){ if(node) node.innerHTML =
    '<div class="empty">Add your Supabase keys in <code>assets/config.js</code> and run the SQL views.</div>'; }

  // ---------- chrome (nav + footer), rendered on every page ----------
  function renderChrome(){
    var cur = currentFile();
    var menu = el("menu"), foot = el("footlinks");
    function link(n){
      var ac = (n.href === cur) ? ' aria-current="page"' : '';
      if(n.store) return '<a class="store" href="'+n.href+'" target="_blank" rel="noopener">'+n.label+'</a>';
      if(n.drop) return '<div class="has-drop"><button class="drop-btn" id="seasons-btn">'+n.label+' \u25BE</button>'+
        '<div class="dropdown" id="seasons-menu"><a href="seasons.html">All seasons</a></div></div>';
      return '<a href="'+n.href+'"'+ac+'>'+n.label+'</a>';
    }
    if(menu) menu.innerHTML = NAV.map(link).join("");
    if(foot) foot.innerHTML = NAV.map(function(n){
      return '<a href="'+n.href+'"'+(n.external?' target="_blank" rel="noopener"':'')+'>'+n.label+'</a>';
    }).join("");

    var burger = el("burger");
    if(burger) burger.onclick = function(){ if(menu) menu.classList.toggle("open"); };
    var sb = el("seasons-btn");
    if(sb) sb.onclick = function(e){ e.stopPropagation();
      sb.parentNode.classList.toggle("open"); };
    document.addEventListener("click", function(){
      var hd = document.querySelector(".has-drop.open"); if(hd) hd.classList.remove("open");
    });

    if(db){ q("v_boys_soccer_seasons").then(function(rows){
      var m = el("seasons-menu"); if(!m || !rows || !rows.length) return;
      m.innerHTML = rows.map(function(s){
        return '<a href="seasons.html?year='+s.year+'">'+s.year+'</a>';
      }).join("");
    }); }
  }

  // ---------- renderers ----------
  function renderRoll(rows){
    if(!rows || !rows.length) return '<div class="empty">No Greatness scores yet.</div>';
    return '<ul class="roll">'+rows.map(function(r){
      return '<li><div class="rk num">'+r.rank+'</div>'+
        '<div class="who"><div class="nm">'+r.player_name+'</div>'+
        '<div class="sub num">'+(r.grad_year?("Class of "+r.grad_year+" · "):"")+r.goals+' G · '+r.assists+' A · '+r.seasons_played+' seasons</div></div>'+
        '<div class="gs"><b class="num">'+r.greatness_score+'</b>'+
        '<div class="bar"><i style="width:'+Math.max(4,r.greatness_score)+'%"></i></div></div></li>';
    }).join("")+'</ul>';
  }
  function playerTable(rows){
    return '<table><thead><tr><th>Player</th><th>Class</th><th class="n">Goals</th><th class="n">Assists</th></tr></thead><tbody>'+
      rows.map(function(p){ return '<tr><td>'+p.player_name+'</td><td class="num">'+(p.grad_year||"")+'</td>'+
        '<td class="n num">'+p.goals+'</td><td class="n num">'+p.assists+'</td></tr>'; }).join("")+'</tbody></table>';
  }

  // ---------- pages ----------
  async function home(){
    var next=el("next-match"), recent=el("recent-results"), preview=el("greatness-preview");
    if(!configured){ notConfigured(next); notConfigured(recent); notConfigured(preview); return; }
    var fx = await q("v_boys_soccer_fixtures");
    if(fx){
      var upcoming = fx.filter(function(g){return g.result==null;}).sort(function(a,b){return new Date(a.match_date)-new Date(b.match_date);});
      var played = fx.filter(function(g){return g.result!=null;});
      if(next) next.innerHTML = upcoming.length ?
        ('<div class="tablet"><div class="top"><span>Next match</span><span>'+String(upcoming[0].home_away||"").toUpperCase()+'</span></div>'+
         '<div class="body"><div class="muted">'+fmtDate(upcoming[0].match_date)+'</div>'+
         '<div class="vs">Titans vs '+(upcoming[0].opponent||"TBD")+'</div>'+
         '<button class="btn" onclick=\'TitansICS.one('+JSON.stringify(JSON.stringify(upcoming[0]))+')\'>Add to calendar</button></div></div>')
        : '<div class="empty">No upcoming matches scheduled yet.</div>';
      if(recent) recent.innerHTML = played.length ? played.slice(0,8).map(function(g){
        return '<div class="result"><div class="opp">'+fmtDate(g.match_date)+' · '+(g.opponent||"")+'</div>'+
          '<div class="score num"><span class="badge '+g.result+'">'+g.result+'</span>'+g.team_score+'–'+g.opp_score+'</div></div>';
      }).join("") : '<div class="empty">Results will appear once games are loaded.</div>';
    }
    if(preview){ var hr = await q("v_boys_soccer_honor_roll"); preview.innerHTML = renderRoll((hr||[]).slice(0,5)); }
  }

  async function greatness(){ var n=el("greatness-full"); if(!configured) return notConfigured(n);
    n.innerHTML = renderRoll(await q("v_boys_soccer_honor_roll")); }

  async function matches(){
    var node=el("fixtures"); if(!configured) return notConfigured(node);
    var fx = await q("v_boys_soccer_fixtures");
    if(!fx || !fx.length){ node.innerHTML='<div class="empty">No fixtures loaded yet.</div>'; return; }
    node.innerHTML = '<table><thead><tr><th>Date</th><th>H/A</th><th>Opponent</th><th>Result</th><th class="n">Calendar</th></tr></thead><tbody>'+
      fx.map(function(g){
        var score = g.result==null ? '<span class="muted">—</span>' :
          '<span class="badge '+g.result+'">'+g.result+'</span><span class="num">'+g.team_score+'–'+g.opp_score+'</span>';
        return '<tr><td class="num">'+fmtDate(g.match_date)+'</td><td>'+(g.home_away||"")+'</td><td>'+(g.opponent||"")+'</td>'+
          '<td>'+score+'</td><td class="n"><button class="btn ghost" style="margin:0;padding:6px 12px" onclick=\'TitansICS.one('+JSON.stringify(JSON.stringify(g))+')\'>Add</button></td></tr>';
      }).join("")+'</tbody></table>';
    var sub=el("sub-season"); if(sub) sub.onclick=function(){ TitansICS.season(fx); };
  }

  async function roster(){ var node=el("roster"); if(!configured) return notConfigured(node);
    var r = await q("v_boys_soccer_roster");
    node.innerHTML = (r && r.length) ? playerTable(r) : '<div class="empty">Current roster loads from your latest soccer season.</div>'; }

  async function hallOfFame(){ var node=el("hof"); if(!configured) return notConfigured(node);
    var r = await q("v_boys_soccer_hall_of_fame");
    if(!r || !r.length){ node.innerHTML='<div class="empty">No players found.</div>'; return; }
    var cnt = el("hof-count"); if(cnt) cnt.textContent = r.length + " Titans";
    node.innerHTML = '<table><thead><tr><th>Player</th><th>Class</th><th class="n">Seasons</th><th class="n">Goals</th><th class="n">Assists</th><th class="n">Greatness</th></tr></thead><tbody>'+
      r.map(function(p){ return '<tr><td>'+p.player_name+'</td><td class="num">'+(p.grad_year||"")+'</td>'+
        '<td class="n num">'+p.seasons_played+'</td><td class="n num">'+p.goals+'</td><td class="n num">'+p.assists+'</td>'+
        '<td class="n num">'+p.greatness_score+'</td></tr>'; }).join("")+'</tbody></table>';
  }

  async function seasons(){
    var rec=el("season-record"), pick=el("year-pick"), tbl=el("season-players");
    if(!configured){ notConfigured(rec); notConfigured(tbl); return; }
    var list = await q("v_boys_soccer_seasons");
    if(!list || !list.length){ if(rec) rec.innerHTML='<div class="empty">No seasons found.</div>'; return; }
    var year = qparam("year") || list[0].year;
    year = String(year);
    if(pick){ pick.innerHTML = list.map(function(s){
      return '<option value="'+s.year+'"'+(String(s.year)===year?' selected':'')+'>'+s.year+'</option>'; }).join("");
      pick.onchange = function(){ location.href = "seasons.html?year="+pick.value; }; }
    var s = list.filter(function(x){return String(x.year)===year;})[0] || list[0];
    if(rec) rec.innerHTML = '<div class="recordcard"><div><div class="eyebrow">'+s.year+' season</div>'+
      '<div class="big num">'+(s.record||"—")+'</div></div>'+
      (s.coach?'<div><div class="eyebrow">Coach</div><div>'+s.coach+'</div></div>':'')+
      (s.conference?'<div><div class="eyebrow">Conference</div><div>'+s.conference+'</div></div>':'')+'</div>';
    var players = await q("v_boys_soccer_player_seasons", { eqCol:"year", eqVal:year });
    if(tbl) tbl.innerHTML = (players && players.length) ? playerTable(players)
      : '<div class="empty">No player stats recorded for '+year+'.</div>';
  }

  function watch(){
    var node=el("watch"); if(!node) return;
    var yt=(C.YOUTUBE||"").trim(), src="", channelUrl="";
    if(/^https?:/.test(yt)){ var m=yt.match(/(?:v=|youtu\.be\/|live\/)([\w-]{6,})/); if(m) src="https://www.youtube.com/embed/"+m[1]; else channelUrl=yt; }
    else if(yt && yt[0]==="@"){ channelUrl="https://www.youtube.com/"+yt+"/live"; }
    node.innerHTML = src ? '<div class="video"><iframe src="'+src+'" allowfullscreen title="Titans FC live"></iframe></div>'
      : '<div class="video" style="display:flex;align-items:center;justify-content:center;color:var(--stone)"><span>Live stream appears here on matchday.</span></div>'+
        '<div class="note" style="margin-top:16px">Point a camera (XbotGo Chameleon or Veo) at YouTube Live, then paste the live URL into <code>assets/config.js</code>.'+
        (channelUrl?' Meanwhile: <a style="color:var(--bronze)" href="'+channelUrl+'">open the channel\u2019s live page</a>.':'')+'</div>';
  }

  window.TitansPage = { home:home, greatness:greatness, matches:matches, roster:roster, hallOfFame:hallOfFame, seasons:seasons, watch:watch };
  if(document.readyState!=="loading") renderChrome();
  else document.addEventListener("DOMContentLoaded", renderChrome);
})();

window.TitansICS = (function(){
  function pad(n){return (n<10?"0":"")+n;}
  function dt(d){var t=new Date(d);return t.getUTCFullYear()+pad(t.getUTCMonth()+1)+pad(t.getUTCDate())+"T"+pad(t.getUTCHours())+pad(t.getUTCMinutes())+"00Z";}
  function ev(m){var start=m.match_date?new Date(m.match_date):new Date(); var end=new Date(start.getTime()+2*60*60*1000);
    var title="Titans FC "+(String(m.home_away||"").toLowerCase().indexOf("a")===0?"@":"vs")+" "+(m.opponent||"TBD");
    return ["BEGIN:VEVENT","UID:"+(m.match_date||"")+"-"+(m.opponent||"")+"@titansfc","DTSTAMP:"+dt(new Date()),"DTSTART:"+dt(start),"DTEND:"+dt(end),"SUMMARY:"+title,"DESCRIPTION:Chandler Prep boys soccer","END:VEVENT"].join("\r\n");}
  function wrap(b){return ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Titans FC//EN","CALSCALE:GREGORIAN",b,"END:VCALENDAR"].join("\r\n");}
  function dl(name,text){var b=new Blob([text],{type:"text/calendar"});var u=URL.createObjectURL(b);var a=document.createElement("a");a.href=u;a.download=name;a.click();URL.revokeObjectURL(u);}
  return { one:function(j){var m=typeof j==="string"?JSON.parse(j):j; dl("titans-match.ics",wrap(ev(m)));},
           season:function(l){ dl("titans-season.ics",wrap((l||[]).map(ev).join("\r\n"))); } };
})();
