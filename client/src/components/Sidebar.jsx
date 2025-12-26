import { useState, useEffect } from 'react';
import { ListGroup, Button, Spinner, Dropdown } from 'react-bootstrap';
import { FaPlus, FaDatabase, FaEdit, FaTrash, FaTable, FaEllipsisV } from 'react-icons/fa';
import api from '../services/api';
import ConnectionModal from './ConnectionModal';
import TableStructureModal from './TableStructureModal';

const Sidebar = ({ onSelect, activeId }) => {
  const [connections, setConnections] = useState([]);
  const [tables, setTables] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingTables, setLoadingTables] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingConnection, setEditingConnection] = useState(null);

  // Structure Modal State
  const [showStructure, setShowStructure] = useState(false);
  const [structureData, setStructureData] = useState([]);
  const [selectedTable, setSelectedTable] = useState('');

  useEffect(() => {
    fetchConnections();
  }, []);

  useEffect(() => {
    if (activeId) {
      fetchTables(activeId);
    } else {
      setTables([]);
    }
  }, [activeId]);

  const fetchConnections = async () => {
    try {
      const response = await api.get('/connections');
      setConnections(response.data.connections);
    } catch (error) {
      console.error('Failed to fetch connections', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchTables = async (connectionId) => {
    setLoadingTables(true);
    try {
      const response = await api.get(`/query/tables?connectionId=${connectionId}`);
      setTables(response.data.tables);
    } catch (error) {
      console.error('Failed to fetch tables', error);
      setTables([]);
    } finally {
      setLoadingTables(false);
    }
  };

  const handleSave = (connection) => {
    if (editingConnection) {
      setConnections(prev => prev.map(c => c.id === connection.id ? connection : c));
    } else {
      setConnections(prev => [...prev, connection]);
    }
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this connection?')) return;
    try {
      await api.delete(`/connections/${id}`);
      setConnections(prev => prev.filter(c => c.id !== id));
      if (activeId === id) onSelect(null);
    } catch (error) {
      console.error('Failed to delete connection', error);
    }
  };

  const handleEdit = (connection, e) => {
    e.stopPropagation();
    setEditingConnection(connection);
    setShowModal(true);
  };

  const handleAddNew = () => {
    setEditingConnection(null);
    setShowModal(true);
  };

  const handleCloseModal = () => setShowModal(false);
  const handleCloseStructure = () => setShowStructure(false);

  // Context Menu Actions
  const handleViewStructure = async (tableName) => {
    try {
      const response = await api.get(`/query/structure?connectionId=${activeId}&tableName=${tableName}`);
      setStructureData(response.data.structure);
      setSelectedTable(tableName);
      setShowStructure(true);
    } catch (error) {
      console.error('Failed to fetch structure', error);
      alert('Failed to fetch table structure');
    }
  };

  const handleTruncate = async (tableName) => {
    if (!window.confirm(`Are you sure you want to TRUNCATE table '${tableName}'? This will delete all data!`)) return;
    try {
      await api.post('/query/truncate', { connectionId: activeId, tableName });
      alert(`Table '${tableName}' truncated successfully.`);
    } catch (error) {
      console.error('Failed to truncate table', error);
      alert('Failed to truncate table');
    }
  };

  const handleDrop = async (tableName) => {
    if (!window.confirm(`DANGER: Are you sure you want to DROP table '${tableName}'? This cannot be undone!`)) return;
    try {
      await api.post('/query/drop', { connectionId: activeId, tableName });
      alert(`Table '${tableName}' dropped successfully.`);
      fetchTables(activeId); // Refresh list
    } catch (error) {
      console.error('Failed to drop table', error);
      alert('Failed to drop table');
    }
  };

  return (
    <div className="h-100 d-flex flex-column">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h5 className="m-0 text-white">Connections</h5>
        <Button variant="outline-primary" size="sm" onClick={handleAddNew}><FaPlus /></Button>
      </div>

      {loading ? (
        <div className="text-center"><Spinner animation="border" size="sm" /></div>
      ) : (
        <ListGroup variant="flush" className="flex-grow-1 overflow-auto">
          {connections.map(conn => (
            <div key={conn.id}>
              <ListGroup.Item
                as="div"
                action
                // Active state styling handled by CSS or conditional classes
                className={`d-flex justify-content-between align-items-center p-2 cursor-pointer border-0 ${activeId === conn.id ? 'bg-primary-custom text-white' : 'text-secondary-custom bg-transparent'
                  }`}
                onClick={() => onSelect(conn)}
                style={{ cursor: 'pointer' }}
              >
                <div className="text-truncate">
                  <FaDatabase className="me-2" />
                  {conn.name}
                </div>
                <div className="d-flex gap-1">
                  <Button variant="link" size="sm" className={`p-0 ${activeId === conn.id ? 'text-light' : 'text-secondary'}`} onClick={(e) => handleEdit(conn, e)} data-testid={`edit-btn-${conn.id}`}><FaEdit /></Button>
                  <Button variant="link" size="sm" className={`p-0 ${activeId === conn.id ? 'text-light' : 'text-danger'}`} onClick={(e) => handleDelete(conn.id, e)} data-testid={`delete-btn-${conn.id}`}><FaTrash /></Button>
                </div>
              </ListGroup.Item>

              {/* Table List for Active Connection */}
              {activeId === conn.id && (
                <div className="border-bottom border-custom bg-dark-custom">
                  {loadingTables ? (
                    <div className="text-center p-2"><Spinner animation="border" size="sm" /></div>
                  ) : (
                    <ListGroup variant="flush" className="small">
                      {tables.map(table => (
                        <ListGroup.Item key={table} className="ps-4 py-1 border-0 d-flex justify-content-between align-items-center bg-transparent text-secondary-custom">
                          <div className="text-truncate" style={{ maxWidth: '140px' }} title={table}>
                            <FaTable className="me-2 text-secondary" size={10} />
                            {table}
                          </div>
                          <Dropdown>
                            <Dropdown.Toggle variant="link" size="sm" className="p-0 text-secondary no-caret">
                              <FaEllipsisV size={10} />
                            </Dropdown.Toggle>
                            <Dropdown.Menu size="sm" variant="dark">
                              <Dropdown.Item onClick={() => handleViewStructure(table)}>Structure</Dropdown.Item>
                              <Dropdown.Item onClick={() => handleTruncate(table)}>Truncate</Dropdown.Item>
                              <Dropdown.Item onClick={() => handleDrop(table)} className="text-danger">Drop</Dropdown.Item>
                            </Dropdown.Menu>
                          </Dropdown>
                        </ListGroup.Item>
                      ))}
                      {tables.length === 0 && <div className="p-2 text-muted text-center">No tables found</div>}
                    </ListGroup>
                  )}
                </div>
              )}
            </div>
          ))}
          {connections.length === 0 && <div className="text-muted small text-center mt-3">No connections saved.</div>}
        </ListGroup>
      )}

      <ConnectionModal
        show={showModal}
        onHide={handleCloseModal}
        onSave={handleSave}
        connectionToEdit={editingConnection}
      />

      <TableStructureModal
        show={showStructure}
        onHide={handleCloseStructure}
        tableName={selectedTable}
        structure={structureData}
      />
    </div>
  );
};

export default Sidebar;
