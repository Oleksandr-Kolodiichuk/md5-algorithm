import React, { useState } from 'react';
import { FileText, Shield, TestTube, Save, Hash } from 'lucide-react';
import './App.css';

const MD5Calculator = () => {
  const [activeTab, setActiveTab] = useState('string');
  const [stringInput, setStringInput] = useState('');
  const [stringResult, setStringResult] = useState(null);
  const [fileResult, setFileResult] = useState(null);
  const [verificationResult, setVerificationResult] = useState(null);
  const [testResults, setTestResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [lastResult, setLastResult] = useState('');

  const API_BASE = 'http://localhost:5000/api';

  // Calculate MD5 for string
  const handleStringHash = async () => {
    if (!stringInput) {
      alert('Введіть рядок для хешування');
      return;
    }
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/md5/string`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ input: stringInput })
      });
      if (!response.ok) {
        throw new Error('Помилка сервера');
      }
      const result = await response.json();
      setStringResult(result);
      setLastResult(`Рядок: "${result.input}"\nMD5: ${result.hash}\nЧас: ${result.calculationTimeFormatted}`);
    } catch (error) {
      alert(`Помилка: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Calculate MD5 for file
  const handleFileHash = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    setLoading(true);
    const formData = new FormData();
    formData.append('file', file);
    try {
      const response = await fetch(`${API_BASE}/md5/file`, {
        method: 'POST',
        body: formData
      });
      if (!response.ok) {
        throw new Error('Помилка сервера');
      }
      const result = await response.json();
      setFileResult(result);
      setLastResult(`Файл: ${result.filename}\nРозмір: ${result.size} байт\nMD5: ${result.hash}\nЧас: ${result.calculationTimeFormatted}`);
    } catch (error) {
      alert(`Помилка: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleFileVerification = async () => {
    const fileInput = document.getElementById('verifyFile');
    const hashFileInput = document.getElementById('verifyHashFile');
    const file = fileInput.files[0];
    const hashFile = hashFileInput.files[0];
    if (!file || !hashFile) {
      alert('Виберіть обидва файли для перевірки');
      return;
    }
    setLoading(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('hashFile', hashFile);
    try {
      const response = await fetch(`${API_BASE}/md5/verify`, {
        method: 'POST',
        body: formData
      });
      if (!response.ok) {
        throw new Error('Помилка сервера');
      }
      const result = await response.json();
      setVerificationResult(result);
      setLastResult(`Перевірка цілісності\nФайл: ${result.filename}\nОчікуваний: ${result.expectedHash}\nФактичний: ${result.actualHash}\nРезультат: ${result.isValid ? 'OK' : 'ЗМІНЕНО'}\nЧас: ${result.calculationTimeFormatted}`);
    } catch (error) {
      alert(`Помилка: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleRFCTests = async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE}/md5/test`);
      if (!response.ok) {
        throw new Error('Помилка сервера');
      }
      const result = await response.json();
      setTestResults(result);
      let testLog = 'ПРОТОКОЛ ТЕСТУВАННЯ RFC 1321\n================================\n\n';
      result.results.forEach((test, index) => {
        testLog += `Тест ${test.testNumber}: ${test.passed ? '✓ ПРОЙДЕНО' : '✗ ПРОВАЛЕНО'}\n`;
        testLog += `Опис: ${test.description}\n`;
        testLog += `Вхід: "${test.input}"\n`;
        testLog += `Очікуваний: ${test.expected}\n`;
        testLog += `Отриманий: ${test.actual}\n`;
        testLog += `Час: ${test.calculationTimeFormatted}\n\n`;
      });
      testLog += `ПІДСУМОК:\nВсього тестів: ${result.summary.totalTests}\n`;
      testLog += `Пройдено: ${result.summary.passed}\n`;
      testLog += `Провалено: ${result.summary.failed}\n`;
      testLog += `Загальний час: ${result.summary.totalTimeFormatted}\n`;
      testLog += `Середній час: ${result.summary.averageTimeFormatted}\n`;
      testLog += `Результат: ${result.summary.allTestsPassed ? 'ВСІ ТЕСТИ ПРОЙДЕНО' : 'ДЕЯКІ ТЕСТИ ПРОВАЛЕНО'}`;
      setLastResult(testLog);
    } catch (error) {
      alert(`Помилка: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveResult = async () => {
    if (!lastResult) {
      alert('Немає результату для збереження!');
      return;
    }
    const filename = prompt('Введіть ім\'я файлу для збереження (без розширення):', 'md5_result');
    if (filename === null) return;
    try {
      const response = await fetch(`${API_BASE}/md5/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          content: lastResult, 
          filename: filename || 'md5_result' 
        })
      });
      if (!response.ok) {
        throw new Error('Помилка сервера');
      }
      const result = await response.json();
      alert(`Файл збережено: ${result.filename}`);
    } catch (error) {
      alert(`Помилка збереження: ${error.message}`);
    }
  };

  const TabButton = ({ id, label, icon: Icon }) => (
    <button
      onClick={() => setActiveTab(id)}
      className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
        activeTab === id
          ? 'bg-blue-600 text-white'
          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
      }`}
    >
      <Icon size={20} />
      {label}
    </button>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">MD5 HASH CALCULATOR</h1>
          <p className="text-lg text-gray-600">Лабораторна робота №2 (Олександр Колодійчук)</p>
          <p className="text-sm text-gray-500">Створення програмного засобу для забезпечення цілісності інформації</p>
        </div>
        <div className="flex flex-wrap justify-center gap-2 mb-6">
          <TabButton id="string" label="Хеш рядка" icon={Hash} />
          <TabButton id="file" label="Хеш файлу" icon={FileText} />
          <TabButton id="verify" label="Перевірка цілісності" icon={Shield} />
          <TabButton id="test" label="RFC 1321 тести" icon={TestTube} />
          <TabButton id="save" label="Зберегти результат" icon={Save} />
        </div>
        <div className="bg-white rounded-xl shadow-lg p-6">
          {activeTab === 'string' && (
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-gray-800">Обчислити MD5 хеш для рядка</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Введіть рядок для хешування:
                  </label>
                  <input
                    type="text"
                    value={stringInput}
                    onChange={(e) => setStringInput(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Введіть текст..."
                  />
                </div>
                <button
                  onClick={handleStringHash}
                  disabled={loading}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Обчислення...' : 'Обчислити хеш'}
                </button>
                {stringResult && (
                  <div className="mt-4 p-4 bg-gray-50 rounded-lg space-y-2">
                    <p><strong>Вхідний рядок:</strong> "{stringResult.input}"</p>
                    <p><strong>MD5 хеш:</strong> <code className="bg-white px-2 py-1 rounded text-sm">{stringResult.hash}</code></p>
                    <p><strong>Довжина хешу:</strong> {stringResult.length} символів</p>
                    <p><strong>Час обчислення:</strong> {stringResult.calculationTimeFormatted}</p>
                  </div>
                )}
              </div>
            </div>
          )}
          {activeTab === 'file' && (
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-gray-800">Обчислити MD5 хеш для файлу</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Виберіть файл для хешування:
                  </label>
                  <input
                    type="file"
                    onChange={handleFileHash}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                </div>
                {fileResult && (
                  <div className="mt-4 p-4 bg-gray-50 rounded-lg space-y-2">
                    <p><strong>Файл:</strong> {fileResult.filename}</p>
                    <p><strong>Розмір:</strong> {fileResult.size} байт</p>
                    <p><strong>MD5 хеш:</strong> <code className="bg-white px-2 py-1 rounded text-sm">{fileResult.hash}</code></p>
                    <p><strong>Час обчислення:</strong> {fileResult.calculationTimeFormatted}</p>
                  </div>
                )}
              </div>
            </div>
          )}
          {activeTab === 'verify' && (
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-gray-800">Перевірити цілісність файлу</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Виберіть файл для перевірки:
                  </label>
                  <input
                    id="verifyFile"
                    type="file"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Виберіть файл з MD5 хешем:
                  </label>
                  <input
                    id="verifyHashFile"
                    type="file"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                </div>
                <button
                  onClick={handleFileVerification}
                  disabled={loading}
                  className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Перевірка...' : 'Перевірити цілісність'}
                </button>
                {verificationResult && (
                  <div className={`mt-4 p-4 rounded-lg space-y-2 ${
                    verificationResult.isValid ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
                  }`}>
                    <h3 className="font-bold text-lg">РЕЗУЛЬТАТ ПЕРЕВІРКИ ЦІЛІСНОСТІ</h3>
                    <p><strong>Файл:</strong> {verificationResult.filename}</p>
                    <p><strong>Очікуваний MD5:</strong> <code className="bg-white px-2 py-1 rounded text-sm">{verificationResult.expectedHash}</code></p>
                    <p><strong>Фактичний MD5:</strong> <code className="bg-white px-2 py-1 rounded text-sm">{verificationResult.actualHash}</code></p>
                    <p><strong>Час обчислення:</strong> {verificationResult.calculationTimeFormatted}</p>
                    <p className={`font-bold ${verificationResult.isValid ? 'text-green-700' : 'text-red-700'}`}>
                      <strong>Результат:</strong> {verificationResult.message}
                    </p>
                    {verificationResult.isValid ? (
                      <p className="text-green-700">✓ Файл не змінювався з моменту створення хешу.</p>
                    ) : (
                      <p className="text-red-700">⚠ УВАГА! Файл було модифіковано або пошкоджено!</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
          {activeTab === 'test' && (
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-gray-800">Виконати тести RFC 1321</h2>
              <div className="space-y-4">
                <button
                  onClick={handleRFCTests}
                  disabled={loading}
                  className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Тестування...' : 'Запустити тести'}
                </button>
                {testResults && (
                  <div className="space-y-4">
                    <div className={`p-4 rounded-lg border ${
                      testResults.summary.allTestsPassed ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'
                    }`}>
                      <h3 className="font-bold text-lg mb-2">ПІДСУМОК</h3>
                      <p><strong>Всього тестів:</strong> {testResults.summary.totalTests}</p>
                      <p><strong>Пройдено:</strong> {testResults.summary.passed}</p>
                      <p><strong>Провалено:</strong> {testResults.summary.failed}</p>
                      <p><strong>Загальний час:</strong> {testResults.summary.totalTimeFormatted}</p>
                      <p><strong>Середній час:</strong> {testResults.summary.averageTimeFormatted}</p>
                      <p className={`font-bold ${testResults.summary.allTestsPassed ? 'text-green-700' : 'text-red-700'}`}>
                        <strong>Результат:</strong> {testResults.summary.allTestsPassed ? 'ВСІ ТЕСТИ ПРОЙДЕНО ✓' : 'ДЕЯКІ ТЕСТИ ПРОВАЛЕНО ✗'}
                      </p>
                    </div>
                    <div className="space-y-3">
                      {testResults.results.map((test) => (
                        <div key={test.testNumber} className={`p-3 rounded-lg border ${
                          test.passed ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'
                        }`}>
                          <p className={`font-semibold ${test.passed ? 'text-green-700' : 'text-red-700'}`}>
                            Тест {test.testNumber}: {test.passed ? 'ПРОЙДЕНО' : 'ПРОВАЛЕНО'}
                          </p>
                          <p><strong>Опис:</strong> {test.description}</p>
                          <p><strong>Вхід:</strong> "{test.input}"</p>
                          <p><strong>Очікуваний:</strong> <code className="bg-white px-1 text-xs">{test.expected}</code></p>
                          <p><strong>Отриманий:</strong> <code className="bg-white px-1 text-xs">{test.actual}</code></p>
                          <p><strong>Час:</strong> {test.calculationTimeFormatted}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
          {activeTab === 'save' && (
            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-gray-800">Зберегти останній результат</h2>
              <div className="space-y-4">
                {lastResult ? (
                  <div className="p-4 bg-gray-50 rounded-lg">
                    <h3 className="font-semibold mb-2">Останній результат:</h3>
                    <pre className="text-sm whitespace-pre-wrap text-gray-700">{lastResult}</pre>
                  </div>
                ) : (
                  <p className="text-gray-500">Немає результату для збереження!</p>
                )}
                <button
                  onClick={handleSaveResult}
                  disabled={!lastResult || loading}
                  className="px-6 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Зберегти у файл
                </button>
              </div>
            </div>
          )}
        </div>
        <div className="text-center mt-8 text-sm text-gray-500">
          <p>MD5 Hash Calculator</p>
        </div>
      </div>
    </div>
  );
};

export default MD5Calculator;