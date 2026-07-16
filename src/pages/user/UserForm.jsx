import React, { useState, useEffect } from 'react';
import Drawer from '@mui/material/Drawer';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import TextField from '@mui/material/TextField';
import Radio from '@mui/material/Radio';
import RadioGroup from '@mui/material/RadioGroup';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormControl from '@mui/material/FormControl';
import FormLabel from '@mui/material/FormLabel';
import Autocomplete from '@mui/material/Autocomplete';
import FormGroup from '@mui/material/FormGroup';
import Checkbox from '@mui/material/Checkbox';
import Switch from '@mui/material/Switch';
import Alert from '@mui/material/Alert';

// Premium Modern UI Icons
import CloseIcon from '@mui/icons-material/Close';
import SaveOutlinedIcon from '@mui/icons-material/SaveOutlined';
import PersonAddOutlinedIcon from '@mui/icons-material/PersonAddOutlined';
import SecurityOutlinedIcon from '@mui/icons-material/SecurityOutlined';

import { UserService } from '../../services/api'; // Points directly to your updated api.js file
import FormValidationSummary from '../../components/FormValidationSummary';
import { useSaveFeedback } from '../../context/SaveFeedbackContext';

const drawerWidth = 440; // Identical spacing blueprint to preserve structural uniformity

