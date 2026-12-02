import {renderSize} from './wayfinding-data.mjs';

const vertex=`
attribute vec3 pos;
attribute vec3 color;
varying vec3 vColor;
uniform float yaw;
uniform float tilt;
uniform float aspect;
void main() {
  float ysin=sin(yaw), ycos=cos(yaw), tsin=sin(tilt), tcos=cos(tilt);
  vec3 a=vec3(ycos*pos.x+ysin*pos.z,pos.y,-ysin*pos.x+ycos*pos.z);
  vec3 b=vec3(a.x,tcos*a.y-tsin*a.z,tsin*a.y+tcos*a.z);
  float z=8.0-b.z;
  float near=0.5, far=20.0;
  float lens=aspect>1.7?2.15:(aspect>1.45?1.90:1.62);
  gl_Position=vec4(lens*b.x/aspect, lens*b.y, ((far+near)/(far-near))*z-2.0*far*near/(far-near), z);
  vColor=color;
}`;
const fragment=`
precision mediump float;
varying vec3 vColor;
void main(){gl_FragColor=vec4(vColor,1.0);}`;
const faces=[
 [[0,1,2,0,2,3],.79],[[4,6,5,4,7,6],1.06],[[0,4,5,0,5,1],.89],
 [[1,5,6,1,6,2],.96],[[2,6,7,2,7,3],.83],[[3,7,4,3,4,0],.92],
];
const rgb=hex=>[0,2,4].map(i=>Number.parseInt(hex.slice(i,i+2),16)/255);
function cuboid(out,x,y,z,w,h,d,hex){
 const x0=x-w/2,x1=x+w/2,y0=y,y1=y+h,z0=z-d/2,z1=z+d/2;
 const v=[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]];
 const c=rgb(hex);
 for(const [indices,light] of faces)for(const index of indices)out.push(...v[index],...c.map(n=>Math.min(1,n*light)));
}
const build=(route)=>{
 const mesh=[];
 const box=(...args)=>cuboid(mesh,...args);
 box(0,-.16,0,6.5,.16,4.74,'8da8a0');
 box(0,0,0,6.47,.026,4.71,'dae9df');
 box(0,.027,0,1.27,.014,4.62,'c3dbd0');
 box(0,.027,-.48,6.39,.014,.59,'c3dbd0');
 box(0,.027,1.1,6.39,.014,.50,'c3dbd0');
 box(0,.026,-2.31,6.49,.58,.10,'a4bfb3');
 box(-3.19,.026,-.34,.09,.47,3.9,'a9c2b8');
 box(3.19,.026,-1.1,.09,.36,2.4,'b0c9bf');
 box(-2.44,.026,-1.28,1.34,.044,1.46,'c9c0ab');
 box(2.30,.026,-1.34,1.57,.055,1.35,'c8d3bf');
 box(-2.27,.026,.63,1.60,.047,.95,'b9c8b0');
 box(2.32,.026,.53,1.68,.05,1.02,'c5d0bc');
 box(-2.54,.072,.59,.44,.49,.87,'779071');
 box(-2.12,.072,.18,1.22,.32,.33,'8ba085');
 box(-2.46,.07,-1.72,1.04,.56,.25,'8c9f90');
 box(-2.46,.07,-1.58,.73,.04,.22,'b8c3b8');
 for(const z of [-1.63,-1.13])box(2.71,.08,z,.46,.31,.36,'7f9376');
 for(const z of [.27,.70])box(2.75,.075,z,.42,.31,.33,'829779');
 box(2.43,.075,.49,.27,.20,.38,'ae987b');
 for(const [x,z] of [[-2.94,.81],[2.94,-.62],[-2.82,-.46]]){box(x,.11,z,.27,.24,.27,'b18d6a');box(x,.35,z,.36,.31,.34,'668061')}
 box(0,.045,2.22,.79,.025,.19,'7e9479');
 for(let i=1;i<route.path.length;i++){
  const [a,b]=[route.path[i-1],route.path[i]];
  box((a[0]+b[0])/2,.079,(a[1]+b[1])/2,Math.max(.13,Math.abs(a[0]-b[0])+.08),.038,Math.max(.13,Math.abs(a[1]-b[1])+.08),'177a62');
 }
 box(route.point[0],.08,route.point[1],.26,.15,.26,'095b4a');
 box(route.point[0],.23,route.point[1],.15,.035,.15,'d1f0db');
 return new Float32Array(mesh);
};
function compile(gl,type,src){
 const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
 if(gl.getShaderParameter(shader,gl.COMPILE_STATUS))return shader;
 gl.deleteShader(shader);throw new Error('The floor model shader is unavailable.');
}
export function createFloorRenderer(canvas){
 const gl=canvas.getContext('webgl',{alpha:false,antialias:true,powerPreference:'low-power'});
 if(!gl)throw new Error('WebGL unavailable');
 const program=gl.createProgram();
 const shaders=[compile(gl,gl.VERTEX_SHADER,vertex),compile(gl,gl.FRAGMENT_SHADER,fragment)];
 for(const shader of shaders)gl.attachShader(program,shader);
 gl.linkProgram(program);
 for(const shader of shaders){gl.detachShader(program,shader);gl.deleteShader(shader)}
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl.deleteProgram(program);throw new Error('The floor model program is unavailable')}
 const buffer=gl.createBuffer();gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 for(const [name,offset] of [['pos',0],['color',12]]){
  const location=gl.getAttribLocation(program,name);
  gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,3,gl.FLOAT,false,24,offset);
 }
 const uniforms=Object.fromEntries(['yaw','tilt','aspect'].map(name=>[name,gl.getUniformLocation(program,name)]));
 gl.enable(gl.DEPTH_TEST);gl.clearColor(.917,.955,.936,1);
 let vertices=0;
 return {
  setRoute(route){const data=build(route);vertices=data.length/6;gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)},
  draw(view){
    const rect=canvas.getBoundingClientRect();
    if(!rect.width||!rect.height||gl.isContextLost())return;
    const size=renderSize(rect.width,rect.height,globalThis.devicePixelRatio);
    if(canvas.width!==size.width)canvas.width=size.width;
    if(canvas.height!==size.height)canvas.height=size.height;
    gl.viewport(0,0,size.width,size.height);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(uniforms.yaw,view.yaw);gl.uniform1f(uniforms.tilt,view.tilt);gl.uniform1f(uniforms.aspect,size.width/size.height);
    gl.drawArrays(gl.TRIANGLES,0,vertices);
  },
 };
}
