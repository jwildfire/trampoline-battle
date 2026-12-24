// minimal PNG read/write
import zlib from 'node:zlib'; import fs from 'node:fs';
export function readPNG(f){const b=fs.readFileSync(f);let o=8,w,h,ct,bd,pal,trns,id=[];while(o<b.length){const n=b.readUInt32BE(o),t=b.toString('latin1',o+4,o+8),d=b.subarray(o+8,o+8+n);if(t==='IHDR'){w=d.readUInt32BE(0);h=d.readUInt32BE(4);bd=d[8];ct=d[9];}else if(t==='PLTE')pal=d;else if(t==='tRNS')trns=d;else if(t==='IDAT')id.push(d);o+=12+n;}
const raw=zlib.inflateSync(Buffer.concat(id)),ch={0:1,2:3,3:1,4:2,6:4}[ct],bpp=ch,st=w*ch;if(bd!==8)throw 'bd'+bd;const out=new Uint8Array(w*h*4),cur=new Uint8Array(st);let prev=new Uint8Array(st),p=0;
for(let y=0;y<h;y++){const f=raw[p++];const line=raw.subarray(p,p+st);p+=st;const L=new Uint8Array(st);for(let i=0;i<st;i++){const a=i>=bpp?L[i-bpp]:0,u=prev[i],c=i>=bpp?prev[i-bpp]:0;let v=line[i];if(f===1)v+=a;else if(f===2)v+=u;else if(f===3)v+=(a+u)>>1;else if(f===4){const q=a+u-c,pa=Math.abs(q-a),pb=Math.abs(q-u),pc=Math.abs(q-c);v+=pa<=pb&&pa<=pc?a:pb<=pc?u:c;}L[i]=v&255;}
for(let x=0;x<w;x++){const k=(y*w+x)*4;if(ct===3){const i=L[x];out[k]=pal[i*3];out[k+1]=pal[i*3+1];out[k+2]=pal[i*3+2];out[k+3]=trns&&i<trns.length?trns[i]:255;}else if(ct===6){out.set(L.subarray(x*4,x*4+4),k);}else if(ct===2){out[k]=L[x*3];out[k+1]=L[x*3+1];out[k+2]=L[x*3+2];out[k+3]=255;}}prev=L;}
return{w,h,d:out,ct};}
const T=new Int32Array(256).map((_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c;});
function crc(b){let c=-1;for(const x of b)c=T[(c^x)&255]^(c>>>8);return(c^-1)>>>0;}
function chunk(t,d){const b=Buffer.alloc(12+d.length);b.writeUInt32BE(d.length,0);b.write(t,4,'latin1');Buffer.from(d).copy(b,8);b.writeUInt32BE(crc(b.subarray(4,8+d.length)),8+d.length);return b;}
export function writePNG(f,w,h,d){const raw=Buffer.alloc((w*4+1)*h);for(let y=0;y<h;y++){raw[y*(w*4+1)]=0;Buffer.from(d.buffer,d.byteOffset+y*w*4,w*4).copy(raw,y*(w*4+1)+1);}const ih=Buffer.alloc(13);ih.writeUInt32BE(w,0);ih.writeUInt32BE(h,4);ih[8]=8;ih[9]=6;fs.writeFileSync(f,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ih),chunk('IDAT',zlib.deflateSync(raw,{level:6})),chunk('IEND',Buffer.alloc(0))]));}

// indexed, 4 bits a pixel, color 0 see-through: the smallest way to carry this art. px holds palette numbers.
export function indexedPNG(w, h, px, pal) {
  const st = (w + 1) >> 1, raw = Buffer.alloc((st + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) raw[y * (st + 1) + 1 + (x >> 1)] |= px[y * w + x] << (x & 1 ? 0 : 4);
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 4; ih[9] = 3;
  const pl = Buffer.alloc(pal.length * 3); pal.forEach((c, i) => c && pl.set(c, i * 3));
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('PLTE', pl), chunk('tRNS', Buffer.from([0])), chunk('IDAT', zlib.deflateSync(raw, { level: 9, memLevel: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
