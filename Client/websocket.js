const SocketClient = (() => {
  let socket = null;
  function connect(serverUrl = '/') {
    socket = io(serverUrl);
    return socket;
  }
  function on(event, cb){ socket && socket.on(event, cb); }
  function emit(event, payload){ socket && socket.emit(event, payload); }
  function getSocket(){ return socket; }
  return { connect, on, emit, getSocket };
})();