function UserForm({ open, onClose, user, onSaveSuccess }) {
  const { confirmSave, showSaveSuccess } = useSaveFeedback();
  const isEditMode = !!user;

  // 1. Form Core Operational States
  const [accountType, setAccountType] = useState('EMPLOYEE'); // 'EMPLOYEE' | 'STUDENT'
  const [selectedEntity, setSelectedEntity] = useState(null); // Selected unlinked human model
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [selectedRoleIds, setSelectedRoleIds] = useState([]);

  // 2. Data Options Lookup States
  const [unlinkedOptions, setUnlinkedOptions] = useState([]);
  const [rolesList, setRolesList] = useState([]);
  const [loadingEntities, setLoadingEntities] = useState(false);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // Pipeline A: Extract Master System Roles on Initial Mount
  useEffect(() => {
    const fetchRoles = async () => {
      try {
        const roles = await UserService.getRoles();
        setRolesList(roles || []);
      } catch (err) {
        console.error('Failed to resolve institutional roles matrix', err);
      }
    };
    if (open) fetchRoles();
  }, [open]);

  // Pipeline B: Coordinate Form State Population based on Mode (Create vs Edit)
  useEffect(() => {
    if (!open) {
      resetForm();
      return;
    }

    if (isEditMode && user) {
      // Lock down parameters to the edited record's profile state
      const type = user.student ? 'STUDENT' : 'EMPLOYEE';
      setAccountType(type);
      setUsername(user.username);
      setIsActive(user.isActive ?? true);
      setSelectedEntity(user.student || user.employee || null);
      setSelectedRoleIds(user.roles ? user.roles.map((r) => r.id) : []);
      setFormError('');
    } else {
      resetForm();
    }
  }, [open, user, isEditMode]);

  // Pipeline C: Fetch Unlinked Profiles Dynamically on Identity Type Fork Shifts
  useEffect(() => {
    if (!open || isEditMode) return;

    const fetchUnlinkedEntities = async () => {
      setLoadingEntities(true);
      setSelectedEntity(null); // Clear selected entity on type switch
      try {
        if (accountType === 'EMPLOYEE') {
          const employees = await UserService.getUnlinkedEmployees();
          setUnlinkedOptions(employees || []);
        } else {
          const students = await UserService.getUnlinkedStudents();
          setUnlinkedOptions(students || []);
        }
      } catch (err) {
        setFormError('Failed to communicate with master entity records.');
      } finally {
        setLoadingEntities(false);
      }
    };

    fetchUnlinkedEntities();
  }, [accountType, open, isEditMode]);

  // Pipeline D: Handle Default Conversions behind the scenes (e.g., ROLE_TEACHER or ROLE_STUDENT auto-selects)
  useEffect(() => {
    if (isEditMode || rolesList.length === 0) return;

    if (accountType === 'STUDENT') {
      const studentRole = rolesList.find((r) => r.name === 'ROLE_STUDENT');
      if (studentRole) setSelectedRoleIds([studentRole.id]);
    } else {
      const teacherRole = rolesList.find((r) => r.name === 'ROLE_TEACHER');
      if (teacherRole) setSelectedRoleIds([teacherRole.id]);
    }
  }, [accountType, rolesList, isEditMode]);

  const resetForm = () => {
    setAccountType('EMPLOYEE');
    setSelectedEntity(null);
    setUsername('');
    setPassword('');
    setConfirmPassword('');
    setIsActive(true);
    setSelectedRoleIds([]);
    setUnlinkedOptions([]);
    setFormError('');
    setFieldErrors({});
    setSubmitting(false);
  };

  // Checkbox mutation toggle coordinator
  const handleRoleCheckboxChange = (roleId) => {
    const role = rolesList.find((item) => item.id === roleId);
    if (accountType === 'EMPLOYEE' && role?.name === 'ROLE_TEACHER') return;
    if (selectedRoleIds.includes(roleId)) {
      setSelectedRoleIds(selectedRoleIds.filter((id) => id !== roleId));
    } else {
      setSelectedRoleIds([...selectedRoleIds, roleId]);
    }
    setFieldErrors((old) => ({ ...old, roles: '' }));
  };

  useEffect(() => {
    if (accountType !== 'EMPLOYEE' || !rolesList.length) return;
    const teacherRole = rolesList.find((role) => role.name === 'ROLE_TEACHER');
    if (teacherRole) {
      setSelectedRoleIds((current) => current.includes(teacherRole.id) ? current : [...current, teacherRole.id]);
    }
  }, [accountType, rolesList]);

  const validate = () => ({
    ...(!username.trim() && { username: 'Username is required.' }),
    ...(!isEditMode && !selectedEntity && { entity: 'Select the employee or student linked to this account.' }),
    ...(selectedRoleIds.length === 0 && { roles: 'Select at least one role.' }),
    ...(!isEditMode && !password && { password: 'Password is required.' }),
    ...(!isEditMode && password !== confirmPassword && { confirmPassword: 'Passwords do not match.' }),
  });

  // Payload Validation & Submission Processing
  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;
    if (!(await confirmSave({ title: isEditMode ? 'Confirm account changes' : 'Confirm user account', message: isEditMode ? 'Save these account and role settings?' : 'Create this user account with the selected roles?' }))) return;

    // 2. Map Entity Payloads dynamically for Spring Boot Acceptance
    const formattedRoles = selectedRoleIds.map((id) => ({ id }));
    
    const userPayload = {
      username: username.trim(),
      isActive: isActive,
      roles: formattedRoles,
      employee: accountType === 'EMPLOYEE' ? { id: selectedEntity.id } : null,
      student: accountType === 'STUDENT' ? { id: selectedEntity.id } : null,
    };

    setSubmitting(true);
    try {
      if (isEditMode) {
        userPayload.id = user.id;
        // In Edit Mode, pass back existing structures to bypass backend mutation constraints
        userPayload.password = user.password; 
        await UserService.update(user.id, userPayload);
      } else {
        userPayload.password = password; // Transmitted plain-text; ready for backend BCrypt integration
        await UserService.create(userPayload);
      }
      if (onSaveSuccess) onSaveSuccess();
      onClose();
      showSaveSuccess(isEditMode ? 'User account updated successfully.' : 'User account created successfully.');
    } catch (err) {
      setFormError(err.response?.data || err.message || 'An error occurred during transaction routing.');
    } finally {
      setSubmitting(false);
    }
  };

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
        },
      }}
    >
      {/* FORM CORE WRAPPER */}
      <Box component="form" onSubmit={handleSubmit} noValidate sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        
        {/* HEADER BLOCK */}
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 3, py: 2, borderBottom: '1px solid #edf2f7' }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'primary.main' }}>
            {isEditMode ? 'Modify Security Parameters' : 'Provision User Account'}
          </Typography>
          <IconButton onClick={onClose} size="small" sx={{ color: 'text.secondary' }}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </Box>

        {/* SCROLLABLE FORM BODY WORKSPACE */}
        <Box sx={{ flex: 1, overflowY: 'auto', p: 3, display: 'flex', flexDirection: 'column', gap: 3.5 }}>
          {formError && <Alert severity="error" sx={{ borderRadius: '8px', fontWeight: 500 }}>{formError}</Alert>}
          <FormValidationSummary errors={fieldErrors} />

          {/* Core Step 1: Base Identity Routing Fork */}
          <FormControl component="fieldset" disabled={isEditMode}>
            <FormLabel component="legend" sx={{ fontWeight: 700, fontSize: '0.85rem', color: 'text.secondary', mb: 1 }}>
              Account Classification Profile Type
            </FormLabel>
            <RadioGroup 
              row 
              value={accountType} 
              onChange={(e) => setAccountType(e.target.value)}
            >
              <FormControlLabel value="EMPLOYEE" control={<Radio size="small" />} label={<Typography variant="body2" sx={{ fontWeight: 600 }}>Employee Profile</Typography>} />
              <FormControlLabel value="STUDENT" control={<Radio size="small" />} label={<Typography variant="body2" sx={{ fontWeight: 600 }}>Student Registry</Typography>} />
            </RadioGroup>
          </FormControl>

          {/* Core Step 2: Unlinked Entity Resolver Dropdown */}
          {isEditMode ? (
            <TextField
              label={accountType === 'EMPLOYEE' ? "Bound Employee Domain" : "Bound Student Domain"}
              variant="outlined"
              size="small"
              disabled
              value={selectedEntity ? `${selectedEntity.fullName} (${accountType === 'EMPLOYEE' ? selectedEntity.empNo : selectedEntity.admissionNo})` : '—'}
              fullWidth
            />
          ) : (
            <Autocomplete
              size="small"
              options={unlinkedOptions}
              loading={loadingEntities}
              value={selectedEntity}
              onChange={(event, newValue) => { setSelectedEntity(newValue); setFieldErrors((old) => ({ ...old, entity: '' })); }}
              getOptionLabel={(option) => 
                accountType === 'EMPLOYEE' 
                  ? `[${option.empNo}] ${option.title ? option.title + '. ' : ''}${option.fullName}`
                  : `[${option.admissionNo}] ${option.fullName}`
              }
              renderInput={(params) => (
                <TextField
                  {...params}
                  label={accountType === 'EMPLOYEE' ? "Select Unlinked Staff Member" : "Select Unlinked Student Profile"}
                  required
                  variant="outlined"
                  placeholder="Type to run real-time index lookup..."
                  onBlur={() => setFieldErrors((old) => ({ ...old, entity: validate().entity || '' }))}
                  error={Boolean(fieldErrors.entity)}
                  helperText={fieldErrors.entity}
                />
              )}
            />
          )}

          <Divider />

          {/* Core Step 3: Login Credentials Configuration Workspace */}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
              <PersonAddOutlinedIcon color="primary" sx={{ fontSize: 18 }} />
              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'primary.main' }}>
                Identity Access Handles
              </Typography>
            </Box>

            <TextField
              label="Username Address"
              required
              variant="outlined"
              size="small"
              fullWidth
              disabled={isEditMode} // Frozen logic for predictable operational data security
              value={username}
              onChange={(e) => { setUsername(e.target.value); setFieldErrors((old) => ({ ...old, username: '' })); }}
              onBlur={() => setFieldErrors((old) => ({ ...old, username: validate().username || '' }))}
              error={Boolean(fieldErrors.username)}
              helperText={fieldErrors.username}
            />

            {/* Completely omit private security entry nodes when being handled by the Principal */}
            {!isEditMode && (
              <>
                <TextField
                  label="Password Sequence"
                  required
                  type="password"
                  variant="outlined"
                  size="small"
                  fullWidth
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setFieldErrors((old) => ({ ...old, password: '', confirmPassword: '' })); }}
                  onBlur={() => setFieldErrors((old) => ({ ...old, password: validate().password || '' }))}
                  error={Boolean(fieldErrors.password)}
                  helperText={fieldErrors.password}
                />
                <TextField
                  label="Retype Password Pass"
                  required
                  type="password"
                  variant="outlined"
                  size="small"
                  fullWidth
                  value={confirmPassword}
                  onChange={(e) => { setConfirmPassword(e.target.value); setFieldErrors((old) => ({ ...old, confirmPassword: '' })); }}
                  onBlur={() => setFieldErrors((old) => ({ ...old, confirmPassword: validate().confirmPassword || '' }))}
                  error={Boolean(fieldErrors.confirmPassword)}
                  helperText={fieldErrors.confirmPassword}
                />
              </>
            )}
          </Box>

          <Divider />

          {/* Core Step 4: Access Clearances (Roles Selection Matrix) */}
          <Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
              <SecurityOutlinedIcon color="primary" sx={{ fontSize: 18 }} />
              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: 'primary.main' }}>
                Privilege Scopes Authorization
              </Typography>
            </Box>

            {accountType === 'STUDENT' ? (
              <Box sx={{ bgcolor: '#f1f5f9', p: 2, borderRadius: '8px', border: '1px dashed #cbd5e1' }}>
                <Typography variant="caption" color="text.secondary" display="block" sx={{ fontWeight: 500 }}>
                  Enforced Security Logic System State:
                </Typography>
                <Typography variant="body2" sx={{ fontWeight: 700, color: '#475569', mt: 0.5 }}>
                  Student entries are securely isolated to the structural domain: <span style={{ color: '#0288d1' }}>ROLE_STUDENT</span>.
                </Typography>
              </Box>
            ) : (
              <FormControl component="fieldset" variant="standard" error={Boolean(fieldErrors.roles)}>
                <FormGroup>
                  {rolesList
                    .filter((r) => r.name !== 'ROLE_STUDENT') // Enforce absolute segregation barrier
                    .map((role) => (
                      <FormControlLabel
                        key={role.id}
                        control={
                          <Checkbox
                            size="small"
                            checked={selectedRoleIds.includes(role.id)}
                            onChange={() => handleRoleCheckboxChange(role.id)}
                            disabled={role.name === 'ROLE_TEACHER'}
                          />
                        }
                        label={
                          <Typography variant="body2" sx={{ fontWeight: 600 }}>
                            {role.name.replace('ROLE_', '')}
                          </Typography>
                        }
                      />
                    ))}
                </FormGroup>
                {fieldErrors.roles && <Typography variant="caption" color="error" sx={{ mt: 0.5 }}>{fieldErrors.roles}</Typography>}
              </FormControl>
            )}
          </Box>

          {/* Core Step 5: System Seat Active Lifecycle Control */}
          {isEditMode && (
            <>
              <Divider />
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', bgcolor: '#f8fafc', p: 2, borderRadius: '12px' }}>
                <Box>
                  <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.primary' }}>
                    Operational Status Toggle
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Flip to instantly kill or grant full token authentication clearance.
                  </Typography>
                </Box>
                <Switch
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  color="success"
                />
              </Box>
            </>
          )}
        </Box>

        {/* FIXED ACTION STICKY FORM FOOTER */}
        <Box
          sx={{
            p: 2.5,
            borderTop: '1px solid #edf2f7',
            display: 'flex',
            gap: 2,
            bgcolor: 'white',
          }}
        >
          <Button
            variant="outlined"
            color="inherit"
            fullWidth
            onClick={onClose}
            disabled={submitting}
            sx={{ borderRadius: '10px', textTransform: 'none', fontWeight: 600, py: 1.2 }}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            color="primary"
            fullWidth
            disabled={submitting}
            startIcon={<SaveOutlinedIcon />}
            sx={{
              bgcolor: 'primary.main',
              color: 'white',
              borderRadius: '10px',
              textTransform: 'none',
              fontWeight: 600,
              py: 1.2,
              boxShadow: 'none',
              '&:hover': { bgcolor: '#1a202c', boxShadow: 'none' },
            }}
          >
            {submitting ? 'Routing...' : isEditMode ? 'Commit Changes' : 'Provision Seat'}
          </Button>
        </Box>
      </Box>
    </Drawer>
  );
}

export default UserForm;
