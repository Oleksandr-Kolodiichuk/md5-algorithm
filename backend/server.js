const express = require('express');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs');
const path = require('path');

const app = express();
const port = 5000;

app.use(cors());
app.use(express.json());
const upload = multer({ storage: multer.memoryStorage() });

class MD5 {
    constructor() {
        // MD5 Constants
        this.T = [];
        for (let i = 0; i < 64; i++) {
            this.T[i] = Math.floor(Math.abs(Math.sin(i + 1)) * Math.pow(2, 32));
        }

        // Shift amounts for each round
        this.shiftAmounts = [
            [7, 12, 17, 22], // Round 1
            [5, 9, 14, 20],  // Round 2
            [4, 11, 16, 23], // Round 3
            [6, 10, 15, 21]  // Round 4
        ];
    }

    // Left rotate function
    leftRotate(value, amount) {
        return ((value << amount) | (value >>> (32 - amount))) >>> 0;
    }

    // Convert byte array to hex string
    toHexString(byteArray) {
        return Array.from(byteArray)
            .map(byte => byte.toString(16).padStart(2, '0'))
            .join('');
    }

    // MD5 elementary functions
    F(B, C, D) {
        return ((B & C) | ((~B) & D)) >>> 0;
    }

    G(B, C, D) {
        return ((D & B) | ((~D) & C)) >>> 0;
    }

    H(B, C, D) {
        return (B ^ C ^ D) >>> 0;
    }

    I(B, C, D) {
        return (C ^ (B | (~D))) >>> 0;
    }

    // Main MD5 calculation function
    calculateMD5(input) {
        let inputBytes;
        if (typeof input === 'string') {
            inputBytes = Buffer.from(input, 'utf8'); // Convert string to bytes
        } else {
            inputBytes = input;
        }
        // Step 1: padding
        const messageLength = inputBytes.length;
        const paddingLength = (448 - ((messageLength * 8) % 512) + 512) % 512;
        const finalPaddingLength = paddingLength === 0 ? 512 : paddingLength;
        const totalLength = messageLength + Math.floor(finalPaddingLength / 8) + 8;
        const paddedMessage = Buffer.alloc(totalLength);
        inputBytes.copy(paddedMessage, 0);
        // Add padding bit '1' (0x80 = 10000000 in binary)
        paddedMessage[messageLength] = 0x80;
        // Step 2: append length
        const messageBitLength = BigInt(messageLength) * 8n;
        for (let i = 0; i < 8; i++) {
            paddedMessage[paddedMessage.length - 8 + i] = Number((messageBitLength >> BigInt(i * 8)) & 0xFFn);
        }
        // Step 3: initialize MD Buffer
        let A = 0x67452301;
        let B = 0xEFCDAB89;
        let C = 0x98BADCFE;
        let D = 0x10325476;
        // Step 4: process message in 512-bit blocks
        for (let chunkStart = 0; chunkStart < paddedMessage.length; chunkStart += 64) {
            // Break chunk into 16 32-bit words
            const X = new Array(16);
            for (let i = 0; i < 16; i++) {
                const pos = chunkStart + i * 4;
                X[i] = (paddedMessage[pos] |
                       (paddedMessage[pos + 1] << 8) |
                       (paddedMessage[pos + 2] << 16) |
                       (paddedMessage[pos + 3] << 24)) >>> 0;
            }
            // Save current values
            const originalA = A;
            const originalB = B;
            const originalC = C;
            const originalD = D;
            // Main loop - 64 rounds in 4 groups of 16
            for (let round = 0; round < 64; round++) {
                let F, g;
                if (round < 16) {
                    F = this.F(B, C, D);
                    g = round;
                } else if (round < 32) {
                    F = this.G(B, C, D);
                    g = (5 * round + 1) % 16;
                } else if (round < 48) {
                    F = this.H(B, C, D);
                    g = (3 * round + 5) % 16;
                } else {
                    F = this.I(B, C, D);
                    g = (7 * round) % 16;
                }
                // Determine how many bits to shift in the current MD5 round
                const shiftGroup = Math.floor(round / 16); // 4 groups of 16 rounds
                const shiftIndex = round % 4;
                const s = this.shiftAmounts[shiftGroup][shiftIndex];
                const temp = D;
                D = C;
                C = B;
                B = (B + this.leftRotate((A + F + this.T[round] + X[g]) >>> 0, s)) >>> 0;
                A = temp;
            }
            // Add result to buffer
            A = (A + originalA) >>> 0;
            B = (B + originalB) >>> 0;
            C = (C + originalC) >>> 0;
            D = (D + originalD) >>> 0;
        }
        // Step 5: Output
        const hash = new Uint8Array(16);
        hash[0] = A & 0xFF;
        hash[1] = (A >> 8) & 0xFF;
        hash[2] = (A >> 16) & 0xFF;
        hash[3] = (A >> 24) & 0xFF;
        hash[4] = B & 0xFF;
        hash[5] = (B >> 8) & 0xFF;
        hash[6] = (B >> 16) & 0xFF;
        hash[7] = (B >> 24) & 0xFF;
        hash[8] = C & 0xFF;
        hash[9] = (C >> 8) & 0xFF;
        hash[10] = (C >> 16) & 0xFF;
        hash[11] = (C >> 24) & 0xFF;
        hash[12] = D & 0xFF;
        hash[13] = (D >> 8) & 0xFF;
        hash[14] = (D >> 16) & 0xFF;
        hash[15] = (D >> 24) & 0xFF;
        return this.toHexString(hash);
    }
}

