import React, { useState } from 'react';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import InputAdornment from '@mui/material/InputAdornment';
import CircularProgress from '@mui/material/CircularProgress';

// Premium Modern UI Icons
import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import LoginOutlinedIcon from '@mui/icons-material/LoginOutlined';
import AutoStoriesRoundedIcon from '@mui/icons-material/AutoStoriesRounded';

import { AuthService } from '../services/api'; // Points directly to your updated api.js mappings
import { useAuth } from '../context/AuthContext';

function Login() {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loginError, setLoginError] = useState('');

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');

    // Fast-fail local validation constraints
    if (!username.trim() || !password.trim()) {
      setLoginError('Enter your username and password.');
      return;
    }

    setSubmitting(true);
    try {
      // Fire payload downstream to AuthController endpoint
      const response = await AuthService.login({
        username: username.trim(),
        password: password
      });

      if (response && response.token) {
        login(response.token); // Commit token context to central vault memory
      } else {
        setLoginError('Unable to sign in. Please try again.');
      }
    } catch (err) {
      // Capture Spring Boot bad credential exception texts cleanly
      setLoginError(err.message || 'Unable to connect. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        overflow: 'hidden',
        bgcolor: 'background.default',
        p: { xs: 2, sm: 4 },
        '&::before': {
          content: '""',
          position: 'absolute',
          width: 440,
          height: 440,
          borderRadius: '50%',
          bgcolor: 'rgba(18, 103, 232, 0.08)',
          top: -220,
          right: -120,
        },
        '&::after': {
          content: '""',
          position: 'absolute',
          width: 300,
          height: 300,
          borderRadius: '50%',
          bgcolor: 'rgba(255, 200, 87, 0.18)',
          bottom: -170,
          left: -90,
        },
      }}
    >
      <Box sx={{ width: '100%', maxWidth: 980, display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1.05fr 0.95fr' }, alignItems: 'center', gap: { xs: 3, md: 7 }, position: 'relative', zIndex: 1 }}>
        <Box sx={{ display: { xs: 'none', md: 'flex' }, flexDirection: 'column', alignItems: 'flex-start', gap: 2.5, px: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Box sx={{ width: 48, height: 48, borderRadius: '14px', bgcolor: 'primary.main', color: 'white', display: 'grid', placeItems: 'center', transform: 'rotate(-8deg)' }}>
              <AutoStoriesRoundedIcon sx={{ fontSize: 28, transform: 'rotate(8deg)' }} />
            </Box>
            <Box>
              <Typography variant="h5" color="text.primary">Bodhiraja</Typography>
              <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 800, letterSpacing: '0.14em' }}>PIRIVENA</Typography>
            </Box>
          </Box>
          <Typography variant="h3" sx={{ maxWidth: 520, fontWeight: 850, letterSpacing: '-0.045em', lineHeight: 1.08, color: 'text.primary' }}>
            Pirivena management, all in one place.
          </Typography>
          <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 470, lineHeight: 1.75 }}>
            Manage students, staff, academics, attendance, finances, events, and the library securely.
          </Typography>
          <Box sx={{ width: 72, height: 5, borderRadius: 999, bgcolor: 'secondary.main', mt: 1 }} />
        </Box>

        <Card elevation={0} sx={{ width: '100%', maxWidth: 430, justifySelf: 'center', p: { xs: 3, sm: 4.5 }, display: 'flex', flexDirection: 'column', gap: 3, boxShadow: '0 18px 50px rgba(78, 113, 164, 0.12)' }}>
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: { xs: 'center', md: 'flex-start' }, gap: 1 }}>
          <Box
            sx={{
              display: { xs: 'grid', md: 'none' },
              width: 46,
              height: 46,
              borderRadius: '13px',
              bgcolor: 'primary.main',
              placeItems: 'center',
              color: 'white',
              transform: 'rotate(-8deg)',
              mb: 1,
            }}
          >
            <AutoStoriesRoundedIcon sx={{ fontSize: 26, transform: 'rotate(8deg)' }} />
          </Box>
          <Typography variant="h5" color="text.primary">
            Welcome back
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Sign in to your Bodhiraja account.
          </Typography>
        </Box>

        {loginError && (
          <Alert severity="error" sx={{ borderRadius: '8px', fontWeight: 500, fontSize: '0.825rem' }}>
            {loginError}
          </Alert>
        )}

        {/* INPUT TRANSACTION FIELDSET FORM */}
        <Box component="form" onSubmit={handleFormSubmit} noValidate sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>
          <TextField
            label="Username"
            required
            fullWidth
            variant="outlined"
            disabled={submitting}
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <AccountCircleOutlinedIcon sx={{ color: 'text.secondary', fontSize: 20 }} />
                  </InputAdornment>
                ),
              },
            }}
          />

          <TextField
            label="Password"
            required
            fullWidth
            type="password"
            variant="outlined"
            disabled={submitting}
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <LockOutlinedIcon sx={{ color: 'text.secondary', fontSize: 20 }} />
                  </InputAdornment>
                ),
              },
            }}
          />

          {/* SYSTEM ACCESS ENTRY ACTION HUB BUTTON */}
          <Button
            type="submit"
            variant="contained"
            color="primary"
            fullWidth
            disabled={submitting}
            startIcon={!submitting && <LoginOutlinedIcon />}
            sx={{
              bgcolor: 'primary.main',
              color: 'white',
              borderRadius: '10px',
              textTransform: 'none',
              fontWeight: 700,
              py: 1.25,
              mt: 1,
              '&:hover': { bgcolor: 'primary.dark' },
            }}
          >
            {submitting ? (
              <CircularProgress size={20} color="inherit" sx={{ mx: 'auto' }} />
            ) : (
              'Sign in'
            )}
          </Button>
        </Box>
        <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center' }}>
          Use the account provided by your administrator.
        </Typography>
      </Card>
      </Box>
    </Box>
  );
}

export default Login;
