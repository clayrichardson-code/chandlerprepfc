/* Titans FC — shared client logic (no build step) */
(function () {
  var C = window.TITANS || {};
  var configured = C.SUPABASE_URL && C.SUPABASE_URL.indexOf("http") === 0 &&
                   C.SUPABASE_ANON_KEY && C.SUPABASE_ANON_KEY.indexOf("PASTE") !== 0;
  var db = null;
  if (configured && window.supabase) {
    db = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY);
  }

  // ---- mobile nav ----
  var burger = document.getElementById("burger");
  if (burger) burger.addEventListener("click", function () {
    document.getElementById("menu").classList.toggle("open");
  });

  function el(id){ return document.getElementById(id); }
  function notConfigured(node){
    if (!node) return;
    node.innerHTML = '<div class="empty">Add your Supabase URL + anon key in '
      + '<code>assets/config.js</code>, run the SQL views, and this fills in automatically.</div>';
  }
  function fmtDate(d){
    if(!d) return "";
    var t = new Date(d);
    return t.toLocaleDateString(undefined,{weekday:"short",month:"short",day:"numeric"});
  }
  async function q(view, opts){
    if(!db) return null;
    var sel = db.from(view).select("*");
    if(opts && opts.limit) sel = sel.limit(opts.limit);
    var r = await sel;
    if(r.error){ console.warn(view, r.error.message); return []; }
    return r.data || [];
  }

  // ---- HOME ----
  async function home(){
    var next = el("next-match"), recent = el("recent-results"), preview = el("honor-preview");
    if(!configured){ notConfigured(next); notConfigured(recent); notConfigured(preview); return; }
    var fx = await q("v_boys_soccer_fixtures");
    if(fx){
      var upcoming = fx.filter(function(g){return g.result==null;})
                       .sort(function(a,b){return new Date(a.match_date)-new Date(b.match_date);});
      var played = fx.filter(function(g){return g.result!=null;});
      if(next){
        if(upcoming.length){
          var m = upcoming[0];
          next.innerHTML =
            '<div class="tablet"><div class="top"><span>Next match</span><span>'+(m.home_away||"").toString().toUpperCase()+'</span></div>'+
            '<div class="body"><div class="muted">'+fmtDate(m.match_date)+'</div>'+
            '<div class="vs">Titans vs '+(m.opponent||"TBD")+'</div>'+
            '<button class="btn" onclick=\'TitansICS.one('+JSON.stringify(JSON.stringify(m))+')\'>Add to calendar</button>'+
            '</div></div>';
        } else { next.innerHTML='<div class="empty">No upcoming matches scheduled yet.</div>'; }
      }
      if(recent){
        var last = played.slice(0,8);
        recent.innerHTML = last.length ? last.map(function(g){
          return '<div class="result"><div class="opp">'+fmtDate(g.match_date)+' · '+(g.opponent||"")+'</div>'+
            '<div class="score num"><span class="badge '+g.result+'">'+g.result+'</span>'+
            (g.team_score)+'–'+(g.opp_score)+'</div></div>';
        }).join("") : '<div class="empty">Results will appear once games are loaded.</div>';
      }
    }
    if(preview){
      var hr = await q("v_boys_soccer_honor_roll");
      preview.innerHTML = renderRoll((hr||[]).slice(0,5));
    }
  }

  function renderRoll(rows){
    if(!rows || !rows.length) return '<div class="empty">No Greatness scores yet — load soccer stats + run the views.</div>';
    return '<ul class="roll">'+rows.map(function(r){
      return '<li><div class="rk num">'+r.rank+'</div>'+
        '<div class="who"><div class="nm">'+r.player_name+'</div>'+
        '<div class="sub num">'+(r.grad_year?("Class of "+r.grad_year+" · "):"")+r.goals+' G · '+r.assists+' A · '+r.seasons_played+' seasons</div></div>'+
        '<div class="gs"><b class="num">'+r.greatness_score+'</b>'+
        '<div class="bar"><i style="width:'+Math.max(4,r.greatness_score)+'%"></i></div></div></li>';
    }).join("")+'</ul>';
  }

  // ---- HONOR ROLL (full) ----
  async function honor(){
    var node = el("honor-full");
    if(!configured){ notConfigured(node); return; }
    var hr = await q("v_boys_soccer_honor_roll");
    node.innerHTML = renderRoll(hr||[]);
  }

  // ---- MATCHES ----
  async function matches(){
    var node = el("fixtures");
    if(!configured){ notConfigured(node); return; }
    var fx = await q("v_boys_soccer_fixtures");
    if(!fx || !fx.length){ node.innerHTML='<div class="empty">No fixtures loaded yet.</div>'; return; }
    var rows = fx.map(function(g){
      var score = g.result==null ? '<span class="muted">—</span>'
        : '<span class="badge '+g.result+'">'+g.result+'</span><span class="num">'+g.team_score+'–'+g.opp_score+'</span>';
      var cal = '<button class="btn ghost" style="margin:0;padding:6px 12px" onclick=\'TitansICS.one('+JSON.stringify(JSON.stringify(g))+')\'>Add</button>';
      return '<tr><td class="num">'+fmtDate(g.match_date)+'</td><td>'+(g.home_away||"")+'</td>'+
             '<td>'+(g.opponent||"")+'</td><td>'+score+'</td><td class="n">'+cal+'</td></tr>';
    }).join("");
    node.innerHTML = '<table><thead><tr><th>Date</th><th>H/A</th><th>Opponent</th><th>Result</th><th class="n">Calendar</th></tr></thead><tbody>'+rows+'</tbody></table>';
    var sub = el("sub-season");
    if(sub) sub.onclick = function(){ TitansICS.season(fx); };
  }

  // ---- ROSTER ----
  async function roster(){
    var node = el("roster");
    if(!configured){ notConfigured(node); return; }
    var r = await q("v_boys_soccer_roster");
    if(!r || !r.length){ node.innerHTML='<div class="empty">Current roster loads from your latest soccer season.</div>'; return; }
    var rows = r.map(function(p){
      return '<tr><td>'+p.player_name+'</td><td class="num">'+(p.grad_year||"")+'</td>'+
             '<td class="n num">'+p.goals+'</td><td class="n num">'+p.assists+'</td></tr>';
    }).join("");
    node.innerHTML='<table><thead><tr><th>Player</th><th>Class</th><th class="n">Goals</th><th class="n">Assists</th></tr></thead><tbody>'+rows+'</tbody></table>';
  }

  // ---- WATCH ----
  function watch(){
    var node = el("watch");
    if(!node) return;
    var yt = (C.YOUTUBE||"").trim();
    var src = "", channelUrl = "";
    if(/^https?:/.test(yt)){
      var m = yt.match(/(?:v=|youtu\.be\/|live\/)([\w-]{6,})/);
      if(m){ src = "https://www.youtube.com/embed/"+m[1]; } else { channelUrl = yt; }
    } else if(yt && yt[0]==="@"){
      channelUrl = "https://www.youtube.com/"+yt+"/live";
    }
    if(src){
      node.innerHTML = '<div class="video"><iframe src="'+src+'" allowfullscreen title="Titans FC live"></iframe></div>';
    } else {
      node.innerHTML = '<div class="video" style="display:flex;align-items:center;justify-content:center;color:var(--stone)">'+
        '<span>Live stream appears here on matchday.</span></div>'+
        '<div class="note" style="margin-top:16px">Point a camera (XbotGo Chameleon or Veo) at YouTube Live. '+
        'For a guaranteed embed, paste the exact live URL into <code>assets/config.js</code>.'+
        (channelUrl ? ' Meanwhile: <a style="color:var(--bronze)" href="'+channelUrl+'">open the channel\u2019s live page</a>.' : '')+
        '</div>';
    }
  }

  // ---- SPONSORS ----
  function sponsors(){
    var node = el("sponsors");
    if(!node) return;
    var s = C.SPONSORS||[];
    node.innerHTML = s.map(function(x){
      var inner = x.name;
      return x.url ? '<a class="sponsor" href="'+x.url+'">'+inner+'</a>' : '<div class="sponsor">'+inner+'</div>';
    }).join("");
  }

  // expose page hooks
  window.TitansPage = { home:home, honor:honor, matches:matches, roster:roster, watch:watch, sponsors:sponsors };
})();

