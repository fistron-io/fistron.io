// Offline only. Render the portrait shots at the exact cuts of each silent film.
// Run from the site root with ffmpeg, ffprobe and the site's locked dependencies.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { parse } from "yaml";

const profiles = parse(readFileSync("src/content/en/sections.yaml", "utf8")).engineeringProfiles.points;
const sprite = readFileSync("public/profile-faces.svg", "utf8");
const defs = sprite.split("<defs>")[1].split("</defs>")[0];
const logo = readFileSync("public/brand/fistron-mark-on-dark.svg", "utf8")
  .replace('<svg ', '<svg x="36" y="30" width="60" height="60" ');
const timeline = id => id === "shift-left" ? [27, 105, 120, 810, 855, 1050] : [54, 150, 174, 312, 387, 630];
const ffmpeg = (...args) => execFileSync("ffmpeg", ["-loglevel", "error", "-nostdin", "-y", ...args]);

function portrait(id) {
  const part = sprite.split('<symbol id="' + id + '"')[1].split("</symbol>")[0];
  return part.slice(part.indexOf("<g ")).replace('clip-path="url(#disc)"', "")
    .replace(/<path fill="[^"]+" d="M0 0h120v120H0z"\/>/, "");
}

function shot(face, mood, t) {
  const tired = mood === "tired", happy = mood === "happy";
  const nod = Math.sin(t * Math.PI);
  const tilt = tired ? 3 * nod : happy ? -2 * Math.sin(t * 6) : 4 * Math.sin(t * 13) * (1 - t);
  const size = tired ? 8.3 + .7 * t : happy ? 8.7 - 1.65 * (1 - (1 - t) ** 3) : 9.2 + 1.55 * nod;
  const bob = tired ? 34 * nod : happy ? 19 * Math.sin(12*t) * (1-t) : -9 * nod;
  const colour = tired ? "#674258" : happy ? "#217f89" : "#b83b50";
  const scene = face.replace('href="#happy"', 'href="#' + mood + '"');
  const blink = Math.min(1, Math.max(.08, Math.abs(t - .53) * 29));
  const eyes = happy ? defs.replace('<g id="eye">', '<g id="eye" transform="scale(1 ' + blink + ')">') : defs;
  const prop = tired ? `<g transform="translate(1040 95) rotate(7)">
    <rect x="-78" y="-35" width="156" height="70" rx="14" fill="#be4053"/>
    <text text-anchor="middle" y="14" fill="white" font-family="DejaVu Sans" font-weight="bold" font-size="40">03:07</text></g>`
    : happy ? `<g transform="translate(1060 162) scale(${Math.min(1,t*5)})">
    <circle r="53" fill="#278452" stroke="#dcffeb" stroke-width="5"/>
    <path d="M-23 0l16 16 32-35" stroke="white" fill="none" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></g>`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1280" height="720">
    <defs>${eyes}<radialGradient id="sky" r="68%"><stop stop-color="${colour}"/><stop offset="1" stop-color="#101732"/></radialGradient></defs>
    <rect width="1280" height="720" fill="url(#sky)"/>
    <g fill="none" stroke="white" opacity=".08" stroke-width="2"><circle cx="640" cy="370" r="450"/><circle cx="640" cy="370" r="540"/></g>
    <g transform="translate(640 ${360+bob}) rotate(${tilt}) scale(${size}) translate(-60 -59)">${scene}</g>
    ${logo}${prop}</svg>`.replaceAll(' href=', ' xlink:href=');
}

async function render(id, cuts, dir) {
  const face = portrait(id);
  const reaction = id.endsWith("-manager") ? "worried" : "frustrated";
  let frame = 0;
  for (const [mood, length] of [["tired", cuts[0]], [reaction, cuts[2]-cuts[1]], ["happy", cuts[4]-cuts[3]]]) {
    for (let i=0; i<length; i++) {
      const svg = shot(face, mood, i/(length-1));
      await sharp(Buffer.from(svg)).png({ compressionLevel: 1 }).toFile(join(dir, frame++ + ".png"));
    }
  }
}

function cut(id, dir, out) {
  const source = "public/films/" + id + ".mp4";
  const [a,b,c,d,e,end] = timeline(id);
  const info = JSON.parse(execFileSync("ffprobe", ["-v","error","-show_streams","-of","json", source]));
  const [v] = info.streams;
  if (info.streams.length !== 1 || v.width !== 1280 || v.height !== 720 || v.r_frame_rate !== "30/1" || Number(v.nb_frames) !== end)
    throw new Error("Review film timing for " + id);
  const slices = [[0,a],[a,b],[b,c],[c,d],[d,e],[e,end]];
  let next = 0;
  const filter = slices.map(([start,stop],i) => {
    const original = i%2;
    const first = original ? start : next;
    if (!original) next += stop-start;
    return `[${original}:v]trim=start_frame=${first}:end_frame=${first+stop-start},setpts=PTS-STARTPTS,setsar=1,format=yuv420p[v${i}]`;
  });
  filter.push("[v0][v1][v2][v3][v4][v5]concat=n=6:v=1:a=0[film]");
  ffmpeg("-framerate","30","-i",join(dir,"%d.png"),"-i",source,"-filter_complex",filter.join(";"),
    "-map","[film]","-c:v","libx264","-threads","3","-preset","veryfast","-crf","17","-r","30","-movflags","+faststart",out);
}

for (const { profile, films } of profiles) {
  if (process.argv[2] && process.argv[2] !== profile) continue;
  const target = join("public/films/profiles", profile);
  mkdirSync(target, {recursive:true});
  for (const special of [false,true]) {
    const batch = films.filter(id => (id === "shift-left") === special);
    if (!batch.length) continue;
    const dir = mkdtempSync(join(tmpdir(), "shots-"));
    try {
      await render(profile,timeline(batch[0]),dir);
      for (const id of batch) {
        console.log(profile,id);
        cut(id, dir, join(target,id + ".mp4"));
      }
    } finally {
      rmSync(dir,{recursive:true});
    }
  }
}
