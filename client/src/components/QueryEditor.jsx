import Editor from '@monaco-editor/react';

const QueryEditor = ({ value, onChange, onRun }) => {
  const handleEditorChange = (value) => {
    onChange(value);
  };

  const handleKeyDown = (e) => {
    // Run query on Ctrl+Enter
    if ((e.ctrlKey || e.metaKey) && e.keyCode === 13) {
      e.preventDefault();
      onRun();
    }
  };

  return (
    <div className="overflow-hidden" style={{ height: '100%' }} onKeyDown={handleKeyDown}>
      <Editor
        height="100%"
        defaultLanguage="sql"
        value={value}
        onChange={handleEditorChange}
        theme="vs-dark"
        options={{
          minimap: { enabled: false },
          fontSize: 14,
          scrollBeyondLastLine: false,
          automaticLayout: true,
        }}
      />
    </div>
  );
};

export default QueryEditor;
