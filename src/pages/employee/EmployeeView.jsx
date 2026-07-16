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
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import HistoryToggleOffIcon from '@mui/icons-material/HistoryToggleOff';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import BlockIcon from '@mui/icons-material/Block';
import { getAssetUrl } from '../../services/api';

const drawerWidth = 440; // Spaciously sized for detail grids

// 1. Employee Status Design Dictionary Map
const STATUS_CONFIG = {
  ACTIVE: { label: 'Active Status', bg: 'rgba(46, 125, 50, 0.08)', text: '#2e7d32' },
  ON_LEAVE: { label: 'On Leave', bg: 'rgba(237, 108, 2, 0.08)', text: '#ed6c02' },
  RESIGNED: { label: 'Resigned', bg: 'rgba(113, 128, 150, 0.12)', text: '#4a5568' },
  RETIRED: { label: 'Retired', bg: 'rgba(2, 136, 209, 0.08)', text: '#0288d1' },
  TERMINATED: { label: 'Terminated', bg: 'rgba(211, 47, 47, 0.08)', text: '#d32f2f' },
  TRANSFERRED: { label: 'Transferred', bg: 'rgba(156, 39, 176, 0.08)', text: '#9c27b0' }
};

// 2. Teacher Grade Translation Dictionary Map
const TEACHER_GRADE_LABELS = {
  GRADE_1: 'Grade 1',
  GRADE_2_I: 'Grade 2-I',
  GRADE_2_II: 'Grade 2-II',
  GRADE_3_I: 'Grade 3-I',
  GRADE_3_II: 'Grade 3-II'
};

// 3. Helper to parse raw ISO timestamps cleanly for the audit panel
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

function EmployeeView({ open, onClose, employee, onEditClick, onDeleteClick, canManage = true }) {
  // If no employee object has been selected yet, mount an empty hidden container
  if (!employee) return null;

  const currentStatus = STATUS_CONFIG[employee.status] || { label: employee.status, bg: 'rgba(0,0,0,0.04)', text: '#2d3748' };
  const displayGrade = TEACHER_GRADE_LABELS[employee.teacherGrade?.name || employee.teacherGrade] || 'Non-Teaching Grade';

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
          Employee Profile Summary
        </Typography>
        <IconButton onClick={onClose} size="small" sx={{ color: 'text.secondary' }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>

      {/* BODY WORKSPACE SECTION (SCROLLABLE) */}
      <Box sx={{ flex: 1, overflowY: 'auto', p: 3, pb: '100px', display: 'flex', flexDirection: 'column', gap: 4 }}>
        
        {/* Profile Card Block */}
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', bgcolor: '#f8fafc', p: 3, borderRadius: '16px' }}>
          <Avatar 
            src={getAssetUrl(employee.profilePicture) || undefined}
            sx={{ width: 72, height: 72, bgcolor: 'secondary.main', fontSize: '28px', fontWeight: 700, mb: 2, boxShadow: '0px 4px 12px rgba(242,153,74,0.15)' }}
          >
            {employee.fullName ? employee.fullName.charAt(0).toUpperCase() : 'E'}
          </Avatar>
          <Typography variant="h6" sx={{ fontWeight: 800, color: 'primary.main', lineHeight: 1.2 }}>
            {employee.title ? `${employee.title}. ` : ''}{employee.fullName}
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500, mt: 0.5 }}>
            {employee.designation?.name || 'Unassigned Position'}
          </Typography>
          
          <Chip
            label={currentStatus.label}
            size="small"
            sx={{ mt: 2, fontWeight: 700, fontSize: '11px', borderRadius: '6px', bgcolor: currentStatus.bg, color: currentStatus.text }}
          />
        </Box>

        {/* Section 1: Institutional Credentials */}
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
            <BadgeOutlinedIcon color="primary" sx={{ fontSize: 20 }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'primary.main' }}>
              Institutional Rank & Status
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pl: 4 }}>
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">Registry Serial Code</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>{employee.empNo}</Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">National ID Card (NIC)</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600, fontFamily: 'monospace' }}>{employee.nic}</Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">Date of Birth</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>{employee.dob || 'Not Logged'}</Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">Teacher Grading Level</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600, color: employee.teacherGrade ? 'secondary.main' : 'text.primary' }}>
                {displayGrade}
              </Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">Official Appointment Date</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>
                {employee.joinDate ? employee.joinDate : 'Not Logged'}
              </Typography>
            </Box>
          </Box>
        </Box>

        <Divider />


        {/* Section 2: Contact Information */}
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
            <PhoneOutlinedIcon color="primary" sx={{ fontSize: 20 }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'primary.main' }}>
              Secure Contact Parameters
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pl: 4 }}>
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">Primary Contact Mobile</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>{employee.phonePrimary || 'Unavailable'}</Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">WhatsApp Number</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>{employee.phoneSecondary || 'None Provided'}</Typography>
            </Box>
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">Official Email Core Address</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600, textTransform: 'lowercase', color: employee.email ? 'primary.main' : 'text.secondary' }}>
                {employee.email || 'No email communication active'}
              </Typography>
            </Box>
            <Box>
              <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.5 }}>
                <LocationOnOutlinedIcon sx={{ fontSize: 16, color: 'text.secondary', mt: 0.3 }} />
                <Box>
                  <Typography variant="caption" color="text.secondary" display="block">Residential Mail Address</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 500, lineHeight: 1.4 }}>{employee.address || 'No residential footprint on record'}</Typography>
                </Box>
              </Box>
            </Box>
          </Box>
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
              <strong>Authorized Author:</strong> {employee.createdBy || 'System Seed'}
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block">
              <strong>Created Timestamp:</strong> {formatTimestamp(employee.createdAt)}
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block">
              <strong>Last Mutated Event:</strong> {formatTimestamp(employee.updatedAt)}
            </Typography>
          </Box>
        </Box>

      </Box>

      {/* FIXED VISUAL STICKY ACTION FOOTER (VARIATION B) */}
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
        {/* Soft Delete Deactivate Hook (Only show if employee is not already terminated) */}
        <Button
          variant="outlined"
          color="error"
          fullWidth
          startIcon={<BlockIcon />}
          disabled={employee.status === 'TERMINATED' || !canManage}
          onClick={() => canManage && onDeleteClick(employee)}
          sx={{
            borderRadius: '10px',
            textTransform: 'none',
            fontWeight: 600,
            py: 1.2,
            borderColor: 'rgba(211, 47, 47, 0.3)',
            '&:hover': { bgcolor: 'rgba(211, 47, 47, 0.03)', borderColor: 'error.main' }
          }}
        >
          {employee.status === 'TERMINATED' ? 'Terminated' : 'Deactivate'}
        </Button>

        {/* Edit Form Invocation Button */}
        <Button
          variant="contained"
          color="primary"
          fullWidth
          startIcon={<EditOutlinedIcon />}
          disabled={!canManage}
          onClick={() => onEditClick(employee)}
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
          Edit Profile
        </Button>
      </Box>
    </Drawer>
  );
}

export default EmployeeView;
