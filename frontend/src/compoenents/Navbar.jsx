import React from 'react';
import { useNavigate } from 'react-router-dom';

import {
  AppBar,
  Toolbar,
  Button,
  IconButton,
  Menu,
  MenuItem,
  Box,
  
} from '@mui/material';
import {
  Menu as MenuIcon,
  AccountCircle,
  Home,
  Info,
  ContactMail
} from '@mui/icons-material';

const MUINavbar = ({ onPatientsClick }) => {
  const [anchorEl, setAnchorEl] = React.useState(null);
  const [mobileNavAnchor, setMobileNavAnchor] = React.useState(null);
  const navigate = useNavigate();

  const handleMenu = (event) => {
    setAnchorEl(event.currentTarget);
  };
  const handleMobileNavMenu = (event) => {
    setMobileNavAnchor(event.currentTarget);
  };
  const handleMobileNavClose = () => {
    setMobileNavAnchor(null);
  };
    const handleLogout = () => {
    navigate('/')  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  return (
    <AppBar position="static" sx={{ background: '#a88e77cc', boxShadow: 'none', minHeight: 80 }}>
      <Toolbar sx={{ minHeight: 120 }}>
        <Box sx={{ flexGrow: 1, display: 'flex', alignItems: 'center' }}>   
      <img src={process.env.PUBLIC_URL + "/logo2.png"} alt="Logo" style={{ height: 60, width: 200, objectFit: "contain" }} />
        </Box>
        {/* Mobile Navigation */}
        <Box sx={{ display: { xs: 'flex', md: 'none' } }}>
          <IconButton
            size="large"
            edge="start"
            color="inherit"
            aria-label="menu"
            onClick={handleMobileNavMenu}
          >
            <MenuIcon />
          </IconButton>
          <Menu
            anchorEl={mobileNavAnchor}
            open={Boolean(mobileNavAnchor)}
            onClose={handleMobileNavClose}
            anchorOrigin={{ vertical: 'top', horizontal: 'left' }}
            transformOrigin={{ vertical: 'top', horizontal: 'left' }}
          >
           <MenuItem 
  onClick={() => { 
    handleMobileNavClose(); 
    if (typeof window.onPatientsClick === 'function') window.onPatientsClick(); 
  }}
  sx={{ color: '#735a44' }} // brown color
>
  <Home sx={{ mr: 1, color: '#735a44' }} /> Dashboard
</MenuItem>

<MenuItem 
  onClick={() => { 
    handleMobileNavClose(); 
    if (typeof window.onPatientsClick === 'function') window.onPatientsClick(); 
  }}
  sx={{ color: '#735a44' }}
>
  <Info sx={{ mr: 1, color: '#735a44' }} /> Patients
</MenuItem>

<MenuItem 
  onClick={() => { 
    handleMobileNavClose(); 
    if (typeof window.onAppointmentsClick === 'function') window.onAppointmentsClick(); 
  }}
  sx={{ color: '#735a44' }}
>
  <ContactMail sx={{ mr: 1, color: '#735a44' }} /> Appointments
</MenuItem>

          </Menu>
        </Box>
        {/* Desktop Navigation */}
        <Box sx={{ display: { xs: 'none', md: 'flex' } }}>
  <Button
    startIcon={<Home sx={{ color: '#735a44' }} />}
    sx={{ color: '#735a44' }}
  >
    Dashboard
  </Button>

  <Button
    startIcon={<Info sx={{ color: '#735a44' }} />}
    sx={{ color: '#735a44' }}
    onClick={() => window.onPatientsClick && window.onPatientsClick()}
  >
    Patients
  </Button>

  <Button
    startIcon={<ContactMail sx={{ color: '#735a44' }} />}
    sx={{ color: '#735a44', fontWeight: 'black' }}
    onClick={() => { if (typeof window.onAppointmentsClick === 'function') window.onAppointmentsClick(); }}
  >
    Appointments
  </Button>
</Box>


        {/* Profile Menu */}
        <div>
          <IconButton
            size="large"
            aria-label="account of current user"
            aria-controls="menu-appbar"
            aria-haspopup="true"
            onClick={handleMenu}
            color="inherit"
          >
            <AccountCircle />
          </IconButton>
          <Menu
            id="menu-appbar"
            anchorEl={anchorEl}
            anchorOrigin={{
              vertical: 'top',
              horizontal: 'right',
            }}
            keepMounted
            transformOrigin={{
              vertical: 'top',
              horizontal: 'right',
            }}
            open={Boolean(anchorEl)}
            onClose={handleClose}
          >
            <MenuItem onClick={handleClose}>Profile</MenuItem>
            <MenuItem onClick={handleClose}>Settings</MenuItem>
            <MenuItem onClick={handleLogout}>Logout</MenuItem>
          </Menu>
        </div>
      </Toolbar>
    </AppBar>
  );
};

export default MUINavbar;