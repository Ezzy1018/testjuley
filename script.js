document.addEventListener('DOMContentLoaded', () => {
    const spreadsheetContainer = document.getElementById('spreadsheet-container');
    const rows = 20;
    const cols = 10; // A-J

    // Create header row
    const headerRow = document.createElement('div');
    headerRow.classList.add('cell', 'header'); // Top-left empty cell
    spreadsheetContainer.appendChild(headerRow);
    for (let j = 0; j < cols; j++) {
        const headerCell = document.createElement('div');
        headerCell.classList.add('cell', 'header');
        headerCell.textContent = String.fromCharCode(65 + j); // A, B, C...
        spreadsheetContainer.appendChild(headerCell);
    }

    // Create data rows
    for (let i = 1; i <= rows; i++) {
        // Row header
        const rowHeader = document.createElement('div');
        rowHeader.classList.add('cell', 'row-header');
        rowHeader.textContent = i;
        spreadsheetContainer.appendChild(rowHeader);

        // Data cells
        for (let j = 0; j < cols; j++) {
            const cell = document.createElement('div');
            cell.classList.add('cell');
            cell.id = `${String.fromCharCode(65 + j)}${i}`; // e.g., A1, B1
            spreadsheetContainer.appendChild(cell);
        }
    }

    const data = {};

    // Initialize data store
    for (let i = 1; i <= rows; i++) {
        for (let j = 0; j < cols; j++) {
            const cellId = `${String.fromCharCode(65 + j)}${i}`;
            data[cellId] = { rawValue: '', computedValue: '' };
        }
    }

    const formulaInput = document.getElementById('formula-input');
    let selectedCell = null;

    function selectCell(cell) {
        if (selectedCell) {
            selectedCell.classList.remove('selected');
            exitEditMode(selectedCell);
        }
        selectedCell = cell;
        selectedCell.classList.add('selected');
        formulaInput.value = data[selectedCell.id].rawValue;
    }

    function enterEditMode(cell) {
        cell.classList.add('editing');
        cell.setAttribute('contenteditable', 'true');
        cell.focus();
        document.execCommand('selectAll', false, null); // Select all text
        formulaInput.removeAttribute('readonly');
    }

    function exitEditMode(cell) {
        if (!cell.classList.contains('editing')) return;

        cell.classList.remove('editing');
        cell.setAttribute('contenteditable', 'false');
        formulaInput.setAttribute('readonly', 'true');

        updateCell(cell.id, cell.textContent);
        updateAllCells();
    }

    spreadsheetContainer.addEventListener('click', (event) => {
        const target = event.target;
        if (target.classList.contains('cell') && !target.classList.contains('header') && !target.classList.contains('row-header')) {
            selectCell(target);
        }
    });

    spreadsheetContainer.addEventListener('dblclick', (event) => {
        const target = event.target;
        if (target.classList.contains('cell') && !target.classList.contains('header') && !target.classList.contains('row-header')) {
            enterEditMode(target);
        }
    });

    spreadsheetContainer.addEventListener('blur', (event) => {
        const target = event.target;
        if (target.classList.contains('cell') && target.classList.contains('editing')) {
            exitEditMode(target);
        }
    }, true);

    formulaInput.addEventListener('input', () => {
        if (selectedCell && selectedCell.classList.contains('editing')) {
            const newValue = formulaInput.value;
            selectedCell.textContent = newValue;
            data[selectedCell.id].rawValue = newValue;
        }
    });

    formulaInput.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' && selectedCell) {
            exitEditMode(selectedCell);
            // Move to the cell below
            const nextRow = parseInt(selectedCell.id.substring(1)) + 1;
            if (nextRow <= rows) {
                const nextCellId = selectedCell.id.charAt(0) + nextRow;
                const nextCell = document.getElementById(nextCellId);
                if (nextCell) {
                    selectCell(nextCell);
                }
            }
        }
    });

    function updateCell(cellId, rawValue) {
        const cellData = data[cellId];
        cellData.rawValue = rawValue;

        let computedValue = rawValue;
        if (rawValue.startsWith('=')) {
            try {
                computedValue = parseFormula(rawValue.substring(1));
            } catch (e) {
                computedValue = '#ERROR!';
            }
        }

        cellData.computedValue = computedValue;
        const cellElement = document.getElementById(cellId);
        if (cellElement) {
            cellElement.textContent = computedValue;
        }
    }

    function parseFormula(formula) {
        let error = null;
        const withValues = formula.replace(/[A-J][1-9][0-9]*/g, (match) => {
            if (error) return; // Stop processing if an error has been found
            const cell = data[match];
            if (!cell) {
                error = '#REF!';
                return;
            }
            if (cell.computedValue === '') {
                return '0';
            }
            return cell.computedValue;
        });

        if (error) {
            return error;
        }

        // Check for invalid characters
        if (/[^0-9+\-*/. ()]/.test(withValues)) {
            return '#NAME?'; // Invalid characters in formula
        }

        try {
            // This is still using a form of eval, but it's safer because we've
            // stripped out cell references and checked for invalid characters.
            return new Function('return ' + withValues)();
        } catch (e) {
            return '#ERROR!'; // Catch syntax errors in the formula
        }
    }

    function updateAllCells() {
        for (const cellId in data) {
            const cellData = data[cellId];
            if (cellData.rawValue.startsWith('=')) {
                updateCell(cellId, cellData.rawValue);
            }
        }
    }
});
