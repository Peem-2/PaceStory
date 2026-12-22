import type { Stats } from './data';
import { MONTHS, count, decimal, hours } from './data';
import climbingIcon from '../icon/climbing.png';
import cyclingIcon from '../icon/cycling.png';
import dumbbellIcon from '../icon/dumbbell.png';
import kayakingIcon from '../icon/kayaking.png';
import runIcon from '../icon/run.png';
import staircaseIcon from '../icon/staircase.png';
import swimmingIcon from '../icon/swimming.png';
import trekkingIcon from '../icon/trekking.png';
import walkingIcon from '../icon/walking.png';
import weightliftingIcon from '../icon/weightlifting.png';
import yogaIcon from '../icon/yoga.png';
import Spark from './Spark';

export const SLIDE_NAMES=['Introduction','Your Year in Numbers','The Year, Thread by Thread','Active Days','Hours in Motion','Consistency','Favorite Time','Highest Peaks','Achievements','Athlete Identity','Your Summary'];
const smallDate=(s:string)=>new Date(`${s}T12:00:00Z`).toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
const sportIconFiles:Array<[RegExp,string]>=[[/run/,runIcon],[/(ride|cycl|bike)/,cyclingIcon],[/walk/,walkingIcon],[/(hike|trek)/,trekkingIcon],[/swim/,swimmingIcon],[/(stair|step)/,staircaseIcon],[/(kayak|canoe)/,kayakingIcon],[/(weight|lift|strength)/,weightliftingIcon],[/(climb|boulder)/,climbingIcon],[/yoga/,yogaIcon]];
const sportIconImage=(sport:string)=>sportIconFiles.find(([pattern])=>pattern.test(sport.toLowerCase().replace(/[^a-z]/g,'')))?.[1]??dumbbellIcon;
const durationParts=(seconds:number)=>{const totalMinutes=Math.round(seconds/60);return {hours:Math.floor(totalMinutes/60),minutes:totalMinutes%60};};
const durationText=(seconds:number)=>{const {hours:durationHours,minutes}=durationParts(seconds);return `${durationHours} ${durationHours===1?'hour':'hours'} and ${minutes} ${minutes===1?'minute':'minutes'}`;};
const durationLabel=(seconds:number)=>`${durationText(seconds)} moving`;
const compactDuration=(seconds:number)=>{const {hours:durationHours,minutes}=durationParts(seconds);if(durationHours===0)return `${minutes}m`;return minutes?`${durationHours}h ${minutes}m`:`${durationHours}h`;};
const accent=['lime','neutral','neutral','neutral','neutral','neutral','neutral','lime','neutral','neutral'];
function MonthCalendar({month,stats}:{month:number;stats:Stats}){
 const days=new Date(Date.UTC(2026,month+1,0)).getUTCDate();
 return <div className="mini-month"><div className="month-label"><span>{MONTHS[month]}</span><b>{stats.activeByMonth[month]} days</b></div><div className="calendar-grid">{Array.from({length:days},(_,i)=>{const date=`2026-${String(month+1).padStart(2,'0')}-${String(i+1).padStart(2,'0')}`;return <i key={i} className={stats.activeDays.has(date)?'lit':''}/>;})}</div></div>;
}
const isWorkoutSport=(sport:string)=>/workout/i.test(sport);
const sportMetric=(sport:Stats['topSports'][number])=>{const movingHours=Math.round(sport.movingSeconds/3600);return isWorkoutSport(sport.sport)?`${hours(sport.movingSeconds)} h`:sport.distanceKm>0?`${decimal(sport.distanceKm)} km`:`${count(movingHours)} ${movingHours===1?'hour':'hours'}`;};
const sportDetails=(sport:Stats['topSports'][number])=>{const movingHours=Math.round(sport.movingSeconds/3600);return `${count(sport.count)} ${sport.count===1?'activity':'activities'}${sport.distanceKm>0&&!isWorkoutSport(sport.sport)?` · ${count(movingHours)} ${movingHours===1?'hour':'hours'} logged`:''}${sport.elevationM>0?` · ${count(sport.elevationM)} m elevation gained`:''}`;};
const sportRowMetric=(sport:Stats['topSports'][number])=>isWorkoutSport(sport.sport)||sport.distanceKm<=0?`${hours(sport.movingSeconds)} h`:`${decimal(sport.distanceKm)} km`;
const sportRowDetails=(sport:Stats['topSports'][number])=>`${count(sport.count)} ${sport.count===1?'activity':'activities'}${sport.distanceKm>0&&!isWorkoutSport(sport.sport)?` · ${hours(sport.movingSeconds)} h`:''}${sport.elevationM>0?` · ${count(sport.elevationM)} m elev.`:''}`;
function FeaturedSportCard({sport}:{sport:Stats['topSports'][number]}){
 return <div className="featured-sport-card"><span className="featured-sport-spark"><Spark /></span><div className="featured-sport-heading"><span><Spark /> TOP SPORT</span><b>YOUR #1</b></div><div className="featured-sport-main"><span className="featured-sport-icon"><img src={sportIconImage(sport.sport)} alt="" aria-hidden="true"/></span><div className="featured-sport-copy"><strong>{sport.sport}</strong><b>{sportMetric(sport)}</b></div></div><p className="featured-sport-details">{sportDetails(sport)}</p></div>;
}
function RankedSportRow({sport,rank}:{sport:Stats['topSports'][number];rank:number}){
 const line=`${sport.sport} · ${sportRowMetric(sport)} · ${sportRowDetails(sport)}`;
 return <div className="ranked-sport-row" title={`#${rank} · ${line}`}><b>{String(rank).padStart(2,'0')}</b><span className="ranked-sport-icon"><img src={sportIconImage(sport.sport)} alt="" aria-hidden="true"/></span><span className="ranked-sport-line"><strong>{sport.sport}</strong> · {sportRowMetric(sport)} · {sportRowDetails(sport)}</span></div>;
}
const streamColors=['#f07a28','#4cb5c3','#e3679b','#a7c25b','#8c7ee6','#46c08e','#f4c95d','#5688ff'];
function smoothWeekly(values:number[]){
 let result=values;
 for(let pass=0;pass<2;pass++)result=result.map((_,index)=>{
  const at=(offset:number)=>result[Math.max(0,Math.min(result.length-1,index+offset))];
  return (at(-2)+4*at(-1)+6*at(0)+4*at(1)+at(2))/16;
 });
 return result;
}
function streamCurve(points:{x:number;y:number}[],move=true){
 let path=move?`M ${points[0].x} ${points[0].y}`:'';
 for(let index=0;index<points.length-1;index++){
  const previous=points[index],point=points[index+1],before=points[Math.max(0,index-1)],after=points[Math.min(points.length-1,index+2)];
  const minY=Math.min(previous.y,point.y),maxY=Math.max(previous.y,point.y);
  const control1={x:previous.x+(point.x-before.x)/6,y:Math.max(minY,Math.min(maxY,previous.y+(point.y-before.y)/6))};
  const control2={x:point.x-(after.x-previous.x)/6,y:Math.max(minY,Math.min(maxY,point.y-(after.y-previous.y)/6))};
  path+=` C ${control1.x} ${control1.y}, ${control2.x} ${control2.y}, ${point.x} ${point.y}`;
 }
 return path;
}
function YearInPlayChart({stats,pageNumber}:{stats:Stats;pageNumber:number}){
 const firstWeek=new Date(Date.UTC(2026,0,1));
 firstWeek.setUTCDate(firstWeek.getUTCDate()-(firstWeek.getUTCDay()+6)%7);
 const lastWeek=new Date(Date.UTC(2026,11,31));
 lastWeek.setUTCDate(lastWeek.getUTCDate()-(lastWeek.getUTCDay()+6)%7);
 const weekStarts:string[]=[];
 for(const date=new Date(firstWeek);date<=lastWeek;date.setUTCDate(date.getUTCDate()+7))weekStarts.push(date.toISOString().slice(0,10));
 const weekIndexes=new Map(weekStarts.map((start,index)=>[start,index]));
 const rankedSports=[...stats.sports].sort((a,b)=>b.movingSeconds-a.movingSeconds||b.count-a.count||a.sport.localeCompare(b.sport));
 const topNames=rankedSports.slice(0,rankedSports.length>8?7:8).map(sport=>sport.sport);
 const hasOthers=rankedSports.length>topNames.length;
 const names=[...topNames,...(hasOthers?['Everything else']:[])];
 const otherIndex=hasOthers?names.length-1:-1;
 const weeklySeconds=names.map(()=>Array(weekStarts.length).fill(0) as number[]);
 const topIndexes=new Map(topNames.map((name,index)=>[name,index]));
 for(const activity of stats.activities){
  const weekIndex=weekIndexes.get(weekStart(activity.date));
  const category=topIndexes.get(activity.sport)??otherIndex;
  if(weekIndex!==undefined&&category>=0)weeklySeconds[category][weekIndex]+=activity.movingSeconds;
 }
 const hasActivityByWeek=weekStarts.map((_,week)=>weeklySeconds.some(row=>row[week]>0));
 const series=names.map((name,index)=>({
  name,
  color:streamColors[index%streamColors.length],
  values:smoothWeekly(weeklySeconds[index].map(seconds=>seconds/3600)).map((value,week)=>hasActivityByWeek[week]?value:0),
  totalHours:weeklySeconds[index].reduce((total,seconds)=>total+seconds,0)/3600
 }));
 const totals=weekStarts.map((_,week)=>series.reduce((total,row)=>total+row.values[week],0));
 const firstActiveWeek=totals.findIndex(total=>total>0);
 let lastActiveWeek=firstActiveWeek;
 totals.forEach((total,week)=>{if(total>0)lastActiveWeek=week;});
 const activeStart=firstActiveWeek<0?0:firstActiveWeek;
 const activeEnd=lastActiveWeek<0?activeStart:lastActiveWeek;
 const chartTop=12,chartBottom=214,scale=(chartBottom-chartTop)/Math.max(1,...totals);
 const chartStart=0,chartEnd=312,chartCenter=(chartTop+chartBottom)/2;
 const xAt=(week:number)=>18+week/(weekStarts.length-1)*276;
 const activeSpanPixels=(activeEnd-activeStart)*276/(weekStarts.length-1);
 const taperWidth=Math.max(18,(72-activeSpanPixels)/2);
 const startTip={x:Math.max(chartStart,xAt(activeStart)-taperWidth),y:chartCenter};
 const endTip={x:Math.min(chartEnd,xAt(activeEnd)+taperWidth),y:chartCenter};
 const weekWidth=276/(weekStarts.length-1);
 const zeroAxisPath=weekStarts.flatMap((_,week)=>{
  if(hasActivityByWeek[week])return [];
  const halfWeek=weekWidth/2;
  return [`M ${Math.max(chartStart,xAt(week)-halfWeek)} ${chartCenter} H ${Math.min(chartEnd,xAt(week)+halfWeek)}`];
 }).join(' ');
 const upper=series.map(()=>[] as {x:number;y:number}[]),lower=series.map(()=>[] as {x:number;y:number}[]);
 for(let week=0;week<weekStarts.length;week++){
  let y=chartCenter-totals[week]*scale/2;
  series.forEach((row,index)=>{
   lower[index].push({x:xAt(week),y});
   y+=row.values[week]*scale;
   upper[index].push({x:xAt(week),y});
  });
 }
 const monthNames=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
 const totalHours=series.reduce((total,row)=>total+row.totalHours,0);
 return <section className={`year-in-play count-${series.length}`}>
  <div className="year-in-play-head"><p className="year-in-play-kicker">{String(pageNumber).padStart(2,'0')} / YOUR YEAR IN PLAY</p><h1 className="year-in-play-title">THE YEAR,<br/>THREAD BY THREAD.</h1><p className="year-in-play-description">Each band follows a sport across the weeks of 2026.</p></div>
  <svg className="year-in-play-chart" viewBox="0 0 312 256" role="img" aria-label="Weekly moving hours by sport throughout 2026">
   <title>Your year in play</title>
   <desc>Static streamgraph showing how moving time across sports changed week by week.</desc>
   {series.map((row,index)=>{
    const activeUpper=upper[index].slice(activeStart,activeEnd+1),activeLower=lower[index].slice(activeStart,activeEnd+1);
    const reverseLower=[...activeLower].reverse();
    const path=`M ${startTip.x} ${startTip.y} L ${activeUpper[0].x} ${activeUpper[0].y}${streamCurve(activeUpper,false)} L ${endTip.x} ${endTip.y} L ${reverseLower[0].x} ${reverseLower[0].y}${streamCurve(reverseLower,false)} Z`;
    const threadCount=totalHours?Math.round(14+26*Math.sqrt(row.totalHours/totalHours)):0;
    return <g key={row.name}>
     <path d={path} style={{fill:row.color,fillOpacity:.035}}/>
     {Array.from({length:threadCount},(_,threadIndex)=>{
      const base=(threadIndex+.5)/threadCount,phase=index*1.73+threadIndex*2.41,rate=.12+(threadIndex%7)*.023;
      const strandPoints=activeLower.map((point,offset)=>{
       const week=activeStart+offset;
       const wave=.085*Math.sin(week*rate+phase)+.035*Math.sin(week*.53+phase*1.9);
       const position=Math.max(.035,Math.min(.965,base+wave));
       return {x:point.x,y:point.y+(upper[index][week].y-point.y)*position};
      });
      const points=[startTip,...strandPoints,endTip];
      return <path key={threadIndex} d={streamCurve(points)} style={{fill:'none',stroke:row.color,strokeOpacity:.32+(threadIndex%4)*.12,strokeWidth:'.55px',strokeLinecap:'round'}}/>;
     })}
    </g>;
   })}
   {zeroAxisPath&&<path d={zeroAxisPath} fill="none" stroke="#9ca6a8" strokeOpacity=".45" strokeWidth="1" strokeDasharray="2 3" strokeLinecap="round"/>}
   {monthNames.map((month,index)=>{
    const monday=weekStart(`2026-${String(index+1).padStart(2,'0')}-01`);
    const week=weekIndexes.get(monday)??0;
    return <text key={month} x={xAt(week)} y="242" textAnchor="middle" style={{fill:'#9ca6a8',fontSize:'8px',fontFamily:'Inter, Arial, sans-serif'}}>{month}</text>;
   })}
  </svg>
  <div className="year-in-play-legend">{series.map(row=>{
   const displayedHours=count(Math.ceil(row.totalHours));
   const share=totalHours?row.totalHours/totalHours*100:0;
   return <div className="year-in-play-legend-item" key={row.name}>
    <strong className="year-in-play-index-hours" style={{color:row.color}}>{displayedHours}<small>h</small></strong>
    <div className="year-in-play-index-details">
     <div className="year-in-play-index-name" title={row.name}>{row.name}</div>
     <div className="year-in-play-index-track"><i style={{width:`${share}%`,backgroundColor:row.color}}/></div>
     <span className="year-in-play-index-share">{share.toFixed(1)}%</span>
    </div>
   </div>;
  })}</div>
 </section>;
}
function ContourChart({values}:{values:number[]}){
 const top=20,bottom=120,left=28,right=306,maximum=Math.max(1,...values);
 const points=values.map((value,index)=>({x:left+index*(right-left)/(values.length-1),y:bottom-value/maximum*(bottom-top)}));
 const line=streamCurve(points);
 const area=`${line} L ${right} ${bottom} L ${left} ${bottom} Z`;
 const peak=Math.max(...values);
 const zeroMonthRuns:number[][]=[];
 let zeroRunStart=-1;
 values.forEach((value,index)=>{
  if(value===0&&zeroRunStart<0)zeroRunStart=index;
  if((value>0||index===values.length-1)&&zeroRunStart>=0){
   const end=value===0?index:index-1;
   if(end>zeroRunStart)zeroMonthRuns.push([zeroRunStart,end]);
   zeroRunStart=-1;
  }
 });
 const zeroAxisPath=zeroMonthRuns.map(([start,end])=>`M ${points[start].x} ${bottom} H ${points[end].x}`).join(' ');
 return <div className="contour-chart"><svg className="contour-graph" viewBox="0 0 312 160" role="img" aria-label="Monthly hours in motion contour graph">
  <path d={area} fill="#b4f476" fillOpacity=".12"/>
  {[top,(top+bottom)/2,bottom].map((y,index)=><g key={y}><line x1={left} x2={right} y1={y} y2={y} stroke="#f7f7f4" strokeOpacity=".18" strokeDasharray={index===2?'':'2 4'}/><text x="22" y={y+3} textAnchor="end" fill="#f7f7f4" fontSize="7" fontFamily="Inter, Arial, sans-serif">{count(peak*(1-index/2))}h</text></g>)}
  <path d={line} fill="none" stroke="#b4f476" strokeOpacity=".18" strokeWidth="8" strokeLinecap="round"/>
  {zeroAxisPath&&<path d={zeroAxisPath} fill="none" stroke="#b4f476" strokeOpacity=".55" strokeWidth="2.5" strokeLinecap="round"/>}
  <path d={line} fill="none" stroke="#b4f476" strokeWidth="2.5" strokeLinecap="round"/>
  {points.map((point,index)=><g key={MONTHS[index]}><circle cx={point.x} cy={point.y} r={index===values.indexOf(peak)?4:2.5} fill="#b4f476" stroke="#15181c" strokeWidth="1.5"/><title>{MONTHS[index]}: {count(values[index])} hours</title><text x={point.x} y="148" textAnchor="middle" fill="#f7f7f4" fontSize="7" fontFamily="Inter, Arial, sans-serif">{MONTHS[index]}</text></g>)}
 </svg></div>;
}
function clockHour(hour:number){return `${hour%12||12} ${hour<12?'am':'pm'}`;}
function HourlyContourChart({values}:{values:number[]}){
 const top=18,bottom=145,left=28,right=306,maximum=Math.max(1,...values),peak=Math.max(...values);
 const points=values.map((value,index)=>({x:left+index*(right-left)/(values.length-1),y:bottom-value/maximum*(bottom-top)}));
 const line=points.reduce((path,point,index)=>{
  if(index===0)return `M ${point.x} ${point.y}`;
  const previous=points[index-1],before=points[Math.max(0,index-2)],after=points[Math.min(points.length-1,index+1)];
  const control1={x:previous.x+(point.x-before.x)/6,y:previous.y+(point.y-before.y)/6};
  const control2={x:point.x-(after.x-previous.x)/6,y:point.y-(after.y-previous.y)/6};
  return `${path} C ${control1.x} ${control1.y}, ${control2.x} ${control2.y}, ${point.x} ${point.y}`;
 },'');
 const area=`${line} L ${right} ${bottom} L ${left} ${bottom} Z`;
 const hourLabel=(hour:number)=>`${hour%12||12} ${hour<12?'am':'pm'}`;
 return <div className="time-chart"><p className="time-chart-title">ACTIVITY STARTS · YOUR LOCAL TIME</p><svg className="hourly-contour" viewBox="0 0 312 180" role="img" aria-label="Activity start times by hour in your local timezone">
  <path d={area} fill="#b4f476" fillOpacity=".12"/>
  {[top,(top+bottom)/2,bottom].map((y,index)=><g key={y}><line x1={left} x2={right} y1={y} y2={y} stroke="#f7f7f4" strokeOpacity=".18" strokeDasharray={index===2?'':'2 4'}/><text x="22" y={y+3} textAnchor="end" style={{fill:'#f7f7f4',fontSize:'7px',fontFamily:'Inter, Arial, sans-serif'}}>{Math.round(peak*(1-index/2))}</text></g>)}
  <path d={line} fill="none" stroke="#b4f476" strokeOpacity=".2" strokeWidth="8" strokeLinecap="round"/>
  <path d={line} fill="none" stroke="#b4f476" strokeWidth="2.5" strokeLinecap="round"/>
  {points.map((point,index)=><g key={index}><circle cx={point.x} cy={point.y} r={values[index]===peak&&peak>0?3.5:1.5} fill="#b4f476" stroke="#241638" strokeWidth="1.2"/><title>{clockHour(index)}: {count(values[index])} starts</title></g>)}
  {[0,4,8,12,16,20].map(hour=><text key={hour} x={points[hour].x} y="170" textAnchor="middle" style={{fill:'#f7f7f4',fontSize:'7px',fontFamily:'Inter, Arial, sans-serif'}}>{hourLabel(hour)}</text>)}
 </svg></div>;
}
function weekStart(isoDate:string){
 const date=new Date(`${isoDate}T12:00:00Z`);
 date.setUTCDate(date.getUTCDate()-(date.getUTCDay()+6)%7);
 return date.toISOString().slice(0,10);
}
function busiestWeek(activities:Stats['activities']){
 const hoursByWeek=new Map<string,number>();
 for(const activity of activities){
  const start=weekStart(activity.date);
  hoursByWeek.set(start,(hoursByWeek.get(start)??0)+activity.movingSeconds/3600);
 }
 const [start,hours]=Array.from(hoursByWeek.entries()).sort((a,b)=>b[1]-a[1])[0]??[];
 return start?{start,hours}:null;
}
function ConsistencyDetails({stats}:{stats:Stats}){
 const firstWeek=new Date(Date.UTC(2026,0,1));
 firstWeek.setUTCDate(firstWeek.getUTCDate()-(firstWeek.getUTCDay()+6)%7);
 const lastWeek=new Date(Date.UTC(2026,11,31));
 lastWeek.setUTCDate(lastWeek.getUTCDate()-(lastWeek.getUTCDay()+6)%7);
 const weekStarts:string[]=[];
 for(const date=new Date(firstWeek);date<=lastWeek;date.setUTCDate(date.getUTCDate()+7))weekStarts.push(date.toISOString().slice(0,10));
 const activeWeeks=new Set(stats.activities.map(activity=>weekStart(activity.date)));
 const percentage=Math.min(100,Math.round(stats.longestWeeks/52*100));
 return <>
  <p className="consistency-context">{percentage}% of the year's weeks in one streak{stats.streakFrom?` · ${stats.streakFrom} to ${stats.streakTo}`:''}</p>
  <div className="streak-grid" role="img" aria-label={`${stats.activeWeeks} active weeks out of ${weekStarts.length} in 2026`}>
   {weekStarts.map((start,index)=><span key={start} className={'streak-week '+(activeWeeks.has(start)?'is-active':'')} title={`Week ${index+1}: ${activeWeeks.has(start)?'active':'no activity'}`} aria-hidden="true"/>)}
  </div>
  <section className="consistency-reward"><div className="consistency-reward-head"><span>YOUR WEEKLY AVERAGE</span><b>2026 · 52 WEEKS</b></div><div className="consistency-average-grid"><div><strong>{decimal(stats.activities.length/52)}</strong><small>ACTIVITIES / WEEK</small></div><div><strong>{count(stats.totalSeconds/52/3600)}<i>h</i></strong><small>HOURS / WEEK</small></div></div></section>
 </>;
}
function PeakMonthInsight({stats}:{stats:Stats}){
 const peakMonth=stats.peakMonth;
 const monthName=new Date(Date.UTC(2026,peakMonth,1)).toLocaleDateString('en-US',{month:'long',timeZone:'UTC'});
 const monthActivities=stats.activities.filter(activity=>Number(activity.date.slice(5,7))===peakMonth+1);
 const peakWeek=busiestWeek(monthActivities);
 const peakWeekLabel=peakWeek?new Date(`${peakWeek.start}T12:00:00Z`).toLocaleDateString('en-US',{month:'long',day:'numeric',timeZone:'UTC'}):null;
 return <section className="peak-insight"><div className="peak-insight-top"><span>MONTHLY PEAK</span><span>{monthName.toUpperCase()} / 2026</span></div><h2>{monthName} set the pace.</h2><div className="peak-insight-stats"><div><strong>{count(stats.hoursByMonth[peakMonth])}<i>h</i></strong><small>HOURS MOVING</small></div><div><strong>{count(monthActivities.length)}</strong><small>SESSIONS</small></div></div><p>{monthName} brought your strongest monthly total{peakWeekLabel?`; your busiest week started ${peakWeekLabel}.`:'.'}</p></section>;
}
export default function Slide({index:pageIndex,stats,athleteName}:{index:number;stats:Stats;athleteName:string}){
 const index=pageIndex<2?pageIndex:pageIndex===2?-1:pageIndex-1;
 const achievementSports=[...stats.sports]
  .filter(s=>s.distanceKm>0 && !isWorkoutSport(s.sport))
  .sort((a,b)=>b.movingSeconds-a.movingSeconds || b.count-a.count || a.sport.localeCompare(b.sport))
  .slice(0,5);
 const sport=stats.favoriteSport;const sportDuration=sport?durationParts(sport.movingSeconds):null;const totalDuration=durationParts(stats.totalSeconds);const timeNameLines:[string,string][]=[['LATE','NIGHT'],['EARLY','BIRD'],['MORNING','MOVER'],['AFTERNOON','MOVER'],['EVENING','ATHLETE'],['NIGHT','OWL']];const busiestHour=stats.activitiesByHour.indexOf(Math.max(...stats.activitiesByHour));const favoriteTimeStart=stats.favoriteTime*4;const favoriteTimeEnd=(favoriteTimeStart+4)%24;const favoriteTimeSessions=stats.activitiesByTimeBlock[stats.favoriteTime];const timeTitleLines:[string,string]=stats.hasStartTime?timeNameLines[stats.favoriteTime]:['START TIME','UNAVAILABLE'];const timeProfileLines:[string,string]=stats.hasStartTime?timeNameLines[stats.favoriteTime]:['NOT','AVAILABLE'];const identitySummaryLines=stats.identity.titleLines.slice(1);
 return <article className={'story-slide theme-'+(accent[index]??'neutral')}>
  <div className="story-top"><b><Spark /> PACE<span>STORY.APP</span></b><b>2026 / {String(pageIndex+1).padStart(2,'0')}</b></div>
  <div className={'story-content story-content-'+(index===-1?'blank':index)}>
   {index===-1&&<YearInPlayChart stats={stats} pageNumber={pageIndex+1}/>}
   {index===0&&<div className="intro content-fill"><p className="kicker">{String(pageIndex+1).padStart(2,'0')} / YOUR YEAR IN SPORTS</p><div className="giant-year">20<br/>26<span>.</span></div><h1>EVERY MOVE<br/>HAS A STORY.</h1><p>Let's revisit the year you made.</p><div className="orbit"><Spark /></div></div>}
   {index===1&&<><p className="kicker">{String(pageIndex+1).padStart(2,'0')} / YOUR YEAR IN NUMBERS</p><h1>YOU MADE EVERY<br/>MOVE COUNT.</h1><p className="sub">Sports ranked by hours logged</p><div className={'sport-stack count-'+stats.topSports.length} style={stats.topSports.length>=2 && stats.topSports.length<=4 ? { marginBottom: 12 } : undefined}>{stats.topSports[0]&&<FeaturedSportCard sport={stats.topSports[0]} />}{stats.topSports.slice(1).map((sport,i)=><RankedSportRow key={sport.sport} sport={sport} rank={i+2}/>)}</div></>}
   {index===2&&<><p className="kicker">{String(pageIndex+1).padStart(2,'0')} / YOUR ACTIVE DAYS</p><h1>YOU KEPT<br/>SHOWING UP.</h1><div className="hero-number">{count(stats.activeDays.size)}<em>DAYS ACTIVE</em></div><div className="calendar-months">{MONTHS.map((_,i)=><MonthCalendar key={i} month={i} stats={stats}/>)}</div></>}
   {index===3&&<><p className="kicker">{String(pageIndex+1).padStart(2,'0')} / HOURS IN MOTION</p><h1>TIME WELL<br/>SPENT.</h1><div className="hero-number">{count(stats.totalSeconds/3600)}<em>HOURS MOVING</em></div><ContourChart values={stats.hoursByMonth}/><PeakMonthInsight stats={stats}/></>}
   {index===4&&<><p className="kicker">{String(pageIndex+1).padStart(2,'0')} / YOUR CONSISTENCY</p><h1>YOU KEPT<br/>THE MOMENTUM.</h1><div className="hero-number">{stats.longestWeeks}<em>CONSECUTIVE ACTIVE WEEKS</em></div><ConsistencyDetails stats={stats}/></>}
   {index===5&&<><p className="kicker">{String(pageIndex+1).padStart(2,'0')} / YOUR FAVORITE TIME</p><h1>THE CLOCK<br/>KNOWS YOU.</h1><div className="time-insight"><span className="time-insight-label">YOUR PEAK WINDOW</span><strong className="time-insight-title">{timeTitleLines.map((line,i)=><span key={i}>{line}</span>)}</strong><p className="time-insight-copy">{stats.hasStartTime?<><span>Most active: {count(favoriteTimeSessions)} {favoriteTimeSessions===1?'session':'sessions'}.</span><span>Peak window: {clockHour(favoriteTimeStart)}-{clockHour(favoriteTimeEnd)}.</span><span>Busiest hour: {clockHour(busiestHour)}, local time.</span></>:<><span>Activity start times were</span><span>not included in your export.</span><span>Your peak window is unavailable.</span></>}</p></div><HourlyContourChart values={stats.activitiesByHour}/></>}
   {index===6&&<><p className="kicker">{String(pageIndex+1).padStart(2,'0')} / HIGHEST PEAKS</p><h1>YOU TOOK<br/>THE HIGH ROAD.</h1><p className="peak-total">{stats.totalElevation>0?<>You climbed <strong>{count(stats.totalElevation)} m</strong> in total, <strong>{decimal(stats.totalElevation/8848)} times</strong> the height of Everest.</>:'Total elevation gain is unavailable in your archive.'}</p>{stats.peaks.length?<><div className="mountain-visual"><svg className="mountain-svg" viewBox="0 0 312 154" role="img" aria-label={`Top climb: ${count(stats.peaks[0].elevationM)} metres of elevation gain`}><path d="M8 142 78 80 111 110 181 48 301 142Z" fill="#fff" fillOpacity=".08" stroke="#fff" strokeOpacity=".8" strokeWidth="2"/><path d="m8 142 70-62 33 30-39-5-26 37m135-94 120 94h-55l-65-60-34 34Z" fill="#fff" fillOpacity=".12"/><path d="M0 143h312" stroke="#fff" strokeOpacity=".7"/><line x1="181" y1="48" x2="181" y2="42" stroke="#fff"/><circle cx="181" cy="48" r="3" fill="#fff"/><text className="mountain-caption" x="181" y="9" textAnchor="middle" style={{fill:'#b4f476',fontSize:'8px',fontFamily:'Inter, Arial, sans-serif'}}>TOP CLIMB</text><text className="mountain-value" x="181" y="33" textAnchor="middle" style={{fill:'#b4f476',fontSize:'22px',fontFamily:'Inter, Arial, sans-serif',fontWeight:950}}>{count(stats.peaks[0].elevationM)} m</text></svg></div><div className={`peak-list count-${stats.peaks.length}`}><p className="sub peak-caption">Your top five climbs by elevation gain.</p>{stats.peaks.map((a,i)=><div className={`peak-row ${i===0?'peak-row-featured':''}`} key={i}><b>{String(i+1).padStart(2,'0')}</b><span className="peak-row-icon"><img src={sportIconImage(a.sport)} alt="" aria-hidden="true"/></span><span className="peak-row-name" title={a.name}>{a.name}</span><strong className="peak-row-value">{count(a.elevationM)} m</strong></div>)}</div></>:<div className="unavailable">No elevation gain recorded.</div>}</>}
   {index===7&&<><p className="kicker">{String(pageIndex+1).padStart(2,'0')} / BIGGEST ACHIEVEMENTS</p><h1>YOU WENT<br/>THE DISTANCE.</h1><div className={`achievement-stack count-${achievementSports.length}`}>{achievementSports.map((s,i)=>{const workout=isWorkoutSport(s.sport);const metric=workout?`${hours(s.longest?.movingSeconds??0)} h`:s.longest?.distanceKm?`${decimal(s.longest.distanceKm)} km`:`${hours(s.longest?.movingSeconds??0)} h`;const details=workout?(s.longest?`Longest workout · ${smallDate(s.longest.date)}`:'No record'):`${durationLabel(s.longest?.movingSeconds??0)} · ${s.longest?smallDate(s.longest.date):'No record'}`;const compactDetails=workout?(s.longest?`Workout · ${smallDate(s.longest.date)}`:'No record'):s.longest?`${compactDuration(s.longest.movingSeconds)} · ${smallDate(s.longest.date)}`:'No record';return <div className={`achievement ${i===0?'achievement-featured':'achievement-ranked'}`} key={s.sport}>{i===0?<><span className="achievement-spark" aria-hidden="true"><Spark /></span><div className="achievement-featured-heading"><span><Spark /> TOP ACHIEVEMENT</span><b>YOUR #1</b></div><div className="achievement-featured-main"><span className="achievement-icon"><img src={sportIconImage(s.sport)} alt="" aria-hidden="true"/></span><div className="achievement-featured-copy"><strong>{s.sport}</strong><b>{metric}</b></div></div><small className="achievement-featured-details">{details}</small></>:<><div className="achievement-ranked-label"><b>{String(i+1).padStart(2,'0')}</b><span className="achievement-ranked-icon"><img src={sportIconImage(s.sport)} alt="" aria-hidden="true"/></span><strong>{s.sport}</strong></div><strong className="achievement-ranked-value">{metric}</strong><small className="achievement-ranked-details">{compactDetails}</small></>}</div>;})}</div></>}
   {index===8&&<><p className="kicker">{String(pageIndex+1).padStart(2,'0')} / WHO YOU WERE</p><div className="identity-star"><Spark /></div><h1 className="identity-title">{stats.identity.titleLines.map((line,i)=><span key={i}>{line}</span>)}</h1><p className="identity-description">{stats.identity.descriptionLines.map((line,i)=><span key={i}>{line}</span>)}</p><div className="identity-reason"><small>WHY THIS TYPE</small><p>{stats.identity.reasonLines.map((line,i)=><span key={i}>{line}</span>)}</p></div><span className="identity-label">YOUR 2026 ATHLETE IDENTITY</span></>}
   {index===9&&<><p className="kicker">{String(pageIndex+1).padStart(2,'0')} / YOUR FINAL RECAP</p><h1 className="summary-title">{athleteName.trim()?`${athleteName.trim().slice(0,36).toUpperCase()}'S`:'MY'}<br/><span className="summary-year">2026<br/>IN MOTION.</span></h1><div className="summary-fav"><div className="summary-fav-copy"><small>TOP SPORT BY MOVING TIME</small><strong>{sport?.sport??'Not available'}</strong></div>{sportDuration&&<div className="summary-fav-time"><span>MOVING TIME</span><div><b>{sportDuration.hours}</b><small>{sportDuration.hours===1?'hour':'hours'}</small></div><div><b>{sportDuration.minutes}</b><small>{sportDuration.minutes===1?'minute':'minutes'}</small></div></div>}</div><div className="summary-grid"><div className="summary-total-activities"><strong>{count(stats.activities.length)}</strong><small>TOTAL ACTIVITIES</small></div><div className="summary-hours"><strong className="summary-duration"><span>{totalDuration.hours} {totalDuration.hours===1?'hour':'hours'}</span><span>and</span><span>{totalDuration.minutes} {totalDuration.minutes===1?'minute':'minutes'}</span></strong><small>HOURS MOVING</small></div><div><strong>{count(stats.totalDistance)} km</strong><small>DISTANCE</small></div><div><strong>{count(stats.totalElevation)} m</strong><small>ELEVATION GAINED</small></div></div><div className="summary-extra-grid"><div className="summary-extra-active"><small>ACTIVE DAYS</small><strong>{count(stats.activeDays.size)} / 365</strong></div><div className="summary-extra-time"><small>TIME PROFILE</small><strong>{timeProfileLines.map((line,i)=><span key={i}>{line}</span>)}</strong></div><div className="summary-extra-identity"><small>ATHLETE TYPE</small><strong>{identitySummaryLines.map((line,i)=><span key={i}>{line}</span>)}</strong></div></div><p className="ended">EVERY MOVE COUNTS. <Spark /></p></>}
  </div>
  <div className="story-bottom"><span>2026 YEAR IN SPORTS</span><span>YOUR STORY. YOUR DATA.</span></div>
 </article>;
}
  
