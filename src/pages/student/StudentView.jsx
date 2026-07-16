import React, { useEffect, useState } from 'react';
import Drawer from '@mui/material/Drawer';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Avatar from '@mui/material/Avatar';
import { AttendanceService, ClassroomSubjectService, EnrollmentService, ExamMarkService, LibraryService, getAssetUrl } from '../../services/api';
import Chip from '@mui/material/Chip';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Divider from '@mui/material/Divider';
import Alert from '@mui/material/Alert';
import CircularProgress from '@mui/material/CircularProgress';

// Premium Modern UI Icons
import CloseIcon from '@mui/icons-material/Close';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import SupervisorAccountOutlinedIcon from '@mui/icons-material/SupervisorAccountOutlined';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import HistoryToggleOffIcon from '@mui/icons-material/HistoryToggleOff';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import BlockIcon from '@mui/icons-material/Block';

const drawerWidth = 440; // Spaciously sized for detail grids

// 1. Student Enrollment Status Configuration Dictionary Map
const STATUS_CONFIG = {
  ACTIVE: { label: 'Active Enrollment', bg: 'rgba(46, 125, 50, 0.08)', text: '#2e7d32' },
  GRADUATED: { label: 'Graduated', bg: 'rgba(2, 136, 209, 0.08)', text: '#0288d1' },
  SUSPENDED: { label: 'Suspended', bg: 'rgba(237, 108, 2, 0.08)', text: '#ed6c02' },
  DROPPED_OUT: { label: 'Dropped Out', bg: 'rgba(211, 47, 47, 0.08)', text: '#d32f2f' }
};

