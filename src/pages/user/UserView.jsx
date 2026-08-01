import React from 'react';
import Drawer from '@mui/material/Drawer';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Avatar from '@mui/material/Avatar';
import Chip from '@mui/material/Chip';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Divider from '@mui/material/Divider';

// Premium Modern UI Icons
import CloseIcon from '@mui/icons-material/Close';
import KeyOutlinedIcon from '@mui/icons-material/KeyOutlined';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import HistoryToggleOffIcon from '@mui/icons-material/HistoryToggleOff';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import BlockIcon from '@mui/icons-material/Block';
import LockOpenIcon from '@mui/icons-material/LockOpen';

const drawerWidth = 440; // Spaciously sized for detail grids consistent with dashboard layout

// 1. Boolean Lifecycle Status Configuration
const STATUS_CONFIG = {
  true: { label: 'Active Access', bg: 'rgba(46, 125, 50, 0.08)', text: '#2e7d32' },
  false: { label: 'Locked / Suspended', bg: 'rgba(211, 47, 47, 0.08)', text: '#d32f2f' }
};

// 2. Authorization Role Mapping Dictionary
const ROLE_CONFIG = {
  ROLE_ADMIN: { label: 'Admin', bg: 'rgba(30, 41, 59, 0.08)', text: '#1e293b' },
  ROLE_LIBRARIAN: { label: 'Librarian', bg: 'rgba(137, 39, 159, 0.08)', text: '#89279f' },
  ROLE_PRINCIPAL: { label: 'Principal', bg: 'rgba(237, 108, 2, 0.08)', text: '#ed6c02' },
  ROLE_STUDENT: { label: 'Student', bg: 'rgba(98, 126, 173, 0.08)', text: '#627ead' },
  ROLE_TEACHER: { label: 'Teacher', bg: 'rgba(46, 125, 50, 0.08)', text: '#2e7d32' },
  ROLE_VICEPRINCIPAL: { label: 'Vice-Principal', bg: 'rgba(176, 39, 73, 0.08)', text: '#b02749' },
};

// 3. Helper to parse raw ISO timestamps cleanly for the audit log matrix
const formatTimestamp = (isoString) => {
  if (!isoString) return 'Never';
  const date = new Date(isoString);
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
};