const md5 = new MD5();

function formatCalculationTime(milliseconds) {
    return `${milliseconds.toFixed(5)} мс`;
}

app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', message: 'MD5 Server is running' });
});

// Calculate MD5 for string
app.post('/api/md5/string', (req, res) => {
    try {
        const { input } = req.body;
        if (typeof input !== 'string') {
            return res.status(400).json({ error: 'Вхідні дані повинні бути рядком' });
        }
        const startTime = process.hrtime.bigint();
        const hash = md5.calculateMD5(input);
        const endTime = process.hrtime.bigint();
        const calculationTimeMilliseconds = Number(endTime - startTime) / 1000000;
        res.json({
            input,
            hash: hash.toUpperCase(),
            length: hash.length,
            calculationTime: calculationTimeMilliseconds,
            calculationTimeFormatted: formatCalculationTime(calculationTimeMilliseconds)
        });
    } catch (error) {
        console.error('String hash error:', error);
        res.status(500).json({ error: 'Помилка обчислення хешу' });
    }
});

// Calculate MD5 for file - тепер використовуємо buffer з пам'яті
app.post('/api/md5/file', upload.single('file'), (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'Файл не було завантажено' });
        }
        const originalName = req.file.originalname;
        const fileSize = req.file.size;
        const fileBuffer = req.file.buffer; // buffer з пам'яті, не з диска
        const startTime = process.hrtime.bigint();
        const hash = md5.calculateMD5(fileBuffer);
        const endTime = process.hrtime.bigint();
        const calculationTimeMilliseconds = Number(endTime - startTime) / 1000000;
        res.json({
            filename: originalName,
            size: fileSize,
            hash: hash.toUpperCase(),
            calculationTime: calculationTimeMilliseconds,
            calculationTimeFormatted: formatCalculationTime(calculationTimeMilliseconds)
        });
    } catch (error) {
        console.error('File hash error:', error);
        res.status(500).json({ error: 'Помилка обчислення хешу файлу' });
    }
});

// Verify file integrity - використання buffers з пам'яті
app.post('/api/md5/verify', upload.fields([
    { name: 'file', maxCount: 1 },
    { name: 'hashFile', maxCount: 1 }
]), (req, res) => {
    try {
        if (!req.files.file || !req.files.hashFile) {
            return res.status(400).json({ error: 'Потрібно завантажити обидва файли' });
        }
        const originalName = req.files.file[0].originalname;
        const fileBuffer = req.files.file[0].buffer;
        const hashFileBuffer = req.files.hashFile[0].buffer;
        // Read expected hash з buffer
        const expectedHashContent = hashFileBuffer.toString('utf8').trim().toLowerCase();
        let expectedHash = expectedHashContent;
        // Remove filename if present in hash file
        if (expectedHash.includes(' ')) {
            expectedHash = expectedHash.split(' ')[0];
        }
        // Calculate actual hash
        const startTime = process.hrtime.bigint();
        const actualHash = md5.calculateMD5(fileBuffer).toLowerCase();
        const endTime = process.hrtime.bigint();
        const calculationTimeMilliseconds = Number(endTime - startTime) / 1000000;
        const isIntegrityValid = expectedHash === actualHash;
        res.json({
            filename: originalName,
            expectedHash: expectedHash.toUpperCase(),
            actualHash: actualHash.toUpperCase(),
            isValid: isIntegrityValid,
            message: isIntegrityValid ? 'цілісність підтверджена' : 'ФАЙЛ БУЛО ЗМІНЕНО!',
            calculationTime: calculationTimeMilliseconds,
            calculationTimeFormatted: formatCalculationTime(calculationTimeMilliseconds)
        });
    } catch (error) {
        console.error('Verification error:', error);
        res.status(500).json({ error: 'Помилка перевірки цілісності' });
    }
});

