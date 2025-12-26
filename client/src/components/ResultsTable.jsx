import { useState } from 'react';
import { Table, Pagination, Form } from 'react-bootstrap';

const ResultsTable = ({ results, meta, onUpdateCell }) => {
  const [currentPage, setCurrentPage] = useState(1);
  const [editingCell, setEditingCell] = useState(null); // { rowIndex, colName, value }
  const [editValue, setEditValue] = useState('');

  const rowsPerPage = 50;

  if (!results || results.length === 0) {
    return <div className="p-3 text-muted">No results to display.</div>;
  }

  if (!Array.isArray(results)) {
    return (
      <div className="p-3">
        <pre>{JSON.stringify(results, null, 2)}</pre>
      </div>
    );
  }

  const columns = meta ? meta.map(m => m.name) : Object.keys(results[0]);
  const totalPages = Math.ceil(results.length / rowsPerPage);
  const indexOfLastRow = currentPage * rowsPerPage;
  const indexOfFirstRow = indexOfLastRow - rowsPerPage;
  const currentRows = results.slice(indexOfFirstRow, indexOfLastRow);

  const handleDoubleClick = (row, colName, rowIndex) => {
    // Only allow editing if we have metadata and can identify a Primary Key
    // For simplicity, we'll allow editing any cell, but the save will fail if no PK
    setEditingCell({ rowIndex: indexOfFirstRow + rowIndex, colName });
    setEditValue(row[colName]);
  };

  const handleKeyDown = (e, row) => {
    if (e.key === 'Enter') {
      handleSave(row);
    } else if (e.key === 'Escape') {
      setEditingCell(null);
    }
  };

  const handleSave = (row) => {
    if (editValue !== row[editingCell.colName]) {
      onUpdateCell(row, editingCell.colName, editValue);
    }
    setEditingCell(null);
  };

  return (
    <div className="d-flex flex-column h-100">
      <div className="table-responsive flex-grow-1">
        <Table striped bordered hover size="sm" variant="dark">
          <thead>
            <tr>
              {columns.map(col => (
                <th key={col}>{col}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {currentRows.map((row, idx) => (
              <tr key={idx}>
                {columns.map(col => {
                  const isEditing = editingCell && editingCell.rowIndex === (indexOfFirstRow + idx) && editingCell.colName === col;
                  return (
                    <td
                      key={`${idx}-${col}`}
                      className="text-nowrap"
                      onDoubleClick={() => handleDoubleClick(row, col, idx)}
                      style={{ cursor: 'cell' }}
                    >
                      {isEditing ? (
                        <Form.Control
                          size="sm"
                          autoFocus
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          onBlur={() => handleSave(row)}
                          onKeyDown={(e) => handleKeyDown(e, row)}
                          style={{ minWidth: '100px' }}
                        />
                      ) : (
                        row[col] === null ? <span className="text-muted">NULL</span> : String(row[col])
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </Table>
      </div>
      {totalPages > 1 && (
        <div className="p-2 border-top border-custom bg-dark-custom">
          <Pagination size="sm" className="m-0 justify-content-center">
            <Pagination.First onClick={() => setCurrentPage(1)} disabled={currentPage === 1} />
            <Pagination.Prev onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))} disabled={currentPage === 1} />
            <Pagination.Item active>{currentPage}</Pagination.Item>
            <Pagination.Next onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))} disabled={currentPage === totalPages} />
            <Pagination.Last onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages} />
          </Pagination>
        </div>
      )}
    </div>
  );
};

export default ResultsTable;
