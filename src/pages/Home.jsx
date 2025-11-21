import React, { useEffect, useState, useRef } from 'react';
import {
  Box,
  Grid,
  Paper,
  Typography,
  TextField,
  Button,
  List,
  ListItemButton,
  ListItemAvatar,
  Avatar,
  ListItemText,
  Divider,
  IconButton,
  Stack,
  Drawer,
  useMediaQuery,
  AppBar,
  Toolbar,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import SendIcon from '@mui/icons-material/Send';
import GroupAddIcon from '@mui/icons-material/GroupAdd';
import ChatIcon from '@mui/icons-material/Chat';
import CloseIcon from '@mui/icons-material/Close';
import { useTheme } from '@mui/material/styles';
import { useSocket } from '../context/socketProvider';

export default function ChatHome() {
  const { socket } = useSocket();
  const [roomName, setRoomName] = useState('');
  const [activeRoom, setActiveRoom] = useState('');
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const messagesEndRef = useRef(null);

  const theme = useTheme();
  const isSmUp = useMediaQuery(theme.breakpoints.up('sm'));

  useEffect(() => {
    if (!socket) return;

    socket.on('connect', () => {
      console.log('Connected:', socket.id);
    });

    socket.on('receive_message', (data) => {
      console.log('Received message:', data);
      setMessages((prev) => [...prev, data]);
    });

    return () => {
      socket.off('connect');
      socket.off('receive_message');
    };
  }, [socket]);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const handleCreateOrJoinRoom = (e) => {
    e.preventDefault();
    if (!roomName.trim()) return;
    socket.emit('join-room', roomName);
    setActiveRoom(roomName);
    setRoomName('');
    if (!isSmUp) setDrawerOpen(false); // close drawer on mobile after join
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!message.trim() || !activeRoom.trim()) return;

    const localMsg = {
      message,
      socketId: socket.id,
      time: Date.now(),
    };

    // Show instantly on sender screen
    setMessages((prev) => [...prev, localMsg]);

    // Now send to server
    socket.emit('message', { message, room: activeRoom });

    setMessage('');
  };

  // Sidebar content (use in Drawer or permanent box)
  const Sidebar = (
    <Box
      sx={{
        width: 300,
        bgcolor: '#f7f7f7',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <Box sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
        <ChatIcon color="primary" />
        <Typography variant="h6">Groups</Typography>
      </Box>

      <Box
        sx={{ px: 2, pb: 1 }}
        component="form"
        onSubmit={handleCreateOrJoinRoom}
      >
        <Stack direction="row" spacing={1} alignItems="center">
          <TextField
            placeholder="Enter group name"
            size="small"
            value={roomName}
            onChange={(e) => setRoomName(e.target.value)}
            fullWidth
          />
          <IconButton type="submit" color="primary">
            <GroupAddIcon />
          </IconButton>
        </Stack>
      </Box>

      <Divider />

      <List sx={{ overflowY: 'auto', p: 1, flex: 1 }}>
        {activeRoom ? (
          <ListItemButton selected>
            <ListItemAvatar>
              <Avatar>{activeRoom[0].toUpperCase()}</Avatar>
            </ListItemAvatar>
            <ListItemText primary={activeRoom} secondary="Active group" />
          </ListItemButton>
        ) : (
          <Typography sx={{ p: 2 }} color="text.secondary">
            No groups yet — create or join one.
          </Typography>
        )}
      </List>
    </Box>
  );

  return (
    // Full width container - remove horizontal max width constraints
    <Box sx={{ minHeight: '100vh', width: '100%', bgcolor: '#e9edef' }}>
      {/* Top AppBar for mobile to show menu + room name */}
      {!isSmUp && (
        <AppBar position="sticky" color="transparent" elevation={0}>
          <Toolbar sx={{ px: 2 }}>
            <IconButton
              edge="start"
              onClick={() => setDrawerOpen(true)}
              aria-label="open groups"
            >
              <MenuIcon />
            </IconButton>
            <Typography variant="h6" sx={{ flex: 1 }}>
              {activeRoom || 'No group joined'}
            </Typography>
          </Toolbar>
        </AppBar>
      )}

      <Grid container sx={{ px: { xs: 0, sm: 2 }, py: { xs: 1, sm: 3 } }}>
        {/* Permanent sidebar on sm+ */}
        {isSmUp && (
          <Grid item sx={{ width: 300, flexShrink: 0 }}>
            <Paper elevation={3} sx={{ height: '80vh', overflow: 'hidden' }}>
              {Sidebar}
            </Paper>
          </Grid>
        )}

        {/* Main chat area - takes remaining width and stretches */}
        <Grid item xs sx={{ px: { xs: 0, sm: 2 } }}>
          <Paper
            elevation={3}
            sx={{
              height: '80vh',
              display: 'flex',
              flexDirection: 'column',
              borderRadius: 2,
              overflow: 'hidden',
            }}
          >
            {/* header for sm+ (desktop) */}
            {isSmUp && (
              <Box
                sx={{
                  p: 2,
                  borderBottom: '1px solid #eee',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <Typography variant="h6">
                  {activeRoom || 'No group joined'}
                </Typography>
              </Box>
            )}

            {/* Messages */}
            <Box
              sx={{
                flex: 1,
                overflowY: 'auto',
                p: 2,
                bgcolor: '#fff',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {messages.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No messages yet
                </Typography>
              ) : (
                messages.map((msg, i) => {
                  const text =
                    typeof msg === 'string'
                      ? msg
                      : msg.message ?? JSON.stringify(msg);
                  const senderId =
                    typeof msg === 'object' ? msg.socketId : null;
                  const mine = msg.socketId === socket.id;

                  return (
                    <Box
                      key={i}
                      sx={{
                        display: 'flex',
                        justifyContent: mine ? 'flex-end' : 'flex-start',
                        mb: 1,
                      }}
                    >
                      <Paper
                        sx={{
                          p: 1.25,
                          borderRadius: 2,
                          maxWidth: { xs: '85%', sm: '70%' }, // mobile wider bubbles
                          bgcolor: mine ? '#dcf8c6' : '#fff',
                          boxShadow: 1,
                          wordBreak: 'break-word',
                        }}
                      >
                        <Typography variant="body2">{text}</Typography>
                      </Paper>
                    </Box>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </Box>

            {/* Input (sticky at bottom of paper) */}
            <Box
              component="form"
              onSubmit={handleSendMessage}
              sx={{
                p: 1.5,
                borderTop: '1px solid #eee',
                backgroundColor: '#fafafa',
              }}
            >
              <Grid container spacing={1} alignItems="center">
                <Grid item xs>
                  <TextField
                    placeholder={
                      activeRoom ? 'Type a message' : 'Join a group first'
                    }
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    fullWidth
                    size="small"
                    disabled={!activeRoom}
                  />
                </Grid>
                <Grid item>
                  <Button
                    type="submit"
                    variant="contained"
                    endIcon={<SendIcon />}
                    disabled={!activeRoom || !message.trim()}
                  >
                    Send
                  </Button>
                </Grid>
              </Grid>
            </Box>
          </Paper>
        </Grid>
      </Grid>

      {/* Drawer for mobile sidebar */}
      <Drawer
        anchor="left"
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      >
        <Box
          sx={{
            width: 300,
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              p: 1,
            }}
          >
            <Typography sx={{ pl: 1 }} variant="subtitle1">
              Groups
            </Typography>
            <IconButton onClick={() => setDrawerOpen(false)}>
              <CloseIcon />
            </IconButton>
          </Box>
          <Divider />
          {Sidebar}
        </Box>
      </Drawer>
    </Box>
  );
}
