import React from "react";
import { useNavigate } from "react-router-dom";
import { useCabinet } from "../CabinetContext";
import api from "../api";
import {
  AppBar,
  Toolbar,
  Button,
  IconButton,
  Menu,
  MenuItem,
  Box,
} from "@mui/material";
import {
  Menu as MenuIcon,
  AccountCircle,
  Home,
  Info,
  ContactMail,
  History,
} from "@mui/icons-material";

const MUINavbar = () => {
  const [anchorEl, setAnchorEl] = React.useState(null);
  const [mobileNavAnchor, setMobileNavAnchor] = React.useState(null);
  const navigate = useNavigate();
  const { onPatientsClick, onAppointmentsClick } = useCabinet();
  let canViewPatientHistory = false;
  try {
    canViewPatientHistory = ["admin", "staff"].includes(JSON.parse(localStorage.getItem("authUser") || "null")?.role);
  } catch (_error) {
    localStorage.removeItem("authUser");
  }

  const handleMenu = (event) => setAnchorEl(event.currentTarget);
  const handleMobileNavMenu = (event) => setMobileNavAnchor(event.currentTarget);
  const handleMobileNavClose = () => setMobileNavAnchor(null);
  const handleLogout = async () => {
    try { await api.post("/auth/logout"); } catch (_error) { /* Clear the local session even when offline. */ }
    localStorage.removeItem("authToken");
    localStorage.removeItem("authUser");
    navigate("/");
  };
  const handleClose = () => setAnchorEl(null);

  const goPatients = () => {
    handleMobileNavClose();
    if (typeof onPatientsClick === "function") onPatientsClick();
  };

  const goAppointments = () => {
    handleMobileNavClose();
    if (typeof onAppointmentsClick === "function") onAppointmentsClick();
  };

  const goPatientHistory = () => {
    handleMobileNavClose();
    navigate("/history");
  };

  const goHome = () => {
    handleMobileNavClose();
    try {
      const user = JSON.parse(localStorage.getItem("authUser") || "null");
      if (user?.role === "admin") return navigate("/home1");
      if (user?.role === "staff") return navigate("/home2");
    } catch (_error) {
      localStorage.removeItem("authUser");
    }
    navigate("/");
  };

  return (
    <AppBar position="static" sx={{ background: "#ffffff", boxShadow: "none", minHeight: 80 }}>
      <Toolbar sx={{ minHeight: 120 }}>
        <Box sx={{ flexGrow: 1, display: "flex", alignItems: "center" }}>
          <img
            src={process.env.PUBLIC_URL + "/logo-header.svg"}
            alt="Doctor Sy — Cabinet médical"
            style={{ height: 56, width: 235, maxWidth: "42vw", objectFit: "contain" }}
          />
        </Box>
        <Box sx={{ display: { xs: "flex", md: "none" } }}>
          <IconButton size="large" edge="start" color="inherit" aria-label="menu" onClick={handleMobileNavMenu}>
            <MenuIcon />
          </IconButton>
          <Menu
            anchorEl={mobileNavAnchor}
            open={Boolean(mobileNavAnchor)}
            onClose={handleMobileNavClose}
            anchorOrigin={{ vertical: "top", horizontal: "left" }}
            transformOrigin={{ vertical: "top", horizontal: "left" }}
          >
            <MenuItem onClick={goHome} sx={{ color: "#147d78" }}>
              <Home sx={{ mr: 1, color: "#147d78" }} /> Dashboard
            </MenuItem>
            <MenuItem onClick={goPatients} sx={{ color: "#147d78" }}>
              <Info sx={{ mr: 1, color: "#147d78" }} /> Patients
            </MenuItem>
            <MenuItem onClick={goAppointments} sx={{ color: "#147d78" }}>
              <ContactMail sx={{ mr: 1, color: "#147d78" }} /> Appointments
            </MenuItem>
            {canViewPatientHistory && <MenuItem onClick={goPatientHistory} sx={{ color: "#147d78" }}>
              <History sx={{ mr: 1, color: "#147d78" }} /> Patient history
            </MenuItem>}
          </Menu>
        </Box>
        <Box sx={{ display: { xs: "none", md: "flex" } }}>
          <Button startIcon={<Home sx={{ color: "#147d78" }} />} sx={{ color: "#147d78" }} onClick={goHome}>
            Dashboard
          </Button>
          <Button startIcon={<Info sx={{ color: "#147d78" }} />} sx={{ color: "#147d78" }} onClick={goPatients}>
            Patients
          </Button>
          <Button
            startIcon={<ContactMail sx={{ color: "#147d78" }} />}
            sx={{ color: "#147d78", fontWeight: "black" }}
            onClick={goAppointments}
          >
            Appointments
          </Button>
          {canViewPatientHistory && <Button startIcon={<History sx={{ color: "#147d78" }} />} sx={{ color: "#147d78" }} onClick={goPatientHistory}>
            Patient history
          </Button>}
        </Box>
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
            anchorOrigin={{ vertical: "top", horizontal: "right" }}
            keepMounted
            transformOrigin={{ vertical: "top", horizontal: "right" }}
            open={Boolean(anchorEl)}
            onClose={handleClose}
          >
            <MenuItem onClick={handleLogout}>Logout</MenuItem>
          </Menu>
        </div>
      </Toolbar>
    </AppBar>
  );
};

export default MUINavbar;
