import api from './api';

export const executeQuery = async (connectionId, sql) => {
  const response = await api.post('/query/execute', {
    connectionId,
    sql
  });
  return response.data;
};

export const updateTableCell = async (connectionId, tableName, pkColumn, pkValue, column, value) => {
  const response = await api.post('/query/update-cell', {
    connectionId,
    tableName,
    pkColumn,
    pkValue,
    column,
    value
  });
  return response.data;
};
