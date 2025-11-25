import React from 'react';
import { Dialog, DialogTitle, DialogContent, DialogActions, Button } from '@mui/material';

const ConfirmWindow = ({ open, title, content, onCancel, onConfirm }) => {
  return (
    <Dialog open={open} onClose={onCancel}>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>{content}</DialogContent>
      <DialogActions>
        <Button onClick={onCancel} color="primary">Annuler</Button>
        <Button onClick={onConfirm} color="error">Confirmer</Button>
      </DialogActions>
    </Dialog>
  );
};

export default ConfirmWindow;
