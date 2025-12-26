import { render, screen, fireEvent } from '@testing-library/react';
import QueryEditor from '../../components/QueryEditor';
import { vi } from 'vitest';

vi.mock('@monaco-editor/react', () => ({
    default: ({ onChange, value }) => (
        <textarea
            data-testid="monaco-editor"
            value={value}
            onChange={(e) => onChange(e.target.value)}
        />
    )
}));

describe('QueryEditor', () => {
    it('renders editor and handles change', () => {
        const onChange = vi.fn();
        render(<QueryEditor value="SELECT * FROM users" onChange={onChange} onRun={() => { }} />);

        const textarea = screen.getByTestId('monaco-editor');
        fireEvent.change(textarea, { target: { value: 'SELECT * FROM posts' } });

        expect(onChange).toHaveBeenCalledWith('SELECT * FROM posts');
    });

    it('handles query execution shortcuts correctly', () => {
        const onRun = vi.fn();
        const { container } = render(<QueryEditor value="" onChange={() => { }} onRun={onRun} />);

        const editorContainer = container.firstChild;

        fireEvent.keyDown(editorContainer, { keyCode: 13, code: 'Enter', ctrlKey: true, metaKey: false });
        expect(onRun).toHaveBeenCalledTimes(1);

        fireEvent.keyDown(editorContainer, { keyCode: 13, code: 'Enter', ctrlKey: false, metaKey: true });
        expect(onRun).toHaveBeenCalledTimes(2);

        fireEvent.keyDown(editorContainer, { keyCode: 13, code: 'Enter', ctrlKey: true, metaKey: true });
        expect(onRun).toHaveBeenCalledTimes(3);

        fireEvent.keyDown(editorContainer, { keyCode: 13, code: 'Enter', ctrlKey: false, metaKey: false });
        expect(onRun).toHaveBeenCalledTimes(3);

        fireEvent.keyDown(editorContainer, { keyCode: 65, code: 'KeyA', ctrlKey: true, metaKey: false });
        expect(onRun).toHaveBeenCalledTimes(3);

        fireEvent.keyDown(editorContainer, { keyCode: 65, code: 'KeyA', ctrlKey: false, metaKey: true });
        expect(onRun).toHaveBeenCalledTimes(3);
    });
});
