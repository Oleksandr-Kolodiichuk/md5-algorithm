const fs = require('fs');
const crypto = require('crypto');

const filePath = 'D:/VISUAL CODE/Projects/BPD_LAB2/backend/For Check/example.txt';
const hashFilePath = 'D:/VISUAL CODE/Projects/BPD_LAB2/backend/For Check/example.md5';

const fileBuffer = fs.readFileSync(filePath);
const md5Hash = crypto.createHash('md5').update(fileBuffer).digest('hex');
fs.writeFileSync(hashFilePath, `${md5Hash} ${filePath}`);

console.log(`MD5 для ${filePath} збережено у ${hashFilePath}`);