export function cursorHandler(io, socket) {
  // cursor:move is high-frequency — just forward, no DB
  socket.on('cursor:move', ({ x, y, roomId }) => {
    socket.to(roomId).emit('cursor:move', {
      socketId: socket.id,
      userId: String(socket.user._id),
      username: socket.user.username,
      avatarColor: socket.user.avatarColor,
      x, y,
    })
  })

  socket.on('disconnect', () => {
    socket.broadcast.emit('cursor:remove', { socketId: socket.id })
  })
}
