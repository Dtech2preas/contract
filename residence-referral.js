const agreement = document.querySelector('.agreement');
const printFields = Array.from(agreement.querySelectorAll('input'), input => {
    const value = document.createElement('span');
    value.className = 'print-value';
    value.setAttribute('aria-hidden', 'true');
    input.after(value);
    return { input, value };
});

function updatePrintFields() {
    for (const { input, value } of printFields) {
        if (input.type === 'date' && input.value) {
            const [year, month, day] = input.value.split('-');
            value.textContent = `${day}/${month}/${year}`;
        } else {
            value.textContent = input.value;
        }
    }
    agreement.dataset.printReady = '';
}

window.addEventListener('beforeprint', updatePrintFields);
document.querySelector('#print-agreement').addEventListener('click', () => {
    updatePrintFields();
    window.print();
});
