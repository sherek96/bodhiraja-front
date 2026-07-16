import React, { useEffect, useState } from 'react';
import Drawer from '@mui/material/Drawer';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Avatar from '@mui/material/Avatar';
import { GuardianService, getAssetUrl } from '../../services/api';
import Chip from '@mui/material/Chip';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Divider from '@mui/material/Divider';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';

// Premium Modern UI Icons
import CloseIcon from '@mui/icons-material/Close';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import HistoryToggleOffIcon from '@mui/icons-material/HistoryToggleOff';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import BlockIcon from '@mui/icons-material/Block';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';

const drawerWidth = 440;

const STATUS_CONFIG = {
  ACTIVE: { label: 'Active Profile', bg: 'rgba(46, 125, 50, 0.08)', text: '#2e7d32' },
  INACTIVE: { label: 'Inactive Profile', bg: 'rgba(113, 128, 150, 0.12)', text: '#4a5568' }
};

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

function GuardianView({ open, onClose, guardian, onEditClick, onDeleteClick, onStudentClick, canManage = true }) {
  const [linkedStudents, setLinkedStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(false);

  useEffect(() => {
    if (!open || !guardian?.id) return;
    let active = true;
    setLoadingStudents(true);
    GuardianService.getLinkedStudents(guardian.id)
      .then((data) => { if (active) setLinkedStudents(data || []); })
      .catch(() => { if (active) setLinkedStudents([]); })
      .finally(() => { if (active) setLoadingStudents(false); });
    return () => { active = false; };
  }, [open, guardian?.id]);

  if (!guardian) return null;

  const currentStatus = STATUS_CONFIG[guardian.status] || { label: guardian.status, bg: 'rgba(0,0,0,0.04)', text: '#2d3748' };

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
          Guardian Master Card
        </Typography>
        <IconButton onClick={onClose} size="small" sx={{ color: 'text.secondary' }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>

      {/* BODY WORKSPACE SECTION */}
      <Box sx={{ flex: 1, overflowY: 'auto', p: 3, pb: '100px', display: 'flex', flexDirection: 'column', gap: 4 }}>
        {!guardian.sensitiveDataVisible && <Alert severity="info">Sensitive NIC, birth date, contact, and address details are masked for your role.</Alert>}
        
        {/* Top Identification Display */}
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', bgcolor: '#f8fafc', p: 3, borderRadius: '16px' }}>
          <Avatar 
            src={getAssetUrl(guardian.profilePicture) || undefined}
            sx={{ width: 72, height: 72, bgcolor: 'primary.main', fontSize: '26px', fontWeight: 700, mb: 2, boxShadow: '0px 4px 12px rgba(0,0,0,0.05)' }}
          >
            {guardian.fullName ? guardian.fullName.charAt(0).toUpperCase() : 'G'}
          </Avatar>
          <Typography variant="h6" sx={{ fontWeight: 800, color: 'primary.main', lineHeight: 1.2, textTransform: 'capitalize' }}>
            {guardian.title ? `${guardian.title}. ` : ''}{guardian.fullName}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500, mt: 0.5 }}>
            Registered Family Guardian
          </Typography>
          
          <Chip
            label={currentStatus.label}
            size="small"
            sx={{ mt: 2, fontWeight: 700, fontSize: '11px', borderRadius: '6px', bgcolor: currentStatus.bg, color: currentStatus.text }}
          />
        </Box>

        {/* Section 1: Security Parameters */}
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
            <BadgeOutlinedIcon color="primary" sx={{ fontSize: 20 }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'primary.main' }}>
              Legal Credentials
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pl: 4 }}>
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">National ID Card (NIC)</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600, fontFamily: 'monospace' }}>
                {guardian.nic || 'Not Logged'}
              </Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">Date of Birth</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>{guardian.dob || 'Not Logged'}</Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">Gender</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>{guardian.gender || 'Not Logged'}</Typography>
            </Box>
          </Box>
        </Box>

        <Divider />

        {/* Section 2: Contact Vectors */}
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
            <PhoneOutlinedIcon color="primary" sx={{ fontSize: 20 }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'primary.main' }}>
              Verified Communication Lines
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pl: 4 }}>
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">Primary Contact Mobile</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600, fontFamily: 'monospace' }}>
                {guardian.phonePrimary}
              </Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">WhatsApp Number</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600, fontFamily: 'monospace' }}>
                {guardian.whatsappNumber || 'None Registered'}
              </Typography>
            </Box>
            <Box><Typography variant="caption" color="text.secondary" display="block">Email Address</Typography><Typography variant="body2" sx={{ fontWeight: 600 }}>{guardian.email || 'None Registered'}</Typography></Box>
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.5 }}>
                <LocationOnOutlinedIcon sx={{ fontSize: 16, color: 'text.secondary', mt: 0.3 }} />
                <Box>
                  <Typography variant="caption" color="text.secondary" display="block">Residential Mail Location</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 500, lineHeight: 1.4 }}>
                    {guardian.address}
                  </Typography>
                </Box>
              </Box>
            </Box>
          </Box>
        </Box>

        <Divider />

        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
            <SchoolOutlinedIcon color="primary" sx={{ fontSize: 20 }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'primary.main' }}>Students under care</Typography>
          </Box>
          {loadingStudents ? <Box sx={{ py: 3, display: 'grid', placeItems: 'center' }}><CircularProgress size={24} /></Box>
            : linkedStudents.length === 0 ? <Typography variant="body2" color="text.secondary" sx={{ pl: 4 }}>No students are currently assigned to this guardian.</Typography>
            : <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
              {linkedStudents.map((student) => <Box key={student.id} sx={{ border: '1px solid #edf2f7', borderRadius: '12px', p: 2 }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1 }}>
                  <Box><Typography variant="body2" fontWeight={800}>{student.fullName}</Typography><Typography variant="caption" color="text.secondary">{student.admissionNo} · {student.classroomName || 'No current class'}{student.academicYearName ? ` · ${student.academicYearName}` : ''}</Typography></Box>
                  <Chip size="small" label={student.status} color={student.status === 'ACTIVE' ? 'success' : 'default'} />
                </Box>
                <Typography variant="caption" display="block" sx={{ mt: 1, fontWeight: 700 }}>{String(student.relationship || 'OTHER').replaceAll('_', ' ')}</Typography>
                <Button size="small" endIcon={<ArrowForwardIcon />} onClick={() => onStudentClick?.(student)} sx={{ mt: 1, textTransform: 'none', fontWeight: 700 }}>View student profile</Button>
              </Box>)}
            </Box>}
        </Box>

        <Divider />

        {/* Section 3: Traceability System Logs */}
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
            <HistoryToggleOffIcon color="primary" sx={{ fontSize: 20 }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'primary.main' }}>
              System Traceability Trail
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, pl: 4, bgcolor: '#f8fafc', p: 2, borderRadius: '12px' }}>
            <Typography variant="caption" color="text.secondary" display="block">
              <strong>Authorized Author:</strong> {guardian.createdBy || 'System Seed'}
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block">
              <strong>Created Timestamp:</strong> {formatTimestamp(guardian.createdAt)}
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block">
              <strong>Last Mutated Event:</strong> {formatTimestamp(guardian.updatedAt)}
            </Typography>
          </Box>
        </Box>

      </Box>

      {/* ACTIONS VISUAL STICKY FOOTER */}
      <Box
        sx={{
          position: 'absolute', bottom: 0, left: 0, right: 0,
          bgcolor: 'white', p: 2.5, borderTop: '1px solid #edf2f7',
          display: 'flex', gap: 2, boxShadow: '0px -4px 12px rgba(0,0,0,0.02)'
        }}
      >
        <Button
          variant="outlined"
          color="error"
          fullWidth
          startIcon={<BlockIcon />}
          disabled={guardian.status === 'INACTIVE' || !canManage}
          onClick={() => onDeleteClick(guardian)}
          sx={{
            borderRadius: '10px', textTransform: 'none', fontWeight: 600, py: 1.2,
            borderColor: 'rgba(211, 47, 47, 0.3)',
            '&:hover': { bgcolor: 'rgba(211, 47, 47, 0.03)', borderColor: 'error.main' }
          }}
        >
          {guardian.status === 'INACTIVE' ? 'Deactivated' : 'Deactivate'}
        </Button>

        <Button
          variant="contained"
          color="primary"
          fullWidth
          startIcon={<EditOutlinedIcon />}
          disabled={!canManage}
          onClick={() => onEditClick(guardian)}
          sx={{
            bgcolor: 'primary.main', color: 'white', borderRadius: '10px',
            textTransform: 'none', fontWeight: 600, py: 1.2, boxShadow: 'none',
            '&:hover': { bgcolor: '#1a202c', boxShadow: 'none' }
          }}
        >
          Edit Profile
        </Button>
      </Box>
    </Drawer>
  );
}

export default GuardianView;
