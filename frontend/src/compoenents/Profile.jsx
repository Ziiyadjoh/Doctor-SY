import React, { useState, useEffect } from "react";
import { Box, Tabs, Tab, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper } from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import IconButton from "@mui/material/IconButton";
import { useNavigate, useParams } from "react-router-dom";
import ConsultationPage from "./ConsultationPage";
import axios from "axios";

const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || "http://localhost:5000/api";

const Profile = () => {
  const [tabIndex, setTabIndex] = useState(0);
  const [payments, setPayments] = useState([]);
  const navigate = useNavigate();
  const { id: patientId } = useParams();

  const handleChange = (event, newValue) => setTabIndex(newValue);

  // Fetch payments only when Versements tab is selected
  useEffect(() => {
    if (tabIndex === 1 && patientId) {
      const fetchPayments = async () => {
        try {
          const res = await axios.get(`${API_BASE_URL}/payments/patient/${patientId}`);
          setPayments(res.data);
        } catch (err) {
          console.error("Error fetching payments:", err);
        }
      };
      fetchPayments();
    }
  }, [tabIndex, patientId]);

  return (
    <Box className="p-6 space-y-6">
      {/* Back button and Title */}
      <Box className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <Box className="flex items-center gap-2">
          <IconButton onClick={() => navigate(-1)}>
            <ArrowBackIcon />
          </IconButton>
          <Typography variant="h3" className="text-[#735a44] font-bold">
            Patient Profile
          </Typography>
        </Box>
      </Box>

      {/* Tabs */}
      <Tabs
        value={tabIndex}
        onChange={handleChange}
        textColor="primary"
        indicatorColor="primary"
      >
        <Tab label="Historique" />
        <Tab label="Versements" />
      </Tabs>

      <Box className="mt-4">
        {/* Historique */}
        {tabIndex === 0 && (
          <Box>
            <ConsultationPage patientId={patientId} />
          </Box>
        )}

        {/* Versements */}
        {tabIndex === 1 && (
          <Box>
            <Typography variant="h5" className="mb-4 text-[#735a44] font-bold">
              Versements
            </Typography>

            <TableContainer component={Paper}>
              <Table>
                <TableHead className="bg-[#735a44] text-white">
                  <TableRow>
                    <TableCell>Date</TableCell>
                    <TableCell>Montant</TableCell>
                    <TableCell>Notes</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {payments.length > 0 ? payments.map((payment) => (
                    <TableRow key={payment.payment_id}>
                      <TableCell>{new Date(payment.payment_date).toLocaleDateString()}</TableCell>
                      <TableCell>{payment.amount} DA</TableCell>
                      <TableCell>{payment.notes}</TableCell>
                    </TableRow>
                  )) : (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center py-4">
                        No payments recorded.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        )}
      </Box>
    </Box>
  );
};

export default Profile;
