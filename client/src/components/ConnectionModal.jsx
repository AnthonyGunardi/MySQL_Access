import { useState, useEffect } from 'react';
import { Modal, Button, Form, Alert } from 'react-bootstrap';
import api from '../services/api';

const ConnectionModal = ({ show, onHide, onSave, connectionToEdit }) => {
  const [formData, setFormData] = useState({
    name: '',
    host: '',
    port: 3306,
    db_user: '',
    db_pass: '',
    initial_db: ''
  });
  const [error, setError] = useState('');

  useEffect(() => {
    if (connectionToEdit) {
      setFormData({
        name: connectionToEdit.name,
        host: connectionToEdit.host,
        port: connectionToEdit.port,
        db_user: connectionToEdit.db_user,
        db_pass: '', // Password not sent back for security
        initial_db: connectionToEdit.initial_db || ''
      });
    } else {
      setFormData({ name: '', host: '', port: 3306, db_user: '', db_pass: '', initial_db: '' });
    }
    setError('');
  }, [connectionToEdit, show]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      let response;
      if (connectionToEdit) {
        response = await api.put(`/connections/${connectionToEdit.id}`, formData);
      } else {
        response = await api.post('/connections', formData);
      }
      onSave(response.data.connection);
      onHide();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save connection');
    }
  };

  return (
    <Modal show={show} onHide={onHide}>
      <Modal.Header closeButton>
        <Modal.Title>{connectionToEdit ? 'Edit Connection' : 'New Connection'}</Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSubmit}>
        <Modal.Body>
          {error && <Alert variant="danger">{error}</Alert>}
          <Form.Group className="mb-3" controlId="formConnectionName">
            <Form.Label>Connection Name</Form.Label>
            <Form.Control name="name" value={formData.name} onChange={handleChange} required placeholder="e.g. Production DB" />
          </Form.Group>
          <div className="d-flex gap-2">
            <Form.Group className="mb-3 flex-grow-1" controlId="formHost">
              <Form.Label>Host</Form.Label>
              <Form.Control name="host" value={formData.host} onChange={handleChange} required placeholder="127.0.0.1" />
            </Form.Group>
            <Form.Group className="mb-3" style={{ width: '100px' }} controlId="formPort">
              <Form.Label>Port</Form.Label>
              <Form.Control name="port" type="number" value={formData.port} onChange={handleChange} required />
            </Form.Group>
          </div>
          <Form.Group className="mb-3" controlId="formUsername">
            <Form.Label>Username</Form.Label>
            <Form.Control name="db_user" value={formData.db_user} onChange={handleChange} required />
          </Form.Group>
          <Form.Group className="mb-3" controlId="formPassword">
            <Form.Label>Password</Form.Label>
            <Form.Control name="db_pass" type="password" value={formData.db_pass} onChange={handleChange} placeholder={connectionToEdit ? '(Unchanged)' : ''} required={!connectionToEdit} />
          </Form.Group>
          <Form.Group className="mb-3" controlId="formInitialDb">
            <Form.Label>Initial Database (Optional)</Form.Label>
            <Form.Control name="initial_db" value={formData.initial_db} onChange={handleChange} />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={onHide}>Cancel</Button>
          <Button variant="primary" type="submit">Save</Button>
        </Modal.Footer>
      </Form>
    </Modal>
  );
};

export default ConnectionModal;
