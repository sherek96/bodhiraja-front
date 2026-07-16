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
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';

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
      setLoginError('Please supply complete verification credentials.');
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
        setLoginError('Invalid token transmission context.');
      }
    } catch (err) {
      // Capture Spring Boot bad credential exception texts cleanly
      setLoginError(err.message || 'Authentication gateway connection failure.');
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
        background: 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)',
        p: 2,
      }}
    >
      <Card
        elevation={0}
        sx={{
          width: '100%',
          maxWidth: 420,
          borderRadius: '16px',
          border: '1px solid #edf2f7',
          p: 4,
          display: 'flex',
          flexDirection: 'column',
          gap: 3,
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)',
        }}
      >
        {/* BRAND IDENTITY LOGO NODE BLOCK */}
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1, textTransform: 'uppercase' }}>
          <Box
            sx={{
              width: 48,
              height: 48,
              borderRadius: '12px',
              bgcolor: 'primary.main',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              boxShadow: '0 10px 15px -3px rgba(30, 41, 59, 0.2)'
            }}
          >
            <SchoolOutlinedIcon sx={{ fontSize: 26 }} />
          </Box>
          <Typography variant="h6" sx={{ fontWeight: 800, color: 'text.primary', letterSpacing: '0.5px', mt: 1 }}>
            Pirivena System
          </Typography>
          <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, tracking: '0.2px' }}>
            Institutional Management Portal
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
            label="Username Address"
            required
            fullWidth
            variant="outlined"
            size="small"
            disabled={submitting}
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
            label="Secure Password"
            required
            fullWidth
            type="password"
            variant="outlined"
            size="small"
            disabled={submitting}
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
              py: 1.2,
              mt: 1,
              boxShadow: 'none',
              transition: 'background 0.2s ease',
              '&:hover': { bgcolor: '#1a202c', boxShadow: 'none' },
            }}
          >
            {submitting ? (
              <CircularProgress size={20} color="inherit" sx={{ mx: 'auto' }} />
            ) : (
              'Verify & Access Portal'
            )}
          </Button>
        </Box>
      </Card>
    </Box>
  );
}

export default Login;
