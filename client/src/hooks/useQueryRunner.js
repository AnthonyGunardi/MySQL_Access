import { useState } from 'react';
import { executeQuery, updateTableCell } from '../services/queryService';

export const useQueryRunner = (activeConnection) => {
  const [sql, setSql] = useState('SELECT * FROM users LIMIT 10;');
  const [results, setResults] = useState(null);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const runQuery = async () => {
    if (!activeConnection) {
      setError('Please select a connection first.');
      return;
    }

    setLoading(true);
    setError('');
    setResults(null);

    try {
      const data = await executeQuery(activeConnection.id, sql);
      if (data.success) {
        setResults(data.results);
        setMeta(data.meta);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Query execution failed');
    } finally {
      setLoading(false);
    }
  };

  const updateCell = async (row, colName, newValue) => {
    if (!meta) return;

    // Find Primary Key
    const pkField = meta.find(m => m.isPrimaryKey);
    if (!pkField) {
      setError('Cannot edit: No Primary Key found for this table.');
      return;
    }

    try {
      await updateTableCell(
        activeConnection.id,
        pkField.table,
        pkField.name,
        row[pkField.name],
        colName,
        newValue
      );

      // Refresh query to show updated data
      await runQuery();
    } catch (err) {
      setError(err.response?.data?.error || 'Update failed');
    }
  };

  const resetState = () => {
    setResults(null);
    setMeta(null);
    setError('');
  };

  return {
    sql,
    setSql,
    results,
    meta,
    loading,
    error,
    runQuery,
    updateCell,
    resetState
  };
};
