import { useState } from 'react';
import { Container, Row, Col, Navbar, Nav, Button, Alert, Spinner, Offcanvas } from 'react-bootstrap';
import { useAuth } from '../context/AuthContext';
import Sidebar from '../components/Sidebar';
import QueryEditor from '../components/QueryEditor';
import ResultsTable from '../components/ResultsTable';
import { FaBars, FaPlus, FaDatabase } from 'react-icons/fa';

import { useQueryRunner } from '../hooks/useQueryRunner';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const [activeConnection, setActiveConnection] = useState(null);
  const [showSidebar, setShowSidebar] = useState(false);

  const {
    sql,
    setSql,
    results,
    meta,
    loading,
    error,
    runQuery,
    updateCell,
    resetState
  } = useQueryRunner(activeConnection);

  const handleConnectionSelect = (connection) => {
    setActiveConnection(connection);
    resetState();
    setShowSidebar(false); // Close sidebar on mobile selection
  };

  const handleRunQuery = runQuery;
  const handleUpdateCell = updateCell;

  return (
    <div className="d-flex flex-column vh-100">
      <Navbar variant="dark" expand="lg" className="flex-shrink-0 bg-dark-custom border-bottom border-custom">
        <Container fluid>
          <div className="d-flex align-items-center">
            <Button
              variant="outline-light"
              className="d-md-none me-2"
              onClick={() => setShowSidebar(true)}
              aria-label="Toggle sidebar"
            >
              <FaBars />
            </Button>
            <Navbar.Brand href="#" className="d-flex align-items-center">
              <FaDatabase className="text-primary me-2" />
              MySQL Access
            </Navbar.Brand>
          </div>
          <Nav className="ms-auto">
            <Navbar.Text className="me-3 d-none d-sm-inline">
              Signed in as: <a href="#login">{user?.username}</a>
            </Navbar.Text>
            <Button variant="outline-light" size="sm" onClick={logout}>Logout</Button>
          </Nav>
        </Container>
      </Navbar>

      <div className="flex-grow-1 d-flex overflow-hidden">
        <div className="d-none d-md-flex flex-column bg-dark-custom border-end border-custom" style={{ width: '280px' }}>
          <div className="p-3 h-100 overflow-hidden">
            <Sidebar onSelect={handleConnectionSelect} activeId={activeConnection?.id} />
          </div>
        </div>

        <Offcanvas show={showSidebar} onHide={() => setShowSidebar(false)} className="bg-dark-custom text-white">
          <Offcanvas.Header closeButton closeVariant="white">
            <Offcanvas.Title>Connections</Offcanvas.Title>
          </Offcanvas.Header>
          <Offcanvas.Body>
            <Sidebar onSelect={handleConnectionSelect} activeId={activeConnection?.id} />
          </Offcanvas.Body>
        </Offcanvas>

        <div className="flex-grow-1 d-flex flex-column overflow-hidden bg-darker">
          {!activeConnection ? (
            <div className="d-flex flex-column align-items-center justify-content-center h-100 text-center p-4">
              <div
                className="rounded-circle d-flex align-items-center justify-content-center mb-4"
                style={{ width: '80px', height: '80px', backgroundColor: 'rgba(59, 130, 246, 0.1)' }}
              >
                <FaBars size={32} style={{ color: '#3b82f6' }} />
              </div>
              <h2 className="text-white fw-bold mb-3">Welcome, {user?.username}</h2>
              <p className="text-secondary-custom mb-4" style={{ maxWidth: '420px' }}>
                Select a connection from the sidebar to start querying, or create a new database connection to get started.
              </p>
              <div className="d-flex d-md-none gap-3">
                <Button variant="primary" className="btn-primary-custom" onClick={() => setShowSidebar(true)}>
                  <FaPlus className="me-2" /> New Connection
                </Button>
                <Button variant="outline-light" disabled>
                  Settings
                </Button>
              </div>
            </div>
          ) : (
            <div className="d-flex flex-column h-100 p-2 p-md-4">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <h5 className="m-0 text-truncate me-2 text-white">Querying: {activeConnection.name}</h5>
                <Button variant="success" size="sm" onClick={handleRunQuery} disabled={loading} className="text-nowrap">
                  {loading ? <Spinner animation="border" size="sm" /> : 'Run'}
                </Button>
              </div>
              {error && <Alert variant="danger" className="py-2 small">{error}</Alert>}

              {/* Editor Container */}
              <div className="mb-3 border-custom rounded overflow-hidden" style={{ height: '30vh', minHeight: '200px' }}>
                <QueryEditor value={sql} onChange={setSql} onRun={handleRunQuery} />
              </div>

              {/* Results Container */}
              <div className="flex-grow-1 border-custom rounded overflow-hidden bg-dark-custom d-flex flex-column">
                <ResultsTable results={results} meta={meta} onUpdateCell={handleUpdateCell} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