/* ---- ICS (add-to-calendar, fully client-side) ---- */
window.TitansICS = (function(){
  function pad(n){return (n<10?"0":"")+n;}
  function dt(d){ var t=new Date(d); return t.getUTCFullYear()+pad(t.getUTCMonth()+1)+pad(t.getUTCDate())+"T"+pad(t.getUTCHours())+pad(t.getUTCMinutes())+"00Z"; }
  function ev(m){
    var start = m.match_date ? new Date(m.match_date) : new Date();
    var end = new Date(start.getTime()+2*60*60*1000);
    var title = "Titans FC "+((""+(m.home_away||"")).toLowerCase().indexOf("a")===0?"@":"vs")+" "+(m.opponent||"TBD");
    return ["BEGIN:VEVENT","UID:"+(m.match_date||"")+"-"+(m.opponent||"")+"@titansfc",
      "DTSTAMP:"+dt(new Date()),"DTSTART:"+dt(start),"DTEND:"+dt(end),
      "SUMMARY:"+title,"DESCRIPTION:Chandler Prep boys soccer","END:VEVENT"].join("\r\n");
  }
  function wrap(body){ return ["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Titans FC//EN","CALSCALE:GREGORIAN",body,"END:VCALENDAR"].join("\r\n"); }
  function download(name, text){
    var b=new Blob([text],{type:"text/calendar"}); var u=URL.createObjectURL(b);
    var a=document.createElement("a"); a.href=u; a.download=name; a.click(); URL.revokeObjectURL(u);
  }
  return {
    one:function(json){ var m=typeof json==="string"?JSON.parse(json):json; download("titans-match.ics", wrap(ev(m))); },
    season:function(list){ download("titans-season.ics", wrap((list||[]).map(ev).join("\r\n"))); }
  };
})();
