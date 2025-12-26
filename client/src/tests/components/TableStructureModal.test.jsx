import { render, screen } from '@testing-library/react';
import TableStructureModal from '../../components/TableStructureModal';

describe('TableStructureModal', () => {
    it('renders table structure correctly', () => {
        const structure = [
            { Field: 'id', Type: 'int', Null: 'NO', Key: 'PRI', Default: null, Extra: 'auto_increment' },
            { Field: 'name', Type: 'varchar(255)', Null: 'YES', Key: '', Default: 'Unknown', Extra: '' }
        ];

        render(<TableStructureModal show={true} onHide={() => { }} tableName="users" structure={structure} />);

        expect(screen.getByText('Structure: users')).toBeInTheDocument();
        expect(screen.getByText('id')).toBeInTheDocument();
        expect(screen.getByText('auto_increment')).toBeInTheDocument();
        expect(screen.getByText('Unknown')).toBeInTheDocument();
    });
});
