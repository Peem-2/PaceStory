import Papa from 'papaparse';
import JSZip from 'jszip';

export type Activity = { date: string; startHour: number | null; sport: string; name: string; distanceKm: number; movingSeconds: number; elevationM: number };
export type Sport = { sport: string; count: number; distanceKm: number; movingSeconds: number; elevationM: number; longest: Activity | null };
export const normalizeActivity = (activity: Activity): Activity => ({
  ...activity,
  // Swim distances supplied in metres must be converted to kilometres.
  distanceKm: /^swim$/i.test(activity.sport.trim()) ? activity.distanceKm / 1000 : activity.distanceKm,
});
export type Identity = { title: string; titleLines: [string, string, string]; descriptionLines: [string, string]; reasonLines: [string, string] };
export type Stats = { activities: Activity[]; sports: Sport[]; topSports: Sport[]; activeDays: Set<string>; activeByMonth: number[]; hoursByMonth: number[]; monthlyDistance: number[]; longestWeeks: number; streakFrom: string; streakTo: string; activeWeeks: number; peakMonth: number; favoriteTime: number; activitiesByTimeBlock: number[]; activitiesByHour: number[]; hasStartTime: boolean; peaks: Activity[]; totalDistance: number; totalSeconds: number; totalElevation: number; identity: Identity; favoriteSport: Sport | null };
const n = (value: unknown): number => { const clean=String(value??'').trim().replaceAll(' ', ''); if (!clean) return 0; const str = clean.includes(',') && !clean.includes('.') ? clean.replace(',', '.') : clean.replaceAll(',', ''); const v=Number(str); return Number.isFinite(v) && v>0?v:0; };
const pick=(row:Record<string,string>, keys:string[]):string => {const present=Object.keys(row);for(const key of keys){const match=present.find(k=>k.trim().toLowerCase()===key.toLowerCase());if(match && row[match]!=null && row[match]!=='')return row[match];}return '';};
const normalizeSport = (raw: string): string => {
  const value = raw.trim();
  const key = value.toLowerCase().replace(/\s+/g, ' ');
  const aliases: Record<string, string> = {
    // Foot sports
    'วิ่ง': 'Run',
    'วิ่งเทรล': 'Trail Run',
    'เดิน': 'Walk',
    'เดินป่า': 'Hike',
    'วีลแชร์': 'Wheelchair',
    // Cycling
    'ปั่นจักรยาน': 'Ride',
    'ปั่นจักรยาน (หรือ virtual ride)': 'Ride',
    'virtual ride': 'Ride',
    'ปั่นจักรยานเสือภูเขา': 'Mountain Bike Ride',
    'ปั่นแบบกราเวล': 'Gravel Ride',
    'ปั่นจักรยานไฟฟ้า': 'E-Bike Ride',
    'ปั่นจักรยานเสือภูเขาไฟฟ้า': 'E-Mountain Bike Ride',
    'เวโลโมบิล': 'Velomobile',
    'จักรยานที่ขับเคลื่อนด้วยแขนแทนขา': 'Handcycle',
    // Water sports
    'ว่ายน้ำ': 'Swim',
    'พายเรือ': 'Rowing',
    'แคนู': 'Canoe',
    'คายัค': 'Kayak',
    'ไคท์เซิร์ฟ': 'Kitesurf',
    'เล่นบอร์ดยืนพาย': 'Stand Up Paddling',
    'โต้คลื่น': 'Surf',
    'วินด์เซิร์ฟ': 'Windsurf',
    'sail': 'Sailing',
    // Winter sports
    'สกีอัลไพน์': 'Alpine Ski',
    'สกีแบ็กคันทรี': 'Backcountry Ski',
    'สกีนอร์ดิก': 'Nordic Ski',
    'สเก็ตนอร์ดิกสกี': 'Skate Nordic Ski',
    'สกีสไตล์นอร์ดิกคลาสสิก': 'Classic Nordic Ski',
    'สโนว์บอร์ด': 'Snowboard',
    'เดินป่าหิมะ': 'Snowshoe',
    'สเก็ตน้ำแข็ง': 'Ice Skate',
    // Strength and fitness
    'เวทเทรนนิ่ง': 'Weight Training',
    'ครอสฟิต': 'CrossFit',
    'hybrid racing': 'Hybrid Racing',
    'hiit': 'HIIT',
    'กายภาพบำบัด': 'Physical Therapy',
    'การออกกำลังกาย': 'Workout',
    // Other sports
    'กอล์ฟ': 'Golf',
    'อินไลน์สเก็ต': 'Inline Skate',
    'สเก็ตบอร์ด': 'Skateboarding',
    'โรลเลอร์สกี': 'Roller Ski',
    'ปีนผา': 'Rock Climb',
    'เต้นรำ': 'Dance',
    'คริกเก็ต': 'Cricket',
    'ปาเดล': 'Padel',
    'วอลเลย์บอล': 'Volleyball',
    'บาสเกตบอล': 'Basketball',
    'เทนนิส': 'Tennis',
    'พิคเคิลบอล': 'Pickleball',
    'แบดมินตัน': 'Badminton',
    'ปิงปอง': 'Table Tennis',
    'สควอช': 'Squash',
    'แร็กเก็ตบอล': 'Racquetball',
    'ฟุตบอล': 'Football',
    'โยคะ': 'Yoga',
    'พิลาทิส': 'Pilates',
    'เครื่องเดินวงรี': 'Elliptical',
    'เครื่องเดินบันได': 'Stair Stepper',
    // English virtual activities
    'virtual run': 'Run',
  };
  return aliases[key] || value;
};
function dateInfo(raw: string): { date: string; hour: number | null } | null {
  const s = raw.trim();
  let y: number, m: number, d: number, h = 0;
  const thaiMonths: Record<string, number> = {
    'มค': 1, 'มกราคม': 1,
    'กพ': 2, 'กุมภาพันธ์': 2,
    'มีค': 3, 'มีนาคม': 3,
    'เมย': 4, 'เมษายน': 4,
    'พค': 5, 'พฤษภาคม': 5,
    'มิย': 6, 'มิถุนายน': 6,
    'กค': 7, 'กรกฎาคม': 7,
    'สค': 8, 'สิงหาคม': 8,
    'กย': 9, 'กันยายน': 9,
    'ตค': 10, 'ตุลาคม': 10,
    'พย': 11, 'พฤศจิกายน': 11,
    'ธค': 12, 'ธันวาคม': 12,
  };
  // Thai dates, e.g. 15 ก.พ. 2026 10:08:11
  const thai = s.match(
    /^(\d{1,2})\s+([ก-๙.]+)\s+(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/
  );
  if (thai) {
  d = Number(thai[1]);
  const monthKey = thai[2].replaceAll('.', '');
  m = thaiMonths[monthKey];
  y = Number(thai[3]);

  if (y >= 2400) y -= 543;

  if (!m || m < 1 || m > 12 || d < 1 || d > 31) return null;

  // Treat Strava's exported timestamp as GMT,
  // then convert it to the device's local timezone.
  if (thai[4] !== undefined) {
    const utcDate = new Date(Date.UTC(
      y,
      m - 1,
      d,
      Number(thai[4]),
      Number(thai[5] ?? 0),
      Number(thai[6] ?? 0)
    ));

    return {
      date: `${utcDate.getFullYear()}-${String(utcDate.getMonth() + 1).padStart(2, '0')}-${String(utcDate.getDate()).padStart(2, '0')}`,
      hour: utcDate.getHours(),
    };
}

  return {
    date: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
    hour: null,
  };
 }
  // Standard English / ISO dates
  const hasExplicitTimezone =
    /(?:Z|[+-]\d{2}(?::?\d{2})?|GMT|UTC)\s*$/i.test(s);
  const iso = s.match(
    /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2})(?:\.(\d+))?)?)?/
  );
  if (iso) {
    y = +iso[1];
    m = +iso[2];
    d = +iso[3];
    h = +(iso[4] ?? 0);
    if (iso[4]) {
      if (hasExplicitTimezone) {
        const localTime = new Date(s);
        if (Number.isNaN(localTime.getTime())) return null;
        h = localTime.getHours();
      } else {
        const milliseconds = Number((iso[7] ?? '').slice(0, 3).padEnd(3, '0'));
        h = new Date(
          Date.UTC(y, m - 1, d, +iso[4], +(iso[5] ?? 0), +(iso[6] ?? 0), milliseconds)
        ).getHours();
      }
    }
  } else {
    const parsed = new Date(s);
    if (Number.isNaN(parsed.getTime())) return null;
    y = parsed.getFullYear();
    m = parsed.getMonth() + 1;
    d = parsed.getDate();
    h = parsed.getHours();
    if (s.includes(':') && !hasExplicitTimezone) {
      h = new Date(
        Date.UTC(y, m - 1, d, h, parsed.getMinutes(), parsed.getSeconds(), parsed.getMilliseconds())
      ).getHours();
    }
  }
  if (m < 1 || m > 12 || d < 1 || d > 31 || h < 0 || h > 23) return null;
  return {
    date: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
    hour: s.includes(':') ? h : null,
  };
}
export function parseCSV(contents:string): {activities:Activity[]; warnings:string[]} {
 const parsed=Papa.parse<Record<string,string>>(contents.replace(/^\uFEFF/,''),{header:true,skipEmptyLines:'greedy'});
 const fields=parsed.meta.fields??[];
const thaiExport = fields.some(f =>
  ['วันที่ทำกิจกรรม', 'ประเภทกิจกรรม'].includes(f.trim())
);
if (!fields.some(f =>
  /activity date|start date|^date$/i.test(f) ||
  f.trim() === 'วันที่ทำกิจกรรม'
)) {
  throw new Error('Cannot identify the activity-date column. Please use a Strava activities.csv export.');
}
let skipped = 0;
const activities: Activity[] = [];
for (const row of parsed.data) {
  const dt = dateInfo(pick(row, [
    'Activity Date',
    'Activity Start Date',
    'Start Date',
    'Date',
    'วันที่ทำกิจกรรม',
  ]));
  if(!dt){skipped++;continue;}
  if(!dt.date.startsWith('2026-'))continue;
const rawSport = pick(row, [
  'Activity Type',
  'Sport Type',
  'Type',
  'ประเภทกิจกรรม',
]);
const sport = normalizeSport(rawSport || 'Other');
// English exports may provide distance in km or miles.
// Thai exports use metres in the primary distance column.
const rawMeters = pick(row, [
  'Distance.1',
  'Distance (m)',
  'Distance (meters)',
  'Distance in meters',
  'ระยะทาง.1',
  'ระยะทาง (ม.)',
  'ระยะทาง (เมตร)',
]);
const distanceValue = n(pick(row, [
  'Distance (km)',
  'Distance',
  'Distance (mi)',
  'ระยะทาง',
]));
const isMiles = Object.keys(row).some(k =>
  /^Distance \(mi\)$/i.test(k)
);
const distanceKm = rawMeters
  ? n(rawMeters) / 1000
  : thaiExport
    ? distanceValue
    : distanceValue * (
        isMiles ? 1.609344 :
        /^swim$/i.test(sport) ? 0.001 : 1
      );
const movingSeconds = n(pick(row, [
  'Moving Time',
  'Moving Time (s)',
  'Moving Time (seconds)',
  'เวลาเคลื่อนที่',
  'เวลารวม',
]));
const elevationM = n(pick(row, [
  'Elevation Gain',
  'Total Elevation Gain',
  'Elevation Gain (m)',
  'ระดับความสูงสะสม',
]));
activities.push({
  date: dt.date,
  startHour: dt.hour,
  sport,
  name: pick(row, ['Activity Name', 'Name', 'ชื่อกิจกรรม']) || sport,
  distanceKm,
  movingSeconds,
  elevationM,
});
 }
 return {activities,warnings:[...(skipped?[`Skipped ${skipped} rows with unreadable dates.`]:[]),...(parsed.errors.length?[`CSV parser reported ${parsed.errors.length} format warnings.`]:[])]};
}
export async function readArchive(file:File){
 if(file.name.toLowerCase().endsWith('.csv'))return parseCSV(await file.text());
 if(!file.name.toLowerCase().endsWith('.zip'))throw new Error('Please choose a ZIP or CSV file.');
 const zip=await JSZip.loadAsync(file);
 const entry=Object.values(zip.files).find(e=>!e.dir && /(^|\/)activities\.csv$/i.test(e.name));
 if(!entry)throw new Error('No activities.csv was found in this ZIP archive.');
 const result=parseCSV(await entry.async('string'));
 return result;
  }
