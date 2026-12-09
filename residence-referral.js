const agreement = document.querySelector('.agreement');
const downloadButton = document.querySelector('#download-agreement');
const downloadStatus = document.querySelector('#download-status');
const printFields = Array.from(agreement.querySelectorAll('input'), input => {
    const value = document.createElement('span');
    value.className = 'print-value';
    value.setAttribute('aria-hidden', 'true');
    input.after(value);
    return { input, value };
});

function fieldText(input) {
    if (input.type === 'date' && input.value) {
        const [year, month, day] = input.value.split('-');
        return `${day}/${month}/${year}`;
    }
    return input.value;
}

function updatePrintFields() {
    for (const { input, value } of printFields) {
        value.textContent = fieldText(input);
    }
    agreement.dataset.printReady = '';
}

updatePrintFields();
agreement.addEventListener('input', updatePrintFields);
window.addEventListener('beforeprint', updatePrintFields);
document.querySelector('#print-agreement').addEventListener('click', () => {
    updatePrintFields();
    window.print();
});

function loadScript(src) {
    return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = src;
        script.onload = resolve;
        script.onerror = () => {
            script.remove();
            reject(new Error(`Could not load ${src}`));
        };
        document.head.append(script);
    });
}

let pdfFontsReady = false;

async function loadPdfMaker() {
    if (!window.pdfMake) await loadScript('vendor/pdfmake-0.3.16.min.js');
    if (!pdfFontsReady) {
        await loadScript('vendor/pdfmake-0.3.16-roboto.js');
        pdfFontsReady = true;
    }
    return window.pdfMake;
}

function pdfParagraph(paragraph) {
    const text = Array.from(paragraph.childNodes, node => {
        if (node.nodeName === 'STRONG') return { text: node.textContent, bold: true };
        if (node.nodeName === 'A') return { text: node.textContent, link: node.href, decoration: 'underline' };
        return node.textContent;
    });
    return { text, margin: [0, 0, 0, 3] };
}

function pdfField(label, inline = false) {
    const input = label.querySelector('input');
    const caption = Array.from(label.childNodes, node =>
        node.matches?.('input, .print-value') ? '' : node.textContent
    ).join('').trim();
    const name = { text: caption, bold: true, border: [false, false, false, false] };
    const value = { text: fieldText(input) || ' ', border: [false, false, false, true] };
    return {
        table: {
            widths: inline ? ['47%', '*'] : ['*'],
            dontBreakRows: true,
            body: inline ? [[name, value]] : [[name], [value]]
        },
        layout: { hLineColor: () => '#999', paddingLeft: () => 0, paddingRight: () => 0 },
        margin: [0, 0, 0, 4]
    };
}

function buildPdf() {
    const title = agreement.querySelector('h1').textContent;
    const brand = agreement.querySelector('.brand');
    const heading = {
        stack: [
            { text: agreement.querySelector('.eyebrow').textContent, bold: true },
            { text: title, fontSize: 19, bold: true }
        ]
    };
    let header = heading;
    if (brand.complete && brand.naturalWidth) {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 96;
        canvas.getContext('2d').drawImage(brand, 0, 0, 96, 96);
        header = {
            columns: [{ image: canvas.toDataURL('image/jpeg'), width: 34 }, heading],
            columnGap: 9
        };
    }

    const sections = Array.from(agreement.querySelectorAll(':scope > section'), section => {
        const stack = [
            { text: section.querySelector('h2').textContent, fontSize: 12, bold: true, margin: [0, 0, 0, 3] },
            ...Array.from(section.querySelectorAll(':scope > p'), pdfParagraph)
        ];
        const fields = section.querySelector('.agreement-fields');
        if (fields) stack.push(...Array.from(fields.querySelectorAll('label'), label => pdfField(label)));

        const signatures = section.querySelectorAll('.signatures fieldset');
        if (signatures.length) {
            stack.push({
                columns: Array.from(signatures, fieldset => ({
                    width: '*',
                    stack: [
                        { text: fieldset.querySelector('legend').textContent, bold: true },
                        ...Array.from(fieldset.querySelectorAll('label'), label => pdfField(label, true))
                    ]
                })),
                columnGap: 16
            });
        }
        const bank = section.querySelector('.agreement-bank');
        if (bank) {
            stack.push({ text: bank.querySelector('legend').textContent, bold: true });
            stack.push({ columns: Array.from(bank.querySelectorAll('label'), label => pdfField(label)), columnGap: 12 });
        }
        const pageBreak = section.classList.contains('agreement-print-break') ? 'before' : undefined;
        return { stack, pageBreak, margin: [0, 6, 0, 0] };
    });

    return {
        info: { title, author: 'D-TECH Services' },
        pageSize: 'A4',
        pageMargins: [37, 34, 37, 34],
        defaultStyle: { fontSize: 10.5 },
        footer: (page, total) => ({ text: `${page} / ${total}`, alignment: 'center', fontSize: 8, margin: [0, 8, 0, 0] }),
        content: [header, ...sections]
    };
}

downloadButton.addEventListener('click', async () => {
    downloadButton.disabled = true;
    downloadStatus.textContent = 'Preparing your PDF…';
    try {
        const documentDefinition = buildPdf();
        const pdfMake = await loadPdfMaker();
        await pdfMake.createPdf(documentDefinition).download('D-TECH-RES-Referral-Agreement.pdf');
        downloadStatus.textContent = 'PDF ready. Check your browser’s downloads.';
    } catch (error) {
        console.error('Could not download the agreement', error);
        downloadStatus.textContent = 'Could not download the PDF. Try again, or use Print and choose Save as PDF if available.';
    } finally {
        downloadButton.disabled = false;
    }
});
