import { useState } from 'react';
import { Container, Form, Button, Alert, Card } from 'react-bootstrap';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { FaDatabase } from 'react-icons/fa';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const success = await login(username, password);
    setLoading(false);
    if (success) {
      navigate('/');
    } else {
      setError('Invalid username or password.');
    }
  };

  return (
    <div className="login-background">
      <Container className="d-flex align-items-center justify-content-center">
        <Card style={{ width: '100%', maxWidth: '400px' }} className="login-card p-4">
          <Card.Body>
            <div className="text-center mb-4">
              <div className="login-icon-container">
                <FaDatabase size={28} className="text-primary" />
              </div>
              <h2 className="mb-2 fw-bold text-white">Welcome Back</h2>
              <p className="text-secondary-custom">Sign in to manage your databases</p>
            </div>

            {error && <Alert variant="danger" className="text-center py-2">{error}</Alert>}

            <Form onSubmit={handleSubmit}>
              <Form.Group controlId="username" className="mb-3">
                <Form.Label className="text-secondary-custom small">USERNAME</Form.Label>
                <Form.Control
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username"
                  className="py-2"
                />
              </Form.Group>
              <Form.Group controlId="password" className="mb-4">
                <Form.Label className="text-secondary-custom small">PASSWORD</Form.Label>
                <Form.Control
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="py-2"
                />
              </Form.Group>
              <Button className="w-100 btn-primary-custom py-2" type="submit" disabled={loading}>
                {loading ? 'Signing In...' : 'Sign In'}
              </Button>
            </Form>
          </Card.Body>
          <div className="text-center mt-3">
            <small className="text-secondary-custom">MySQL Access v1.0.0</small>
          </div>
        </Card>
      </Container>
    </div>
  );
};

export default Login;