const weekStart=(iso:string):string=>{const d=new Date(`${iso}T12:00:00Z`);const day=d.getUTCDay();d.setUTCDate(d.getUTCDate()-(day+6)%7);return d.toISOString().slice(0,10);};
const addDays=(iso:string,days:number):string=>{const d=new Date(`${iso}T12:00:00Z`);d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);};
const fmtDate=(iso:string)=>new Date(iso+'T12:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
export function summarize(activities:Activity[]):Stats {
 const sportsMap=new Map<string,Sport>();const days=new Set<string>();const monthDays=Array.from({length:12},()=>new Set<string>());
 const hoursByMonth=Array(12).fill(0) as number[],monthlyDistance=Array(12).fill(0) as number[],hourBins=Array(6).fill(0) as number[],activitiesByHour=Array(24).fill(0) as number[];
 let totalDistance=0,totalSeconds=0,totalElevation=0;
 for(const a of activities){
  const k=Number(a.date.slice(5,7))-1;days.add(a.date);monthDays[k].add(a.date);
  hoursByMonth[k]+=a.movingSeconds/3600;monthlyDistance[k]+=a.distanceKm;
  totalDistance+=a.distanceKm;totalSeconds+=a.movingSeconds;totalElevation+=a.elevationM;
  if(a.startHour!==null){hourBins[Math.floor(a.startHour/4)]++;activitiesByHour[a.startHour]++;}
  const s=sportsMap.get(a.sport)??{sport:a.sport,count:0,distanceKm:0,movingSeconds:0,elevationM:0,longest:null};
  s.count++;s.distanceKm+=a.distanceKm;s.movingSeconds+=a.movingSeconds;s.elevationM+=a.elevationM;
  if(!s.longest || (a.distanceKm>0 ? a.distanceKm>s.longest.distanceKm : a.movingSeconds>s.longest.movingSeconds))s.longest=a;
  sportsMap.set(a.sport,s);
 }
 const sports=Array.from(sportsMap.values()).sort((a,b)=>b.count-a.count||a.sport.localeCompare(b.sport));
 const topSports=[...sports].sort((a,b)=>b.movingSeconds-a.movingSeconds||b.count-a.count||a.sport.localeCompare(b.sport)).slice(0,5);const favoriteSport=[...sports].sort((a,b)=>b.movingSeconds-a.movingSeconds)[0]??null;
 const weeks=[...new Set([...days].map(weekStart))].sort();let longestWeeks=0,streakFrom='',streakTo='',current=0,first='';
 for(let i=0;i<weeks.length;i++){if(i===0 || addDays(weeks[i-1],7)!==weeks[i]){current=1;first=weeks[i];}else current++;
  if(current>longestWeeks){longestWeeks=current;streakFrom=fmtDate(first<'2026-01-01'?'2026-01-01':first);streakTo=fmtDate(addDays(weeks[i],6)>'2026-12-31'?'2026-12-31':addDays(weeks[i],6));}}
 let favoriteTime=0;hourBins.forEach((v,i)=>{if(v>hourBins[favoriteTime])favoriteTime=i;});
 const hasStartTime=hourBins.some(v=>v>0);
 const peakMonth=hoursByMonth.indexOf(Math.max(...hoursByMonth));
 const peaks=activities.filter(a=>a.elevationM>0).sort((a,b)=>b.elevationM-a.elevationM).slice(0,5);
 const activeRatio=days.size/Math.max(1,Math.min(365,Math.ceil((Date.now()-new Date('2026-01-01').getTime())/86400000)));
 const multiSportCount=sports.filter(s=>s.movingSeconds>=totalSeconds*.15).length;
 let identity:Identity={title:'RECREATIONAL ATHLETE',titleLines:['THE','RECREATIONAL','ATHLETE'],descriptionLines:['Movement became part','of your 2026 story.'],reasonLines:[`You logged ${activities.length} activities this year.`,'Movement became part of your routine.']};
 if(multiSportCount>=3)identity={title:'THE MULTI-SPORT ATHLETE',titleLines:['THE','MULTI-SPORT','ATHLETE'],descriptionLines:['You made time for','different ways to move.'],reasonLines:[`You logged time across ${multiSportCount} sports.`,'Variety shaped your year in motion.']};
 else if(totalDistance>0 && totalElevation/totalDistance>=15)identity={title:'THE MOUNTAIN GOAT',titleLines:['THE','MOUNTAIN','GOAT'],descriptionLines:['You sought out','the steeper climbs.'],reasonLines:[`You averaged ${decimal(totalElevation/totalDistance)} m climbed per kilometre.`,'Elevation shaped your year in motion.']};
 else if(longestWeeks>=12 || activeRatio>=.45)identity={title:'THE CONSISTENCY CHAMPION',titleLines:['THE','CONSISTENCY','CHAMPION'],descriptionLines:['You kept coming back,','week after week.'],reasonLines:[`You were active in ${weeks.length} weeks.`,`Your longest streak lasted ${longestWeeks} weeks.`]};
 else if(hasStartTime && favoriteTime===1)identity={title:'THE EARLY BIRD',titleLines:['THE','EARLY','BIRD'],descriptionLines:['Your day began','with an early activity.'],reasonLines:['Most activity starts fell between','04:00 and 08:00, bright and early.']};
 else if(hasStartTime && (favoriteTime===0 || favoriteTime===5))identity={title:'THE NIGHT OWL',titleLines:['THE','NIGHT','OWL'],descriptionLines:['Your movement happened','after dark.'],reasonLines:[`Peak starts were ${favoriteTime===0?'00:00-04:00':'20:00-24:00'}.`,favoriteTime===0?'Your movement began after midnight.':'You found time to move after dark.']};
 return {activities,sports,topSports,activeDays:days,activeByMonth:monthDays.map(s=>s.size),hoursByMonth,monthlyDistance,longestWeeks,streakFrom,streakTo,activeWeeks:weeks.length,peakMonth,favoriteTime,activitiesByTimeBlock:hourBins,activitiesByHour,hasStartTime,peaks,totalDistance,totalSeconds,totalElevation,identity,favoriteSport};
}
export const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
export const count=(n:number)=>Math.round(n).toLocaleString('en-US');
export const decimal=(n:number,p=1)=>Number(n.toFixed(p)).toLocaleString('en-US');
export const hours=(s:number)=>decimal(s/3600,1);
export const sportIcon=(s:string)=>/run/i.test(s)?'◉':/ride|cycl|bike/i.test(s)?'↗':/walk|hik/i.test(s)?'▲':/swim/i.test(s)?'≈':'✳';
