const exceljs = require('exceljs');
const path = require('path');

async function createExcel() {
    const workbook = new exceljs.Workbook();
    const worksheet = workbook.addWorksheet('Users');

    // Add headers
    worksheet.addRow(['username', 'email']);

    // Generate 99 users
    for (let i = 1; i <= 99; i++) {
        const indexStr = i < 10 ? `0${i}` : `${i}`;
        const username = `user${indexStr}`;
        const email = `user${indexStr}@haha.com`;
        worksheet.addRow([username, email]);
    }

    const filePath = path.join(__dirname, 'users.xlsx');
    await workbook.xlsx.writeFile(filePath);
    console.log(`Generated ${filePath} successfully.`);
}

createExcel().catch(console.error);
