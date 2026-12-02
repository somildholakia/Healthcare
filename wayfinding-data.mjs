const entry=[0,2.12];
export const routes=Object.freeze({
 reception:{title:'Entry to reception',point:[-1.8,.66],path:[entry,[0,1.12],[-1.8,1.12],[-1.8,.66]],diagram:[[330,399],[330,345],[159,345],[159,304]],steps:['Begin at the illustrated entry.','Follow the central aisle and turn left toward the welcome desk in this example.']},
 quiet:{title:'Entry to quiet waiting',point:[1.85,.55],path:[entry,[0,1.12],[1.85,1.12],[1.85,.55]],diagram:[[330,399],[330,346],[508,346],[508,306]],steps:['Follow the central aisle from the example entry.','Turn right toward the illustrated waiting seats.']},
 lift:{title:'Entry to the lift',point:[-1.8,-1.32],path:[entry,[0,-.48],[-1.8,-.48],[-1.8,-1.32]],diagram:[[330,399],[330,182],[160,182],[160,137]],steps:['Continue along the central aisle past the sample reception.','Take the left branch to the lift marker in the diagram.']},
 companion:{title:'Entry to companion seating',point:[1.85,-1.33],path:[entry,[0,-.48],[1.85,-.48],[1.85,-1.33]],diagram:[[330,399],[330,184],[500,184],[500,150]],steps:['Continue along the central aisle from the example entry.','Take the right branch to the illustrated companion seating.']},
});
export const initialView=Object.freeze({yaw:-.45,tilt:.64});
export function moveView(view,yaw,tilt=0){
  return {yaw:((view.yaw+yaw)%(Math.PI*2)+Math.PI*2)%(Math.PI*2),tilt:Math.min(1.2,Math.max(.30,view.tilt+tilt))};
}
export function renderSize(width,height,ratio){
 const dpr=Math.max(1,Math.min(1.6,ratio||1));
 const scale=Math.min(1,960/(width*dpr),720/(height*dpr));
 return {width:Math.max(1,Math.round(width*dpr*scale)),height:Math.max(1,Math.round(height*dpr*scale))};
}
export function projectFloorPoint([x,y,z],view,aspect){
 const ys=Math.sin(view.yaw),yc=Math.cos(view.yaw),ts=Math.sin(view.tilt),tc=Math.cos(view.tilt);
 const ax=yc*x+ys*z, az=-ys*x+yc*z;
 const by=tc*y-ts*az,bz=ts*y+tc*az,depth=8-bz;
 const lens=aspect>1.7?2.15:(aspect>1.45?1.90:1.62);
 return {left:(lens*ax/aspect/depth+1)*50,top:(1-lens*by/depth)*50};
}
