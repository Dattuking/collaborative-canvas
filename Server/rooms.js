const rooms = new Map(); 
function addUserToRoom(room, user){
  if(!rooms.has(room)) rooms.set(room, { users: [] });
  rooms.get(room).users.push(user);
}
function getUsers(room){ return (rooms.get(room)?.users || []).map(u => ({ userId:u.userId, name:u.name, color:u.color })); }
function removeUserFromRoom(room, socketId){
  if(!rooms.has(room)) return;
  const r = rooms.get(room);
  r.users = r.users.filter(u => u.socketId !== socketId);
}
module.exports = { addUserToRoom, getUsers, removeUserFromRoom };
