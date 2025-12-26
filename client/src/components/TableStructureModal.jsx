import React from 'react';
import { Modal, Table, Button } from 'react-bootstrap';

const TableStructureModal = ({ show, onHide, tableName, structure }) => {
  return (
    <Modal show={show} onHide={onHide} size="lg">
      <Modal.Header closeButton>
        <Modal.Title>Structure: {tableName}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <Table striped bordered hover size="sm">
          <thead>
            <tr>
              <th>Field</th>
              <th>Type</th>
              <th>Null</th>
              <th>Key</th>
              <th>Default</th>
              <th>Extra</th>
            </tr>
          </thead>
          <tbody>
            {structure.map((col, idx) => (
              <tr key={idx}>
                <td>{col.Field}</td>
                <td>{col.Type}</td>
                <td>{col.Null}</td>
                <td>{col.Key}</td>
                <td>{col.Default === null ? 'NULL' : String(col.Default)}</td>
                <td>{col.Extra}</td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onHide}>Close</Button>
      </Modal.Footer>
    </Modal>
  );
};

export default TableStructureModal;
