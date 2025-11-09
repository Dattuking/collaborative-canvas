(() => {
  const committed = document.getElementById('committed');
  const temp = document.getElementById('temp');
  const wrap = document.getElementById('canvasWrap');

  let width, height;
  function resize() {
    const rect = wrap.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    committed.width = temp.width = width;
    committed.height = temp.height = height;
    redrawCommitted();
  }
  window.addEventListener('resize', resize);
  resize();

  const ctxCommitted = committed.getContext('2d');
  const ctxTemp = temp.getContext('2d');
  const strokes = new Map(); 
  function drawStrokeOnCtx(ctx, stroke) {
    if (!stroke || !stroke.points || stroke.points.length === 0) return;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = stroke.width;
    ctx.strokeStyle = stroke.color;
    ctx.beginPath();
    const pts = stroke.points;
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i=1;i<pts.length-1;i++){
      const xc = (pts[i][0] + pts[i+1][0])/2;
      const yc = (pts[i][1] + pts[i+1][1])/2;
      ctx.quadraticCurveTo(pts[i][0], pts[i][1], xc, yc);
    }
    const last = pts[pts.length-1];
    ctx.lineTo(last[0], last[1]);
    ctx.stroke();
  }

  function redrawCommitted() {
    ctxCommitted.clearRect(0,0,width,height);
    if(window._orderedStrokes && window._orderedStrokes.length){
      for(const s of window._orderedStrokes){
        if(s.visible !== false) drawStrokeOnCtx(ctxCommitted, s);
      }
    }
  }
  let drawing = false;
  let currentStroke = null;
  const pointerBuffer = []; 
  let socket = null;

  function setupPointerEvents(sock){
    socket = sock;
    temp.addEventListener('pointerdown', e => {
      drawing = true;
      temp.setPointerCapture(e.pointerId);
      const id = crypto.randomUUID();
      const p = [e.offsetX, e.offsetY, Date.now()];
      currentStroke = { id, userId: window._meId, color: document.getElementById('color').value, width: +document.getElementById('width').value, points:[p] };
      strokes.set(id, currentStroke);
      window._orderedStrokes = window._orderedStrokes || [];
      window._orderedStrokes.push(currentStroke);
      ctxTemp.clearRect(0,0,width,height);
      drawStrokeOnCtx(ctxTemp, currentStroke);
      socket.emit('stroke_start', { id, userId: window._meId, color: currentStroke.color, width: currentStroke.width, point: p });
      pointerBuffer.length = 0;
      pointerBuffer.push(p);
    });

    temp.addEventListener('pointermove', e => {
      if(!drawing) {
        socket && socket.emit('cursor_move', { x:e.offsetX, y:e.offsetY, userId: window._meId, timestamp: Date.now() });
        return;
      }
      const p = [e.offsetX, e.offsetY, Date.now()];
      pointerBuffer.push(p);
      currentStroke.points.push(p);
      if(pointerBuffer.length >= 6){
        socket.emit('stroke_points', { id: currentStroke.id, points: pointerBuffer.splice(0) });
      }
      ctxTemp.clearRect(0,0,width,height);
      drawStrokeOnCtx(ctxTemp, currentStroke);
    });

    temp.addEventListener('pointerup', e => {
      if(!drawing) return;
      drawing = false;
      temp.releasePointerCapture(e.pointerId);
      if(pointerBuffer.length) socket.emit('stroke_points', { id: currentStroke.id, points: pointerBuffer.splice(0) });
      socket.emit('stroke_end', { id: currentStroke.id, points: currentStroke.points, bbox: null });
      drawStrokeOnCtx(ctxCommitted, currentStroke);
      ctxTemp.clearRect(0,0,width,height);
      currentStroke = null;
    });
  }
  function initSocketListeners(sock){
    sock.on('op', ({op}) => {
      applyOp(op);
    });
    sock.on('init_state', ({opLog}) => {
      window._orderedStrokes = [];
      strokes.clear();
      for(const op of opLog){
        applyOp(op, false);
      }
      redrawCommitted();
    });
    sock.on('assign_user', ({userId, color}) => {
      window._meId = userId;
      document.getElementById('color').value = color;
    });
    sock.on('user_list', ({users}) => {
      const el = document.getElementById('users');
      el.innerHTML = users.map(u => `<span style="color:${u.color}">●</span> ${u.name}`).join(' | ');
    });
    sock.on('user_cursor', ({userId,x,y})=>{
    });
  }

  function applyOp(op, redraw=true){
    if(op.type === 'stroke'){
      if(strokes.has(op.id)) return;
      const s = { id: op.id, color: op.color, width: op.width, points: op.points.slice(), visible: true, userId: op.userId};
      strokes.set(op.id, s);
      window._orderedStrokes = window._orderedStrokes || [];
      window._orderedStrokes.push(s);
      if(redraw) drawStrokeOnCtx(ctxCommitted, s);
    } else if(op.type === 'remove'){
      const s = strokes.get(op.targetId);
      if(s) {
        s.visible = false;
      }
      if(redraw) redrawCommitted();
    } else if(op.type === 'restore'){
      const s = strokes.get(op.targetId);
      if(s){
        s.visible = true;
      }
      if(redraw) redrawCommitted();
    } else if(op.type === 'clear'){
      strokes.clear();
      window._orderedStrokes = [];
      if(redraw) redrawCommitted();
    }
  }
  window.CanvasApp = {
    setupPointerEvents,
    initSocketListeners,
    redrawCommitted,
    undoLocal: () => {
      if(!socket) return;
      socket.emit('undo', { mode: 'global' });
    },
    redoLocal: () => { if(socket) socket.emit('redo', {}); }
  };
})();
