const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { v4: uuidv4 } = require('uuid');
const rooms = require('./rooms');
const drawingState = require('./drawing-state');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static('client'));

io.on('connection', (socket) => {
  console.log('client connected', socket.id);
  socket.on('join_room', ({room, name}) => {
    if(!room) room='main';
    socket.join(room);
    const userId = uuidv4();
    const color = drawingState.assignColor(room, userId);
    rooms.addUserToRoom(room, { socketId: socket.id, userId, name, color });
    socket.emit('assign_user', { userId, color });
    const opLog = drawingState.getOpLog(room);
    socket.emit('init_state', { opLog });
    io.to(room).emit('user_list', { users: rooms.getUsers(room) });
    socket.on('stroke_start', (data) => {
      const op = { type:'stroke', id: data.id, userId: data.userId, color: data.color, width: data.width, points: [data.point], timestamp: Date.now() };
      drawingState.appendOp(room, op);
      io.to(room).emit('op', { op });
    });
    socket.on('stroke_points', (data) => {
      drawingState.appendPointsToStroke(room, data.id, data.points);
      io.to(room).emit('op', { op: { type:'stroke_points', id: data.id, points: data.points }});
    });
    socket.on('stroke_end', (data) => {
      drawingState.finishStroke(room, data.id, data.points);
      const op = drawingState.getStrokeOp(room, data.id);
      io.to(room).emit('op', { op });
    });
    socket.on('cursor_move', (data) => {
      socket.to(room).emit('user_cursor', data);
    });
    socket.on('undo', ({mode})=>{
      const op = drawingState.handleUndo(room, userId, mode);
      if(op) io.to(room).emit('op', { op });
    });
    socket.on('redo', ()=>{
      const op = drawingState.handleRedo(room, userId);
      if(op) io.to(room).emit('op', { op });
    });

    socket.on('disconnect', () => {
      rooms.removeUserFromRoom(room, socket.id);
      io.to(room).emit('user_list', { users: rooms.getUsers(room) });
    });
  });
});
const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
});