// 1. Import required libraries
const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http);

const port = 3000;

// 2. Serve all your static files (HTML, CSS, JS)
// This tells the server to show App.html, connect.html, etc.
app.use(express.static(__dirname));

// 3. Define what happens when a user connects
io.on('connection', (socket) => {
  console.log('A user connected');

  // When a user disconnects
  socket.on('disconnect', () => {
    console.log('User disconnected');
    io.emit('user status', 'A user has left the chat'); // Notify everyone
  });

  // When the server receives a 'chat message' from a user
  socket.on('chat message', (msg) => {
    console.log('message: ' + msg);
    
    // Broadcast the message to everyone else
    io.emit('chat message', msg);
  });

  // Notify everyone that a new user has joined
  io.emit('user status', 'A new user has joined the chat');
});

// 4. Start the server
http.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});