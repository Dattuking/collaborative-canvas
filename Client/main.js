document.getElementById('join').addEventListener('click', () => {
  const room = document.getElementById('room').value || 'main';
  const name = document.getElementById('name').value || 'Anon';
  const socket = SocketClient.connect();
  SocketClient.on('connect', () => {
    SocketClient.emit('join_room', { room, name });
  });
  CanvasApp.initSocketListeners(SocketClient.getSocket());
  CanvasApp.setupPointerEvents(SocketClient.getSocket());

  document.getElementById('undo').addEventListener('click', ()=> CanvasApp.undoLocal());
  document.getElementById('redo').addEventListener('click', ()=> CanvasApp.redoLocal());
});
