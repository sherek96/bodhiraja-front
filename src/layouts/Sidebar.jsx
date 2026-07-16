import React, { useEffect, useState } from 'react';
import Collapse from '@mui/material/Collapse';
import Drawer from '@mui/material/Drawer';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import ListItemIcon from '@mui/material/ListItemIcon';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';

import DashboardIcon from '@mui/icons-material/DashboardCustomizeOutlined';
import PeopleIcon from '@mui/icons-material/PeopleAltOutlined';
import SchoolIcon from '@mui/icons-material/SchoolOutlined';
import SupervisorAccountIcon from '@mui/icons-material/SupervisorAccountOutlined';
import AccountCircleIcon from '@mui/icons-material/AccountCircleOutlined';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonthOutlined';
import LibraryBooksOutlinedIcon from '@mui/icons-material/LibraryBooksOutlined';
import MeetingRoomOutlinedIcon from "@mui/icons-material/MeetingRoomOutlined";
import AutoStoriesOutlinedIcon from "@mui/icons-material/AutoStoriesOutlined";
import HowToRegOutlinedIcon from "@mui/icons-material/HowToRegOutlined";
import EventAvailableOutlinedIcon from "@mui/icons-material/EventAvailableOutlined";
import FactCheckOutlinedIcon from "@mui/icons-material/FactCheckOutlined";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import FolderOutlinedIcon from '@mui/icons-material/FolderOutlined';
import TrendingUpOutlinedIcon from '@mui/icons-material/TrendingUpOutlined';
import EventNoteOutlinedIcon from '@mui/icons-material/EventNoteOutlined';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import LocalLibraryOutlinedIcon from '@mui/icons-material/LocalLibraryOutlined';
import AutoStoriesRoundedIcon from '@mui/icons-material/AutoStoriesRounded';
import { useAuth } from '../context/AuthContext';
import { canAccess } from '../security/accessControl';

const drawerWidth = 240;

function Sidebar({ currentTab, setCurrentTab }) {
  const { user } = useAuth();
  const roles = user?.roles || [];
  const academicItems = [
    { text: 'Academic Years', icon: <CalendarMonthIcon /> },
    { text: 'Subjects', icon: <LibraryBooksOutlinedIcon /> },
    { text: 'Classrooms', icon: <MeetingRoomOutlinedIcon /> },
    { text: 'Classroom Subjects', icon: <AutoStoriesOutlinedIcon /> },
    { text: 'Promotions', icon: <TrendingUpOutlinedIcon /> },
  ].filter((item) => canAccess(roles, item.text));
  const isAcademicTab = academicItems.some((item) => item.text === currentTab);
  const [academicOpen, setAcademicOpen] = useState(isAcademicTab);

  useEffect(() => {
    if (isAcademicTab) setAcademicOpen(true);
  }, [isAcademicTab]);

  const menuItems = [
    { text: 'Dashboard', icon: <DashboardIcon /> },
    { text: 'Employees', icon: <PeopleIcon /> },
    { text: 'Students', icon: <SchoolIcon /> },
    { text: 'Guardians', icon: <SupervisorAccountIcon /> },
    { text: 'Users', icon: <AccountCircleIcon /> },
    { text: 'Enrollments', icon: <HowToRegOutlinedIcon/>},
    { text: 'Attendance', icon: <EventAvailableOutlinedIcon/>},
    { text: 'Exam Marks', icon: <FactCheckOutlinedIcon/>},
    { text: 'Report Cards', icon: <DescriptionOutlinedIcon/>},
    { text: 'Events', icon: <EventNoteOutlinedIcon/>},
    { text: 'Finance', icon: <AccountBalanceWalletOutlinedIcon/>},
    { text: 'Library', icon: <LocalLibraryOutlinedIcon/>},
  ].filter((item) => canAccess(roles, item.text));

  return (
    <Drawer
      variant="permanent"
      sx={{
        width: drawerWidth,
        flexShrink: 0,
        '& .MuiDrawer-paper': { 
          width: drawerWidth, 
          boxSizing: 'border-box',
          borderRight: '1px solid #dce7f8', 
          bgcolor: 'background.paper',
          px: 2, py: 3.5,
          overflowY: 'auto'
        },
      }}
    >
      <Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, px: 1.25, mb: 4.5 }}>
          <Box sx={{ width: 38, height: 38, borderRadius: '12px', bgcolor: 'primary.main', color: 'white', display: 'grid', placeItems: 'center', transform: 'rotate(-8deg)' }}>
            <AutoStoriesRoundedIcon sx={{ transform: 'rotate(8deg)' }} />
          </Box>
          <Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 850, lineHeight: 1.05 }}>
              Bodhiraja
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700 }}>
              PIRIVENA
            </Typography>
          </Box>
        </Box>

        <List sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
          {menuItems.filter((item) => ['Dashboard', 'Employees', 'Students', 'Guardians', 'Users'].includes(item.text)).map((item) => <NavigationItem key={item.text} item={item} currentTab={currentTab} setCurrentTab={setCurrentTab} />)}

          {academicItems.length > 0 && <ListItem disablePadding>
            <ListItemButton
              onClick={() => setAcademicOpen((open) => !open)}
              sx={{
                borderRadius: '12px',
                color: isAcademicTab ? 'primary.main' : 'text.secondary',
                px: 2,
                '&:hover': { bgcolor: 'rgba(18,103,232,0.05)' },
              }}
            >
              <ListItemIcon sx={{ color: isAcademicTab ? 'primary.main' : 'text.secondary', minWidth: 40 }}>
                <FolderOutlinedIcon />
              </ListItemIcon>
              <ListItemText primary={<Typography sx={{ fontSize: '14px', fontWeight: isAcademicTab ? 600 : 500 }}>Academic</Typography>} />
              {academicOpen ? <ExpandLessIcon fontSize="small" /> : <ExpandMoreIcon fontSize="small" />}
            </ListItemButton>
          </ListItem>}

          <Collapse in={academicOpen} timeout="auto" unmountOnExit>
            <List disablePadding sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, mt: 0.5 }}>
              {academicItems.map((item) => <NavigationItem key={item.text} item={item} currentTab={currentTab} setCurrentTab={setCurrentTab} nested />)}
            </List>
          </Collapse>

          {menuItems.filter((item) => !['Dashboard', 'Employees', 'Students', 'Guardians', 'Users'].includes(item.text)).map((item) => <NavigationItem key={item.text} item={item} currentTab={currentTab} setCurrentTab={setCurrentTab} />)}
        </List>
      </Box>
    </Drawer>
  );
}

function NavigationItem({ item, currentTab, setCurrentTab, nested = false }) {
  const isActive = item.text === currentTab;

  return (
    <ListItem disablePadding>
      <ListItemButton
        onClick={() => setCurrentTab(item.text)}
        sx={{
          borderRadius: '12px',
          bgcolor: isActive ? 'rgba(18, 103, 232, 0.10)' : 'transparent',
          color: isActive ? 'primary.main' : 'text.secondary',
          pl: nested ? 4 : 2,
          pr: 2,
          '&:hover': { bgcolor: isActive ? 'rgba(18, 103, 232, 0.15)' : 'rgba(18,103,232,0.05)' },
        }}
      >
        <ListItemIcon sx={{ color: isActive ? 'primary.main' : 'text.secondary', minWidth: 40 }}>
          {item.icon}
        </ListItemIcon>
        <ListItemText primary={<Typography sx={{ fontSize: '14px', fontWeight: isActive ? 600 : 500 }}>{item.text}</Typography>} />
      </ListItemButton>
    </ListItem>
  );
}

export default Sidebar;