function UserView({ open, onClose, user, onEditClick, onDeleteClick, onResetCredentials }) {
  // If no database identity object has been loaded yet, keep drawer unmounted
  if (!user) return null;

  const currentStatus = STATUS_CONFIG[String(user.isActive)] || { 
    label: 'Unknown Status', 
    bg: 'rgba(0,0,0,0.04)', 
    text: '#2d3748' 
  };

  const assignedRoles = user.roles || [];
  const renderRoleChips = () => assignedRoles.length ? assignedRoles.map((role) => {
    const config = ROLE_CONFIG[role.name] || {
      label: role.name?.replace('ROLE_', '').replaceAll('_', ' ') || 'Unknown role',
      bg: 'rgba(0,0,0,0.04)',
      text: '#4a5568',
    };
    return <Chip key={role.id ?? role.name} label={config.label} size="small" sx={{ fontWeight: 700, fontSize: '10px', textTransform: 'uppercase', bgcolor: config.bg, color: config.text }} />;
  }) : <Typography variant="caption" color="text.secondary">No roles assigned</Typography>;

  // Polymorphic Identity Engine: Extract profile specs based on target data map
  let entityName = "System Operator Account";
  let entitySubtext = "Administrative Access Core";
  let registryCodeLabel = "Registry ID";
  let registryCodeValue = "—";
  let identityTypeTag = "Unlinked Domain Account";
  let structuralDetails = null;

  if (user.employee) {
    entityName = user.employee.title 
      ? `${user.employee.title}. ${user.employee.fullName}` 
      : user.employee.fullName;
    entitySubtext = user.employee.designation?.name || "Staff Member";
    registryCodeLabel = "Employee Number (EmpNo)";
    registryCodeValue = user.employee.empNo || "—";
    identityTypeTag = "Institutional Staff Core Profile";
    
    // Employee explicit data details
    structuralDetails = (
      <>
        <Box>
          <Typography variant="caption" color="text.secondary" display="block">National ID Card (NIC)</Typography>
          <Typography variant="body2" sx={{ fontWeight: 600, fontFamily: 'monospace' }}>{user.employee.nic || '—'}</Typography>
        </Box>
        <Box>
          <Typography variant="caption" color="text.secondary" display="block">Official Staff Email Address</Typography>
          <Typography variant="body2" sx={{ fontWeight: 600, textTransform: 'lowercase', color: 'primary.main' }}>
            {user.employee.email || 'No email core bound'}
          </Typography>
        </Box>
      </>
    );
  } else if (user.student) {
    entityName = user.student.fullName;
    entitySubtext = "Registered Student";
    registryCodeLabel = "Admission Number";
    registryCodeValue = user.student.admissionNo || "—";
    identityTypeTag = "Student Academic Registry Profile";
    
    // Student explicit data details
    structuralDetails = (
      <>
        <Box>
          <Typography variant="caption" color="text.secondary" display="block">Student Guardian / Contact</Typography>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>{user.student.guardianName || '—'}</Typography>
        </Box>
        <Box>
          <Typography variant="caption" color="text.secondary" display="block">Academic Division / Class</Typography>
          <Typography variant="body2" sx={{ fontWeight: 600 }}>
            {user.student.classroom?.name || 'Unassigned Division'}
          </Typography>
        </Box>
      </>
    );
  }

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      sx={{
        width: drawerWidth,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: drawerWidth,
          boxSizing: 'border-box',
          borderLeft: '1px solid #edf2f7',
          display: 'flex',
          flexDirection: 'column',
          height: '100vh',
          position: 'relative'
        },
      }}
    >
      {/* HEADER BAR */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 3, py: 2, borderBottom: '1px solid #edf2f7' }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'primary.main' }}>
          Access Control Credentials
        </Typography>
        <IconButton onClick={onClose} size="small" sx={{ color: 'text.secondary' }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>

      {/* BODY WORKSPACE SECTION (SCROLLABLE) */}
      <Box sx={{ flex: 1, overflowY: 'auto', p: 3, pb: '100px', display: 'flex', flexDirection: 'column', gap: 4 }}>
        
        {/* Core Account Display Block */}
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', bgcolor: '#f8fafc', p: 3, borderRadius: '16px' }}>
          <Avatar 
            sx={{ width: 72, height: 72, bgcolor: 'primary.main', fontSize: '28px', fontWeight: 700, mb: 2, boxShadow: '0px 4px 12px rgba(15,23,42,0.1)' }}
          >
            {user.username ? user.username.charAt(0).toUpperCase() : 'U'}
          </Avatar>
          <Typography variant="h6" sx={{ fontWeight: 800, color: 'primary.main', lineHeight: 1.2 }}>
            {user.username}
          </Typography>
          
          <Box sx={{ mt: 1, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 0.75, alignItems: 'center' }}>
            {renderRoleChips()}
          </Box>
          
          <Chip
            label={currentStatus.label}
            size="small"
            sx={{ mt: 2, fontWeight: 700, fontSize: '11px', borderRadius: '6px', bgcolor: currentStatus.bg, color: currentStatus.text }}
          />
        </Box>

        {/* Section 1: Security Authorization Data */}
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
            <KeyOutlinedIcon color="primary" sx={{ fontSize: 20 }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'primary.main' }}>
              Authentication Parameters
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pl: 4 }}>
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">System Security ID (Database PK)</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600, fontFamily: 'monospace' }}>{user.id}</Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">Account Access Authority Scope</Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mt: 0.5 }}>{renderRoleChips()}</Box>
            </Box>
          </Box>
        </Box>

        <Divider />

        {/* Section 2: Linked Human Identity (Polymorphic Profile View) */}
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
            <BadgeOutlinedIcon color="primary" sx={{ fontSize: 20 }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'primary.main' }}>
              Bound Profile Mapping
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pl: 4 }}>
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">Domain Profile Classification</Typography>
              <Typography variant="body2" sx={{ fontWeight: 700, color: 'secondary.main' }}>{identityTypeTag}</Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">Account Owner Name</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>{entityName}</Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">Classification Subtext</Typography>
              <Typography variant="body2" sx={{ fontWeight: 500 }}>{entitySubtext}</Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">{registryCodeLabel}</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600, fontFamily: 'monospace' }}>{registryCodeValue}</Typography>
            </Box>
            {structuralDetails}
          </Box>
        </Box>

        <Divider />

        {/* Section 3: Secure Audit Tracking Logs */}
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
            <HistoryToggleOffIcon color="primary" sx={{ fontSize: 20 }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'primary.main' }}>
              Security Audit Footprint
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, pl: 4, bgcolor: '#f8fafc', p: 2, borderRadius: '12px' }}>
            <Typography variant="caption" color="text.secondary" display="block">
              <strong>Account Provisioner:</strong> {user.createdBy || 'Initial Database Seed'}
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block">
              <strong>Provisioned Date:</strong> {formatTimestamp(user.createdAt)}
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block">
              <strong>Security Policy Update:</strong> {formatTimestamp(user.updatedAt)}
            </Typography>
          </Box>
        </Box>

      </Box>

      {/* FIXED STICKY ACTION FOOTER LAYER */}
      <Box
        sx={{
          position: 'absolute',
          bottom: 0, left: 0, right: 0,
          bgcolor: 'white',
          p: 2.5,
          borderTop: '1px solid #edf2f7',
          display: 'flex',
          gap: 2,
          boxShadow: '0px -4px 12px rgba(0,0,0,0.02)'
        }}
      >
        <Button
          variant="outlined"
          fullWidth
          startIcon={<KeyOutlinedIcon />}
          onClick={() => onResetCredentials(user)}
          sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 600, py: 1.2 }}
        >
          Reset Password
        </Button>

        {/* Toggle Lock Clearance Kill-Switch */}
        <Button
          variant="outlined"
          color={user.isActive ? "error" : "success"}
          fullWidth
          startIcon={user.isActive ? <BlockIcon /> : <LockOpenIcon />}
          onClick={() => onDeleteClick(user)}
          sx={{
            borderRadius: '10px',
            textTransform: 'none',
            fontWeight: 600,
            py: 1.2,
            borderColor: user.isActive ? 'rgba(211, 47, 47, 0.3)' : 'rgba(46, 125, 50, 0.3)',
            '&:hover': { 
              bgcolor: user.isActive ? 'rgba(211, 47, 47, 0.03)' : 'rgba(46, 125, 50, 0.03)', 
              borderColor: user.isActive ? 'error.main' : 'success.main' 
            }
          }}
        >
          {user.isActive ? 'Lock Access' : 'Unlock Access'}
        </Button>

        {/* Edit Security Form Dispatcher */}
        <Button
          variant="contained"
          color="primary"
          fullWidth
          startIcon={<EditOutlinedIcon />}
          onClick={() => onEditClick(user)}
          sx={{
            bgcolor: 'primary.main',
            color: 'white',
            borderRadius: '10px',
            textTransform: 'none',
            fontWeight: 600,
            py: 1.2,
            boxShadow: 'none',
            '&:hover': { bgcolor: '#1a202c', boxShadow: 'none' }
          }}
        >
          Modify Access
        </Button>
      </Box>
    </Drawer>
  );
}

export default UserView;
