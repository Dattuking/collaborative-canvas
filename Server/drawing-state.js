const { v4: uuidv4 } = require('uuid');
const roomsState = new Map(); 
function ensure(room){
  if(!roomsState.has(room)){
    roomsState.set(room, { opLog: [], strokeIndex: new Map(), undoStack: [], redoStack: [], colorPool: ['#ff0000','#00aa00','#0000ff','#ff00ff','#00ffff','#ffaa00'] });
  }
  return roomsState.get(room);
}

function assignColor(room, userId){
  const r = ensure(room);
  const color = r.colorPool[userId.length % r.colorPool.length];
  return color;
}

function appendOp(room, op){
  const r = ensure(room);
  r.opLog.push(op);
  if(op.type === 'stroke') {
    r.strokeIndex.set(op.id, op);
    r.undoStack.push(op.id); 
    r.redoStack = []; 
  }
  return op;
}

function appendPointsToStroke(room, strokeId, points){
  const r = ensure(room);
  const s = r.strokeIndex.get(strokeId);
  if(s){
    s.points.push(...points);
  } else {
    const placeholder = { type:'stroke', id: strokeId, userId: null, color: '#000', width: 3, points: [...points], timestamp: Date.now() };
    appendOp(room, placeholder);
  }
}

function finishStroke(room, strokeId, fullPoints){
  const r = ensure(room);
  const s = r.strokeIndex.get(strokeId);
  if(s){
    s.points = fullPoints;
  }
}

function getStrokeOp(room, id){
  const r = ensure(room);
  return r.strokeIndex.get(id);
}

function getOpLog(room){
  const r = ensure(room);
  return r.opLog.slice();
}
function handleUndo(room, userId, mode='per-user'){
  const r = ensure(room);
  if(mode === 'per-user'){
    for(let i = r.opLog.length -1; i>=0; i--){
      const op = r.opLog[i];
      if(op.type === 'stroke' && op.userId === userId){
        const removed = r.opLog.find(o => o.type === 'remove' && o.targetId === op.id);
        if(!removed){
          const removeOp = { type:'remove', targetId: op.id, userId, timestamp: Date.now() };
          appendOp(room, removeOp);
          return removeOp;
        }
      }
    }
    return null;
  } else if(mode === 'global'){
    for(let i=r.opLog.length -1;i>=0;i--){
      const op = r.opLog[i];
      if(op.type === 'stroke'){
        const removed = r.opLog.find(o => o.type === 'remove' && o.targetId === op.id);
        if(!removed){
          const removeOp = { type:'remove', targetId: op.id, userId, timestamp: Date.now() };
          appendOp(room, removeOp);
          return removeOp;
        }
      }
    }
    return null;
  }
}
function handleRedo(room, userId){
  const r = ensure(room);
  for(let i=r.opLog.length -1;i>=0;i--){
    const op = r.opLog[i];
    if(op.type === 'remove'){
      const restored = r.opLog.find(o => o.type === 'restore' && o.targetId === op.targetId);
      if(!restored){
        const restoreOp = { type:'restore', targetId: op.targetId, userId, timestamp: Date.now() };
        appendOp(room, restoreOp);
        return restoreOp;
      }
    }
  }
  return null;
}

module.exports = {
  assignColor,
  appendOp,
  appendPointsToStroke,
  finishStroke,
  getStrokeOp,
  getOpLog,
  handleUndo,
  handleRedo
};
