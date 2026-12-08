// Allow a player restored inside a collider to move toward its nearest exit,
// while preventing outside players from entering or pushing farther inside.
export function boxBlocks(box,pad,from,to) {
  const minX=box.minX-pad,maxX=box.maxX+pad,minZ=box.minZ-pad,maxZ=box.maxZ+pad;
  const depth=p=>Math.min(p.x-minX,maxX-p.x,p.z-minZ,maxZ-p.z);
  const next=depth(to);if(next<=0)return false;
  const previous=depth(from);return previous<=0 || next>=previous-1e-9;
}
export function circleBlocks(circle,pad,from,to){
  const radius=circle.r+pad,next=Math.hypot(to.x-circle.x,to.z-circle.z);
  if(next>=radius)return false;
  const previous=Math.hypot(from.x-circle.x,from.z-circle.z);
  return previous>=radius || next<=previous+1e-9;
}