// 2. Student Classification Track Styling Rules
const TYPE_CONFIG = {
  MONK: { label: 'Monastic (Monk)', bg: 'rgba(230, 126, 34, 0.12)', text: '#d35400' },
  LAY: { label: 'Lay Student', bg: 'rgba(113, 128, 150, 0.12)', text: '#4a5568' }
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

function StudentView({ open, onClose, student, onEditClick, onDeleteClick, canManage = true }) {
  const [overview, setOverview] = useState({ enrollment: null, subjects: [], attendance: [], marks: [], loans: [] });
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [overviewError, setOverviewError] = useState('');

  useEffect(() => {
    if (!open || !student?.id) return;
    let active = true;
    const safe = (promise) => promise.catch(() => []);
    const loadOverview = async () => {
      setOverviewLoading(true);
      setOverviewError('');
      try {
        const [enrollments, attendance, marks, members, lendings] = await Promise.all([
          safe(EnrollmentService.getAll()), safe(AttendanceService.getByStudent(student.id)),
          safe(ExamMarkService.getByStudent(student.id)), safe(LibraryService.getMembers()),
          safe(LibraryService.getLendings()),
        ]);
        const studentEnrollments = (enrollments || []).filter((item) => item.student?.id === student.id);
        const enrollment = studentEnrollments.find((item) => item.isActive) || studentEnrollments[0] || null;
        const subjects = enrollment?.classroom?.id
          ? await safe(ClassroomSubjectService.getByClassroom(enrollment.classroom.id))
          : [];
        const memberIds = new Set((members || []).filter((item) => item.student?.id === student.id).map((item) => item.id));
        const loans = (lendings || []).filter((item) => memberIds.has(item.libraryMember?.id));
        if (active) setOverview({ enrollment, subjects, attendance: attendance || [], marks: marks || [], loans });
      } catch (error) {
        if (active) setOverviewError(error?.message || 'Unable to load the academic overview.');
      } finally {
        if (active) setOverviewLoading(false);
      }
    };
    loadOverview();
    return () => { active = false; };
  }, [open, student?.id]);

  // If no student object has been selected yet, mount an empty hidden container
  if (!student) return null;

  const currentStatus = STATUS_CONFIG[student.status] || { label: student.status, bg: 'rgba(0,0,0,0.04)', text: '#2d3748' };
  const currentType = TYPE_CONFIG[student.studentType] || { label: student.studentType, bg: 'rgba(0,0,0,0.04)', text: '#2d3748' };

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
          Student Academic Summary
        </Typography>
        <IconButton onClick={onClose} size="small" sx={{ color: 'text.secondary' }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>

      {/* BODY WORKSPACE SECTION (SCROLLABLE) */}
      <Box sx={{ flex: 1, overflowY: 'auto', p: 3, pb: '100px', display: 'flex', flexDirection: 'column', gap: 4 }}>
        
        {/* Top Profile Summary Badge */}
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', bgcolor: '#f8fafc', p: 3, borderRadius: '16px' }}>
          <Avatar 
            src={getAssetUrl(student.profilePicture) || undefined}
            sx={{ 
              width: 72, 
              height: 72, 
              bgcolor: student.studentType === 'MONK' ? 'secondary.main' : 'primary.main', 
              fontSize: '28px', 
              fontWeight: 700, 
              mb: 2, 
              boxShadow: '0px 4px 12px rgba(0,0,0,0.06)',
              textTransform: 'uppercase'
            }}
          >
            {student.fullName ? student.fullName.charAt(0) : 'S'}
          </Avatar>
          
          <Typography variant="h6" sx={{ fontWeight: 800, color: 'primary.main', lineHeight: 1.2, textTransform: 'capitalize' }}>
            {student.fullName}
          </Typography>
          
          <Typography variant="body2" color="text.secondary" sx={{ fontFamily: 'monospace', fontWeight: 600, mt: 0.5 }}>
            {student.admissionNo}
          </Typography>
          
          <Box sx={{ display: 'flex', gap: 1, mt: 2 }}>
            <Chip
              label={currentType.label}
              size="small"
              sx={{ fontWeight: 700, fontSize: '11px', borderRadius: '6px', bgcolor: currentType.bg, color: currentType.text }}
            />
            <Chip
              label={currentStatus.label}
              size="small"
              sx={{ fontWeight: 700, fontSize: '11px', borderRadius: '6px', bgcolor: currentStatus.bg, color: currentStatus.text }}
            />
          </Box>
        </Box>

        {/* Section 1: Institutional & Academic Parameters */}
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
            <SchoolOutlinedIcon color="primary" sx={{ fontSize: 20 }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'primary.main' }}>
              Academic & Identity Profile
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pl: 4 }}>
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">Date of Birth</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>{student.dob || 'Not Logged'}</Typography>
            </Box>
            
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">Institutional Admission Date</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>{student.joinDate || 'Not Logged'}</Typography>
            </Box>

            {/* Conditional Layer: Only render Ordination details if the profile track is a Monk */}
            {student.studentType === 'MONK' && (
              <Box>
                <Typography variant="caption" color="secondary.main" display="block" sx={{ fontWeight: 700 }}>
                  Ordination Name
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 600, color: 'secondary.main', mb: 1 }}>
                  {student.ordinationName || 'Not Provided'}
                </Typography>
                <Typography variant="caption" color="secondary.main" display="block" sx={{ fontWeight: 700 }}>
                  Official Date of Ordination
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 600, color: 'secondary.main' }}>
                  {student.dateOfOrdination || 'Not Provided'}
                </Typography>
              </Box>
            )}
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">Previous School or Pirivena</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600 }}>{student.previousSchool || 'Not Provided'}</Typography>
            </Box>
          </Box>
        </Box>

        <Divider />

        {/* Section 2: Relational Guardian Parameters */}
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
            <SupervisorAccountOutlinedIcon color="primary" sx={{ fontSize: 20 }} />
            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'primary.main' }}>
              Primary Guardian Parameters
            </Typography>
          </Box>
          
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pl: 4 }}>
            <Box>
              <Typography variant="caption" color="text.secondary" display="block">Guardian Full Name</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600, textTransform: 'capitalize' }}>
                {student.guardian?.fullName ? (
                  `${student.guardian.title ? student.guardian.title + '. ' : ''}${student.guardian.fullName}`
                ) : (
                  'No assigned primary guardian'
                )}
              </Typography>
            </Box>

            <Box>
              <Typography variant="caption" color="text.secondary" display="block">Guardian National ID (NIC)</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600, fontFamily: 'monospace' }}>
                {student.guardian?.nic || '—'}
              </Typography>
            </Box>

            <Box>
              <Typography variant="caption" color="text.secondary" display="block">Primary Contact Mobile</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600, fontFamily: 'monospace' }}>
                {student.guardian?.phonePrimary || 'Unavailable'}
              </Typography>
            </Box>

            <Box>
              <Typography variant="caption" color="text.secondary" display="block">Secondary Emergency Line</Typography>
              <Typography variant="body2" sx={{ fontWeight: 600, fontFamily: 'monospace' }}>
                {student.guardian?.phoneSecondary || 'None Registered'}
              </Typography>
            </Box>

            <Box>
              <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 0.5 }}>
                <LocationOnOutlinedIcon sx={{ fontSize: 16, color: 'text.secondary', mt: 0.3 }} />
                <Box>
                  <Typography variant="caption" color="text.secondary" display="block">Residential Footprint Address</Typography>
                  <Typography variant="body2" sx={{ fontWeight: 500, lineHeight: 1.4 }}>
                    {student.guardian?.address || 'No residential footprint on record'}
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
            <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'primary.main' }}>Academic Overview</Typography>
          </Box>
          {overviewLoading ? <Box sx={{ py: 3, display: 'grid', placeItems: 'center' }}><CircularProgress size={26} /></Box> : <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pl: 4 }}>
            {overviewError && <Alert severity="warning">{overviewError}</Alert>}
            <Box><Typography variant="caption" color="text.secondary">Current Class / Academic Year</Typography><Typography variant="body2" fontWeight={700}>{overview.enrollment?.classroom?.name || 'Not currently enrolled'}{overview.enrollment?.classroom?.academicYear?.name ? ` · ${overview.enrollment.classroom.academicYear.name}` : ''}</Typography></Box>
            <Box><Typography variant="caption" color="text.secondary">Subject Enrolments</Typography><Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75, mt: 0.5 }}>{overview.subjects.length ? overview.subjects.map((item) => <Chip key={item.id} size="small" label={item.subject?.name || 'Unnamed subject'} />) : <Typography variant="body2">No subjects assigned</Typography>}</Box></Box>
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
              <Box><Typography variant="caption" color="text.secondary">Attendance Summary</Typography><Typography variant="body2" fontWeight={700}>{overview.attendance.length ? `${overview.attendance.filter((item) => item.isPresent).length}/${overview.attendance.length} present (${Math.round(overview.attendance.filter((item) => item.isPresent).length * 100 / overview.attendance.length)}%)` : 'No attendance recorded'}</Typography></Box>
              <Box><Typography variant="caption" color="text.secondary">Outstanding Fees</Typography><Typography variant="body2" fontWeight={700}>Not tracked by finance module</Typography></Box>
            </Box>
            <Box><Typography variant="caption" color="text.secondary">Recent Examination Results</Typography>{overview.marks.length ? overview.marks.slice(0, 5).map((mark) => <Box key={mark.id} sx={{ display: 'flex', justifyContent: 'space-between', mt: 0.5 }}><Typography variant="body2">{mark.subject?.name || 'Subject'} · Term {mark.termNumber}</Typography><Typography variant="body2" fontWeight={800}>{mark.marksObtained}%</Typography></Box>) : <Typography variant="body2">No examination results recorded</Typography>}</Box>
            <Box><Typography variant="caption" color="text.secondary">Library Loans</Typography>{overview.loans.length ? overview.loans.slice(0, 5).map((loan) => <Box key={loan.id} sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, mt: 0.5 }}><Typography variant="body2" noWrap>{loan.book?.title || 'Book'}</Typography><Chip size="small" color={loan.status === 'OVERDUE' ? 'error' : 'default'} label={loan.status} /></Box>) : <Typography variant="body2">No library loans recorded</Typography>}</Box>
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
              <strong>Authorized Author:</strong> {student.createdBy || 'System Seed'}
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block">
              <strong>Created Timestamp:</strong> {formatTimestamp(student.createdAt)}
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block">
              <strong>Last Mutated Event:</strong> {formatTimestamp(student.updatedAt)}
            </Typography>
          </Box>
        </Box>

      </Box>

      {/* FIXED VISUAL STICKY ACTION FOOTER */}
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
        {/* Soft Delete Deactivate Button */}
        <Button
          variant="outlined"
          color="error"
          fullWidth
          startIcon={<BlockIcon />}
          disabled={student.status === 'DROPPED_OUT' || !canManage}
          onClick={() => onDeleteClick(student)}
          sx={{
            borderRadius: '10px',
            textTransform: 'none',
            fontWeight: 600,
            py: 1.2,
            borderColor: 'rgba(211, 47, 47, 0.3)',
            '&:hover': { bgcolor: 'rgba(211, 47, 47, 0.03)', borderColor: 'error.main' }
          }}
        >
          {student.status === 'DROPPED_OUT' ? 'Dropped Out' : 'Deactivate'}
        </Button>

        {/* Edit Form Invocation Button */}
        <Button
          variant="contained"
          color="primary"
          fullWidth
          startIcon={<EditOutlinedIcon />}
          disabled={!canManage}
          onClick={() => onEditClick(student)}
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

export default StudentView;