// Run RFC 1321 tests
app.get('/api/md5/test', (req, res) => {
    try {
        const testCases = [
            { input: "", expected: "D41D8CD98F00B204E9800998ECF8427E", description: "Порожній рядок" },
            { input: "a", expected: "0CC175B9C0F1B6A831C399E269772661", description: "Один символ 'a'" },
            { input: "abc", expected: "900150983CD24FB0D6963F7D28E17F72", description: "Рядок 'abc'" },
            { input: "message digest", expected: "F96B697D7CB7938D525A2F31AAF161D0", description: "Рядок 'message digest'" },
            { input: "abcdefghijklmnopqrstuvwxyz", expected: "C3FCD3D76192E4007DFB496CCA67E13B", description: "Алфавіт a-z" },
            { input: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789", expected: "D174AB98D277D9F5A5611C2C9F419D9F", description: "Алфавіт A-Z, a-z, 0-9" },
            { input: "12345678901234567890123456789012345678901234567890123456789012345678901234567890", expected: "57EDF4A22BE3C955AC49DA2E2107B67A", description: "80 цифр" }
        ];
        const results = [];
        let allTestsPassed = true;
        let totalTime = 0;
        for (let i = 0; i < testCases.length; i++) {
            const testCase = testCases[i];
            const startTime = process.hrtime.bigint();
            const actualHash = md5.calculateMD5(testCase.input).toUpperCase();
            const endTime = process.hrtime.bigint();
            const calculationTimeMilliseconds = Number(endTime - startTime) / 1000000;
            totalTime += calculationTimeMilliseconds;
            const passed = actualHash === testCase.expected;
            allTestsPassed = allTestsPassed && passed;
            results.push({
                testNumber: i + 1,
                description: testCase.description,
                input: testCase.input,
                expected: testCase.expected,
                actual: actualHash,
                passed,
                calculationTime: calculationTimeMilliseconds,
                calculationTimeFormatted: formatCalculationTime(calculationTimeMilliseconds)
            });
        }
        res.json({
            results,
            summary: {
                totalTests: testCases.length,
                passed: results.filter(r => r.passed).length,
                failed: results.filter(r => !r.passed).length,
                allTestsPassed,
                totalTime: totalTime,
                totalTimeFormatted: formatCalculationTime(totalTime),
                averageTime: totalTime / testCases.length,
                averageTimeFormatted: formatCalculationTime(totalTime / testCases.length)
            }
        });
    } catch (error) {
        console.error('Test error:', error);
        res.status(500).json({ error: 'Помилка виконання тестів' });
    }
});

app.post('/api/md5/save', (req, res) => {
    try {
        const { content, filename } = req.body;
        if (!content) {
            return res.status(400).json({ error: 'Немає вмісту для збереження' });
        }
        const fileName = filename || 'md5_result';
        const fullPath = path.join(__dirname, 'results', `${fileName}.txt`);
        if (!fs.existsSync(path.dirname(fullPath))) {
            fs.mkdirSync(path.dirname(fullPath), { recursive: true });
        }
        fs.writeFileSync(fullPath, content, 'utf8');
        res.json({
            message: 'Файл збережено успішно',
            path: fullPath,
            filename: `${fileName}.txt`
        });
    } catch (error) {
        console.error('Save error:', error);
        res.status(500).json({ error: 'Помилка збереження файлу' });
    }
});

if (!fs.existsSync('results')) {
    fs.mkdirSync('results', { recursive: true });
}

app.listen(port, () => {
    console.log(`MD5 Server running on port ${port}`);
});